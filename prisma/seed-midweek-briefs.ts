import {
  BriefCategory,
  BriefFormat,
  BriefStatus,
  EvaluationMethod,
  PrismaClient
} from '@prisma/client';

const prisma = new PrismaClient();

interface MidweekQuestionSeed {
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  explanation: string;
}

interface MidweekBriefSeed {
  slug: string;
  title: string;
  introduction: string;
  instructions: string;
  questions: MidweekQuestionSeed[];
}

const TF_OPTIONS = [
  { key: 'True', label: 'True' },
  { key: 'False', label: 'False' }
];

const MAX_QUESTIONS_PER_BRIEF = 10;

const MIDWEEK_BRIEFS: MidweekBriefSeed[] = [
  {
    slug: 'midweek-x3m-heritage-1',
    title: 'Mid-Week Pulse: X3M Ideas Heritage & Group',
    introduction:
      'A quick mid-week agency culture & heritage sprint on X3M Ideas and its leadership. Score 75%+ to earn ₦20,000 and boost your performance review.',
    instructions:
      'Answer all 10 questions below accurately. You have up to 2 retries if you score below 75%.',
    questions: [
      {
        prompt: 'In what year was X3M Ideas founded?',
        options: [
          { key: 'A', label: '2010' },
          { key: 'B', label: '2012' },
          { key: 'C', label: '2014' },
          { key: 'D', label: '2015' }
        ],
        correctOptionKey: 'B',
        explanation: 'X3M Ideas was founded in 2012 in Lagos, Nigeria.'
      },
      {
        prompt: 'Who founded X3M Ideas?',
        options: [
          { key: 'A', label: 'Lolu Akinwunmi' },
          { key: 'B', label: 'Steve Babaeko' },
          { key: 'C', label: 'Obi Asika' },
          { key: 'D', label: 'Udeme Ufot' }
        ],
        correctOptionKey: 'B',
        explanation: 'Steve Babaeko is the Founder and Group CEO of X3M Ideas.'
      },
      {
        prompt: 'In which month and year did X3M Ideas officially commence operations?',
        options: [
          { key: 'A', label: 'January 2012' },
          { key: 'B', label: 'June 2012' },
          { key: 'C', label: 'August 2012' },
          { key: 'D', label: 'December 2012' }
        ],
        correctOptionKey: 'C',
        explanation: 'X3M Ideas officially opened its doors in August 2012.'
      },
      {
        prompt: 'Before founding X3M Ideas, Steve Babaeko served as Creative Director at which agency?',
        options: [
          { key: 'A', label: 'Insight Publicis' },
          { key: 'B', label: '141 Worldwide' },
          { key: 'C', label: 'DDB Lagos' },
          { key: 'D', label: 'Prima Garnet Ogilvy' }
        ],
        correctOptionKey: 'B',
        explanation: 'Steve Babaeko served as Creative Director at 141 Worldwide before founding X3M Ideas.'
      },
      {
        prompt: 'Which agency did Steve Babaeko begin his advertising career with?',
        options: [
          { key: 'A', label: 'MC&A Saatchi & Saatchi' },
          { key: 'B', label: "Noah's Ark" },
          { key: 'C', label: 'Insight Communications' },
          { key: 'D', label: 'SO&U' }
        ],
        correctOptionKey: 'A',
        explanation: 'Steve Babaeko started his advertising career at MC&A Saatchi & Saatchi.'
      },
      {
        prompt: 'What did Steve Babaeko study at university?',
        options: [
          { key: 'A', label: 'Mass Communication' },
          { key: 'B', label: 'Fine Arts' },
          { key: 'C', label: 'Theatre Arts' },
          { key: 'D', label: 'English Language' }
        ],
        correctOptionKey: 'C',
        explanation: 'Steve Babaeko studied Theatre Arts at Ahmadu Bello University, Zaria.'
      },
      {
        prompt: "Which of the following is the name of X3M Ideas' music business?",
        options: [
          { key: 'A', label: 'X3M Sounds' },
          { key: 'B', label: 'X3M Music' },
          { key: 'C', label: 'X3M Records' },
          { key: 'D', label: 'X3M Entertainment' }
        ],
        correctOptionKey: 'B',
        explanation: 'X3M Music is the music arm of the X3M Group.'
      },
      {
        prompt: 'What is the name of the production business associated with the X3M Group?',
        options: [
          { key: 'A', label: 'Zero Degrees Productions' },
          { key: 'B', label: 'Creative House Studios' },
          { key: 'C', label: 'X3M Studios' },
          { key: 'D', label: 'First Take Productions' }
        ],
        correctOptionKey: 'A',
        explanation: 'Zero Degrees Productions is the production company within the X3M Group.'
      },
      {
        prompt: 'True or False: X3M Ideas was founded in Lagos, Nigeria.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'X3M Ideas was founded in Lagos, Nigeria, in 2012.'
      },
      {
        prompt: 'True or False: Steve Babaeko is the Founder and Group CEO of X3M Ideas.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Steve Babaeko founded X3M Ideas and leads the group as Group CEO.'
      }
    ]
  },
  {
    slug: 'midweek-x3m-lagos-industry-2',
    title: 'Mid-Week Pulse: X3M Footprint & Nigerian Ad Industry',
    introduction:
      'Test your knowledge of X3M Ideas milestones, Nigerian advertising bodies, and core marketing terms. Pass at 75%+ to earn ₦20,000.',
    instructions: 'Answer all 10 questions below. Passing contributes directly to your promotion review.',
    questions: [
      {
        prompt: 'Where is X3M Ideas headquartered?',
        options: [
          { key: 'A', label: 'Abuja' },
          { key: 'B', label: 'Port Harcourt' },
          { key: 'C', label: 'Lagos' },
          { key: 'D', label: 'Accra' }
        ],
        correctOptionKey: 'C',
        explanation: 'X3M Ideas is headquartered in Lagos, Nigeria.'
      },
      {
        prompt: 'Which country did X3M Ideas expand into after establishing itself in Nigeria?',
        options: [
          { key: 'A', label: 'Ghana' },
          { key: 'B', label: 'Zambia' },
          { key: 'C', label: 'Kenya' },
          { key: 'D', label: 'Rwanda' }
        ],
        correctOptionKey: 'B',
        explanation: 'X3M Ideas expanded into Zambia as part of its pan-African growth.'
      },
      {
        prompt: 'X3M Ideas became the first agency in which region to win a Cannes Lion?',
        options: [
          { key: 'A', label: 'East Africa' },
          { key: 'B', label: 'Southern Africa' },
          { key: 'C', label: 'West Africa' },
          { key: 'D', label: 'North Africa' }
        ],
        correctOptionKey: 'C',
        explanation: 'X3M Ideas made history as the first agency in West Africa to win a Cannes Lion.'
      },
      {
        prompt: "Which of these individuals is listed as Creative Director on X3M Ideas' official website?",
        options: [
          { key: 'A', label: 'Sola Mosuro' },
          { key: 'B', label: 'Steve Babaeko' },
          { key: 'C', label: 'Ayoade Aderoju' },
          { key: 'D', label: 'David Odey' }
        ],
        correctOptionKey: 'A',
        explanation: 'Sola Mosuro serves as Creative Director at X3M Ideas.'
      },
      {
        prompt: 'What does LAIF stand for?',
        options: [
          { key: 'A', label: 'Lagos Advertising and Ideas Festival' },
          { key: 'B', label: 'Leading Advertising Industry Forum' },
          { key: 'C', label: 'Lagos Association of International Firms' },
          { key: 'D', label: 'League of African Ideas and Films' }
        ],
        correctOptionKey: 'A',
        explanation: 'LAIF stands for Lagos Advertising and Ideas Festival, organized by AAAN.'
      },
      {
        prompt: 'Which organisation represents advertising agencies in Nigeria?',
        options: [
          { key: 'A', label: 'APCON' },
          { key: 'B', label: 'AAAN' },
          { key: 'C', label: 'ADVAN' },
          { key: 'D', label: 'ARCON' }
        ],
        correctOptionKey: 'B',
        explanation: 'AAAN (Association of Advertising Agencies of Nigeria) represents agencies in Nigeria.'
      },
      {
        prompt: 'What is the primary purpose of advertising?',
        options: [
          { key: 'A', label: 'To make products look expensive' },
          { key: 'B', label: 'To communicate value, shape perception and encourage action' },
          { key: 'C', label: 'To entertain audiences without a business objective' },
          { key: 'D', label: "To imitate competitors' communication" }
        ],
        correctOptionKey: 'B',
        explanation: 'Effective advertising communicates value, shapes perception, and drives measurable action.'
      },
      {
        prompt: 'What does USP stand for in advertising?',
        options: [
          { key: 'A', label: 'Unique Selling Proposition' },
          { key: 'B', label: 'Universal Sales Promotion' },
          { key: 'C', label: 'United Strategic Positioning' },
          { key: 'D', label: 'Unique Service Package' }
        ],
        correctOptionKey: 'A',
        explanation: 'USP stands for Unique Selling Proposition �?" the distinct benefit that sets a brand apart.'
      },
      {
        prompt: 'True or False: X3M Ideas is headquartered in Lagos, Nigeria.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'X3M Ideas is headquartered in Lagos, Nigeria.'
      },
      {
        prompt: 'True or False: LAIF stands for Lagos Advertising and Ideas Festival.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'LAIF is the Lagos Advertising and Ideas Festival, organised by AAAN.'
      }
    ]
  },
  {
    slug: 'midweek-agency-fundamentals-3',
    title: 'Mid-Week Pulse: Briefs, Insights & Positioning',
    introduction:
      'Sharpen your agency fundamentals across target audiences, consumer insights, AIDA, ATL/BTL, and brand consistency. Earn ₦20,000 on pass.',
    instructions: 'Answer all 10 questions below accurately. Pass mark is 75%.',
    questions: [
      {
        prompt: 'In marketing, a target audience refers to:',
        options: [
          { key: 'A', label: 'Everyone who uses social media' },
          { key: 'B', label: 'The specific group a brand intends to reach' },
          { key: 'C', label: 'The people who work for an advertising agency' },
          { key: 'D', label: 'Only existing customers of a brand' }
        ],
        correctOptionKey: 'B',
        explanation: 'A target audience is the defined group of consumers a brand deliberately speaks to.'
      },
      {
        prompt: 'What is a consumer insight?',
        options: [
          { key: 'A', label: 'A list of product features' },
          { key: 'B', label: 'A deep understanding of consumer motivations, behaviours and unmet needs' },
          { key: 'C', label: "A report showing only the brand's sales figures" },
          { key: 'D', label: "A summary of competitors' advertising budgets" }
        ],
        correctOptionKey: 'B',
        explanation: 'Consumer insights uncover the real human truth behind why people think and act.'
      },
      {
        prompt: 'What is the primary function of a creative brief?',
        options: [
          { key: 'A', label: 'To provide a guide for the creative team, outlining objectives, audience, message and deliverables' },
          { key: 'B', label: "To determine the agency's monthly expenses" },
          { key: 'C', label: 'To document only the final campaign artwork' },
          { key: 'D', label: 'To list every competitor in the market' }
        ],
        correctOptionKey: 'A',
        explanation: 'The creative brief aligns strategy and creative on who we are talking to, what to say, and what to deliver.'
      },
      {
        prompt: 'What does AIDA stand for?',
        options: [
          { key: 'A', label: 'Awareness, Interest, Decision, Awareness' },
          { key: 'B', label: 'Attention, Interest, Desire, Action' },
          { key: 'C', label: 'Attention, Interaction, Decision, Advertising' },
          { key: 'D', label: 'Awareness, Influence, Desire, Attraction' }
        ],
        correctOptionKey: 'B',
        explanation: 'AIDA maps the classic persuasion funnel: Attention, Interest, Desire, Action.'
      },
      {
        prompt: 'Brand positioning refers to:',
        options: [
          { key: 'A', label: "Where a brand's office is located" },
          { key: 'B', label: 'How a brand wants to be perceived in relation to competitors' },
          { key: 'C', label: 'The number of products a brand sells' },
          { key: 'D', label: "The visual size of a brand's logo" }
        ],
        correctOptionKey: 'B',
        explanation: 'Positioning defines the distinctive space a brand occupies in consumers’ minds versus alternatives.'
      },
      {
        prompt: 'Which statement best describes Above-the-Line (ATL) advertising?',
        options: [
          { key: 'A', label: 'It focuses exclusively on one-to-one sales' },
          { key: 'B', label: 'It uses mass media to reach a broad audience' },
          { key: 'C', label: 'It involves only in-store promotions' },
          { key: 'D', label: 'It is limited to influencer marketing' }
        ],
        correctOptionKey: 'B',
        explanation: 'ATL uses mass-reach channels such as TV, radio, print, and outdoor billboards.'
      },
      {
        prompt: 'Which of the following is an example of Below-the-Line (BTL) advertising?',
        options: [
          { key: 'A', label: 'A national television commercial' },
          { key: 'B', label: 'A nationwide radio campaign' },
          { key: 'C', label: 'A product sampling activation in a shopping mall' },
          { key: 'D', label: 'A newspaper advert reaching a mass audience' }
        ],
        correctOptionKey: 'C',
        explanation: 'BTL covers targeted, experiential, and direct activations like mall product sampling.'
      },
      {
        prompt: 'In advertising, what is a Key Visual?',
        options: [
          { key: 'A', label: "The central visual expression that represents a campaign's creative idea" },
          { key: 'B', label: "The agency's official logo" },
          { key: 'C', label: 'A list of campaign media placements' },
          { key: 'D', label: 'The final report showing campaign performance' }
        ],
        correctOptionKey: 'A',
        explanation: 'A Key Visual (KV) is the anchor visual that carries the campaign idea across formats.'
      },
      {
        prompt: 'What does brand consistency mean?',
        options: [
          { key: 'A', label: 'Using the same advert on every platform' },
          { key: 'B', label: 'Maintaining a recognisable and coherent brand identity and message across touchpoints' },
          { key: 'C', label: "Never changing a brand's communication strategy" },
          { key: 'D', label: 'Using only one colour in every campaign' }
        ],
        correctOptionKey: 'B',
        explanation: 'Consistency builds memory structures by keeping brand cues and voice coherent everywhere.'
      },
      {
        prompt: 'True or False: A target audience is the specific group of consumers a brand intends to reach.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'A target audience is the clearly defined group a brand deliberately speaks to.'
      }
    ]
  },
  {
    slug: 'midweek-creative-craft-4',
    title: 'Mid-Week Pulse: Ideas, Craft & Visual Design',
    introduction:
      'Keep your creative instincts sharp across campaign ideas, emotional insights, tone of voice, and art direction principles. Pass at 75%+ for ₦20,000.',
    instructions: 'Answer all 10 questions below accurately.',
    questions: [
      {
        prompt: "Which of the following best describes an advertising agency's role in building a brand?",
        options: [
          { key: 'A', label: 'Creating attractive designs without considering business objectives' },
          { key: 'B', label: "Connecting a brand's business objectives with relevant consumer communication" },
          { key: 'C', label: "Managing only the brand's social media accounts" },
          { key: 'D', label: 'Producing adverts without conducting research' }
        ],
        correctOptionKey: 'B',
        explanation: 'Great agencies bridge commercial objectives with culturally resonant consumer communication.'
      },
      {
        prompt: 'What is the difference between a campaign idea and an execution?',
        options: [
          { key: 'A', label: 'They mean exactly the same thing' },
          { key: 'B', label: 'The idea is the central creative thought, while execution is how that thought is brought to life' },
          { key: 'C', label: "The idea is the artwork, while execution is the client's brief" },
          { key: 'D', label: 'Execution is always more important than the idea' }
        ],
        correctOptionKey: 'B',
        explanation: 'One big idea can live across many executions (TV, outdoor, social, experiential).'
      },
      {
        prompt: 'Which of these is the strongest example of an emotional consumer insight?',
        options: [
          { key: 'A', label: 'Nigerians buy soft drinks every day' },
          { key: 'B', label: 'Most consumers prefer affordable products' },
          { key: 'C', label: 'People sometimes buy a familiar drink because it reminds them of moments they shared with friends' },
          { key: 'D', label: 'The brand has three flavours' }
        ],
        correctOptionKey: 'C',
        explanation: 'Option C uncovers an emotional motivation tied to belonging and nostalgia.'
      },
      {
        prompt: 'What is the main purpose of a mood board during the creative process?',
        options: [
          { key: 'A', label: 'To present the final campaign results' },
          { key: 'B', label: 'To establish the visual direction, tone and aesthetic of an idea' },
          { key: 'C', label: 'To determine the campaign budget' },
          { key: 'D', label: 'To replace the creative brief' }
        ],
        correctOptionKey: 'B',
        explanation: 'Mood boards align internal teams and clients on visual look, feel, and aesthetic early.'
      },
      {
        prompt: "Which of the following best describes a brand's tone of voice?",
        options: [
          { key: 'A', label: 'The volume at which a brand speaks in a commercial' },
          { key: 'B', label: 'The consistent personality and manner reflected in its communication' },
          { key: 'C', label: 'The font used in its logo' },
          { key: 'D', label: 'The number of words used in its tagline' }
        ],
        correctOptionKey: 'B',
        explanation: 'Tone of voice is how a brand sounds consistently across headlines, captions, and scripts.'
      },
      {
        prompt: 'What is the primary role of typography in art direction?',
        options: [
          { key: 'A', label: 'To fill empty spaces in a design' },
          { key: 'B', label: 'To improve readability, establish hierarchy and communicate personality' },
          { key: 'C', label: 'To make every design look similar' },
          { key: 'D', label: 'To replace the need for imagery' }
        ],
        correctOptionKey: 'B',
        explanation: 'Typography guides the eye, clarifies hierarchy, and conveys brand character.'
      },
      {
        prompt: 'Which principle of design refers to the distribution of visual weight within a composition?',
        options: [
          { key: 'A', label: 'Contrast' },
          { key: 'B', label: 'Balance' },
          { key: 'C', label: 'Repetition' },
          { key: 'D', label: 'Proximity' }
        ],
        correctOptionKey: 'B',
        explanation: 'Balance governs how visual weight is distributed symmetrically or asymmetrically.'
      },
      {
        prompt: 'In visual communication, what does contrast help achieve?',
        options: [
          { key: 'A', label: 'It makes every element look identical' },
          { key: 'B', label: 'It creates distinction and helps important elements stand out' },
          { key: 'C', label: 'It removes hierarchy from a design' },
          { key: 'D', label: 'It ensures all elements have the same visual weight' }
        ],
        correctOptionKey: 'B',
        explanation: 'Contrast creates visual separation so key messages grab attention immediately.'
      },
      {
        prompt: 'True or False: A mood board helps establish the visual direction, tone and aesthetic of an idea.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Mood boards align teams and clients on the visual look, feel and aesthetic early.'
      },
      {
        prompt: 'True or False: Contrast in visual communication helps important elements stand out.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Contrast creates distinction and directs attention to the most important elements.'
      }
    ]
  },
  {
    slug: 'midweek-integrated-vocab-5',
    title: 'Mid-Week Pulse: Integrated Marketing & Agency Vocabulary',
    introduction:
      'A fast-paced mix of MCQs, True/False and Fill-in-the-Gap essentials every X3M Ideas professional should have at their fingertips. Earn ₦20,000 on pass.',
    instructions: 'Complete all 10 questions (including the 5 Fill-in-the-Gap terms). Pass mark is 75%.',
    questions: [
      {
        prompt: 'What is the purpose of a call to action (CTA) in an advertisement?',
        options: [
          { key: 'A', label: "To explain the agency's creative process" },
          { key: 'B', label: 'To tell the audience what action to take next' },
          { key: 'C', label: 'To introduce the art director' },
          { key: 'D', label: 'To list all the product features' }
        ],
        correctOptionKey: 'B',
        explanation: 'A clear CTA directs the audience to the next desired step (buy, sign up, visit, share).'
      },
      {
        prompt: 'Which of the following is an example of an integrated marketing campaign?',
        options: [
          { key: 'A', label: 'Running a television advert without any supporting activity' },
          { key: 'B', label: 'Using social media, outdoor, radio, influencer and experiential channels to communicate one campaign idea' },
          { key: 'C', label: 'Creating different campaign messages for every platform without a unifying idea' },
          { key: 'D', label: "Posting only on the brand's website" }
        ],
        correctOptionKey: 'B',
        explanation: 'Integrated campaigns unify multiple channels around one cohesive big idea.'
      },
      {
        prompt: 'Fill in the gap: The process of studying consumers, competitors and market conditions before developing a campaign is known as __________.',
        options: [],
        correctOptionKey: 'Research|Market research|Consumer research',
        explanation: 'Research grounds creative and strategic decisions in real market truth.'
      },
      {
        prompt: "Fill in the gap: The short phrase or memorable line that captures a brand or campaign's message is commonly known as a __________.",
        options: [],
        correctOptionKey: 'Tagline|Slogan|Tagline / Slogan',
        explanation: 'A tagline or slogan distills a brand or campaign promise into a memorable line.'
      },
      {
        prompt: "Fill in the gap: The deliberate arrangement of visual elements to guide the viewer's attention is called visual __________.",
        options: [],
        correctOptionKey: 'Hierarchy|Visual hierarchy',
        explanation: 'Visual hierarchy determines what the viewer notices first, second, and third.'
      },
      {
        prompt: "Fill in the gap: A campaign's ability to reach the same audience across multiple communication channels is part of an __________ marketing approach.",
        options: [],
        correctOptionKey: 'Integrated|Integrated marketing',
        explanation: 'An integrated marketing approach connects touchpoints around a single brand narrative.'
      },
      {
        prompt: 'Fill in the gap: The unique combination of colours, typography, imagery and other visual elements that identifies a brand is its visual __________.',
        options: [],
        correctOptionKey: 'Identity|Visual identity',
        explanation: 'Visual identity makes a brand instantly recognisable across every touchpoint.'
      },
      {
        prompt: 'A client asks for a campaign that will make a new product launch stand out in a highly competitive market. What should the creative team establish first?',
        options: [
          { key: 'A', label: 'The number of artworks required' },
          { key: 'B', label: 'A strong consumer insight and a distinctive creative proposition' },
          { key: 'C', label: 'The font size for the headline' },
          { key: 'D', label: 'The number of influencers to engage' }
        ],
        correctOptionKey: 'B',
        explanation: 'Breakthrough launches begin with a sharp consumer insight and distinctive proposition.'
      },
      {
        prompt: 'True or False: A clear call to action tells the audience what action to take next.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'A strong CTA directs the audience to the next desired step.'
      },
      {
        prompt: 'True or False: An integrated marketing campaign uses multiple channels to communicate one campaign idea.',
        options: TF_OPTIONS,
        correctOptionKey: 'True',
        explanation: 'Integrated campaigns unify multiple channels around one cohesive idea.'
      }
    ]
  },
  {
    slug: 'midweek-client-room-judgment-6',
    title: 'Mid-Week Pulse: Client Room Judgment, Media & ROI',
    introduction:
      'Navigate real-world agency scenarios — clarifying briefs, defending bold ideas, media metrics, and post-campaign evaluation. Earn ₦20,000 on pass.',
    instructions: 'Answer all 10 agency judgment questions below. Pass mark is 75%.',
    questions: [
      {
        prompt: 'You receive a brief with several objectives, but the client has not identified the most important one. What should you do?',
        options: [
          { key: 'A', label: 'Begin designing based on your personal interpretation' },
          { key: 'B', label: 'Ask the client to clarify the primary business and communication objective' },
          { key: 'C', label: 'Ignore the objectives and focus on aesthetics' },
          { key: 'D', label: 'Develop several unrelated campaign ideas' }
        ],
        correctOptionKey: 'B',
        explanation: 'Clarifying the #1 objective upfront prevents wasted creative rounds and misaligned work.'
      },
      {
        prompt: 'A campaign visual looks beautiful, but the audience cannot immediately understand what the brand is communicating. What is the most likely problem?',
        options: [
          { key: 'A', label: 'The design has too much colour' },
          { key: 'B', label: 'The visual lacks clarity and effective communication hierarchy' },
          { key: 'C', label: 'The artwork is too creative' },
          { key: 'D', label: 'The logo is too small to be noticed' }
        ],
        correctOptionKey: 'B',
        explanation: 'Aesthetics without clear communication hierarchy fail to land the message.'
      },
      {
        prompt: "Your team has developed a strong campaign idea, but the proposed execution does not fit the brand's identity. What should you do?",
        options: [
          { key: 'A', label: 'Abandon the campaign idea immediately' },
          { key: 'B', label: 'Adapt the execution to fit the brand while preserving the strength of the central idea' },
          { key: 'C', label: 'Ignore the brand guidelines' },
          { key: 'D', label: 'Use the same execution regardless of the brand' }
        ],
        correctOptionKey: 'B',
        explanation: 'Preserve the winning core idea while tailoring execution to the brand’s world and guidelines.'
      },
      {
        prompt: 'A client rejects a creative concept because it is different from what competitors are doing. What is the best response?',
        options: [
          { key: 'A', label: "Immediately copy the competitors' approach" },
          { key: 'B', label: 'Defend the idea with its strategic thinking, consumer relevance and expected impact' },
          { key: 'C', label: 'Insist that the client does not understand creativity' },
          { key: 'D', label: 'Remove every unconventional element' }
        ],
        correctOptionKey: 'B',
        explanation: 'Differentiation is a competitive advantage — back bold work with strategic evidence.'
      },
      {
        prompt: 'What is the main difference between reach and frequency in media planning?',
        options: [
          { key: 'A', label: 'Reach measures how many times an advert is seen, while frequency measures how many people see it' },
          { key: 'B', label: 'Reach measures the number of unique people exposed, while frequency measures how often they are exposed' },
          { key: 'C', label: 'Both terms mean the same thing' },
          { key: 'D', label: 'Reach measures engagement, while frequency measures sales' }
        ],
        correctOptionKey: 'B',
        explanation: 'Reach = unique audience exposed; Frequency = average number of exposures per person.'
      },
      {
        prompt: "Which of the following best describes a campaign's return on investment (ROI)?",
        options: [
          { key: 'A', label: 'The number of creative concepts presented' },
          { key: 'B', label: 'The value generated in relation to the resources invested' },
          { key: 'C', label: 'The total number of people employed by the agency' },
          { key: 'D', label: 'The number of media channels used' }
        ],
        correctOptionKey: 'B',
        explanation: 'ROI measures commercial value delivered relative to the budget and resources spent.'
      },
      {
        prompt: 'A brand wants to create a campaign that people will voluntarily share and discuss online. Which quality is most important to consider?',
        options: [
          { key: 'A', label: 'Making the advert as long as possible' },
          { key: 'B', label: 'Creating a relevant, engaging and culturally resonant idea' },
          { key: 'C', label: 'Using as many hashtags as possible' },
          { key: 'D', label: 'Including every product feature in the message' }
        ],
        correctOptionKey: 'B',
        explanation: 'People share ideas that feel culturally true, emotionally engaging, and worth talking about.'
      },
      {
        prompt: 'What is the purpose of a post-campaign evaluation?',
        options: [
          { key: 'A', label: 'To determine which team member worked hardest' },
          { key: 'B', label: 'To assess campaign performance against its objectives and identify learnings' },
          { key: 'C', label: 'To decide whether the agency should change its logo' },
          { key: 'D', label: 'To replace the original creative brief' }
        ],
        correctOptionKey: 'B',
        explanation: 'Post-campaign reviews measure results against KPIs and turn data into sharper future work.'
      },
      {
        prompt: "As a senior creative, you notice that a team member's design is visually strong but does not solve the problem outlined in the brief. What is the most appropriate action?",
        options: [
          { key: 'A', label: 'Approve it because the design looks good' },
          { key: 'B', label: 'Guide the team member to revisit the brief and strengthen the connection between the design and the communication objective' },
          { key: 'C', label: 'Ask the team member to add more graphic elements' },
          { key: 'D', label: 'Present it to the client without further discussion' }
        ],
        correctOptionKey: 'B',
        explanation: 'Mentorship and brief discipline ensure craft always serves the communication objective.'
      },
      {
        prompt: 'True or False: When a brief has several objectives, the creative team should assume which one matters most instead of asking the client to clarify.',
        options: TF_OPTIONS,
        correctOptionKey: 'False',
        explanation: 'The team should ask the client to clarify the primary business and communication objective before starting work.'
      }
    ]
  }
];

