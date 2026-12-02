/**
 * X3M Ideas: Agency Life Simulation — Phase 1 Foundational Seed Script
 *
 * Seeds:
 *   - 5 Organisation Units (BU1, BU2, BU3, Finance, HR)
 *   - 5 Career Tracks (Copywriting, Art Direction, Brand Strategy, Digital Strategy, Brand Management)
 *   - 8 Fictional Game Salary Bands (Whole Naira INTEGER, starting at ₦150,000 for Ignite grade;
 *     explicitly fictional game values — NOT actual X3M Ideas employee salaries)
 *   - 40 Track-Specific Job Roles across 8 official career grade levels:
 *     Ignite -> Graduate Trainee -> Assistant Manager -> Deputy Manager ->
 *     Senior Manager -> Group Head -> Deputy Director -> Director
 *
 * Idempotent: Safe to run multiple times using Prisma upserts on unique keys.
 * Run with: node --env-file=.env.local prisma/seed.ts
 */

import { PrismaClient, OrganisationUnitType } from '@prisma/client';

const prisma = new PrismaClient();

const ORGANISATION_UNITS = [
  {
    code: 'BU1',
    name: 'Business Unit 1',
    unitType: OrganisationUnitType.BUSINESS_UNIT,
    description: 'Cross-functional client business unit handling flagship consumer and lifestyle accounts.'
  },
  {
    code: 'BU2',
    name: 'Business Unit 2',
    unitType: OrganisationUnitType.BUSINESS_UNIT,
    description: 'Cross-functional client business unit specialising in telecoms, fintech, and high-growth brands.'
  },
  {
    code: 'BU3',
    name: 'Business Unit 3',
    unitType: OrganisationUnitType.BUSINESS_UNIT,
    description: 'Cross-functional client business unit driving integrated regional and digital-first campaigns.'
  },
  {
    code: 'FINANCE',
    name: 'Finance',
    unitType: OrganisationUnitType.FUNCTIONAL_DEPARTMENT,
    description: 'Agency functional department overseeing virtual payroll, bonuses, budgets, and financial governance.'
  },
  {
    code: 'HR',
    name: 'Human Resources',
    unitType: OrganisationUnitType.FUNCTIONAL_DEPARTMENT,
    description: 'Agency functional department managing recruitment, onboarding, performance reviews, warnings, and promotions.'
  }
];

const CAREER_TRACKS = [
  {
    code: 'COPYWRITING',
    name: 'Copywriting',
    description: 'Craft memorable headlines, campaign concepts, scripts, and brand tone of voice.'
  },
  {
    code: 'ART_DIRECTION',
    name: 'Art Direction',
    description: 'Shape visual direction, creative design systems, storyboards, and campaign aesthetics.'
  },
  {
    code: 'BRAND_STRATEGY',
    name: 'Brand Strategy',
    description: 'Uncover consumer insights, define brand positioning, and guide strategic campaign direction.'
  },
  {
    code: 'DIGITAL_STRATEGY',
    name: 'Digital Strategy',
    description: 'Architect audience targeting, digital channel ecosystems, social campaigns, and performance metrics.'
  },
  {
    code: 'BRAND_MANAGEMENT',
    name: 'Brand Management',
    description: 'Lead client relationships, coordinate cross-functional briefs, timelines, and campaign delivery.'
  }
];

// Official 8-grade progression & fictional game salary bands (Whole Naira INTEGER).
// Ignite starting salary = ₦150,000, scaling smoothly across all 8 career grade levels.
// Explicitly fictional game values — NOT actual X3M Ideas employee salaries.
const FICTIONAL_GAME_SALARY_BANDS = [
  {
    code: 'GAME_BAND_L1',
    label: 'Ignite',
    minSalary: 150000,
    maxSalary: 230000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L2',
    label: 'Graduate Trainee',
    minSalary: 250000,
    maxSalary: 380000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L3',
    label: 'Assistant Manager',
    minSalary: 400000,
    maxSalary: 580000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L4',
    label: 'Deputy Manager',
    minSalary: 600000,
    maxSalary: 850000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L5',
    label: 'Senior Manager',
    minSalary: 900000,
    maxSalary: 1250000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L6',
    label: 'Group Head',
    minSalary: 1300000,
    maxSalary: 1750000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L7',
    label: 'Deputy Director',
    minSalary: 1800000,
    maxSalary: 2400000,
    currency: 'NGN'
  },
  {
    code: 'GAME_BAND_L8',
    label: 'Director',
    minSalary: 2500000,
    maxSalary: 3500000,
    currency: 'NGN'
  }
];

