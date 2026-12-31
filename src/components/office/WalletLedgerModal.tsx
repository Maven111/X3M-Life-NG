'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet, X } from 'lucide-react';
import { Badge } from '@/components/ui';

export interface WalletTransactionDTO {
  id: string;
  type: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

interface WalletLedgerModalProps {
  balance: number;
  assetValue: number;
  netWorth: number;
  transactions: WalletTransactionDTO[];
  loading?: boolean;
  onClose: () => void;
}

const TX_TYPE_LABELS: Record<string, string> = {
  SALARY: 'Salary',
  BRIEF_REWARD: 'Brief Reward',
  BONUS: 'Bonus',
  EVENT_REWARD: 'Office Bonus',
  MARKETPLACE_PURCHASE: 'Marketplace',
  ASSET_RESALE: 'Asset Sale',
  ADJUSTMENT: 'Deduction'
};

export function WalletLedgerModal({
  balance,
  assetValue,
  netWorth,
  transactions,
  loading = false,
  onClose
}: WalletLedgerModalProps) {
  const [filter, setFilter] = useState<'all' | 'CREDIT' | 'DEBIT'>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? transactions : transactions.filter((t) => t.direction === filter)),
    [filter, transactions]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Wallet and Transaction Ledger"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl bg-[#0F131C]/96 border border-white/15 shadow-elevation-5 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/15 via-transparent to-amber-500/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-extrabold tracking-tight truncate">
                Wallet &amp; Ledger
              </h2>
              <p className="text-[11px] font-body text-white/60 truncate">
                Append-only NGN account history
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wallet Ledger"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-2 p-4 border-b border-white/10 bg-white/[0.02]">
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-center">
            <div className="text-[10px] uppercase tracking-wider text-white/50 font-display font-bold">
              Available
            </div>
            <div className="mt-0.5 text-xs sm:text-sm font-display font-extrabold text-emerald-400">
              ₦{balance.toLocaleString()}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-center">
            <div className="text-[10px] uppercase tracking-wider text-white/50 font-display font-bold">
              Assets
            </div>
            <div className="mt-0.5 text-xs sm:text-sm font-display font-extrabold text-amber-300">
              ₦{assetValue.toLocaleString()}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-center">
            <div className="text-[10px] uppercase tracking-wider text-white/50 font-display font-bold">
              Net Worth
            </div>
            <div className="mt-0.5 text-xs sm:text-sm font-display font-extrabold text-white">
              ₦{netWorth.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-2">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'CREDIT', label: 'Income' },
              { key: 'DEBIT', label: 'Expenses' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-display font-bold transition-colors cursor-pointer ${
                filter === tab.key
                  ? 'bg-brand-red text-white'
                  : 'bg-white/[0.06] text-white/65 hover:bg-white/[0.12] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Transactions List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
          {loading ? (
            <div className="py-10 text-center text-xs font-body text-white/60">
              Loading transaction ledger...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-xs font-body text-white/55">
              No transactions recorded in this view yet.
            </div>
          ) : (
            filtered.map((tx) => {
              const isCredit = tx.direction === 'CREDIT';
              return (
                <div
                  key={tx.id}
                  className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        isCredit
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                          : 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-display font-bold text-white truncate">
                        {tx.description}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-body text-white/55">
                        <Badge variant={isCredit ? 'success' : 'default'} size="sm">
                          {TX_TYPE_LABELS[tx.type] || tx.type}
                        </Badge>
                        <span>
                          {new Date(tx.createdAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-display font-extrabold ${
                        isCredit ? 'text-emerald-400' : 'text-rose-300'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₦{tx.amount.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-body text-white/45">
                      Bal: ₦{tx.balanceAfter.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