async function main() {
  console.log('[seed-midweek-briefs] Seeding 6 Mid-Week Generic Briefs...');

  let totalQuestions = 0;

  for (const spec of MIDWEEK_BRIEFS) {
    if (spec.questions.length > MAX_QUESTIONS_PER_BRIEF) {
      throw new Error(
        `[seed-midweek-briefs] ${spec.slug} has ${spec.questions.length} questions; maximum allowed is ${MAX_QUESTIONS_PER_BRIEF}`
      );
    }

    const brief = await prisma.brief.upsert({
      where: { slug: spec.slug },
      update: {
        category: BriefCategory.GENERAL,
        careerTrackId: null,
        status: BriefStatus.ACTIVE
      },
      create: {
        slug: spec.slug,
        category: BriefCategory.GENERAL,
        careerTrackId: null,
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
        title: spec.title,
        introduction: spec.introduction,
        instructions: spec.instructions,
        format: BriefFormat.TRIVIA,
        evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
        difficulty: 1,
        baseReward: 20000,
        xpReward: 40,
        deadlineGameHours: 72,
        rubricSnapshot: { agencyKnowledge: 100 }
      },
      create: {
        briefId: brief.id,
        versionNumber: 1,
        isCurrent: true,
        title: spec.title,
        introduction: spec.introduction,
        instructions: spec.instructions,
        format: BriefFormat.TRIVIA,
        evaluationMethod: EvaluationMethod.OBJECTIVE_DETERMINISTIC,
        difficulty: 1,
        baseReward: 20000,
        xpReward: 40,
        deadlineGameHours: 72,
        rubricSnapshot: { agencyKnowledge: 100 }
      }
    });

    for (let i = 0; i < spec.questions.length; i++) {
      const q = spec.questions[i];
      await prisma.briefQuestion.upsert({
        where: {
          briefVersionId_orderIndex: {
            briefVersionId: version.id,
            orderIndex: i + 1
          }
        },
        update: {
          prompt: q.prompt,
          options: q.options,
          correctOptionKey: q.correctOptionKey,
          explanation: q.explanation,
          points: 10
        },
        create: {
          briefVersionId: version.id,
          orderIndex: i + 1,
          prompt: q.prompt,
          options: q.options,
          correctOptionKey: q.correctOptionKey,
          explanation: q.explanation,
          points: 10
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

  // Also ensure all track-specific weekly briefs have a 7 in-game day (168h) deadline
  await prisma.briefVersion.updateMany({
    where: {
      brief: { category: BriefCategory.ROLE_SPECIFIC }
    },
    data: {
      deadlineGameHours: 168
    }
  });

  console.log(
    `[seed-midweek-briefs] Done! Seeded ${MIDWEEK_BRIEFS.length} Mid-Week Generic Briefs (${totalQuestions} questions, ₦20,000 reward each) and set weekly track brief deadlines to 7 in-game days (168h).`
  );
}

main()
  .catch((err) => {
    console.error('[seed-midweek-briefs] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