const GRADE_LABEL_BY_LEVEL: Record<number, string> = {
  1: 'Ignite',
  2: 'Graduate Trainee',
  3: 'Assistant Manager',
  4: 'Deputy Manager',
  5: 'Senior Manager',
  6: 'Group Head',
  7: 'Deputy Director',
  8: 'Director'
};

const PROMOTION_CRITERIA_BY_LEVEL: Record<number, Record<string, number> | null> = {
  1: { minBriefsCompleted: 3, minAvgScore: 70, minPerformanceScore: 70, minTenureGameDays: 7 },
  2: { minBriefsCompleted: 5, minAvgScore: 72, minPerformanceScore: 72, minTenureGameDays: 12 },
  3: { minBriefsCompleted: 8, minAvgScore: 75, minPerformanceScore: 75, minTenureGameDays: 18 },
  4: { minBriefsCompleted: 11, minAvgScore: 78, minPerformanceScore: 78, minTenureGameDays: 25 },
  5: { minBriefsCompleted: 14, minAvgScore: 82, minPerformanceScore: 82, minTenureGameDays: 35 },
  6: { minBriefsCompleted: 18, minAvgScore: 85, minPerformanceScore: 85, minTenureGameDays: 45 },
  7: { minBriefsCompleted: 22, minAvgScore: 88, minPerformanceScore: 88, minTenureGameDays: 60 },
  8: null
};

// Track-specific designations across all 8 career grade levels.
// Level 7 = Deputy Director (Deputy Creative Director / Deputy Strategy Director / Deputy Account Director)
// Level 8 = Director (Creative Director / Strategy Director / Account Director)
const PROVISIONAL_JOB_ROLES: Record<
  string,
  Array<{ level: number; title: string; description: string; bandCode: string }>
