import { prisma } from '@/lib/prisma';
import {
  InventoryStatus,
  Prisma,
  TransactionDirection,
  TransactionType
} from '@prisma/client';

export interface WalletTransactionParams {
  walletId: string;
  amount: number;
  type: TransactionType;
  direction: TransactionDirection;
  description: string;
  idempotencyKey: string;
  referenceType?: string;
  referenceId?: string;
}

const DEFAULT_STARTER_BALANCE = 50000;

export function computeResaleValueSnapshot(item: {
  price: number;
  isResellable: boolean;
  resaleValue: number | null;
  resaleRateBps: number;
}): number {
  if (!item.isResellable) return 0;
  if (typeof item.resaleValue === 'number' && item.resaleValue >= 0) {
    return item.resaleValue;
  }
  return Math.floor((item.price * item.resaleRateBps) / 10000);
}

export class EconomyService {
  /**
   * Ensure a player has a 1:1 Wallet record (safe lazy-provisioning for existing players).
   * Accepts an optional transaction client so callers can compose this atomically.
   */
  public static async ensureWallet(playerId: string, txClient?: Prisma.TransactionClient) {
    const db = txClient ?? prisma;
    return await db.wallet.upsert({
      where: { playerId },
      update: {},
      create: {
        playerId,
        balance: DEFAULT_STARTER_BALANCE,
        currency: 'NGN'
      }
    });
  }

  /**
   * Lock a wallet row for the duration of a transaction so concurrent debits/credits serialize.
   */
  public static async lockWallet(tx: Prisma.TransactionClient, walletId: string) {
    const rows = await tx.$queryRaw<Array<{ id: string; balance: number; currency: string }>>`
      SELECT id, balance, currency
      FROM wallets
      WHERE id = ${walletId}::uuid
      FOR UPDATE
    `;
    const wallet = rows[0];
    if (!wallet) {
      throw new Error(`Wallet not found: ${walletId}`);
    }
    return wallet;
  }

