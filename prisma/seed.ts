/**
 * X3M Ideas: Agency Life Simulation — Phase 1 Foundational Seed Script
 *
 * Seeds:
 *   - 6 Organisation Units (BU1, BU2, BU3, BU4, Finance, HR)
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

import {
  PrismaClient,
  OrganisationUnitType,
  BriefCategory,
  BriefFormat,
  BriefStatus,
  EvaluationMethod,
  MarketplaceCategory,
  Prisma
} from '@prisma/client';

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
    code: 'BU4',
    name: 'Business Unit 4',
    unitType: OrganisationUnitType.BUSINESS_UNIT,
    description: 'Cross-functional client business unit driving experiential activations, sponsorships, and emerging growth brands.'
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
  1: { minBriefsCompleted: 3, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 7 },
  2: { minBriefsCompleted: 5, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 12 },
  3: { minBriefsCompleted: 8, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 18 },
  4: { minBriefsCompleted: 11, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 25 },
  5: { minBriefsCompleted: 14, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 35 },
  6: { minBriefsCompleted: 18, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 45 },
  7: { minBriefsCompleted: 22, minAvgScore: 90, minPerformanceScore: 90, minTenureGameDays: 60 },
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

  // ============================================================================
  // Phase 2 MVP Seed: Game Settings, Briefs + Questions, and Marketplace Items
  // ============================================================================

  const GAME_SETTINGS: Array<{ key: string; value: Prisma.InputJsonValue; description: string }> = [
    {
      key: 'clock.work_hours',
      value: { startHour: 9, endHour: 18, accelerationMultiplier: 2.0 },
      description: 'Agency work hours (09:00-18:00) and 2x simulation time multiplier.'
    },
    {
      key: 'payroll.cycle_days',
      value: { paydayDayOfMonth: 25, daysPerMonth: 30 },
      description: 'Monthly salary payday (25th of each 30-day game month).'
    },
    {
      key: 'hr.warning_thresholds',
      value: { informalWarningBelowScore: 55, formalWarningAfterWarnings: 2, terminationAfterWarnings: 3 },
      description: 'Configurable HR performance & warning escalation thresholds.'
    },
    {
      key: 'absence.grace_hours',
      value: { graceGameHours: 6 },
      description: 'Grace window in game hours before missed deadline penalties trigger.'
    }
  ];

  for (const setting of GAME_SETTINGS) {
    await prisma.gameSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description },
      create: setting
    });
  }
  console.log(`[Seed] Upserted ${GAME_SETTINGS.length} game settings.`);

  interface SeedQuestion {
    orderIndex: number;
    prompt: string;
    options: Array<{ key: string; label: string }>;
    correctOptionKey: string;
    explanation: string;
    points: number;
  }

  interface SeedBrief {
    slug: string;
    category: BriefCategory;
    trackCode: string | null;
    minLevel: number;
    title: string;
    introduction: string;
    instructions: string;
    format: BriefFormat;
    evaluationMethod: EvaluationMethod;
    difficulty: number;
    baseReward: number;
    xpReward: number;
    deadlineGameHours: number;
    rubricSnapshot?: Prisma.InputJsonValue;
    referenceSnapshot?: string;
    questions?: SeedQuestion[];
  }

  const PHASE2_BRIEFS: SeedBrief[] = [
    {
      slug: 'lagos-pitch-etiquette',
      category: BriefCategory.GENERAL,
      trackCode: null,
      minLevel: 1,
      title: 'Lagos Pitch Room Readiness',
      introduction:
        'A prospective fintech client is visiting the X3M Ideas Lagos office at 10:00 AM. Every Ignite associate needs to know how our business units collaborate before stepping into a pitch.',
      instructions: 'Answer all 4 agency-readiness questions accurately before the clock runs out.',
      format: BriefFormat.MULTIPLE_CHOICE,
      evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
      difficulty: 1,
      baseReward: 15000,
      xpReward: 20,
      deadlineGameHours: 12,
      questions: [
        {
          orderIndex: 1,
          prompt: 'When a client requests an unexpected scope addition 24 hours before pitch day, who should align the timeline and commercial impact first?',
          options: [
            { key: 'A', label: 'Brand Management (Accounts) coordinating with the BU team' },
            { key: 'B', label: 'Send an unapproved quote directly from Copywriting' },
            { key: 'C', label: 'Ignore the request until after the pitch' }
          ],
          correctOptionKey: 'A',
          explanation: 'Brand Management owns client communication and protects team capacity before creatives commit.',
          points: 25
        },
        {
          orderIndex: 2,
          prompt: 'What makes a creative brief truly ready for Copywriters and Art Directors to start concepting?',
          options: [
            { key: 'A', label: 'A 40-page spreadsheet with no target audience' },
            { key: 'B', label: 'A clear single-minded proposition, target audience insight, and measurable objective' },
            { key: 'C', label: 'Just the client logo and font file' }
          ],
          correctOptionKey: 'B',
          explanation: 'Great creative work starts from one sharp consumer insight and a single-minded proposition.',
          points: 25
        },
        {
          orderIndex: 3,
          prompt: 'If you spot a factual error in a campaign deck right before client presentation, what is the right X3M move?',
          options: [
            { key: 'A', label: 'Stay quiet so nobody delays the meeting' },
            { key: 'B', label: 'Flag it immediately and constructively with your BU lead so it gets fixed before the client sees it' },
            { key: 'C', label: 'Wait until the client points it out' }
          ],
          correctOptionKey: 'B',
          explanation: 'Catching issues early protects the agency reputation and builds trust across your Business Unit.',
          points: 25
        },
        {
          orderIndex: 4,
          prompt: 'True or False: Brand Management owns client communication and protects team capacity when a client requests an unexpected scope change.',
          options: [
            { key: 'True', label: 'True' },
            { key: 'False', label: 'False' }
          ],
          correctOptionKey: 'True',
          explanation: 'Brand Management coordinates client expectations and commercial impact before creatives commit.',
          points: 25
        }
      ]
    },
    {
      slug: 'x3m-culture-sprint',
      category: BriefCategory.GENERAL,
      trackCode: null,
      minLevel: 1,
      title: 'Friday Deadline Crunch',
      introduction:
        'It is 2:00 PM on Thursday in your Business Unit, and two deliverables are due before TGIT kicks off.',
      instructions: 'Answer all 4 questions: choose the smartest agency decision and judge each workplace statement.',
      format: BriefFormat.SCENARIO_DECISION,
      evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
      difficulty: 1,
      baseReward: 18000,
      xpReward: 25,
      deadlineGameHours: 10,
      questions: [
        {
          orderIndex: 1,
          prompt: 'Your teammate in Art Direction is blocked waiting on copy headlines while you still have 40% of your deck left. What do you do?',
          options: [
            { key: 'A', label: 'Share draft headlines now so they can start layout while you polish the deck' },
            { key: 'B', label: 'Wait until every single slide is 100% done before sharing anything' },
            { key: 'C', label: 'Leave it until Monday morning' }
          ],
          correctOptionKey: 'A',
          explanation: 'Parallel collaboration keeps the whole Business Unit moving on tight agency timelines.',
          points: 25
        },
        {
          orderIndex: 2,
          prompt: 'A senior director gives tough, direct feedback on your first concept. How should you respond?',
          options: [
            { key: 'A', label: 'Take notes, ask clarifying questions, and iterate fast on the insight' },
            { key: 'B', label: 'Resubmit the exact same draft without changes' },
            { key: 'C', label: 'Avoid feedback sessions on the next brief' }
          ],
          correctOptionKey: 'A',
          explanation: 'Cannes-winning work comes from fast, ego-free iteration on sharp critique.',
          points: 25
        },
        {
          orderIndex: 3,
          prompt: 'True or False: Sharing draft work early can help teammates in other business units keep moving on a tight deadline.',
          options: [
            { key: 'True', label: 'True' },
            { key: 'False', label: 'False' }
          ],
          correctOptionKey: 'True',
          explanation: 'Parallel collaboration keeps the whole Business Unit moving on tight agency timelines.',
          points: 25
        },
        {
          orderIndex: 4,
          prompt: 'True or False: The best response to tough creative feedback is to resubmit the same draft unchanged.',
          options: [
            { key: 'True', label: 'True' },
            { key: 'False', label: 'False' }
          ],
          correctOptionKey: 'False',
          explanation: 'Cannes-winning work comes from fast, ego-free iteration on sharp critique.',
          points: 25
        }
      ]
    },
    {
      slug: 'fintech-billboard-tagline',
      category: BriefCategory.ROLE_SPECIFIC,
      trackCode: 'COPYWRITING',
      minLevel: 1,
      title: 'Third Mainland Fintech Launch',
      introduction:
        'A fast-growing Nigerian mobile banking app wants a bold launch billboard on Third Mainland Bridge targeting young hustlers and freelancers.',
      instructions:
        'Write 2 punchy billboard headlines (max 8 words each) plus a 2-sentence rationale explaining why they resonate in Lagos.',
      format: BriefFormat.CREATIVE_SUBMISSION,
      evaluationMethod: EvaluationMethod.SUBJECTIVE_AI_RUBRIC,
      difficulty: 1,
      baseReward: 25000,
      xpReward: 35,
      deadlineGameHours: 16,
      rubricSnapshot: {
        criteria: [
          { name: 'Clarity & Punch', weight: 35, description: 'Short, memorable billboard-friendly wording (readable in 3 seconds).' },
          { name: 'Nigerian Cultural Resonance', weight: 35, description: 'Authentic tone without forced slang; speaks to Lagos hustle & speed.' },
          { name: 'Strategic Rationale', weight: 30, description: 'Clear link between headline and fintech user benefit.' }
        ],
        maxScore: 100
      },
      referenceSnapshot: 'Evaluate brevity (<=8 words per headline), emotional truth around instant payments/trust, and clear audience rationale.'
    },
    {
      slug: 'telecom-key-visual-concept',
      category: BriefCategory.ROLE_SPECIFIC,
      trackCode: 'ART_DIRECTION',
      minLevel: 1,
      title: 'Youth Data Campaign Key Visual',
      introduction:
        'A major Nigerian telecoms brand is launching a night-streaming & creators data bundle for Gen-Z across Lagos, Abuja, and Port Harcourt.',
      instructions:
        'Describe your Key Visual concept in 1–2 paragraphs: composition, colour palette, lighting, typography style, and central visual metaphor.',
      format: BriefFormat.CREATIVE_SUBMISSION,
      evaluationMethod: EvaluationMethod.SUBJECTIVE_AI_RUBRIC,
      difficulty: 1,
      baseReward: 25000,
      xpReward: 35,
      deadlineGameHours: 16,
      rubricSnapshot: {
        criteria: [
          { name: 'Visual Concept Strength', weight: 40, description: 'Distinctive, stop-scrolling central visual idea.' },
          { name: 'Craft & Art Direction Detail', weight: 35, description: 'Specific palette, lighting, framing, and typography choices.' },
          { name: 'Audience Fit', weight: 25, description: 'Feels fresh and authentic to Nigerian Gen-Z creators.' }
        ],
        maxScore: 100
      },
      referenceSnapshot: 'Look for cohesive art direction vocabulary (focal point, contrast, palette, type hierarchy) tailored to Nigerian youth culture.'
    },
    {
      slug: 'fmcg-consumer-insight',
      category: BriefCategory.ROLE_SPECIFIC,
      trackCode: 'BRAND_STRATEGY',
      minLevel: 1,
      title: 'Malt Beverage Repositioning Insight',
      introduction:
        'A heritage malt drink has flat awareness among 22–32 urban professionals who now associate it only with childhood.',
      instructions:
        'Propose 1 sharp consumer insight, 1 brand positioning statement, and 1 single-minded creative proposition to win back young adults.',
      format: BriefFormat.SHORT_WRITTEN,
      evaluationMethod: EvaluationMethod.SUBJECTIVE_AI_RUBRIC,
      difficulty: 1,
      baseReward: 25000,
      xpReward: 35,
      deadlineGameHours: 16,
      rubricSnapshot: {
        criteria: [
          { name: 'Human Insight Depth', weight: 40, description: 'Reveals a genuine tension or cultural truth, not just a product feature.' },
          { name: 'Positioning Clarity', weight: 30, description: 'Differentiates clearly for 22-32 urban Nigerians.' },
          { name: 'Creative Springboard', weight: 30, description: 'Gives Copy & Art teams a motivating proposition.' }
        ],
        maxScore: 100
      },
      referenceSnapshot: 'Strong answers uncover an adult occasion/tension (e.g. post-work recharge, earned celebration) and translate it into a crisp proposition.'
    },
    {
      slug: 'social-launch-funnel',
      category: BriefCategory.ROLE_SPECIFIC,
      trackCode: 'DIGITAL_STRATEGY',
      minLevel: 1,
      title: 'Creators-First Digital Launch',
      introduction:
        'An e-commerce fashion marketplace wants 50,000 app installs in Lagos within 30 days on a lean paid + creator budget.',
      instructions:
        'Outline a 3-stage digital funnel (Awareness, Consideration, Conversion), recommended channels (TikTok/IG/Search), and the key metric you will track at each stage.',
      format: BriefFormat.SHORT_WRITTEN,
      evaluationMethod: EvaluationMethod.SUBJECTIVE_AI_RUBRIC,
      difficulty: 1,
      baseReward: 25000,
      xpReward: 35,
      deadlineGameHours: 16,
      rubricSnapshot: {
        criteria: [
          { name: 'Full-Funnel Structure', weight: 35, description: 'Logical flow from reach/creators to retargeting & app install.' },
          { name: 'Channel & Format Fit', weight: 35, description: 'Smart use of Nigerian creator ecosystems, IG Reels/TikTok, and paid social.' },
          { name: 'Measurable KPIs', weight: 30, description: 'Appropriate metrics per stage (reach/views, CTR/engagement, CPI/installs).' }
        ],
        maxScore: 100
      },
      referenceSnapshot: 'Look for aligned funnel stages, realistic Nigerian social channels, and stage-appropriate KPIs like CPM, CTR, and CPI.'
    },
    {
      slug: 'client-scope-alignment',
      category: BriefCategory.ROLE_SPECIFIC,
      trackCode: 'BRAND_MANAGEMENT',
      minLevel: 1,
      title: 'Managing Pre-Pitch Scope Creep',
      introduction:
        'A key telecoms client emails at 5:30 PM asking for 3 extra video edits by tomorrow morning without adjusting the approved budget or timeline.',
      instructions:
        'Draft a polite, firm, solutions-oriented client email response and list 2 internal alignment steps you will take with your Business Unit.',
      format: BriefFormat.SHORT_WRITTEN,
      evaluationMethod: EvaluationMethod.SUBJECTIVE_AI_RUBRIC,
      difficulty: 1,
      baseReward: 25000,
      xpReward: 35,
      deadlineGameHours: 16,
      rubricSnapshot: {
        criteria: [
          { name: 'Client Diplomacy & Clarity', weight: 40, description: 'Warm, confident tone that protects the relationship while setting clear scope boundaries.' },
          { name: 'Constructive Options', weight: 35, description: 'Offers practical trade-offs (e.g., phased delivery or addendum quote).' },
          { name: 'Internal BU Coordination', weight: 25, description: 'Protects creative team capacity and flags timeline/budget properly.' }
        ],
        maxScore: 100
      },
      referenceSnapshot: 'Strong Brand Management responses acknowledge urgency, avoid saying a flat "no" or blindly saying "yes", and propose clear phased options.'
    }
  ];

  for (const b of PHASE2_BRIEFS) {
    const careerTrackId = b.trackCode ? (trackMap.get(b.trackCode) ?? null) : null;
    if (b.trackCode && !careerTrackId) {
      throw new Error(`Missing careerTrackId for brief ${b.slug} (${b.trackCode})`);
    }

    const brief = await prisma.brief.upsert({
      where: { slug: b.slug },
      update: {
        category: b.category,
        careerTrackId,
        minLevel: b.minLevel,
        status: BriefStatus.ACTIVE
      },
      create: {
        slug: b.slug,
        category: b.category,
        careerTrackId,
        minLevel: b.minLevel,
        status: BriefStatus.ACTIVE
      }
    });

    const version = await prisma.briefVersion.upsert({
      where: {
        briefId_versionNumber: {
          briefId: brief.id,
          versionNumber: 1
        }
      },
      update: {
        isCurrent: true,
        title: b.title,
        introduction: b.introduction,
        instructions: b.instructions,
        format: b.format,
        evaluationMethod: b.evaluationMethod,
        difficulty: b.difficulty,
        baseReward: b.baseReward,
        xpReward: b.xpReward,
        deadlineGameHours: b.deadlineGameHours,
        rubricSnapshot: b.rubricSnapshot ?? Prisma.JsonNull,
        referenceSnapshot: b.referenceSnapshot ?? null
      },
      create: {
        briefId: brief.id,
        versionNumber: 1,
        isCurrent: true,
        title: b.title,
        introduction: b.introduction,
        instructions: b.instructions,
        format: b.format,
        evaluationMethod: b.evaluationMethod,
        difficulty: b.difficulty,
        baseReward: b.baseReward,
        xpReward: b.xpReward,
        deadlineGameHours: b.deadlineGameHours,
        rubricSnapshot: b.rubricSnapshot ?? Prisma.JsonNull,
        referenceSnapshot: b.referenceSnapshot ?? null
      }
    });

    if (b.questions?.length) {
      for (const q of b.questions) {
        await prisma.briefQuestion.upsert({
          where: {
            briefVersionId_orderIndex: {
              briefVersionId: version.id,
              orderIndex: q.orderIndex
            }
          },
          update: {
            prompt: q.prompt,
            options: q.options as unknown as Prisma.InputJsonValue,
            correctOptionKey: q.correctOptionKey,
            explanation: q.explanation,
            points: q.points
          },
          create: {
            briefVersionId: version.id,
            orderIndex: q.orderIndex,
            prompt: q.prompt,
            options: q.options as unknown as Prisma.InputJsonValue,
            correctOptionKey: q.correctOptionKey,
            explanation: q.explanation,
            points: q.points
          }
        });
      }
    }
  }
  console.log(`[Seed] Upserted ${PHASE2_BRIEFS.length} Phase 2 briefs (versions + questions).`);

  const MARKETPLACE_ITEMS: Array<{
    slug: string;
    name: string;
    category: MarketplaceCategory;
    description: string;
    price: number;
    resaleRateBps: number;
    isResellable: boolean;
    prestigeValue: number;
    unlockRequirements?: Prisma.InputJsonValue;
    modelAssetKey?: string;
    isUniqueOwnership: boolean;
  }> = [
    {
      slug: 'x3m-varsity-jacket',
      name: 'X3M Lagos Varsity Jacket',
      category: MarketplaceCategory.CLOTHING,
      description: 'Signature crimson-and-gold studio jacket worn by agency creatives on pitch Fridays.',
      price: 35000,
      resaleRateBps: 7000,
      isResellable: true,
      prestigeValue: 15,
      modelAssetKey: 'outfit:varsity_jacket',
      isUniqueOwnership: true
    },
    {
      slug: 'vi-executive-blazer',
      name: 'Victoria Island Tailored Blazer',
      category: MarketplaceCategory.CLOTHING,
      description: 'Crisp boardroom blazer built for client presentations and senior reviews.',
      price: 85000,
      resaleRateBps: 7500,
      isResellable: true,
      prestigeValue: 30,
      unlockRequirements: { minLevel: 2 },
      modelAssetKey: 'outfit:executive_blazer',
      isUniqueOwnership: true
    },
    {
      slug: 'studio-anc-headphones',
      name: 'Noise-Cancelling Studio Headphones',
      category: MarketplaceCategory.GADGET,
      description: 'Block out open-office buzz while crafting award-worthy decks and scripts.',
      price: 120000,
      resaleRateBps: 7000,
      isResellable: true,
      prestigeValue: 25,
      isUniqueOwnership: true
    },
    {
      slug: 'pro-creative-tablet',
      name: 'Pro Creative Pen Tablet',
      category: MarketplaceCategory.GADGET,
      description: 'Ultra-responsive digital canvas for storyboards, key visuals, and rapid concepting.',
      price: 450000,
      resaleRateBps: 7500,
      isResellable: true,
      prestigeValue: 65,
      unlockRequirements: { minLevel: 2 },
      isUniqueOwnership: true
    },
    {
      slug: 'ikoyi-coffee-pass',
      name: 'Ikoyi Espresso Club Pass',
      category: MarketplaceCategory.LIFESTYLE,
      description: 'Monthly specialty coffee subscription to fuel early-morning brainstorms.',
      price: 25000,
      resaleRateBps: 0,
      isResellable: false,
      prestigeValue: 12,
      isUniqueOwnership: false
    },
    {
      slug: 'lekki-weekend-pass',
      name: 'Lekki Waterfront Lounge Pass',
      category: MarketplaceCategory.LIFESTYLE,
      description: 'Unwind after a winning pitch week with Lagos sunset views and networking.',
      price: 95000,
      resaleRateBps: 0,
      isResellable: false,
      prestigeValue: 35,
      isUniqueOwnership: false
    },
    {
      slug: 'yaba-creative-loft',
      name: 'Yaba Creative Studio Loft',
      category: MarketplaceCategory.ACCOMMODATION,
      description: 'Bright modern apartment minutes from Lagos tech and creative hubs.',
      price: 1200000,
      resaleRateBps: 8500,
      isResellable: true,
      prestigeValue: 150,
      unlockRequirements: { minLevel: 3 },
      isUniqueOwnership: true
    },
    {
      slug: 'compact-city-sedan',
      name: 'Compact Lagos City Sedan',
      category: MarketplaceCategory.VEHICLE,
      description: 'Air-conditioned daily driver for stress-free commutes between Ikeja and VI.',
      price: 3500000,
      resaleRateBps: 8000,
      isResellable: true,
      prestigeValue: 300,
      unlockRequirements: { minLevel: 4 },
      isUniqueOwnership: true
    }
  ];

  for (const item of MARKETPLACE_ITEMS) {
    await prisma.marketplaceItem.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        resaleRateBps: item.resaleRateBps,
        isResellable: item.isResellable,
        prestigeValue: item.prestigeValue,
        unlockRequirements: item.unlockRequirements ?? Prisma.JsonNull,
        modelAssetKey: item.modelAssetKey ?? null,
        isUniqueOwnership: item.isUniqueOwnership,
        isAvailable: true
      },
      create: {
        slug: item.slug,
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        resaleRateBps: item.resaleRateBps,
        isResellable: item.isResellable,
        prestigeValue: item.prestigeValue,
        unlockRequirements: item.unlockRequirements ?? Prisma.JsonNull,
        modelAssetKey: item.modelAssetKey ?? null,
        isUniqueOwnership: item.isUniqueOwnership,
        isAvailable: true
      }
    });
  }
  console.log(`[Seed] Upserted ${MARKETPLACE_ITEMS.length} marketplace items.`);
  console.log('[Seed] Phase 2 MVP seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('[Seed] Failed:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