> = {
  COPYWRITING: [
    { level: 1, title: 'Copywriter', description: 'Ignite-grade writer supporting social copy, taglines, and creative brainstorms.', bandCode: 'GAME_BAND_L1' },
    { level: 2, title: 'Graduate Trainee Copywriter', description: 'Crafts campaign scripts, digital copy, and brand messaging under creative guidance.', bandCode: 'GAME_BAND_L2' },
    { level: 3, title: 'Assistant Copy Manager', description: 'Leads day-to-day verbal deliverables and supports integrated campaign storytelling.', bandCode: 'GAME_BAND_L3' },
    { level: 4, title: 'Deputy Copy Manager', description: 'Owns big-idea narrative direction and reviews copy quality across client briefs.', bandCode: 'GAME_BAND_L4' },
    { level: 5, title: 'Senior Copy Manager', description: 'Shapes multi-channel campaign voice and mentors junior copywriters across business units.', bandCode: 'GAME_BAND_L5' },
    { level: 6, title: 'Group Head (Copy)', description: 'Directs copywriting teams across flagship accounts and drives pitch-winning concepts.', bandCode: 'GAME_BAND_L6' },
    { level: 7, title: 'Deputy Creative Director (Copy)', description: 'Leads verbal craft across multiple client accounts and co-leads major agency pitches.', bandCode: 'GAME_BAND_L7' },
    { level: 8, title: 'Creative Director (Copy)', description: 'Executive creative leader setting the copy and conceptual standard across X3M Ideas.', bandCode: 'GAME_BAND_L8' }
  ],
  ART_DIRECTION: [
    { level: 1, title: 'Art Director', description: 'Ignite-grade visual creative assisting with moodboards, layouts, and campaign visuals.', bandCode: 'GAME_BAND_L1' },
    { level: 2, title: 'Graduate Trainee Art Director', description: 'Designs key visuals, digital assets, and storyboards for integrated brand campaigns.', bandCode: 'GAME_BAND_L2' },
    { level: 3, title: 'Assistant Art Manager', description: 'Executes visual systems, campaign art direction, and production-ready design assets.', bandCode: 'GAME_BAND_L3' },
    { level: 4, title: 'Deputy Art Manager', description: 'Directs visual storytelling, shoots, and cohesive brand aesthetics across client briefs.', bandCode: 'GAME_BAND_L4' },
    { level: 5, title: 'Senior Art Manager', description: 'Leads high-craft visual systems and mentors art directors across integrated campaigns.', bandCode: 'GAME_BAND_L5' },
    { level: 6, title: 'Group Head (Art)', description: 'Heads visual direction across flagship business unit portfolios and award submissions.', bandCode: 'GAME_BAND_L6' },
    { level: 7, title: 'Deputy Creative Director (Art)', description: 'Oversees visual craft across business units and co-leads major creative pitches.', bandCode: 'GAME_BAND_L7' },
    { level: 8, title: 'Creative Director (Art)', description: 'Executive visual leader defining the agency aesthetic and award-winning campaign craft.', bandCode: 'GAME_BAND_L8' }
  ],
  BRAND_STRATEGY: [
    { level: 1, title: 'Brand Strategist', description: 'Ignite-grade strategist researching market trends, cultural insights, and audience behaviour.', bandCode: 'GAME_BAND_L1' },
    { level: 2, title: 'Graduate Trainee Brand Strategist', description: 'Translates consumer research into clear creative briefs and positioning frameworks.', bandCode: 'GAME_BAND_L2' },
    { level: 3, title: 'Assistant Brand Strategy Manager', description: 'Builds audience insights, competitive audits, and campaign strategy decks.', bandCode: 'GAME_BAND_L3' },
    { level: 4, title: 'Deputy Brand Strategy Manager', description: 'Leads brand architecture, strategic workshops, and campaign insight validation.', bandCode: 'GAME_BAND_L4' },
    { level: 5, title: 'Senior Brand Strategy Manager', description: 'Directs multi-market brand strategy and advises client leadership on growth positioning.', bandCode: 'GAME_BAND_L5' },
    { level: 6, title: 'Group Head (Brand Strategy)', description: 'Steers strategic planning across key client portfolios and agency new-business pitches.', bandCode: 'GAME_BAND_L6' },
    { level: 7, title: 'Deputy Strategy Director (Brand)', description: 'Co-leads agency-wide strategic thinking and elevates insight-led creative work.', bandCode: 'GAME_BAND_L7' },
    { level: 8, title: 'Strategy Director (Brand)', description: 'Executive strategy leader shaping brand transformation and agency thought leadership.', bandCode: 'GAME_BAND_L8' }
  ],
  DIGITAL_STRATEGY: [
    { level: 1, title: 'Digital Strategist', description: 'Ignite-grade digital strategist monitoring channel trends, audience behaviour, and campaign performance.', bandCode: 'GAME_BAND_L1' },
    { level: 2, title: 'Graduate Trainee Digital Strategist', description: 'Plans social, content, and paid digital journeys aligned with campaign objectives.', bandCode: 'GAME_BAND_L2' },
    { level: 3, title: 'Assistant Digital Strategy Manager', description: 'Architects digital channel plans, social rollouts, and conversion tracking frameworks.', bandCode: 'GAME_BAND_L3' },
    { level: 4, title: 'Deputy Digital Strategy Manager', description: 'Owns full-funnel digital ecosystems, audience segmentation, and attribution reporting.', bandCode: 'GAME_BAND_L4' },
    { level: 5, title: 'Senior Digital Strategy Manager', description: 'Leads digital innovation, platform partnerships, and cross-unit digital growth.', bandCode: 'GAME_BAND_L5' },
    { level: 6, title: 'Group Head (Digital Strategy)', description: 'Directs digital strategy teams across flagship accounts and integrated digital pitches.', bandCode: 'GAME_BAND_L6' },
    { level: 7, title: 'Deputy Strategy Director (Digital)', description: 'Co-leads agency digital transformation, emerging-tech strategy, and performance excellence.', bandCode: 'GAME_BAND_L7' },
    { level: 8, title: 'Strategy Director (Digital)', description: 'Executive digital strategy leader steering X3M Ideas digital vision and innovation.', bandCode: 'GAME_BAND_L8' }
  ],
  BRAND_MANAGEMENT: [
    { level: 1, title: 'Brand Executive', description: 'Ignite-grade client partner coordinating meeting notes, timelines, and brief tracking.', bandCode: 'GAME_BAND_L1' },
    { level: 2, title: 'Graduate Trainee Brand Manager', description: 'Supports day-to-day client communications and smooth brief handoffs across teams.', bandCode: 'GAME_BAND_L2' },
    { level: 3, title: 'Assistant Brand Manager', description: 'Coordinates integrated campaign timelines, budgets, and client feedback cycles.', bandCode: 'GAME_BAND_L3' },
    { level: 4, title: 'Deputy Brand Manager', description: 'Leads account delivery, client presentations, and cross-functional campaign execution.', bandCode: 'GAME_BAND_L4' },
    { level: 5, title: 'Senior Brand Manager', description: 'Owns key client portfolios, commercial growth, and senior stakeholder relationships.', bandCode: 'GAME_BAND_L5' },
    { level: 6, title: 'Group Head (Brand Management)', description: 'Oversees business-unit account teams, revenue retention, and client expansion.', bandCode: 'GAME_BAND_L6' },
    { level: 7, title: 'Deputy Account Director', description: 'Co-leads agency client portfolios, commercial strategy, and executive pitch relationships.', bandCode: 'GAME_BAND_L7' },
    { level: 8, title: 'Account Director', description: 'Executive business-unit leader driving client growth, agency profitability, and account excellence.', bandCode: 'GAME_BAND_L8' }
  ]
};

