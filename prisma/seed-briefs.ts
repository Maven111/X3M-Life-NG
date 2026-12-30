import {
  BriefCategory,
  BriefFormat,
  BriefStatus,
  EvaluationMethod,
  PrismaClient
} from '@prisma/client';
import { DIGITAL_STRATEGY_QUESTION_BANK } from './digital-strategy-question-bank';
import { BRAND_STRATEGY_QUESTION_BANK } from './brand-strategy-question-bank';
import { COPYWRITING_QUESTION_BANK } from './copywriting-question-bank';

const prisma = new PrismaClient();

interface SeedQuestion {
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  explanation: string;
  points?: number;
}

interface SeedBriefSpec {
  slug: string;
  trackCode: 'DIGITAL_STRATEGY' | 'COPYWRITING' | 'BRAND_STRATEGY' | 'BRAND_MANAGEMENT' | 'ART_DIRECTION';
  level: number;
  title: string;
  introduction: string;
  scenarioPrompt: string;
  rubric: Record<string, number>;
  referenceNotes?: string;
  baseReward: number;
  xpReward: number;
  deadlineGameHours: number;
  questions: SeedQuestion[];
  format?: BriefFormat;
  evaluationMethod?: EvaluationMethod;
  allLevels?: boolean;
}

const TF_OPTIONS = [
  { key: 'True', label: 'True' },
  { key: 'False', label: 'False' }
];

const MAX_QUESTIONS_PER_BRIEF = 10;
const CORE_EXAM_BLUEPRINT = ['mcq', 'tf', 'scenario', 'mcq', 'mcq', 'tf', 'scenario', 'mcq', 'tf', 'mcq'] as const;

function isTrueFalseQuestion(question: SeedQuestion): boolean {
  return (
    question.options.length === 2 &&
    question.options.some((option) => option.key === 'True') &&
    question.options.some((option) => option.key === 'False')
  );
}

function isScenarioBasedQuestion(question: SeedQuestion): boolean {
  return (
    question.options.length > 2 &&
    question.prompt.length >= 140 &&
    /^(A|An|As|At|During|If|Imagine|In|On|Suppose|The|Two|Three|Your|You|\d)/.test(question.prompt)
  );
}

function pickEvenly<T>(items: T[], count: number, label: string): T[] {
  if (items.length < count) {
    throw new Error(`[seed-briefs] ${label} needs at least ${count} questions, found ${items.length}`);
  }

  return Array.from({ length: count }, (_, index) =>
    items[Math.round((index * (items.length - 1)) / Math.max(1, count - 1))]
  );
}

function selectCoreExamQuestions(bank: SeedQuestion[], label: string): SeedQuestion[] {
  const trueFalse = bank.filter(isTrueFalseQuestion);
  const multipleChoice = bank.filter((question) => question.options.length > 2);
  const scenarioBased = multipleChoice.filter(isScenarioBasedQuestion);
  const standardMultipleChoice = multipleChoice.filter((question) => !isScenarioBasedQuestion(question));

  const queues = {
    mcq: pickEvenly(standardMultipleChoice, 5, `${label} standard MCQ`),
    tf: pickEvenly(trueFalse, 3, `${label} True/False`),
    scenario: pickEvenly(scenarioBased, 2, `${label} scenario-based MCQ`)
  };

  return CORE_EXAM_BLUEPRINT.map((kind) => {
    const question = queues[kind].shift();
    if (!question) {
      throw new Error(`[seed-briefs] ${label} could not fill blueprint slot ${kind}`);
    }
    return question;
  });
}

function validateQuestionCount(spec: SeedBriefSpec): void {
  if (spec.questions.length > MAX_QUESTIONS_PER_BRIEF) {
    throw new Error(
      `[seed-briefs] ${spec.slug} has ${spec.questions.length} questions; maximum allowed is ${MAX_QUESTIONS_PER_BRIEF}`
    );
  }
}