  /**
   * Execute an atomic, idempotent wallet balance mutation + append-only Transaction ledger entry.
   * Accepts an optional Prisma transaction client `txClient` so other services can compose atomically.
   */
  public static async executeTransaction(
    params: WalletTransactionParams,
    txClient?: Prisma.TransactionClient
  ) {
    if (!Number.isInteger(params.amount)) {
      throw new Error('Transaction amount must be a positive whole Naira integer.');
    }

    const run = async (tx: Prisma.TransactionClient) => {
      const wallet = await EconomyService.lockWallet(tx, params.walletId);
      const existingTx = await tx.transaction.findUnique({
        where: { idempotencyKey: params.idempotencyKey }
      });
      if (existingTx) {
        return {
          success: true,
          transaction: existingTx,
          newBalance: existingTx.balanceAfter,
          idempotencyHit: true
        };
      }

      const magnitude = Math.round(Math.abs(params.amount));
      if (!Number.isInteger(params.amount) || magnitude <= 0) {
        throw new Error('Transaction amount must be a positive whole Naira integer.');
      }

      if (params.direction === TransactionDirection.DEBIT && wallet.balance < magnitude) {
        throw new Error(
          `Insufficient funds: current balance ₦${wallet.balance.toLocaleString()}, required ₦${magnitude.toLocaleString()}.`
        );
      }

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance:
            params.direction === TransactionDirection.CREDIT
              ? { increment: magnitude }
              : { decrement: magnitude }
        }
      });

      const ledgerEntry = await tx.transaction.create({
        data: {
          walletId: wallet.id,
          idempotencyKey: params.idempotencyKey,
          type: params.type,
          direction: params.direction,
          amount: magnitude,
          balanceAfter: updatedWallet.balance,
          description: params.description,
          referenceType: params.referenceType ?? null,
          referenceId: params.referenceId ?? null
        }
      });

      return {
        success: true,
        transaction: ledgerEntry,
        newBalance: updatedWallet.balance,
        idempotencyHit: false
      };
    };

    if (txClient) {
      return await run(txClient);
    }
    return await prisma.$transaction(run);
  }

  /**
   * Fetch wallet balance, derived Net Worth, recent ledger entries, and owned inventory.
   */
  public static async getWalletSummary(playerId: string) {
    const wallet = await EconomyService.ensureWallet(playerId);

    const [transactions, inventoryItems] = await Promise.all([
      prisma.transaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        take: 50
      }),
      prisma.inventoryItem.findMany({
        where: { walletId: wallet.id, status: InventoryStatus.OWNED },
        include: { item: true },
        orderBy: { acquiredAt: 'desc' }
      })
    ]);

    const assetResaleTotal = inventoryItems.reduce(
      (sum, entry) => sum + entry.resaleValueSnapshot,
      0
    );

    const equipped: Record<string, string> = {};
    for (const entry of inventoryItems) {
      if (entry.isEquipped && entry.item.modelAssetKey) {
        equipped[entry.item.modelAssetKey] = entry.item.slug;
      }
    }

    return {
      wallet: {
        id: wallet.id,
        balance: wallet.balance,
        currency: wallet.currency,
        netWorth: wallet.balance + assetResaleTotal,
        assetValue: assetResaleTotal
      },
      transactions,
      inventoryItems,
      ownedSlugs: inventoryItems.map((entry) => entry.item.slug),
      equipped
    };
  }

  /**
   * List available Marketplace items with player ownership & level-unlock state.
   */
  public static async listMarketplace(playerId: string) {
    const [wallet, employee, items] = await Promise.all([
      EconomyService.ensureWallet(playerId),
      prisma.employee.findFirst({
        where: { playerId, isCurrent: true },
        include: { jobRole: true }
      }),
      prisma.marketplaceItem.findMany({
        where: { isAvailable: true },
        orderBy: [{ price: 'asc' }, { name: 'asc' }]
      })
    ]);

    const ownedItems = await prisma.inventoryItem.findMany({
      where: { walletId: wallet.id, status: InventoryStatus.OWNED },
      select: { itemId: true }
    });
    const ownedIds = new Set(ownedItems.map((i) => i.itemId));

    const playerLevel = employee?.jobRole.level ?? 1;
    const playerSalary = employee?.currentSalary ?? 0;

    return items.map((item) => {
      const req = (item.unlockRequirements as { minLevel?: number; minSalary?: number } | null) ?? {};
      const minLevel = typeof req.minLevel === 'number' ? req.minLevel : 1;
      const minSalary = typeof req.minSalary === 'number' ? req.minSalary : 0;
      const isUnlocked = playerLevel >= minLevel && playerSalary >= minSalary;

      return {
        ...item,
        owned: ownedIds.has(item.id),
        isUnlocked,
        canAfford: wallet.balance >= item.price,
        estimatedResaleValue: computeResaleValueSnapshot(item)
      };
    });
  }

  /**
   * Purchase a Marketplace item atomically (by UUID or catalog slug) with level/funds/uniqueness validation.
   */
  public static async purchaseMarketplaceItem(
    playerId: string,
    identifier: { itemId?: string; slug?: string; idempotencyKey: string }
  ) {
    const wallet = await EconomyService.ensureWallet(playerId);
    const txKey = `purchase:${wallet.id}:${identifier.idempotencyKey}`;
    if (txKey.length > 128) {
      throw new Error('Invalid purchase idempotency key.');
    }

    return await prisma.$transaction(async (tx) => {
      await EconomyService.lockWallet(tx, wallet.id);

      const existingTxn = await tx.transaction.findUnique({ where: { idempotencyKey: txKey } });
      if (existingTxn) {
        const existingInventory = await tx.inventoryItem.findUnique({
          where: { purchaseIdempotencyKey: txKey },
          include: { item: true }
        });
        if (!existingInventory) {
          throw new Error('Purchase is already being processed. Please retry.');
        }
        return {
          success: true,
          newBalance: existingTxn.balanceAfter,
          inventoryItem: existingInventory,
          transaction: existingTxn,
          idempotencyHit: true
        };
      }

      const [item, employee] = await Promise.all([
        identifier.itemId
          ? tx.marketplaceItem.findUnique({ where: { id: identifier.itemId } })
          : tx.marketplaceItem.findUnique({ where: { slug: identifier.slug || '' } }),
        tx.employee.findFirst({
          where: { playerId, isCurrent: true },
          include: { jobRole: true }
        })
      ]);

      if (!item || !item.isAvailable) {
        throw new Error('Marketplace item not found or unavailable.');
      }

      const req = (item.unlockRequirements as { minLevel?: number; minSalary?: number } | null) ?? {};
      if (typeof req.minLevel === 'number' && (employee?.jobRole.level ?? 1) < req.minLevel) {
        throw new Error(`Requires career level ${req.minLevel} to unlock "${item.name}".`);
      }
      if (typeof req.minSalary === 'number' && (employee?.currentSalary ?? 0) < req.minSalary) {
        throw new Error(`Requires salary of ₦${req.minSalary.toLocaleString()} to unlock "${item.name}".`);
      }

      if (item.isUniqueOwnership) {
        const existing = await tx.inventoryItem.findFirst({
          where: { walletId: wallet.id, itemId: item.id, status: InventoryStatus.OWNED }
        });
        if (existing) {
          throw new Error(`You already own "${item.name}".`);
        }
      }

      const debitResult = await EconomyService.executeTransaction(
        {
          walletId: wallet.id,
          amount: item.price,
          type: TransactionType.MARKETPLACE_PURCHASE,
          direction: TransactionDirection.DEBIT,
          description: `Purchased ${item.name}`,
          idempotencyKey: txKey,
          referenceType: 'MARKETPLACE_ITEM',
          referenceId: item.id
        },
        tx
      );

      const resaleSnapshot = computeResaleValueSnapshot(item);
      const inventoryRecord = await tx.inventoryItem.create({
        data: {
          walletId: wallet.id,
          purchaseIdempotencyKey: txKey,
          itemId: item.id,
          purchasePriceSnapshot: item.price,
          resaleValueSnapshot: resaleSnapshot,
          status: InventoryStatus.OWNED
        },
        include: { item: true }
      });

      return {
        success: true,
        newBalance: debitResult.newBalance,
        inventoryItem: inventoryRecord,
        transaction: debitResult.transaction,
        idempotencyHit: false
      };
    });
  }

  /**
   * Toggle equip state on an owned inventory item (by slug) and enforce one equipped item per slot.
   */
  public static async toggleEquipInventoryItem(playerId: string, slug: string) {
    const wallet = await EconomyService.ensureWallet(playerId);

    return await prisma.$transaction(async (tx) => {
      const owned = await tx.inventoryItem.findFirst({
        where: {
          walletId: wallet.id,
          status: InventoryStatus.OWNED,
          item: { slug }
        },
        include: { item: true }
      });

      if (!owned) {
        throw new Error('You do not own this item.');
      }

      const slot = owned.item.modelAssetKey;
      const nextEquipped = !owned.isEquipped;

      if (nextEquipped && slot) {
        await tx.inventoryItem.updateMany({
          where: {
            walletId: wallet.id,
            status: InventoryStatus.OWNED,
            id: { not: owned.id },
            item: { modelAssetKey: slot }
          },
          data: { isEquipped: false }
        });
      }

      await tx.inventoryItem.update({
        where: { id: owned.id },
        data: { isEquipped: nextEquipped }
      });

      const allOwned = await tx.inventoryItem.findMany({
        where: { walletId: wallet.id, status: InventoryStatus.OWNED, isEquipped: true },
        include: { item: true }
      });

      const equipped: Record<string, string> = {};
      for (const entry of allOwned) {
        if (entry.item.modelAssetKey) {
          equipped[entry.item.modelAssetKey] = entry.item.slug;
        }
      }

      return {
        success: true,
        isEquipped: nextEquipped,
        slug: owned.item.slug,
        slot,
        equipped
      };
    });
  }

  /**
   * Idempotent monthly salary disbursement for a given game month.
   */
  public static async disburseSalary(employeeId: string, gameMonth: number) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        jobRole: { include: { salaryBand: true } }
      }
    });

    if (!employee) {
      throw new Error(`Employee not found: ${employeeId}`);
    }

    const wallet = await EconomyService.ensureWallet(employee.playerId);
    const salaryAmount = employee.currentSalary || employee.jobRole.salaryBand.minSalary;

    return await EconomyService.executeTransaction({
      walletId: wallet.id,
      amount: salaryAmount,
      type: TransactionType.SALARY,
      direction: TransactionDirection.CREDIT,
      description: `Monthly Salary — ${employee.jobRole.title} (Month ${gameMonth})`,
      idempotencyKey: `salary:${employee.id}:month:${gameMonth}`,
      referenceType: 'PAYROLL_CYCLE',
      referenceId: employee.id
    });
  }
}