async function main() {
  console.log('[Seed] Starting Phase 1 foundational seed...');

  // 1. Seed Organisation Units
  for (const unit of ORGANISATION_UNITS) {
    await prisma.organisationUnit.upsert({
      where: { code: unit.code },
      update: {
        name: unit.name,
        unitType: unit.unitType,
        description: unit.description,
        isActive: true
      },
      create: unit
    });
  }
  console.log(`[Seed] Upserted ${ORGANISATION_UNITS.length} organisation units.`);

  // 2. Seed Career Tracks
  const trackMap = new Map<string, string>();
  for (const track of CAREER_TRACKS) {
    const saved = await prisma.careerTrack.upsert({
      where: { code: track.code },
      update: {
        name: track.name,
        description: track.description,
        isActive: true
      },
      create: track
    });
    trackMap.set(track.code, saved.id);
  }
  console.log(`[Seed] Upserted ${CAREER_TRACKS.length} career tracks.`);

  // 3. Seed 8 Fictional Game Salary Bands (Ignite ₦150,000 -> Director ₦3,500,000)
  const bandMap = new Map<string, string>();
  for (const band of FICTIONAL_GAME_SALARY_BANDS) {
    const saved = await prisma.salaryBand.upsert({
      where: { code: band.code },
      update: {
        label: band.label,
        minSalary: band.minSalary,
        maxSalary: band.maxSalary,
        currency: band.currency
      },
      create: band
    });
    bandMap.set(band.code, saved.id);
  }
  console.log(`[Seed] Upserted ${FICTIONAL_GAME_SALARY_BANDS.length} fictional game salary bands.`);

  // 4. Seed Track-Specific Job Roles (8 grade levels x 5 tracks = 40 roles)
  let roleCount = 0;
  for (const [trackCode, roles] of Object.entries(PROVISIONAL_JOB_ROLES)) {
    const careerTrackId = trackMap.get(trackCode);
    if (!careerTrackId) throw new Error(`Missing career track ID for ${trackCode}`);

    for (const role of roles) {
      const salaryBandId = bandMap.get(role.bandCode);
      if (!salaryBandId) throw new Error(`Missing salary band ID for ${role.bandCode}`);
      const gradeLevel = GRADE_LABEL_BY_LEVEL[role.level] ?? 'Ignite';

      await prisma.jobRole.upsert({
        where: {
          careerTrackId_level: {
            careerTrackId,
            level: role.level
          }
        },
        update: {
          gradeLevel,
          title: role.title,
          description: role.description,
          salaryBandId,
          promotionCriteria: PROMOTION_CRITERIA_BY_LEVEL[role.level] ?? undefined
        },
        create: {
          careerTrackId,
          level: role.level,
          gradeLevel,
          title: role.title,
          description: role.description,
          salaryBandId,
          promotionCriteria: PROMOTION_CRITERIA_BY_LEVEL[role.level] ?? undefined
        }
      });
      roleCount++;
    }
  }
  console.log(`[Seed] Upserted ${roleCount} job roles across 8 grade levels.`);
  console.log('[Seed] Phase 1 foundational seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('[Seed] Failed:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