const SEED_BRIEFS: SeedBriefSpec[] = [
  // ===========================================================================
  // DIGITAL STRATEGY (Levels 1–5)
  // ===========================================================================
  {
    slug: 'dig-l1-paid-media-foundations',
    trackCode: 'DIGITAL_STRATEGY',
    level: 1,
    title: 'Digital Foundations: Paid Media, SEO & Analytics',
    introduction:
      'Master core digital strategy fundamentals across Paid Media, Performance Marketing, SEO, Email, and Analytics before advising on a Nigerian beverage launch.',
    scenarioPrompt:
      'SCENARIO — Paid Media Strategy: A Nigerian beverage brand is launching a new product targeting young adults aged 18–30 with a ₦5 million budget for a 4-week campaign to generate awareness and product trial. Outline: (1) digital platforms you would prioritise and why, (2) audience targeting approach, (3) campaign structure & creative formats, and (4) KPIs to measure success.',
    rubric: {
      platformSelectionAndJustification: 25,
      audienceUnderstandingAndTargeting: 20,
      campaignStructureAndCreative: 25,
      relevantKpisAndMeasurement: 30
    },
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt:
          'A brand runs a Meta Ads campaign for website purchases. It gets high impressions and clicks but very few purchases. What should the digital strategist investigate first?',
        options: [
          { key: 'A', label: 'Increase the campaign budget immediately.' },
          { key: 'B', label: 'Review the landing page experience, conversion tracking and audience quality.' },
          { key: 'C', label: "Change the brand's social media bio." },
          { key: 'D', label: "Increase the number of posts on the brand's Instagram page." }
        ],
        correctOptionKey: 'B',
        explanation: 'High clicks with low purchases point to landing page friction, broken conversion tracking, or poor traffic quality.'
      },
      {
        prompt: 'Which metric measures the percentage of people who clicked an ad after seeing it?',
        options: [
          { key: 'A', label: 'Conversion Rate' },
          { key: 'B', label: 'Cost Per Acquisition' },
          { key: 'C', label: 'Click-Through Rate' },
          { key: 'D', label: 'Return on Ad Spend' }
        ],
        correctOptionKey: 'C',
        explanation: 'Click-Through Rate (CTR) = Clicks / Impressions.'
      },
      {
        prompt:
          'Campaign A spent ₦100,000 and generated ₦400,000 in revenue. Campaign B spent ₦100,000 and generated ₦250,000. Which recorded the higher ROAS?',
        options: [
          { key: 'A', label: 'Campaign A' },
          { key: 'B', label: 'Campaign B' },
          { key: 'C', label: 'Both campaigns recorded the same ROAS.' },
          { key: 'D', label: 'There is insufficient information to calculate ROAS.' }
        ],
        correctOptionKey: 'A',
        explanation: 'Campaign A achieved 4x ROAS vs Campaign B at 2.5x ROAS.'
      },
      {
        prompt:
          'True or False: A high number of impressions on a digital ad automatically means the campaign is generating strong business results.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Impressions only measure ad display volume, not conversions, revenue, or business impact.'
      },
      {
        prompt:
          'Fill in the gap: The metric used to measure the average amount spent to acquire one customer or conversion is known as __________.',
        options: [],
        correctOptionKey: 'CPA|Cost Per Acquisition|Cost Per Action',
        explanation: 'Cost Per Acquisition (CPA) / Cost Per Action measures spend per conversion.'
      },
      {
        prompt:
          'Fill in the gap: A tracking parameter added to a URL to identify source, medium and campaign is commonly known as a __________ parameter.',
        options: [],
        correctOptionKey: 'UTM|Urchin Tracking Module',
        explanation: 'UTM parameters tag traffic sources cleanly inside analytics tools like GA4.'
      }
    ]
  },
  {
    slug: 'dig-l1-content-influencer-performance',
    trackCode: 'DIGITAL_STRATEGY',
    level: 1,
    title: 'Influencer, Content & Funnel Metrics Check',
    introduction:
      'Evaluate audience relevance, SEO basics, and social metrics before diagnosing an Instagram campaign report.',
    scenarioPrompt:
      'SCENARIO — Performance Analysis: A brand runs a Meta Ads campaign for 2 weeks: Ad Spend ₦500,000 · Impressions 1,000,000 · Link Clicks 20,000 · Website Purchases 100 · Revenue ₦1,000,000. The marketing manager wants to increase the budget immediately. Analyse the figures, calculate key metrics (CTR, CVR, CPA, ROAS), identify possible issues, and recommend optimisation steps before scaling.',
    rubric: {
      dataInterpretation: 25,
      metricCalculation: 25,
      performanceIssueDiagnosis: 20,
      optimisationRecommendations: 30
    },
    referenceNotes: 'CTR = 2%, Click-to-Purchase CVR = 0.5%, CPA = ₦5,000, ROAS = 2x. Profitability depends on margins & costs; do not blindly increase budget.',
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: "A brand's website receives 10,000 visitors in a month and 500 complete a purchase. What is the conversion rate?",
        options: [
          { key: 'A', label: '2%' },
          { key: 'B', label: '5%' },
          { key: 'C', label: '10%' },
          { key: 'D', label: '20%' }
        ],
        correctOptionKey: 'B',
        explanation: '500 / 10,000 = 5% conversion rate.'
      },
      {
        prompt: 'Which consideration should carry the most weight when selecting an influencer for a new product?',
        options: [
          { key: 'A', label: 'The influencer has the highest follower count.' },
          { key: 'B', label: 'The influencer frequently posts luxury content.' },
          { key: 'C', label: "Audience and content style align with the brand's target market and campaign objectives." },
          { key: 'D', label: 'The influencer has worked with the most brands.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Audience fit and content alignment drive genuine consideration far better than raw follower count.'
      },
      {
        prompt: 'Which of the following is an example of an off-page SEO activity?',
        options: [
          { key: 'A', label: 'Improving website loading speed.' },
          { key: 'B', label: 'Adding relevant keywords to a page title.' },
          { key: 'C', label: 'Acquiring quality backlinks from relevant external websites.' },
          { key: 'D', label: 'Improving the structure of website URLs.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Backlinks from credible external sites are a core off-page SEO signal.'
      },
      {
        prompt:
          'True or False: An influencer with a smaller but highly engaged and relevant audience can deliver better results than one with a much larger audience.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Micro/nano creators often earn deeper trust and higher engagement within niche communities.'
      },
      {
        prompt:
          'Fill in the gap: The practice of dividing an email subscriber list into smaller groups based on shared characteristics or behaviours is called email __________.',
        options: [],
        correctOptionKey: 'Segmentation',
        explanation: 'Email segmentation improves message relevance, open rates, and conversions.'
      },
      {
        prompt: 'Fill in the gap: The number of unique people who have seen a piece of content is called its __________.',
        options: [],
        correctOptionKey: 'Reach',
        explanation: 'Reach counts unique accounts; impressions count total views.'
      }
    ]
  },
  {
    slug: 'dig-l2-campaign-execution-optimisation',
    trackCode: 'DIGITAL_STRATEGY',
    level: 2,
    title: 'Campaign Planning, Segmentation & Media Optimisation',
    introduction:
      'Move from platform basics into campaign planning, audience segmentation, CPC/CTR calculations, and funnel budget allocation.',
    scenarioPrompt:
      'SCENARIO — Budget Allocation Challenge: A Nigerian fashion brand has a ₦500,000 digital advertising budget for a 1-month campaign to (1) increase awareness among young adults, (2) generate online store traffic, and (3) drive purchases. Explain how you would allocate the budget across digital activities and the role each plays across the funnel.',
    rubric: {
      budgetPlanning: 25,
      funnelUnderstanding: 25,
      strategicReasoning: 25,
      commercialAwareness: 25
    },
    baseReward: 20000,
    xpReward: 55,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A digital campaign spent ₦100,000 and generated 500 website clicks. What is its Cost Per Click (CPC)?',
        options: [
          { key: 'A', label: '₦50' },
          { key: 'B', label: '₦100' },
          { key: 'C', label: '₦200' },
          { key: 'D', label: '₦500' }
        ],
        correctOptionKey: 'C',
        explanation: '₦100,000 / 500 clicks = ₦200 CPC.'
      },
      {
        prompt:
          'Campaign A gets 100,000 impressions and 500 clicks. Campaign B gets 50,000 impressions and 750 clicks. Which has the higher CTR?',
        options: [
          { key: 'A', label: 'Campaign A' },
          { key: 'B', label: 'Campaign B' },
          { key: 'C', label: 'Both have the same CTR' },
          { key: 'D', label: 'Insufficient information' }
        ],
        correctOptionKey: 'B',
        explanation: 'Campaign B CTR = 1.5% vs Campaign A CTR = 0.5%.'
      },
      {
        prompt: 'A user views a pair of shoes on an online store, leaves, and later sees an ad featuring those shoes. What is this called?',
        options: [
          { key: 'A', label: 'Influencer marketing' },
          { key: 'B', label: 'Retargeting / Remarketing' },
          { key: 'C', label: 'Organic reach' },
          { key: 'D', label: 'Search engine optimisation' }
        ],
        correctOptionKey: 'B',
        explanation: 'Retargeting re-engages warm visitors who showed purchase intent.'
      },
      {
        prompt: 'True or False: A campaign with a lower cost per click is always more successful than one with a higher cost per click.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Cheaper clicks can bring low-intent traffic that never converts; judge by CPA/ROAS and objective.'
      },
      {
        prompt: 'Fill in the gap: Dividing a larger audience into smaller groups based on shared needs or behaviours is called audience __________.',
        options: [],
        correctOptionKey: 'Segmentation',
        explanation: 'Audience segmentation enables tailored messaging and better conversion efficiency.'
      },
      {
        prompt: 'Fill in the gap: A specific, measurable result that a digital campaign is designed to achieve is called a campaign __________.',
        options: [],
        correctOptionKey: 'Objective|Goal',
        explanation: 'Every media plan and KPI framework starts from a clear campaign objective.'
      }
    ]
  },
  {
    slug: 'dig-l3-funnel-attribution-blueprint',
    trackCode: 'DIGITAL_STRATEGY',
    level: 3,
    title: 'Funnel Diagnosis, Attribution & Campaign Blueprint',
    introduction:
      'Diagnose multi-step digital funnels, apply conversion attribution, and architect a multi-city Nigerian QSR campaign.',
    scenarioPrompt:
      'SCENARIO — Performance Diagnosis Challenge: A Nigerian fintech runs a 4-week campaign: Spend ₦1,000,000 · Impressions 800,000 · Link Clicks 20,000 · Landing Page Visits 16,000 · Registration Starts 4,000 · Completed Registrations 800. Calculate: (1) CTR, (2) % of LP visitors who started registration, (3) % of starters who completed registration, (4) Cost per completed registration. Identify the biggest conversion opportunity and recommend 2 improvements.',
    rubric: {
      numericalAccuracy: 30,
      funnelAnalysis: 25,
      dataInterpretation: 20,
      practicalOptimisations: 25
    },
    referenceNotes: 'CTR = 2.5%, LP->Start = 25%, Start->Complete = 20%, Cost/Completed Reg = ₦1,250. Biggest drop is 80% abandonment during registration flow.',
    baseReward: 25000,
    xpReward: 70,
    deadlineGameHours: 16,
    questions: [
      {
        prompt:
          'A customer discovers a brand on Instagram, later searches Google, and buys after clicking an email. Which statement best describes this?',
        options: [
          { key: 'A', label: 'Instagram alone should receive credit.' },
          { key: 'B', label: 'Google alone should receive credit.' },
          { key: 'C', label: "Multiple marketing touchpoints contributed to the customer's journey." },
          { key: 'D', label: 'Email had no influence because it was last.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Multi-touch journeys combine discovery, research, and conversion channels.'
      },
      {
        prompt:
          'Campaign A spent ₦200,000 for 2,000 clicks and 100 purchases. Campaign B spent ₦200,000 for 4,000 clicks and 80 purchases. Which has the lower cost per purchase?',
        options: [
          { key: 'A', label: 'Campaign A' },
          { key: 'B', label: 'Campaign B' },
          { key: 'C', label: 'Both have the same cost per purchase' },
          { key: 'D', label: 'Insufficient information' }
        ],
        correctOptionKey: 'A',
        explanation: 'Campaign A CPA = ₦2,000 vs Campaign B CPA = ₦2,500.'
      },
      {
        prompt: 'A bank discovers via social listening that young customers struggle to save consistently. What should the digital strategist do?',
        options: [
          { key: 'A', label: 'Immediately post a promo about the savings account.' },
          { key: 'B', label: 'Investigate the underlying audience tension and use the insight to inform relevant digital communication.' },
          { key: 'C', label: "Ignore conversations outside the bank's page." },
          { key: 'D', label: 'Focus on increasing follower count.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Social listening uncovers real consumer tensions that fuel stronger strategy.'
      },
      {
        prompt: 'True or False: High ad impressions and strong website traffic automatically mean the conversion stage is healthy.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'If purchases remain low despite strong traffic, conversion barriers on the website/checkout must be fixed.'
      },
      {
        prompt: 'Fill in the gap: The percentage of advertising budget spent compared with total allocated budget is referred to as budget __________.',
        options: [],
        correctOptionKey: 'Pacing',
        explanation: 'Budget pacing prevents underspending or burning through media funds too early.'
      },
      {
        prompt: 'Fill in the gap: A campaign generates ₦2,000,000 in attributed revenue from ₦500,000 ad spend. Its ROAS is __________.',
        options: [],
        correctOptionKey: '4x|400%|4',
        explanation: '₦2,000,000 / ₦500,000 = 4x (or 400%) ROAS.'
      }
    ]
  },
  {
    slug: 'dig-l4-integrated-incrementality-crisis',
    trackCode: 'DIGITAL_STRATEGY',
    level: 4,
    title: 'Integrated Ecosystems, Incrementality & Crisis Control',
    introduction:
      'Lead integrated channel strategy, evaluate true incremental lift, and navigate attribution disagreements.',
    scenarioPrompt:
      'SCENARIO — Attribution Disagreement: Meta Ads (500 conv, ₦1,000,000), Google Search (300 conv, ₦900,000), Email Marketing (200 conv, ₦100,000). The client wants to shift most of the budget into Email because it looks cheapest. Explain last-click attribution limitations, cross-channel customer journeys, extra data needed, how to evaluate true channel contribution, and your next budget recommendation.',
    rubric: {
      attributionKnowledge: 25,
      analyticalReasoning: 25,
      crossChannelUnderstanding: 25,
      commercialJudgement: 25
    },
    baseReward: 35000,
    xpReward: 90,
    deadlineGameHours: 16,
    questions: [
      {
        prompt:
          'A retailer cannot tell if customers who clicked retargeting ads would have bought anyway. What should the strategist recommend?',
        options: [
          { key: 'A', label: 'Increase the advertising budget immediately.' },
          { key: 'B', label: 'Run a controlled experiment, such as a holdout test, comparing exposed and unexposed groups.' },
          { key: 'C', label: 'Report all purchases as direct retargeting results.' },
          { key: 'D', label: 'Measure only impressions and engagement.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Holdout experiments measure true incremental lift rather than claimed conversions.'
      },
      {
        prompt:
          'Channel A generates cheaper clicks but few purchases; Channel B generates pricier clicks but far higher purchase rate. What should guide investment?',
        options: [
          { key: 'A', label: 'The channel with the cheapest clicks.' },
          { key: 'B', label: 'The channel with the highest impressions.' },
          { key: 'C', label: 'Contribution to business objectives, including acquisition cost and conversion value.' },
          { key: 'D', label: 'The channel with the most followers.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Media investment must optimize for business outcomes (CPA, ROAS, LTV), not cheap clicks.'
      },
      {
        prompt: 'A bank wants more customers actively using its mobile banking app. Which metric set is most useful?',
        options: [
          { key: 'A', label: 'Followers, likes, comments and shares only.' },
          { key: 'B', label: 'Impressions, video views, reach and hashtags only.' },
          { key: 'C', label: 'App installs, completed registrations, activation rates and relevant in-app transactions.' },
          { key: 'D', label: 'Number of posts and graphics published.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Activation and in-app transactions prove real product adoption.'
      },
      {
        prompt: 'True or False: When social media, website, email, and mobile app operate in silos, the priority is creating more social accounts.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Ecosystem strategy prioritises connecting channels, customer data, and experiences.'
      },
      {
        prompt:
          'Fill in the gap: The estimated total revenue a business expects to generate from a customer throughout their relationship is customer __________ value.',
        options: [],
        correctOptionKey: 'Lifetime|CLV|LTV',
        explanation: 'Customer Lifetime Value (CLV/LTV) anchors sustainable acquisition budgets.'
      },
      {
        prompt:
          'Fill in the gap: A testing method where users are randomly assigned to different experiences to compare outcomes is a controlled __________.',
        options: [],
        correctOptionKey: 'Experiment|Test',
        explanation: 'Controlled experiments isolate causal marketing impact.'
      }
    ]
  },
  {
    slug: 'dig-l5-leadership-growth-transformation',
    trackCode: 'DIGITAL_STRATEGY',
    level: 5,
    title: 'Digital Leadership, Profitability & Transformation',
    introduction:
      'Connect digital investments to commercial growth, CAC/LTV economics, and executive transformation decisions.',
    scenarioPrompt:
      'SCENARIO — Digital Reputation Crisis: A major Nigerian consumer brand launches a campaign that sparks backlash online as insensitive, trending on X and Instagram. Management wants to delete negative comments and continue scheduled posts. Build an executive crisis plan covering: immediate monitoring, internal escalation, cross-platform response, community management, media adjustments, and recovery tracking.',
    rubric: {
      crisisManagementAndListening: 25,
      stakeholderCoordination: 20,
      reputationAndResponseStrategy: 30,
      recoveryMeasurement: 25
    },
    baseReward: 45000,
    xpReward: 110,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A business spends ₦10M on a digital campaign and generates ₦30M in attributed revenue (40% gross margin). What is its estimated ROAS?',
        options: [
          { key: 'A', label: '1.2x' },
          { key: 'B', label: '2x' },
          { key: 'C', label: '3x' },
          { key: 'D', label: '4x' }
        ],
        correctOptionKey: 'C',
        explanation: 'ROAS = Revenue / Ad Spend = ₦30M / ₦10M = 3x.'
      },
      {
        prompt: 'A traditional bank believes launching a new mobile app alone will make it digitally competitive. Strongest strategic response?',
        options: [
          { key: 'A', label: 'Agree and focus only on visual design.' },
          { key: 'B', label: 'Explain digital transformation requires broader changes to CX, processes, data, tech and capabilities.' },
          { key: 'C', label: 'Recommend increasing social media budget.' },
          { key: 'D', label: 'Copy the biggest competitor.' }
        ],
        correctOptionKey: 'B',
        explanation: 'True digital transformation spans experience, operations, data, and organisational culture.'
      },
      {
        prompt: 'A CEO asks for a report proving digital marketing creates real business value. Most appropriate approach?',
        options: [
          { key: 'A', label: 'Present follower growth, likes and impressions.' },
          { key: 'B', label: 'Connect performance to revenue, acquisition cost, retention, CLV and incremental growth.' },
          { key: 'C', label: 'Present number of ads published.' },
          { key: 'D', label: 'Show only the most viral social posts.' }
        ],
        correctOptionKey: 'B',
        explanation: 'C-suite reporting ties marketing directly to commercial growth and profitability.'
      },
      {
        prompt: 'True or False: When a competitor launches an innovative digital feature, the best first move is to copy it immediately.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Evaluate the underlying customer problem and how your brand can solve it distinctively.'
      },
      {
        prompt: 'Fill in the gap: The metric calculating how much a business spends to acquire one new customer is Customer Acquisition __________.',
        options: [],
        correctOptionKey: 'Cost|CAC',
        explanation: 'Customer Acquisition Cost (CAC) measures full acquisition efficiency.'
      },
      {
        prompt: 'Fill in the gap: The difference between actual results and what would have happened without marketing is its __________ impact.',
        options: [],
        correctOptionKey: 'Incremental',
        explanation: 'Incremental impact proves true causal lift.'
      }
    ]
  },
  {
    slug: 'dig-core-question-bank',
    trackCode: 'DIGITAL_STRATEGY',
    level: 1,
    allLevels: true,
    format: BriefFormat.MULTIPLE_CHOICE,
    evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
    title: 'Digital Strategy Core Knowledge Assessment (10 Questions)',
    introduction:
      'Focused digital strategy knowledge assessment covering planning, paid media, performance marketing, SEO, content, influencer, email, analytics, optimisation and attribution.',
    scenarioPrompt:
      'Answer all 10 questions: 5 multiple-choice, 3 true/false and 2 scenario-based multiple-choice. Each question is scored deterministically against the approved answer key.',
    rubric: { digitalStrategyKnowledge: 100 },
    baseReward: 25000,
    xpReward: 60,
    deadlineGameHours: 168,
    questions: selectCoreExamQuestions(DIGITAL_STRATEGY_QUESTION_BANK, 'digital-core-question-bank')
  },

  // ===========================================================================
  // COPYWRITING (Levels 1–5)
  // ===========================================================================
  {
    slug: 'copy-l1-craft-headlines-voice',
    trackCode: 'COPYWRITING',
    level: 1,
    title: 'Copywriting Craft: Headlines, Voice & Cultural Spark',
    introduction:
      'Sharpen your headline craft, brand voice judgement, and concise editing before tackling an iconic Nigerian creative brief.',
    scenarioPrompt:
      'CREATIVE TASK — Position Suya as Nigeria\'s Greatest Export: Write 3 punchy advertising headlines positioning Suya as Nigeria\'s greatest cultural export to the world, plus a short 2-sentence rationale explaining the cultural hook behind your favourite line.',
    rubric: {
      culturalRelevance: 25,
      originalityAndWit: 30,
      headlineCraftAndClarity: 25,
      strategicRationale: 20
    },
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A brand asks you to create a campaign encouraging young Nigerians to save money. What should you establish first before writing?',
        options: [
          { key: 'A', label: 'The number of headlines required.' },
          { key: 'B', label: 'The target audience, communication objective and key message.' },
          { key: 'C', label: 'The colour of the campaign design.' },
          { key: 'D', label: 'The social media platforms where the campaign will run.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Great copy starts from clear audience, objective, and single-minded message.'
      },
      {
        prompt: 'Which is the strongest headline for a food delivery brand promising convenience?',
        options: [
          { key: 'A', label: 'We Deliver Food to Your Doorstep.' },
          { key: 'B', label: 'The Best Food Delivery Service in Nigeria.' },
          { key: 'C', label: 'Hunger Called. We Sent Help.' },
          { key: 'D', label: 'Order Food Online Today.' }
        ],
        correctOptionKey: 'C',
        explanation: '"Hunger Called. We Sent Help." dramatises convenience memorably without clichés.'
      },
      {
        prompt: 'A premium financial brand wants to sound trustworthy, confident and approachable. Which line fits best?',
        options: [
          { key: 'A', label: 'Omo! Your money don land safely!' },
          { key: 'B', label: 'Your money deserves a smarter way to grow.' },
          { key: 'C', label: 'We are the number one financial institution in the whole wide world.' },
          { key: 'D', label: 'Guy, come and secure your bag!' }
        ],
        correctOptionKey: 'B',
        explanation: 'Confident, clear, warm — matches premium financial brand voice.'
      },
      {
        prompt: 'True or False: A good headline must always mention the product or brand name to be effective.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Headlines work with visuals and logos; forcing the brand name into every headline can weaken punch.'
      },
      {
        prompt: 'Fill in the gap: The consistent personality and character expressed through a brand\'s communication is its __________.',
        options: [],
        correctOptionKey: 'Brand voice|Tone of voice|Voice',
        explanation: 'Brand voice keeps communication unmistakably recognisable across channels.'
      },
      {
        prompt: 'Fill in the gap: The process of removing unnecessary words to make writing clearer and more direct is called __________.',
        options: [],
        correctOptionKey: 'Editing|Concision',
        explanation: 'Tight editing sharpens clarity and impact.'
      }
    ]
  },
  {
    slug: 'copy-l2-platform-adaptation-constraints',
    trackCode: 'COPYWRITING',
    level: 2,
    title: 'Tone Adaptation, Cultural Insights & Creative Constraints',
    introduction:
      'Practice audience-first insights, clean editing, and adapting one core promise across channels.',
    scenarioPrompt:
      'SCENARIO — The Wrong Tone & Platform Adaptation: A friendly, playful Nigerian fintech app will undergo maintenance tonight. A colleague wrote: "Dear esteemed customer, we regret to inform you that our digital banking infrastructure will undergo scheduled maintenance." (1) Rewrite this in the brand\'s friendly voice without losing the key info. (2) Write 3 headlines of EXACTLY 5 words each for a power extension box without using "power", "electricity", or "extension".',
    rubric: {
      brandVoiceAndEmpathy: 25,
      informationRetentionAndClarity: 25,
      fiveWordConstraintCompliance: 25,
      originalityAndCraft: 25
    },
    baseReward: 20000,
    xpReward: 55,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'Which sentence is the clearest and most concise?',
        options: [
          { key: 'A', label: 'Due to the fact that we are currently experiencing a delay, your order will arrive later.' },
          { key: 'B', label: "Your order is delayed. We'll keep you updated." },
          { key: 'C', label: 'We wish to inform you that there has been an occurrence of a delay with your order.' },
          { key: 'D', label: 'Your order, which you placed previously, will be delivered at a later time.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Direct, human, and zero filler words.'
      },
      {
        prompt: 'University students frequently run out of data before month-end. Which insight is most useful?',
        options: [
          { key: 'A', label: 'Students enjoy using smartphones.' },
          { key: 'B', label: 'Students want cheaper data.' },
          { key: 'C', label: 'Running out of data can mean missing lectures, conversations and opportunities.' },
          { key: 'D', label: 'Students use social media every day.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Captures the real emotional and practical stakes behind running out of data.'
      },
      {
        prompt: 'A client rejected 3 toothpaste headlines wanting "more exciting, still freshness and confidence." Next step?',
        options: [
          { key: 'A', label: 'Write more headlines using the word "fresh".' },
          { key: 'B', label: 'Ask what feels missing, then explore new creative directions around freshness and confidence.' },
          { key: 'C', label: 'Reuse a rejected headline with different punctuation.' },
          { key: 'D', label: 'Tell the client the originals are already good.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Clarifying subjective feedback uncovers the real gap before rewriting.'
      },
      {
        prompt: 'True or False: If a headline is creative, it does not matter whether the audience understands its message.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Cleverness without clarity fails to communicate.'
      },
      {
        prompt: 'Fill in the gap: The main message a brand wants its audience to remember after seeing an ad is the __________.',
        options: [],
        correctOptionKey: 'Key message|Core message',
        explanation: 'Every execution should land one unmistakable key message.'
      },
      {
        prompt: 'Fill in the gap: A short phrase that captures a brand\'s campaign promise is commonly called a __________.',
        options: [],
        correctOptionKey: 'Tagline|Slogan',
        explanation: 'Taglines distil the campaign platform into memorable language.'
      }
    ]
  },
  {
    slug: 'copy-l3-campaign-thinking-concepts',
    trackCode: 'COPYWRITING',
    level: 3,
    title: 'Campaign Thinking, Insights & Multi-Channel Executions',
    introduction:
      'Step up from single headlines to full campaign platforms, real consumer insights, and cross-channel adaptation.',
    scenarioPrompt:
      'SCENARIO — One Idea, Multiple Executions: A telecom brand has built a campaign platform around "Life Doesn\'t Wait for Buffering." Develop 3 executions expressing the same idea while fitting each channel: (1) a billboard headline, (2) a 15-second radio script, and (3) an Instagram caption.',
    rubric: {
      campaignConsistency: 25,
      platformAdaptation: 30,
      originality: 20,
      copywritingCraft: 25
    },
    baseReward: 25000,
    xpReward: 70,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A detergent brand wants people to wash clothes more regularly. Which observation is the strongest insight starting point?',
        options: [
          { key: 'A', label: 'People want clothes to smell nice.' },
          { key: 'B', label: 'Some people postpone laundry until they have enough clothes to fill a washing machine.' },
          { key: 'C', label: 'Detergents come in different sizes.' },
          { key: 'D', label: 'People prefer affordable household products.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Pinpoints a specific, relatable behavioural friction a campaign can solve.'
      },
      {
        prompt: 'A smartphone has a 5,000mAh battery. Which headline best translates this feature into a consumer benefit?',
        options: [
          { key: 'A', label: 'Introducing Our New 5,000mAh Battery.' },
          { key: 'B', label: 'Experience the Latest Battery Technology.' },
          { key: 'C', label: 'More Battery. Less Looking for a Charger.' },
          { key: 'D', label: 'Our Battery Is Bigger Than Before.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Speaks directly to the everyday pain point of hunting for a charger.'
      },
      {
        prompt: 'Which works best as a campaign platform rather than a one-off headline?',
        options: [
          { key: 'A', label: 'Save More Time Today.' },
          { key: 'B', label: 'Time Is Precious.' },
          { key: 'C', label: 'Make Every Minute Count.' },
          { key: 'D', label: 'A creative platform exploring the different ways people reclaim time in everyday life.' }
        ],
        correctOptionKey: 'D',
        explanation: 'Platforms generate multiple territories and executions over time.'
      },
      {
        prompt: 'True or False: When social, radio, and billboard executions communicate different benefits, the campaign lacks a consistent central message.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Integrated campaigns flex expression per medium while protecting one core message.'
      },
      {
        prompt: 'Fill in the gap: Distinct creative directions explored before committing to a single campaign idea are called creative __________.',
        options: [],
        correctOptionKey: 'Territories|Routes',
        explanation: 'Creative territories help teams test different strategic and emotional angles.'
      },
      {
        prompt: 'Fill in the gap: Turning a raw product specification into why it matters to a person translates a feature into a __________.',
        options: [],
        correctOptionKey: 'Benefit|Consumer benefit',
        explanation: 'Consumers buy benefits, not technical specs.'
      }
    ]
  },
  {
    slug: 'copy-l4-creative-direction-voice-crisis',
    trackCode: 'COPYWRITING',
    level: 4,
    title: 'Creative Direction, Feedback & Brand Voice Governance',
    introduction:
      'Direct junior writers, evaluate competing creative routes, and protect brand voice during sensitive moments.',
    scenarioPrompt:
      'SCENARIO — The Brand Voice Crisis: A playful, sarcastic Nigerian consumer brand joked in response to a customer\'s online complaint about a defective product, sparking backlash. As lead copywriter: (1) write a better, empathetic response to the customer, and (2) explain how you would adapt the brand\'s tone without losing its identity.',
    rubric: {
      brandJudgement: 25,
      empathyAndToneAdaptation: 30,
      clarityAndAccountability: 25,
      reputationAwareness: 20
    },
    baseReward: 35000,
    xpReward: 90,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A playful brand must communicate around a sensitive public issue. What should the copywriter do?',
        options: [
          { key: 'A', label: 'Maintain the playful tone regardless of the subject.' },
          { key: 'B', label: "Abandon the brand's personality completely." },
          { key: 'C', label: "Adapt expression to the sensitivity while retaining the brand's underlying personality." },
          { key: 'D', label: 'Use humour to make the issue more interesting.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Voice stays consistent; tone flexes to match context and empathy.'
      },
      {
        prompt: 'An art director creates a visual that communicates the campaign idea strongly without needing a headline. What should you do?',
        options: [
          { key: 'A', label: 'Add a long headline to explain the visual.' },
          { key: 'B', label: 'Write copy that complements the visual and adds meaning only where necessary.' },
          { key: 'C', label: 'Reject the visual because every ad needs a headline.' },
          { key: 'D', label: 'Repeat what the visual already says.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Copy and art work together; never over-explain a strong visual.'
      },
      {
        prompt: 'Two days to a pitch, 20 deliverables, central idea still weak. What should you prioritise?',
        options: [
          { key: 'A', label: 'Complete all 20 deliverables immediately.' },
          { key: 'B', label: 'Polish presentation design.' },
          { key: 'C', label: 'Strengthen the central idea first, then build priority executions around it.' },
          { key: 'D', label: 'Let everyone work on separate ideas.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Twenty polished executions of a weak idea still lose the pitch.'
      },
      {
        prompt: 'True or False: Saying "This headline is not good, start again" is constructive creative feedback.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Constructive feedback diagnoses the strategic gap and points the writer toward a stronger insight.'
      },
      {
        prompt: 'Fill in the gap: The single clear promise a creative brief distils for the team is the single-minded __________.',
        options: [],
        correctOptionKey: 'Proposition',
        explanation: 'A sharp single-minded proposition focuses every creative execution.'
      },
      {
        prompt: 'Fill in the gap: Exploring lower-complexity executions that still preserve the central idea solves a production __________ constraint.',
        options: [],
        correctOptionKey: 'Budget|Cost',
        explanation: 'Great creative directors protect the big idea while flexing execution to fit budget.'
      }
    ]
  },
  {
    slug: 'copy-l5-creative-leadership-repositioning',
    trackCode: 'COPYWRITING',
    level: 5,
    title: 'Creative Leadership, Repositioning & Effectiveness',
    introduction:
      'Connect creative ambition to commercial outcomes, differentiate in crowded categories, and lead teams to higher craft.',
    scenarioPrompt:
      'SCENARIO — Brand Repositioning Challenge: A Nigerian soft drink traditionally associated with children and family wants to become relevant to young adults without alienating existing consumers. Deliver: (1) perception to challenge vs establish, (2) cultural insight, (3) campaign idea & tagline, (4) 3 sample headlines, and (5) how to keep families included.',
    rubric: {
      repositioningLogic: 25,
      culturalInsight: 25,
      campaignIdeaAndHeadlines: 30,
      audienceBalancePlan: 20
    },
    baseReward: 45000,
    xpReward: 110,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A campaign wins creative awards but fails to improve client business performance. Most appropriate response?',
        options: [
          { key: 'A', label: 'Dismiss business results because it won awards.' },
          { key: 'B', label: 'Investigate whether creative idea, audience relevance and strategy aligned with business outcomes.' },
          { key: 'C', label: 'Immediately create another campaign.' },
          { key: 'D', label: 'Focus on winning more awards.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Creative leadership owns commercial effectiveness alongside craft.'
      },
      {
        prompt: 'Two Nigerian fintechs offer identical services and fees. Strongest differentiation opportunity for a copywriter?',
        options: [
          { key: 'A', label: 'Same messaging with better grammar.' },
          { key: 'B', label: 'Identify a distinctive audience need, brand belief or experience the brand can credibly own.' },
          { key: 'C', label: 'Claim to be the biggest in the industry.' },
          { key: 'D', label: 'Focus entirely on product features.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Distinctive brand belief and emotional truth break parity.'
      },
      {
        prompt: 'A senior client insists on a direction the team believes will weaken the campaign. Best action?',
        options: [
          { key: 'A', label: 'Reject feedback immediately.' },
          { key: 'B', label: 'Accept without discussion.' },
          { key: 'C', label: 'Present reasoning, explain risks and explore alternatives addressing their concerns.' },
          { key: 'D', label: 'Ask a junior writer to handle it.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Lead through evidence, empathy, and constructive options.'
      },
      {
        prompt: 'True or False: A long-term brand platform should be built purely on a short-lived social media trend.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Enduring platforms rest on timeless brand truth that stays flexible for years.'
      },
      {
        prompt: 'Fill in the gap: Measuring campaign success against pre-set communication and business goals evaluates creative __________.',
        options: [],
        correctOptionKey: 'Effectiveness',
        explanation: 'Creative effectiveness connects ideas to real outcomes.'
      },
      {
        prompt: 'Fill in the gap: Aligning advertising, PR, influencers, and CX under one shared platform is __________ marketing communication.',
        options: [],
        correctOptionKey: 'Integrated',
        explanation: 'Integrated marketing communication ensures every touchpoint reinforces the brand.'
      }
    ]
  },
  {
    slug: 'copy-core-question-bank',
    trackCode: 'COPYWRITING',
    level: 1,
    allLevels: true,
    format: BriefFormat.MULTIPLE_CHOICE,
    evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
    title: 'Copywriting Core Knowledge Assessment (10 Questions)',
    introduction:
      'Focused copywriting knowledge assessment covering copywriting fundamentals, creative briefs and audience understanding, headlines, taglines and body copy, persuasion, brand voice, advertising formats, digital copy and editing.',
    scenarioPrompt:
      'Answer all 10 questions: 5 multiple-choice, 3 true/false and 2 scenario-based multiple-choice. Each question is scored deterministically against the approved answer key.',
    rubric: { copywritingKnowledge: 100 },
    baseReward: 25000,
    xpReward: 60,
    deadlineGameHours: 168,
    questions: selectCoreExamQuestions(COPYWRITING_QUESTION_BANK, 'copywriting-core-question-bank')
  },

  // ===========================================================================
  // BRAND STRATEGY (Levels 1–5)
  // ===========================================================================
  {
    slug: 'bstrat-l1-fundamentals-insights',
    trackCode: 'BRAND_STRATEGY',
    level: 1,
    title: 'Brand Strategy Fundamentals: Audience, Benefits & Insights',
    introduction:
      'Build solid foundations in brand positioning, features vs benefits, consumer insights, and brand perception.',
    scenarioPrompt:
      'SCENARIO — Finding the Consumer Truth: A Nigerian bank discovers many young professionals open savings accounts but regularly withdraw money before hitting their targets. Identify one underlying consumer tension and explain how the bank can turn it into a compelling, consumer-focused brand proposition.',
    rubric: {
      consumerEmpathy: 25,
      tensionIdentification: 25,
      propositionClarity: 25,
      strategicApplication: 25
    },
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'Which of the following best describes a brand?',
        options: [
          { key: 'A', label: 'The logo and colours a company uses.' },
          { key: 'B', label: 'The products a company sells.' },
          { key: 'C', label: 'The overall perception, associations and experiences people have with a business or product.' },
          { key: 'D', label: 'The advertisements a company produces.' }
        ],
        correctOptionKey: 'C',
        explanation: 'A brand lives in the perceptions and experiences of its audience.'
      },
      {
        prompt: 'Which of the following is closest to a true consumer insight?',
        options: [
          { key: 'A', label: 'Nigerians use mobile phones every day.' },
          { key: 'B', label: 'Many people buy airtime.' },
          { key: 'C', label: 'People want affordable data.' },
          { key: 'D', label: 'People buy more data than planned because running out at the wrong moment makes them feel disconnected.' }
        ],
        correctOptionKey: 'D',
        explanation: 'Insights uncover the human emotion and tension behind behaviour.'
      },
      {
        prompt: 'A bank app allows 24/7 transfers. Which statement communicates the consumer benefit?',
        options: [
          { key: 'A', label: 'The app has a transfer function.' },
          { key: 'B', label: 'The app supports mobile transactions.' },
          { key: 'C', label: 'You can send money whenever you need to, without visiting a banking hall.' },
          { key: 'D', label: 'Available on Android and iOS.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Benefits explain how the feature improves the customer\'s life.'
      },
      {
        prompt: 'True or False: A consumer insight is simply a demographic fact about a target audience.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Demographics describe who people are; insights explain why they act.'
      },
      {
        prompt: 'Fill in the gap: The distinct place a brand seeks to occupy in the minds of target consumers is brand __________.',
        options: [],
        correctOptionKey: 'Positioning',
        explanation: 'Brand positioning defines how you stand apart in the consumer\'s mind.'
      },
      {
        prompt: 'Fill in the gap: The central value or promise a brand communicates to its target audience is its value __________.',
        options: [],
        correctOptionKey: 'Proposition',
        explanation: 'A value proposition connects brand strength to audience need.'
      }
    ]
  },
  {
    slug: 'bstrat-l2-tension-positioning',
    trackCode: 'BRAND_STRATEGY',
    level: 2,
    title: 'Consumer Tension, Segmentation & Positioning',
    introduction:
      'Turn raw research observations into sharp consumer tensions, audience segments, and differentiated positioning.',
    scenarioPrompt:
      'SCENARIO — From Research to Strategy: A Nigerian fashion brand discovers its target audience wants to look stylish, is cost-conscious, struggles to find affordable clothes that look premium, and refuses to look like they compromised on quality. Deliver: (1) core consumer tension, (2) consumer insight, (3) brand proposition, and (4) one positioning territory.',
    rubric: {
      consumerTension: 25,
      insightQuality: 25,
      brandProposition: 25,
      positioningTerritory: 25
    },
    baseReward: 20000,
    xpReward: 55,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'Young Nigerians watch cooking videos online but rarely cook the recipes. Strongest potential insight?',
        options: [
          { key: 'A', label: 'Young Nigerians watch cooking videos.' },
          { key: 'B', label: 'Cooking videos are popular.' },
          { key: 'C', label: 'People enjoy the idea of exciting meals but find the time, effort or cost discouraging.' },
          { key: 'D', label: 'Nigerians use social media regularly.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Reveals the gap between aspiration and everyday friction.'
      },
      {
        prompt: 'A consumer knows an insurer but hasn\'t bought because they don\'t understand how claims work. Key barrier?',
        options: [
          { key: 'A', label: 'Brand awareness' },
          { key: 'B', label: 'Consumer understanding and trust' },
          { key: 'C', label: 'Product availability' },
          { key: 'D', label: 'Social media engagement' }
        ],
        correctOptionKey: 'B',
        explanation: 'Uncertainty around claims destroys purchase trust.'
      },
      {
        prompt: 'A bank promises easy banking, yet customers face failed transfers and poor support. Biggest strategic issue?',
        options: [
          { key: 'A', label: 'Needs a new logo.' },
          { key: 'B', label: 'The brand promise is not supported by the actual customer experience.' },
          { key: 'C', label: 'Increase ad frequency.' },
          { key: 'D', label: 'Stop communicating the promise.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Advertising cannot fix a broken product/service promise.'
      },
      {
        prompt: 'True or False: The most distinctive positioning is always best even when consumers do not find it relevant.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Positioning must balance differentiation with consumer relevance and credibility.'
      },
      {
        prompt: 'Fill in the gap: Dividing consumers by lifestyles, interests, opinions and values is __________ segmentation.',
        options: [],
        correctOptionKey: 'Psychographic',
        explanation: 'Psychographic segmentation captures motivations beyond age/location.'
      },
      {
        prompt: 'Fill in the gap: The gap between what consumers want and what they currently experience is a consumer __________.',
        options: [],
        correctOptionKey: 'Tension',
        explanation: 'Consumer tension is the engine of memorable brand strategy.'
      }
    ]
  },
  {
    slug: 'bstrat-l3-research-to-proposition',
    trackCode: 'BRAND_STRATEGY',
    level: 3,
    title: 'Research Synthesis & Strategic Differentiation',
    introduction:
      'Interpret complex consumer research, challenge weak client briefs, and build credible points of difference.',
    scenarioPrompt:
      'SCENARIO — Consumer Truth to Brand Strategy: A Nigerian beverage company is launching a new energy drink. Research shows young professionals and entrepreneurs work long hours, want to stay productive, but dislike brands glorifying exhaustion and burnout. Develop: (1) consumer insight, (2) brand proposition, (3) positioning direction, and (4) one credibility safeguard.',
    rubric: {
      insightDepth: 25,
      propositionCraft: 25,
      positioningDirection: 25,
      culturalAndCredibilityFit: 25
    },
    baseReward: 25000,
    xpReward: 70,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'Consumers say they want affordable products yet consistently pay more for reliable brands to avoid disappointment. Conclusion?',
        options: [
          { key: 'A', label: 'Price is the only factor.' },
          { key: 'B', label: 'Consumers are inconsistent and should be ignored.' },
          { key: 'C', label: 'Perceived reliability and reduced purchase risk may outweigh lowest price.' },
          { key: 'D', label: 'Raise prices immediately.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Stated preference often differs from revealed behaviour driven by risk avoidance.'
      },
      {
        prompt: 'A dairy brand is recognised but viewed as "something my parents used to buy." Likely strategic problem?',
        options: [
          { key: 'A', label: 'Insufficient awareness' },
          { key: 'B', label: 'Losing cultural and generational relevance' },
          { key: 'C', label: 'Needs more flavours' },
          { key: 'D', label: 'Too many competitors' }
        ],
        correctOptionKey: 'B',
        explanation: 'High awareness with fading cultural relevance requires modern repositioning.'
      },
      {
        prompt: 'A brand manager says: "Competitors use influencers, we should too." What should the strategist do first?',
        options: [
          { key: 'A', label: 'Agree immediately.' },
          { key: 'B', label: 'Investigate whether influencer marketing addresses the brand\'s actual business and consumer challenge.' },
          { key: 'C', label: 'Hire the biggest celebrity.' },
          { key: 'D', label: 'Increase budget.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Tactics must follow the diagnosis, never competitor mimicry.'
      },
      {
        prompt: 'True or False: Studying consumers in their natural environments to understand routines is ethnographic research.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Ethnography uncovers unstated habits and contextual truths.'
      },
      {
        prompt: 'Fill in the gap: The specific advantage making a brand meaningfully different from competitors is its point of __________.',
        options: [],
        correctOptionKey: 'Difference',
        explanation: 'A clear Point of Difference (POD) separates you from category parity.'
      },
      {
        prompt: 'Fill in the gap: Research studying consumers in their natural environments is __________ research.',
        options: [],
        correctOptionKey: 'Ethnographic',
        explanation: 'Ethnographic observation reveals what people actually do vs what they say.'
      }
    ]
  },
  {
    slug: 'bstrat-l4-architecture-portfolio-culture',
    trackCode: 'BRAND_STRATEGY',
    level: 4,
    title: 'Brand Architecture, Extensions & Cultural Strategy',
    introduction:
      'Navigate brand architecture, brand stretch risks, portfolio overlap, and evidence-backed client challenges.',
    scenarioPrompt:
      'SCENARIO — Strategic Disagreement: A client wants to reposition its brand around premium quality to boost margins, but research proves consumers buy it mainly for affordability and accessibility. Explain how you would challenge the client constructively, what evidence you would present, and what strategic options you would recommend.',
    rubric: {
      evidenceBasedReasoning: 25,
      strategicConfidence: 25,
      commercialRealism: 25,
      alternativeOptions: 25
    },
    baseReward: 35000,
    xpReward: 90,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A premium fashion brand wants to launch a low-cost household cleaner under its existing name. Biggest risk?',
        options: [
          { key: 'A', label: 'Too many features.' },
          { key: 'B', label: 'Weakening or confusing existing brand associations due to low credibility/relevance.' },
          { key: 'C', label: 'More social media content needed.' },
          { key: 'D', label: 'Sold in too many stores.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Over-stretching into an unrelated low-cost category erodes premium brand equity.'
      },
      {
        prompt: 'Best explanation of the difference between a consumer insight and a brand proposition?',
        options: [
          { key: 'A', label: 'Insight = what brand sells; proposition = competitors.' },
          { key: 'B', label: 'Insight explains underlying consumer motivation/tension; proposition communicates the value offered in response.' },
          { key: 'C', label: 'Insight = slogan; proposition = logo.' },
          { key: 'D', label: 'They are interchangeable.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Insight diagnoses the human truth; proposition articulates the brand\'s answer.'
      },
      {
        prompt: 'Strongest indication a brand has built meaningful brand equity?',
        options: [
          { key: 'A', label: 'Large ad budget.' },
          { key: 'B', label: 'Logo recognition alone.' },
          { key: 'C', label: 'Strong positive associations, trust and willingness to choose it over alternatives.' },
          { key: 'D', label: 'Daily social posting.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Brand equity drives preference, trust, and pricing power.'
      },
      {
        prompt: 'True or False: Trying to position a brand as premium, affordable, innovative, and traditional all at once creates clarity.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Strategy requires disciplined trade-offs so consumers hold a sharp, coherent association.'
      },
      {
        prompt: 'Fill in the gap: An underserved market area not adequately addressed by competitors is a market __________.',
        options: [],
        correctOptionKey: 'White space|Whitespace',
        explanation: 'White space reveals defensible growth opportunities.'
      },
      {
        prompt: 'Fill in the gap: Extending an existing brand into a new product category is known as brand __________.',
        options: [],
        correctOptionKey: 'Extension',
        explanation: 'Brand extensions leverage existing equity when category fit is credible.'
      }
    ]
  },
  {
    slug: 'bstrat-l5-strategic-leadership-growth',
    trackCode: 'BRAND_STRATEGY',
    level: 5,
    title: 'Strategic Leadership, Portfolio Growth & Relevance',
    introduction:
      'Align brand strategy with business strategy, reverse relevance decline, and lead executive pitch decisions.',
    scenarioPrompt:
      'SCENARIO — The Brand Relevance Crisis: A leading Nigerian household brand has high awareness, wide distribution, and competitive pricing, yet younger consumers ignore it, competitors build stronger emotional ties, and no product innovation has happened in years. As Head of Brand Strategy, outline: (1) diagnosis, (2) research plan, (3) consumer opportunity, (4) strategic changes, and (5) measurement.',
    rubric: {
      strategicDiagnosis: 25,
      researchAndOpportunity: 25,
      repositioningAndInnovation: 25,
      measurementFramework: 25
    },
    baseReward: 45000,
    xpReward: 110,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A consumer goods brand grew rapidly through heavy price discounts, but customers rarely buy at full price. Main concern?',
        options: [
          { key: 'A', label: 'Needs more discount campaigns.' },
          { key: 'B', label: 'May be building price dependence rather than meaningful preference and loyalty.' },
          { key: 'C', label: 'Stop advertising.' },
          { key: 'D', label: 'Raise prices immediately.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Discount-driven volume erodes long-term brand equity and margins.'
      },
      {
        prompt: 'Best description of the relationship between brand strategy and business strategy?',
        options: [
          { key: 'A', label: 'Brand strategy is only advertising.' },
          { key: 'B', label: 'Business strategy sets company direction; brand strategy defines the meaningful value and market position through which it competes.' },
          { key: 'C', label: 'Brand strategy operates independently of business goals.' },
          { key: 'D', label: 'Brand strategy is mainly colours and logos.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Brand strategy is a commercial growth lever rooted in business direction.'
      },
      {
        prompt: 'A rebrand received positive online reactions but zero lift in consumer preference or sales. Conclusion?',
        options: [
          { key: 'A', label: 'Automatically succeeded because of online praise.' },
          { key: 'B', label: 'Visible changes have not yet delivered intended strategic and commercial outcomes.' },
          { key: 'C', label: 'Change logo again immediately.' },
          { key: 'D', label: 'Online reactions matter more than sales.' }
        ],
        correctOptionKey: 'B',
        explanation: 'True rebrand success is proven by preference and business movement.'
      },
      {
        prompt: 'True or False: Acquiring a loyal niche brand always means merging it immediately into the parent brand.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Retain vs integrate depends on equity value, audience relationships, and portfolio fit.'
      },
      {
        prompt: 'Fill in the gap: The additional value a product gains from consumer knowledge, perceptions and associations is brand __________.',
        options: [],
        correctOptionKey: 'Equity',
        explanation: 'Brand equity powers preference, resilience, and pricing.'
      },
      {
        prompt: 'Fill in the gap: A brand architecture where a parent lends credibility to sub-brands is an endorsed brand __________.',
        options: [],
        correctOptionKey: 'Strategy|Model',
        explanation: 'Endorsed architecture transfers parent trust while letting sub-brands target distinct segments.'
      }
    ]
  },
  {
    slug: 'bstrat-core-question-bank',
    trackCode: 'BRAND_STRATEGY',
    level: 1,
    allLevels: true,
    format: BriefFormat.MULTIPLE_CHOICE,
    evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
    title: 'Brand Strategy Core Knowledge Assessment (10 Questions)',
    introduction:
      'Focused brand strategy knowledge assessment covering fundamentals, consumer understanding and behaviour, research and insight, positioning and proposition, competitive strategy, brand equity, architecture and strategic thinking.',
    scenarioPrompt:
      'Answer all 10 questions: 5 multiple-choice, 3 true/false and 2 scenario-based multiple-choice. Each question is scored deterministically against the approved answer key.',
    rubric: { brandStrategyKnowledge: 100 },
    baseReward: 25000,
    xpReward: 60,
    deadlineGameHours: 168,
    questions: selectCoreExamQuestions(BRAND_STRATEGY_QUESTION_BANK, 'brand-strategy-core-question-bank')
  },

  // ===========================================================================
  // BRAND MANAGEMENT (Levels 1–5)
  // ===========================================================================
  {
    slug: 'bmgt-l1-consistency-servicing-workflow',
    trackCode: 'BRAND_MANAGEMENT',
    level: 1,
    title: 'Brand Consistency, Guidelines & Client Servicing Basics',
    introduction:
      'Protect approved brand assets, tighten vague client briefs, and run disciplined agency workflows.',
    scenarioPrompt:
      'SCENARIO — The Wrong Brand Asset: One day before launch, an agency sends a campaign visual using an old logo, outdated product pack, and off-palette colour. Explain step-by-step how you handle the situation while balancing the launch deadline and protecting the brand.',
    rubric: {
      brandCompliance: 25,
      deadlineAndRiskManagement: 25,
      stakeholderCommunication: 25,
      practicalProblemSolving: 25
    },
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A designer sends an attractive promo visual using an unapproved logo and outdated product image. What should the brand manager do?',
        options: [
          { key: 'A', label: 'Approve it because it looks good.' },
          { key: 'B', label: 'Request corrections to use the approved brand assets.' },
          { key: 'C', label: 'Publish now and fix later.' },
          { key: 'D', label: 'Change the brand identity.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Brand compliance is non-negotiable regardless of aesthetics.'
      },
      {
        prompt: 'A client asks for a campaign to launch in 2 days, which is unrealistic for the required production. Best response?',
        options: [
          { key: 'A', label: 'Agree and hope the team delivers.' },
          { key: 'B', label: 'Explain production requirements, communicate risks and propose a realistic timeline or adjusted scope.' },
          { key: 'C', label: 'Ignore until the client follows up.' },
          { key: 'D', label: 'Tell the client the agency cannot work under pressure.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Proactive expectation management prevents broken promises and burnout.'
      },
      {
        prompt: 'A client adds 10 extra designs to an approved 5-design scope with no budget or timeline change. What should you do?',
        options: [
          { key: 'A', label: 'Accept automatically.' },
          { key: 'B', label: 'Assess additional work, explain implications and agree on scope, budget or timeline adjustments.' },
          { key: 'C', label: 'Tell creative to absorb it.' },
          { key: 'D', label: 'Ignore the request.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Disciplined scope management protects quality and agency margins.'
      },
      {
        prompt: 'True or False: A brand manager\'s responsibility ends once an advertising campaign has been published.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Monitoring performance, reputation, and customer experience continues post-launch.'
      },
      {
        prompt: 'Fill in the gap: Every point where a consumer comes into contact with or experiences a brand is a brand __________.',
        options: [],
        correctOptionKey: 'Touchpoint',
        explanation: 'Every touchpoint shapes brand perception.'
      },
      {
        prompt: 'Fill in the gap: The written record of key discussions, decisions and assigned actions from a meeting is meeting __________.',
        options: [],
        correctOptionKey: 'Minutes',
        explanation: 'Meeting minutes create accountability and prevent misunderstandings.'
      }
    ]
  },
  {
    slug: 'bmgt-l2-coordination-scope-reputation',
    trackCode: 'BRAND_MANAGEMENT',
    level: 2,
    title: 'Campaign Coordination, Scope Creep & Reputation',
    introduction:
      'Coordinate multi-agency teams, manage conflicting client stakeholders, and defend campaign budgets.',
    scenarioPrompt:
      'SCENARIO — Campaign Delivery Risk: Launch is in 7 days. Status: Creative concepts approved, Final designs 60% done, Media plan awaiting client approval, Influencer contracts unsigned, Product samples undelivered, Landing page in dev. Identify the top urgent risks, who you contact immediately, and your action plan to protect the launch.',
    rubric: {
      riskAssessment: 25,
      prioritisation: 25,
      stakeholderCoordination: 25,
      deadlineRecoveryPlan: 25
    },
    baseReward: 20000,
    xpReward: 55,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'Creative approved a visual, but the product team informs you the advertised benefit is not yet live. What do you do?',
        options: [
          { key: 'A', label: 'Publish because creative approved it.' },
          { key: 'B', label: 'Pause the affected execution and resolve the product-claim issue before publication.' },
          { key: 'C', label: 'Publish without mentioning the benefit.' },
          { key: 'D', label: 'Ignore product team feedback.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Advertising unavailable benefits damages trust and creates legal risk.'
      },
      {
        prompt: 'The client\'s marketing manager approves a concept, then the sales director rejects it. Best next step?',
        options: [
          { key: 'A', label: 'Tell creative to start over immediately.' },
          { key: 'B', label: 'Clarify internal approval structure, understand conflicting feedback and align decision-makers before rework.' },
          { key: 'C', label: 'Ignore the sales director.' },
          { key: 'D', label: 'Tell the client to sort it out alone.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Alignment before rework saves agency time and protects relationships.'
      },
      {
        prompt: 'A client approves a ₦20M budget, but proposed activities total ₦23M. What should the account manager do?',
        options: [
          { key: 'A', label: 'Approve because the gap is small.' },
          { key: 'B', label: 'Identify the budget gap, review activities and discuss adjustments or extra funding with the client.' },
          { key: 'C', label: 'Cut key activities silently.' },
          { key: 'D', label: 'Ask finance to hide the extra cost.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Transparent commercial management prevents billing disputes.'
      },
      {
        prompt: 'True or False: A client relationship is healthy as long as the client is friendly, even if deadlines are regularly missed.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Reliability and business results sustain partnerships, not friendliness alone.'
      },
      {
        prompt: 'Fill in the gap: Unbudgeted extra work that gradually enters a project without adjusting fees or timelines is scope __________.',
        options: [],
        correctOptionKey: 'Creep',
        explanation: 'Scope creep erodes agency profitability and team morale.'
      },
      {
        prompt: 'Fill in the gap: A significant checkpoint used to measure progress in a project timeline is a project __________.',
        options: [],
        correctOptionKey: 'Milestone',
        explanation: 'Milestones keep complex launches on track.'
      }
    ]
  },
  {
    slug: 'bmgt-l3-senior-account-ownership',
    trackCode: 'BRAND_MANAGEMENT',
    level: 3,
    title: 'Senior Account Ownership & Integrated Delivery',
    introduction:
      'Own complex multi-channel campaigns, manage scope negotiations, and recover strained client accounts.',
    scenarioPrompt:
      'SCENARIO — Difficult Commercial Conversation: Scope covers 2 creative routes and 2 revision rounds. The client now demands a 4th revision round and extra adaptations at no charge. Explain how you reference the agreement, assess workload, communicate commercial implications, protect the relationship, and reach a practical resolution.',
    rubric: {
      scopeAndAgreementClarity: 25,
      commercialCommunication: 25,
      negotiationAndOptions: 25,
      relationshipPreservation: 25
    },
    baseReward: 25000,
    xpReward: 70,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A 3-year client hires another agency for influencer marketing. Most constructive approach?',
        options: [
          { key: 'A', label: 'Demand the client terminate the other agency.' },
          { key: 'B', label: 'Reduce service quality.' },
          { key: 'C', label: 'Ignore it.' },
          { key: 'D', label: "Understand the client's reasons and explore whether your agency can offer additional value there." }
        ],
        correctOptionKey: 'D',
        explanation: 'Curiosity and value creation unlock organic account growth.'
      },
      {
        prompt: 'A campaign hits awareness targets but fails consideration. Client wants to extend because reach looks high. Recommend?',
        options: [
          { key: 'A', label: 'Extend immediately.' },
          { key: 'B', label: 'Review audience response, creative effectiveness and consideration drivers before optimising or extending.' },
          { key: 'C', label: 'Report only awareness.' },
          { key: 'D', label: 'Fire the media agency.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Advisory account leads optimize for real funnel progress.'
      },
      {
        prompt: 'TV, digital, PR, influencer and OOH teams are drifting onto different messages. Key intervention?',
        options: [
          { key: 'A', label: 'Establish a shared campaign framework covering message, audience, objectives, roles and timelines.' },
          { key: 'B', label: 'Let each department interpret freely.' },
          { key: 'C', label: 'Require client sign-off before internal collaboration.' },
          { key: 'D', label: 'Drop drifting channels.' }
        ],
        correctOptionKey: 'A',
        explanation: 'A unified framework keeps integrated campaigns coherent.'
      },
      {
        prompt: 'True or False: An account manager should only raise problems with a client after exhausting every possible internal solution.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Early, transparent escalation gives clients options instead of last-minute surprises.'
      },
      {
        prompt: 'Fill in the gap: Identifying potential problems before they occur and planning mitigations is risk __________.',
        options: [],
        correctOptionKey: 'Management',
        explanation: 'Proactive risk management prevents launch failures.'
      },
      {
        prompt: 'Fill in the gap: A formal agency–client meeting reviewing performance and future priorities is a business __________.',
        options: [],
        correctOptionKey: 'Review',
        explanation: 'Regular business reviews strengthen strategic alignment and retention.'
      }
    ]
  },
  {
    slug: 'bmgt-l4-profitability-retention-governance',
    trackCode: 'BRAND_MANAGEMENT',
    level: 4,
    title: 'Account Profitability, Escalations & Cross-Agency Governance',
    introduction:
      'Protect account margins, resolve major escalations factually, and govern multi-agency ecosystems.',
    scenarioPrompt:
      'SCENARIO — Profitability Turnaround: A ₦180M FMCG account is bleeding margin due to unplanned revisions, unapproved deliverables, repeated weekend work, and poor account–creative coordination. Build a turnaround plan that restores profitability without hurting creative quality or the client relationship.',
    rubric: {
      financialAndScopeDiscipline: 30,
      operationalEfficiency: 25,
      clientRelationshipCare: 25,
      teamWorkflowFix: 20
    },
    baseReward: 35000,
    xpReward: 90,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'An account generates ₦120M annual revenue with ₦96M direct/allocated servicing costs. Gross contribution?',
        options: [
          { key: 'A', label: '₦24 million' },
          { key: 'B', label: '₦96 million' },
          { key: 'C', label: '₦120 million' },
          { key: 'D', label: '₦216 million' }
        ],
        correctOptionKey: 'A',
        explanation: '₦120M − ₦96M = ₦24M gross contribution.'
      },
      {
        prompt: 'A client threatens contract termination over delivery failures while your team blames late client approvals. Best action?',
        options: [
          { key: 'A', label: 'Defend the agency and reject claims.' },
          { key: 'B', label: 'Offer a discount immediately.' },
          { key: 'C', label: 'Send client directly to creative.' },
          { key: 'D', label: 'Run a fact-based review, own agency responsibilities and agree on a corrective action plan.' }
        ],
        correctOptionKey: 'D',
        explanation: 'Fact-based accountability de-escalates conflict and fixes root causes.'
      },
      {
        prompt: 'A competitor undercuts your fee; you have not held a formal review in over a year. Best move?',
        options: [
          { key: 'A', label: 'Present a compelling account review showing contribution, improvements and forward value proposition.' },
          { key: 'B', label: 'Immediately match the lower fee.' },
          { key: 'C', label: 'Criticise the competitor.' },
          { key: 'D', label: 'Wait passively.' }
        ],
        correctOptionKey: 'A',
        explanation: 'Demonstrated strategic value defends fees better than panic discounting.'
      },
      {
        prompt: 'True or False: A profitable account is automatically a healthy account even if the client is dissatisfied.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Dissatisfied clients churn; health combines margin with trust and outcomes.'
      },
      {
        prompt: 'Fill in the gap: Revenue remaining after deducting delivery costs contributes to profit __________.',
        options: [],
        correctOptionKey: 'Margin',
        explanation: 'Tracking profit margin keeps accounts commercially sustainable.'
      },
      {
        prompt: 'Fill in the gap: The percentage of clients an agency retains over a period is its client retention __________.',
        options: [],
        correctOptionKey: 'Rate',
        explanation: 'High retention compounds agency profitability.'
      }
    ]
  },
  {
    slug: 'bmgt-l5-account-director-commercials',
    trackCode: 'BRAND_MANAGEMENT',
    level: 5,
    title: 'Account Director Leadership, Commercials & Pitches',
    introduction:
      'Lead executive client relationships, protect commercial sustainability, and govern procurement & conflict risks.',
    scenarioPrompt:
      'SCENARIO — Commercial Negotiation Challenge: A long-standing client proposes renewing its annual retainer with a 25% fee cut while keeping the full scope AND adding 2 new deliverables on an already thin margin. Build your negotiation strategy: current commercial assessment, supporting evidence, fee conversation approach, alternative structures, and relationship protection.',
    rubric: {
      commercialNegotiation: 30,
      financialLiteracy: 25,
      alternativeStructures: 25,
      executiveRelationshipCare: 20
    },
    baseReward: 45000,
    xpReward: 110,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A client cannot pay for completed work because the agency never obtained an approved purchase order. Key lesson?',
        options: [
          { key: 'A', label: 'Involve finance only after launch.' },
          { key: 'B', label: 'Avoid clients with procurement.' },
          { key: 'C', label: 'Comply with client procurement, PO, invoicing and payment requirements before committing work.' },
          { key: 'D', label: 'Make creative chase POs.' }
        ],
        correctOptionKey: 'C',
        explanation: 'PO compliance protects agency cash flow.'
      },
      {
        prompt: 'A prospective client competes directly with an existing major client. What must leadership evaluate?',
        options: [
          { key: 'A', label: 'Potential revenue alone.' },
          { key: 'B', label: 'Visual identity similarity.' },
          { key: 'C', label: 'Contractual obligations, confidentiality, exclusivity, resource conflicts and ethical ability to serve both.' },
          { key: 'D', label: 'Shared media channels.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Conflict-of-interest discipline protects trust and legal compliance.'
      },
      {
        prompt: 'A CMO is dissatisfied with strategic contribution even though the team meets day-to-day contract tasks. Best action?',
        options: [
          { key: 'A', label: 'Send delivery reports proving the CMO wrong.' },
          { key: 'B', label: 'Route CMO to account manager only.' },
          { key: 'C', label: 'Offer a fee discount blindly.' },
          { key: 'D', label: 'Engage at senior level to align on expectations, strategic contribution and partnership health.' }
        ],
        correctOptionKey: 'D',
        explanation: 'Executive concerns require executive alignment.'
      },
      {
        prompt: 'True or False: Winning a new account is always commercially beneficial regardless of servicing resources required.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Unprofitable or chaotic accounts drain talent and hurt agency margin.'
      },
      {
        prompt: 'Fill in the gap: A client document authorising an agency to supply services at an agreed cost is a purchase __________.',
        options: [],
        correctOptionKey: 'Order',
        explanation: 'A Purchase Order (PO) is required before production and billing.'
      },
      {
        prompt: 'Fill in the gap: Identifying prospects and converting opportunities into new agency clients is business __________.',
        options: [],
        correctOptionKey: 'Development',
        explanation: 'Business development fuels agency growth.'
      }
    ]
  },

  // ===========================================================================
  // ART DIRECTION (Levels 1–5)
  // ===========================================================================
  {
    slug: 'art-l1-hierarchy-layout-fundamentals',
    trackCode: 'ART_DIRECTION',
    level: 1,
    title: 'Art Direction Fundamentals: Hierarchy, Contrast & Clarity',
    introduction:
      'Master visual hierarchy, negative space, contrast, and billboard legibility before directing a Nigerian festive visual.',
    scenarioPrompt:
      'SCENARIO — Festive Beverage Visual Direction: A Nigerian beverage brand wants an energetic, culturally relevant, contemporary festive campaign for young adults. Describe your recommended visual direction covering: colour palette, typography, photography/illustration style, composition, cultural references, and product prominence.',
    rubric: {
      audienceAndCulturalRelevance: 25,
      visualCoherence: 25,
      originality: 25,
      productAndObjectiveAlignment: 25
    },
    baseReward: 15000,
    xpReward: 40,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A campaign has a strong headline, but the visual pulls attention away from the message. What should the Art Director consider first?',
        options: [
          { key: 'A', label: 'Making the headline longer.' },
          { key: 'B', label: 'Adjusting visual hierarchy so the message and image work together.' },
          { key: 'C', label: 'Adding more colours.' },
          { key: 'D', label: 'Adding more images.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Hierarchy directs the viewer\'s eye in the right order.'
      },
      {
        prompt: 'A brand wants to appear premium yet approachable. Which visual direction communicates this balance best?',
        options: [
          { key: 'A', label: 'Dense layouts with multiple decorative elements.' },
          { key: 'B', label: 'Restrained typography, thoughtful spacing and warm, confident imagery.' },
          { key: 'C', label: 'Bright colours and multiple competing typefaces.' },
          { key: 'D', label: 'Random stock photography and bold effects.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Restraint, breathing room, and warm imagery project effortless premium appeal.'
      },
      {
        prompt: 'When reviewing a roadside billboard design, what deserves top priority?',
        options: [
          { key: 'A', label: 'Number of decorative elements.' },
          { key: 'B', label: 'Whether the message can be understood quickly from a distance.' },
          { key: 'C', label: 'Using multiple font styles.' },
          { key: 'D', label: 'Complex background patterns.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Billboards have ~3 seconds of glance time at speed.'
      },
      {
        prompt: 'True or False: A visually attractive execution is automatically an effective communication piece.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Aesthetics without strategic message clarity fail the brief.'
      },
      {
        prompt: 'Fill in the gap: The arrangement of visual elements to guide viewer attention is called visual __________.',
        options: [],
        correctOptionKey: 'Hierarchy',
        explanation: 'Visual hierarchy establishes reading priority.'
      },
      {
        prompt: 'Fill in the gap: The deliberate use of empty areas around visual elements is known as __________ space.',
        options: [],
        correctOptionKey: 'Negative|White',
        explanation: 'Negative space boosts focus, elegance, and legibility.'
      }
    ]
  },
  {
    slug: 'art-l2-critique-adaptation-storytelling',
    trackCode: 'ART_DIRECTION',
    level: 2,
    title: 'Visual Judgement, Format Adaptation & Critique',
    introduction:
      'Spot layout flaws, protect brand consistency across formats, and translate headlines into strong visual concepts.',
    scenarioPrompt:
      'SCENARIO — Headline-to-Visual & Format Adaptation: Direct the visual execution for the headline "Your money should move as fast as your ambition." Describe the image, composition, typography, and visual treatment — AND explain how you would adapt an Instagram layout so it remains legible on a roadside billboard.',
    rubric: {
      conceptualInterpretation: 30,
      visualStorytellingAndTypography: 25,
      billboardAdaptationAndLegibility: 25,
      originality: 20
    },
    baseReward: 20000,
    xpReward: 55,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A product ad features a gorgeous lifestyle photo, but the product is barely visible. Biggest creative problem?',
        options: [
          { key: 'A', label: 'Photo is too expensive.' },
          { key: 'B', label: "The visual does not adequately support the product's communication objective." },
          { key: 'C', label: 'Needs more colours.' },
          { key: 'D', label: 'Convert to black and white.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Art direction serves the brand and product objective.'
      },
      {
        prompt: 'A financial brand targets young Nigerian professionals. Most relevant yet credible visual approach?',
        options: [
          { key: 'A', label: 'Stiff corporate stock photos.' },
          { key: 'B', label: 'Contemporary, relatable imagery with confident typography and clear visual structure.' },
          { key: 'C', label: 'Childlike illustrations and playful fonts everywhere.' },
          { key: 'D', label: 'Layout packed with financial charts and jargon.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Balances modern cultural resonance with financial trust.'
      },
      {
        prompt: 'A campaign runs on billboards, Instagram, TV, and retail displays. What should the Art Director prioritise?',
        options: [
          { key: 'A', label: 'Identical layout everywhere.' },
          { key: 'B', label: 'Preserve the core visual idea while adapting execution to each format.' },
          { key: 'C', label: 'Remove everything except the logo.' },
          { key: 'D', label: 'Design only for the largest format.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Strong visual systems adapt cleanly to every canvas.'
      },
      {
        prompt: 'True or False: The most important visual element in every ad should always be the brand logo.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'The hook/idea earns attention; distinctive assets and logo anchor attribution.'
      },
      {
        prompt: 'Fill in the gap: The visual relationship between foreground and background making info distinguishable is __________.',
        options: [],
        correctOptionKey: 'Contrast',
        explanation: 'Sufficient contrast is essential for readability.'
      },
      {
        prompt: 'Fill in the gap: Adjusting an image\'s framing by removing unwanted areas is called __________.',
        options: [],
        correctOptionKey: 'Cropping',
        explanation: 'Purposeful cropping strengthens focal point without distorting proportions.'
      }
    ]
  },
  {
    slug: 'art-l3-visual-systems-territory-selection',
    trackCode: 'ART_DIRECTION',
    level: 3,
    title: 'Visual Worlds, Flexible Systems & Strategic Direction',
    introduction:
      'Evaluate visual territories strategically, build multi-category identity systems, and evolve legacy brands.',
    scenarioPrompt:
      'SCENARIO — Territory Evaluation: You are leading art direction for a major Nigerian consumer brand across multiple platforms. Your team presents 3 territories: photography-led, illustration-led, and typography-led. Explain how you evaluate these territories and decide which direction to develop further.',
    rubric: {
      strategicJudgement: 25,
      audienceAndCulturalFit: 25,
      scalabilityAcrossPlatforms: 25,
      visualDistinctiveness: 25
    },
    baseReward: 25000,
    xpReward: 70,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A brand has strong visual recognition but is losing cultural relevance with youth. What should you prioritise?',
        options: [
          { key: 'A', label: 'Abandon existing visual identity completely.' },
          { key: 'B', label: "Identify visual assets driving recognition and evolve expression for the changing audience." },
          { key: 'C', label: 'Follow every youth trend blindly.' },
          { key: 'D', label: 'Change colours and type without considering positioning.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Smart evolution preserves memory structures while modernising expression.'
      },
      {
        prompt: '3 aesthetic routes exist, but only 1 clearly communicates the strategic proposition. What guides your recommendation?',
        options: [
          { key: 'A', label: 'Most elaborate execution.' },
          { key: 'B', label: 'Client personal taste.' },
          { key: 'C', label: 'Route that best translates strategic proposition into a relevant, distinctive visual idea.' },
          { key: 'D', label: 'Easiest for design team to execute.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Strategy-aligned distinctiveness wins audiences and briefs.'
      },
      {
        prompt: 'Digital and OOH teams create clashing aesthetics that look good alone but weaken campaign unity. Best action?',
        options: [
          { key: 'A', label: 'Let both proceed.' },
          { key: 'B', label: 'Reject both and restart.' },
          { key: 'C', label: 'Re-establish central visual language and guide both toward platform-specific consistent executions.' },
          { key: 'D', label: 'Ask the client to pick.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Unified visual language builds memory across touchpoints.'
      },
      {
        prompt: 'True or False: Visual consistency requires every campaign to use identical composition and layout.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Consistency comes from shared visual rules and assets, not repetitive templates.'
      },
      {
        prompt: 'Fill in the gap: In typography, the space between individual characters is referred to as __________.',
        options: [],
        correctOptionKey: 'Kerning',
        explanation: 'Clean kerning elevates headline craft and legibility.'
      },
      {
        prompt: 'Fill in the gap: The distinctive collection of visual assets and principles of a brand is its visual __________.',
        options: [],
        correctOptionKey: 'Language',
        explanation: 'A strong visual language makes a brand recognisable even before seeing the logo.'
      }
    ]
  },
  {
    slug: 'art-l4-workflow-ai-governance',
    trackCode: 'ART_DIRECTION',
    level: 4,
    title: 'Creative Governance, AI Workflows & Client Conviction',
    introduction:
      'Defend strategic visual choices, integrate AI responsibly, and scale quality under tight agency timelines.',
    scenarioPrompt:
      'SCENARIO — Defending Strategy Over Personal Taste: A major client rejects a campaign visual because it doesn\'t match their personal taste, even though it is strongly backed by the brief, audience insight, and strategic direction. Explain how you manage the conversation, defend the recommendation, and move forward constructively.',
    rubric: {
      creativeConviction: 25,
      strategicReasoning: 25,
      stakeholderManagement: 25,
      constructiveFlexibility: 25
    },
    baseReward: 35000,
    xpReward: 90,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A Creative Director wants to introduce AI-assisted visual production. Primary consideration?',
        options: [
          { key: 'A', label: 'Replace all creative thinking with AI.' },
          { key: 'B', label: 'Use AI where it aids exploration/production while protecting quality, originality, brand fit and human oversight.' },
          { key: 'C', label: 'Bypass approval processes for AI visuals.' },
          { key: 'D', label: 'Use AI only because competitors do.' }
        ],
        correctOptionKey: 'B',
        explanation: 'AI accelerates craft when guided by human taste, strategy, and governance.'
      },
      {
        prompt: 'A senior designer produces great work but resists feedback and struggles to collaborate. Best approach?',
        options: [
          { key: 'A', label: 'Only give them solo projects.' },
          { key: 'B', label: 'Recognise technical ability while addressing collaboration via structured feedback and accountability.' },
          { key: 'C', label: 'Remove them from major projects.' },
          { key: 'D', label: 'Let teammates handle it.' }
        ],
        correctOptionKey: 'B',
        explanation: 'Senior creative leadership balances recognition with clear behavioural standards.'
      },
      {
        prompt: 'A pitch has a strong consumer insight, but initial visual routes fail to translate it. Immediate priority?',
        options: [
          { key: 'A', label: 'Polish aesthetics of existing routes.' },
          { key: 'B', label: 'Add more visual references.' },
          { key: 'C', label: 'Revisit the link between insight and idea, then build a stronger visual interpretation.' },
          { key: 'D', label: 'Ask strategy for another insight.' }
        ],
        correctOptionKey: 'C',
        explanation: 'No amount of polish fixes a disconnected visual concept.'
      },
      {
        prompt: 'True or False: The most expensive production approach always delivers the strongest visual result.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Clarity of idea and smart craft regularly outperform bloated budgets.'
      },
      {
        prompt: 'Fill in the gap: Establishing standards and systems to maintain creative excellence across teams is creative __________.',
        options: [],
        correctOptionKey: 'Governance',
        explanation: 'Creative governance keeps quality high at scale.'
      },
      {
        prompt: 'Fill in the gap: A collection of visual references setting look, feel and atmosphere is a __________.',
        options: [],
        correctOptionKey: 'Moodboard|Mood board',
        explanation: 'Moodboards align teams and clients before production.'
      }
    ]
  },
  {
    slug: 'art-l5-executive-creative-vision',
    trackCode: 'ART_DIRECTION',
    level: 5,
    title: 'Executive Art Direction, Culture & Agency Vision',
    introduction:
      'Set department-wide creative vision, navigate cultural sensitivity risks, and elevate African creative standards globally.',
    scenarioPrompt:
      'SCENARIO — Global African Creative Reputation: You lead the Art Direction department and want the agency known for distinctive, internationally competitive work rooted in African perspectives while also shifting from "production studio" to strategic creative partner. Outline your top priorities for culture, talent, governance, and creative standards.',
    rubric: {
      creativeVision: 25,
      culturalIntelligence: 25,
      talentAndGovernance: 25,
      strategicPositioning: 25
    },
    baseReward: 45000,
    xpReward: 110,
    deadlineGameHours: 16,
    questions: [
      {
        prompt: 'A commercially attractive client brief raises cultural sensitivity and public-perception risks. Your responsibility?',
        options: [
          { key: 'A', label: 'Execute exactly as briefed.' },
          { key: 'B', label: 'Reject immediately.' },
          { key: 'C', label: 'Evaluate reputational/cultural implications, advise client and recommend a responsible creative approach.' },
          { key: 'D', label: 'Leave it entirely to account management.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Executive creative leaders protect both audience respect and brand reputation.'
      },
      {
        prompt: 'An agency makes visually impressive work but rarely wins awards or recognition. What should leadership inspect first?',
        options: [
          { key: 'A', label: 'Number of graphic designers.' },
          { key: 'B', label: 'Software spend.' },
          { key: 'C', label: 'Whether output shows originality, cultural relevance, strategic depth and distinctive problem-solving.' },
          { key: 'D', label: 'Volume of campaign materials.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Award-calibre work pairs craft with bold strategic originality.'
      },
      {
        prompt: 'Two Group Heads have clashing creative philosophies hurting morale and delivery. Best leadership move?',
        options: [
          { key: 'A', label: 'Let them compete.' },
          { key: 'B', label: 'Separate them into different departments.' },
          { key: 'C', label: 'Establish a common creative vision, facilitate alignment and define clear decision authority.' },
          { key: 'D', label: 'Make every creative decision yourself.' }
        ],
        correctOptionKey: 'C',
        explanation: 'Shared vision and clear authority channel diverse styles productively.'
      },
      {
        prompt: 'True or False: Creative leadership is primarily about personally executing every key visual.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'Leaders elevate systems, vision, and talent across the entire department.'
      },
      {
        prompt: 'Fill in the gap: Developing future leaders to ensure continuity in critical roles is __________ planning.',
        options: [],
        correctOptionKey: 'Succession',
        explanation: 'Succession planning sustains agency excellence long-term.'
      },
      {
        prompt: 'Fill in the gap: Translating long-term business ambitions into inspiring creative direction is creative __________.',
        options: [],
        correctOptionKey: 'Vision',
        explanation: 'Creative vision unites multidisciplinary teams.'
      }
    ]
  }
];

async function main() {
  console.log('[seed-briefs] Loading career tracks & job roles...');
  const tracks = await prisma.careerTrack.findMany({
    include: { jobRoles: true }
  });
  const trackByCode = new Map(tracks.map((t) => [t.code, t]));

  // 1. Upsert Layer 1: Brief -> BriefVersion (v1, isCurrent=true) -> BriefQuestions
  const briefIdBySlug = new Map<string, string>();
  let totalQuestions = 0;

  SEED_BRIEFS.forEach(validateQuestionCount);

  for (const spec of SEED_BRIEFS) {
    const track = trackByCode.get(spec.trackCode);
    if (!track) {
      console.warn(`[seed-briefs] Track ${spec.trackCode} not found, skipping ${spec.slug}`);
      continue;
    }

    const brief = await prisma.brief.upsert({
      where: { slug: spec.slug },
      update: {
        category: BriefCategory.ROLE_SPECIFIC,
        careerTrackId: track.id,
        minLevel: spec.level,
        status: BriefStatus.ACTIVE
      },
      create: {
        slug: spec.slug,
        category: BriefCategory.ROLE_SPECIFIC,
        careerTrackId: track.id,
        minLevel: spec.level,
        status: BriefStatus.ACTIVE
      }
    });
    briefIdBySlug.set(spec.slug, brief.id);

    const version = await prisma.briefVersion.upsert({
      where: {
        briefId_versionNumber: {
          briefId: brief.id,
          versionNumber: 1
        }
      },
      update: {
        isCurrent: true,
        title: spec.title,
        introduction: spec.introduction,
        instructions: spec.scenarioPrompt,
        format: spec.format ?? BriefFormat.CREATIVE_SUBMISSION,
        evaluationMethod: spec.evaluationMethod ?? EvaluationMethod.HYBRID,
        difficulty: Math.min(5, Math.max(1, spec.level)),
        baseReward: spec.baseReward,
        xpReward: spec.xpReward,
        deadlineGameHours: spec.deadlineGameHours,
        rubricSnapshot: spec.rubric,
        referenceSnapshot: spec.referenceNotes ?? null
      },
      create: {
        briefId: brief.id,
        versionNumber: 1,
        isCurrent: true,
        title: spec.title,
        introduction: spec.introduction,
        instructions: spec.scenarioPrompt,
        format: spec.format ?? BriefFormat.CREATIVE_SUBMISSION,
        evaluationMethod: spec.evaluationMethod ?? EvaluationMethod.HYBRID,
        difficulty: Math.min(5, Math.max(1, spec.level)),
        baseReward: spec.baseReward,
        xpReward: spec.xpReward,
        deadlineGameHours: spec.deadlineGameHours,
        rubricSnapshot: spec.rubric,
        referenceSnapshot: spec.referenceNotes ?? null
      }
    });

    for (let idx = 0; idx < spec.questions.length; idx++) {
      const q = spec.questions[idx];
      await prisma.briefQuestion.upsert({
        where: {
          briefVersionId_orderIndex: {
            briefVersionId: version.id,
            orderIndex: idx + 1
          }
        },
        update: {
          prompt: q.prompt,
          options: q.options,
          correctOptionKey: q.correctOptionKey,
          explanation: q.explanation,
          points: q.points ?? 10
        },
        create: {
          briefVersionId: version.id,
          orderIndex: idx + 1,
          prompt: q.prompt,
          options: q.options,
          correctOptionKey: q.correctOptionKey,
          explanation: q.explanation,
          points: q.points ?? 10
        }
      });
      totalQuestions += 1;
    }

    await prisma.briefQuestion.deleteMany({
      where: {
        briefVersionId: version.id,
        orderIndex: {
          gt: spec.questions.length
        }
      }
    });
  }

  // 2. Upsert Layer 2: AssessmentSet + AssessmentSetItems for every JobRole across all 5 tracks (L1–L8)
  let totalSets = 0;
  let totalItems = 0;

  for (const track of tracks) {
    for (const role of track.jobRoles) {
      // Levels 6–8 inherit Level 5 executive briefs until dedicated L6–L8 banks are added
      const effectiveLevel = Math.min(5, Math.max(1, role.level));
      const matchingSpecs = SEED_BRIEFS.filter(
        (s) => s.trackCode === track.code && (s.level === effectiveLevel || s.allLevels)
      );
      if (matchingSpecs.length === 0) continue;

      const assessmentSet = await prisma.assessmentSet.upsert({
        where: {
          jobRoleId_versionNumber: {
            jobRoleId: role.id,
            versionNumber: 1
          }
        },
        update: {
          isCurrent: true,
          title: `${role.gradeLevel} · ${track.name} Competency Assessment`,
          description: `Complete all mandatory briefs and achieve an aggregate score of 90%–100% (with at least 75% weekday check-in attendance) to qualify for promotion from ${role.title}.`,
          passingAggregateScore: 90,
          minAttendancePercent: 75,
          status: BriefStatus.ACTIVE
        },
        create: {
          jobRoleId: role.id,
          versionNumber: 1,
          isCurrent: true,
          title: `${role.gradeLevel} · ${track.name} Competency Assessment`,
          description: `Complete all mandatory briefs and achieve an aggregate score of 90%–100% (with at least 75% weekday check-in attendance) to qualify for promotion from ${role.title}.`,
          passingAggregateScore: 90,
          minAttendancePercent: 75,
          status: BriefStatus.ACTIVE
        }
      });
      totalSets += 1;

      for (let i = 0; i < matchingSpecs.length; i++) {
        const spec = matchingSpecs[i];
        const briefId = briefIdBySlug.get(spec.slug);
        if (!briefId) continue;

        await prisma.assessmentSetItem.upsert({
          where: {
            assessmentSetId_briefId: {
              assessmentSetId: assessmentSet.id,
              briefId
            }
          },
          update: {
            orderIndex: i + 1,
            isMandatory: true,
            weight: 1.0,
            maxAttempts: 3,
            minPassingScore: 75
          },
          create: {
            assessmentSetId: assessmentSet.id,
            briefId,
            orderIndex: i + 1,
            isMandatory: true,
            weight: 1.0,
            maxAttempts: 3,
            minPassingScore: 75
          }
        });
        totalItems += 1;
      }
    }
  }

  console.log(
    `[seed-briefs] Done! Seeded ${briefIdBySlug.size} briefs, ${totalQuestions} objective questions (+1 written scenario each), ${totalSets} assessment sets, and ${totalItems} assessment set items.`
  );
}

main()
  .catch((err) => {
    console.error('[seed-briefs] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
