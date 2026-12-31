export interface CopywritingBankQuestion {
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  explanation: string;
}

const TF_OPTIONS = [
  { key: 'True', label: 'True' },
  { key: 'False', label: 'False' }
];

const mcq = (
  prompt: string,
  a: string,
  b: string,
  c: string,
  d: string,
  correctOptionKey: string,
  explanation: string
): CopywritingBankQuestion => ({
  prompt,
  options: [
    { key: 'A', label: a },
    { key: 'B', label: b },
    { key: 'C', label: c },
    { key: 'D', label: d }
  ],
  correctOptionKey,
  explanation
});

const tf = (
  prompt: string,
  correctOptionKey: 'True' | 'False',
  explanation: string
): CopywritingBankQuestion => ({
  prompt,
  options: TF_OPTIONS,
  correctOptionKey,
  explanation
});

const fill = (
  prompt: string,
  correctOptionKey: string,
  explanation: string
): CopywritingBankQuestion => ({
  prompt,
  options: [],
  correctOptionKey,
  explanation
});

/**
 * Master Copywriting bank (ASSESS-CW-001 / KB-CW-001):
 * 25 MCQ, 10 True/False, 15 Fill-in-the-Gap.
 * seed-briefs selects a focused 10-question exam per brief (5 MCQ, 3 True/False, 2 scenario-based MCQ).
 */
export const COPYWRITING_QUESTION_BANK: CopywritingBankQuestion[] = [
  // ---------------------------------------------------------------------------
  // SECTION A: MULTIPLE-CHOICE (1–25)
  // ---------------------------------------------------------------------------
  mcq(
    'What is the primary purpose of advertising copywriting?',
    'To use complex vocabulary in brand communication.',
    'To communicate messages that influence how an audience thinks, feels or behaves.',
    'To produce lengthy descriptions of products.',
    'To make every advertisement humorous.',
    'B',
    'Advertising copywriting uses language to influence audience thoughts, feelings or behaviour.'
  ),
  mcq(
    'Which statement best distinguishes copywriting from content writing?',
    'Copywriting is only used in print advertising.',
    'Content writing is always shorter than copywriting.',
    'Copywriting generally focuses on persuasion and influencing action, while content writing often focuses on informing, educating or entertaining.',
    'There is no difference between them.',
    'C',
    'Copywriting is primarily persuasive and action-oriented, while content writing often informs, educates or entertains.'
  ),
  mcq(
    'A copywriter receives a brief asking them to increase interest in a new banking service. What should they understand first?',
    'The most popular headline styles in banking.',
    'The communication objective, audience and product proposition.',
    'The number of words required for the headline.',
    'The colour palette of the brand.',
    'B',
    'The objective, audience and proposition define what the copy must achieve and for whom.'
  ),
  mcq(
    'A brief states that a product has low sales. What should a copywriter establish before developing advertising messages?',
    'Whether the brand needs a new tagline.',
    'Whether the problem is caused by awareness, perception, relevance or another factor.',
    'Whether competitors use longer headlines.',
    'Whether the brand should increase its social media captions.',
    'B',
    'The real cause of low sales should shape the communication task before writing begins.'
  ),
  mcq(
    'Which of the following best describes a consumer insight?',
    'A list of product features.',
    'A general statement about a target audience.',
    'A deeper understanding of the motivation or tension behind consumer behaviour.',
    'A summary of the brand\u2019s history.',
    'C',
    'An insight reveals a deeper motivation or tension behind consumer behaviour.'
  ),
  mcq(
    'A brand wants to reach young Nigerian professionals. Which approach would help a copywriter create more relevant communication?',
    'Assume all young professionals have identical lifestyles.',
    'Use as much slang as possible.',
    'Understand their specific needs, attitudes, experiences and language.',
    'Write in formal language regardless of the product.',
    'C',
    'Relevant communication comes from understanding the audience\u2019s specific needs, attitudes, experiences and language.'
  ),
  mcq(
    'A copywriter uses a popular Nigerian slang expression without understanding its meaning or context. What is the most likely problem?',
    'The copy may feel forced or culturally inappropriate.',
    'The copy automatically becomes more relatable.',
    'The brand voice becomes more consistent.',
    'The message becomes more persuasive.',
    'A',
    'Slang used without understanding its meaning or context can feel forced or culturally off.'
  ),
  mcq(
    'Which of the following is the strongest characteristic of an effective advertising headline?',
    'It contains as many descriptive words as possible.',
    'It is always written as a question.',
    'It communicates a relevant message in an engaging and understandable way.',
    'It must rhyme.',
    'C',
    'An effective headline is relevant, engaging and easy to understand.'
  ),
  mcq(
    'A headline is funny and memorable but does not communicate anything about the product or brand. What is its biggest weakness?',
    'It is too short.',
    'It lacks strategic and brand relevance.',
    'It uses humour.',
    'It does not contain a call to action.',
    'B',
    'Entertainment value cannot compensate for a headline that lacks strategic and brand relevance.'
  ),
  mcq(
    'What is the main difference between a brand tagline and a campaign slogan?',
    'A tagline is always longer than a slogan.',
    'A slogan can only be used on television.',
    'A tagline often communicates a broader brand idea, while a slogan is commonly associated with a specific campaign or promotional message.',
    'They must always be used together.',
    'C',
    'A tagline expresses a broader brand idea; a slogan is commonly tied to a specific campaign or promotion.'
  ),
  mcq(
    'A product has a large battery capacity. Which of the following communicates a consumer benefit rather than a feature?',
    'The phone has a 6,000mAh battery.',
    'The phone uses advanced battery technology.',
    'Spend more time on your phone without constantly searching for a charger.',
    'The phone has a rechargeable battery.',
    'C',
    'A benefit explains why the battery capacity matters in the consumer\u2019s life.'
  ),
  mcq(
    'What is the primary role of body copy in an advertisement?',
    'To repeat the headline using different words.',
    'To develop and support the central message with relevant information.',
    'To replace the visual direction.',
    'To introduce unrelated product information.',
    'B',
    'Body copy develops and supports the central message with relevant detail.'
  ),
  mcq(
    'In the AIDA framework, what does the final letter represent?',
    'Awareness.',
    'Action.',
    'Advertising.',
    'Attraction.',
    'B',
    'AIDA stands for Attention, Interest, Desire and Action.'
  ),
  mcq(
    'A copywriter identifies a consumer problem, emphasises why it matters and introduces a product as the solution. Which framework are they applying?',
    'FAB.',
    'AIDA.',
    'PAS.',
    'STP.',
    'C',
    'PAS follows Problem, Agitation and Solution.'
  ),
  mcq(
    'What is the primary purpose of a creative territory?',
    'To establish the final media budget.',
    'To explore a particular creative direction for communicating the message.',
    'To determine the brand\u2019s organisational structure.',
    'To list every available advertising format.',
    'B',
    'A creative territory explores a distinct creative direction for communicating the message.'
  ),
  mcq(
    'A writer develops several possible headlines before evaluating and selecting the strongest options. The initial generation of ideas demonstrates:',
    'Convergent thinking.',
    'Divergent thinking.',
    'Passive thinking.',
    'Editorial proofreading.',
    'B',
    'Generating multiple possible ideas is divergent thinking; selecting the strongest is convergent.'
  ),
  mcq(
    'Which rhetorical device is used in the line, "Your alarm clock hates Mondays"?',
    'Simile.',
    'Personification.',
    'Alliteration.',
    'Onomatopoeia.',
    'B',
    'Giving a human emotion like hate to an alarm clock is personification.'
  ),
  mcq(
    'What is the difference between brand voice and tone of voice?',
    'Brand voice changes every day, while tone never changes.',
    'Brand voice represents a consistent verbal personality, while tone adjusts to different situations.',
    'Brand voice is only used in radio advertising.',
    'They are exactly the same.',
    'B',
    'Brand voice is the consistent verbal personality; tone flexes to suit different situations.'
  ),
  mcq(
    'A brand has a playful personality but needs to communicate a serious service disruption. What should its copywriter do?',
    'Ignore the situation and maintain a humorous tone.',
    'Change the brand\u2019s entire identity.',
    'Use a more reassuring and appropriate tone while retaining the brand\u2019s underlying voice.',
    'Avoid communicating with customers.',
    'C',
    'Voice stays consistent while tone adapts to the seriousness of the situation.'
  ),
  mcq(
    'What is especially important when writing a radio advertisement?',
    'The visual colour scheme.',
    'How the words sound when spoken, including timing, pronunciation and delivery.',
    'The number of paragraphs in the script.',
    'The font used for the script.',
    'B',
    'Radio copy must work through sound, so rhythm, timing, pronunciation and delivery matter.'
  ),
  mcq(
    'A billboard is placed along a busy highway. Which copywriting approach is most appropriate?',
    'A lengthy explanation of the product\u2019s history.',
    'A complex paragraph containing several benefits.',
    'A clear, concise and quickly understandable message.',
    'A detailed product specification sheet.',
    'C',
    'Outdoor audiences pass quickly, so the message must be clear, concise and instantly understandable.'
  ),
  mcq(
    'Which of the following is an example of microcopy?',
    'A 2,000-word brand manifesto.',
    'A button label that says "Create your account".',
    'A television commercial script.',
    'A full-page newspaper advertisement.',
    'B',
    'Microcopy is short interface text such as button labels and error messages.'
  ),
  mcq(
    'A landing page receives many visitors, but very few complete the registration process. Which copywriting improvement could help?',
    'Add unrelated brand stories.',
    'Make the value proposition and registration instructions clearer.',
    'Remove all calls to action.',
    'Increase the number of adjectives.',
    'B',
    'Clearer value and instructions reduce friction and help visitors complete registration.'
  ),
  mcq(
    'During the editing process, a copywriter discovers that a headline contains an unsupported claim about a product being the fastest in its category. What should they do?',
    'Retain the claim because it sounds persuasive.',
    'Make the claim even stronger.',
    'Verify the claim and obtain appropriate evidence or revise the wording.',
    'Replace it with another unsupported statistic.',
    'C',
    'Unsupported claims must be verified with evidence or revised to remain credible and responsible.'
  ),
  mcq(
    'Which of the following best describes effective creative feedback?',
    'Telling the writer that the copy is bad without explaining why.',
    'Focusing only on personal preferences.',
    'Identifying what needs improvement and explaining how it relates to the communication objective.',
    'Rewriting every line without considering the original idea.',
    'C',
    'Effective feedback identifies what to improve and connects it to the communication objective.'
  ),

  // ---------------------------------------------------------------------------
  // SECTION B: TRUE OR FALSE (26–35)
  // ---------------------------------------------------------------------------
  tf(
    'Copywriting is only concerned with making products sound attractive.',
    'False',
    'Copywriting serves communication objectives, not just making products sound attractive.'
  ),
  tf(
    'A copywriter should understand the creative brief before developing advertising copy.',
    'True',
    'The creative brief defines the objective, audience and proposition that guide the copy.'
  ),
  tf(
    'A consumer observation and a consumer insight mean exactly the same thing.',
    'False',
    'An observation is a surface fact; an insight explains the deeper motivation or tension behind it.'
  ),
  tf(
    'A headline can be creative and still fail if the audience cannot understand its message.',
    'True',
    'Creativity that obscures the message fails to communicate effectively.'
  ),
  tf(
    'A product feature explains what a product has or does, while a benefit explains why that feature matters to the consumer.',
    'True',
    'Features describe attributes; benefits translate them into consumer value.'
  ),
  tf(
    'Every advertising headline must contain a call to action.',
    'False',
    'A call to action is not mandatory in every headline; relevance and clarity matter more.'
  ),
  tf(
    'Brand voice should remain recognisable even when the tone changes across different communication situations.',
    'True',
    'Voice stays recognisable while tone adapts to context.'
  ),
  tf(
    'A radio script should be evaluated only by how it looks when written on paper.',
    'False',
    'Radio copy must be evaluated by how it sounds when spoken.'
  ),
  tf(
    'Divergent thinking involves generating multiple possible ideas before selecting the strongest direction.',
    'True',
    'Divergent thinking expands possibilities before convergent thinking narrows the choice.'
  ),
  tf(
    'A copywriter can deliberately break conventional grammar for creative effect, provided the decision is intentional and appropriate.',
    'True',
    'Intentional rule-breaking can serve the message when it is deliberate and appropriate.'
  ),

  // ---------------------------------------------------------------------------
  // SECTION C: FILL IN THE GAP (36–50)
  // ---------------------------------------------------------------------------
  fill(
    'The prominent piece of advertising copy designed to attract attention and introduce the main message is called a __________.',
    'Headline|Advertising headline',
    'The headline is the prominent attention-grabbing piece of copy introducing the main message.'
  ),
  fill(
    'The short expression often associated with a brand\u2019s broader identity or promise is known as a __________.',
    'Tagline|Brand tagline',
    'A tagline is a short expression associated with a brand\u2019s broader identity or promise.'
  ),
  fill(
    'The text that supports and develops the main message of an advertisement is called __________ copy.',
    'Body|Body copy',
    'Body copy supports and develops the advertisement\u2019s main message.'
  ),
  fill(
    'The central value or benefit a brand promises to deliver to its audience is its __________.',
    'Proposition|Value proposition',
    'The central value or benefit a brand promises is its value proposition.'
  ),
  fill(
    'Evidence that supports a brand\u2019s promise and makes it believable is known as a reason to __________.',
    'Believe|Belief',
    'A reason to believe provides evidence that makes the brand promise believable.'
  ),
  fill(
    'The AIDA framework stands for Attention, Interest, Desire and __________.',
    'Action|Take action',
    'AIDA stands for Attention, Interest, Desire and Action.'
  ),
  fill(
    'The copywriting framework that follows Problem, Agitation and Solution is abbreviated as __________.',
    'PAS|Problem, Agitation, Solution',
    'PAS stands for Problem, Agitation and Solution.'
  ),
  fill(
    'Giving human characteristics to a non-human object or idea is known as __________.',
    'Personification|Personifying',
    'Personification attributes human qualities to non-human objects or ideas.'
  ),
  fill(
    'The consistent verbal personality expressed by a brand across its communication is its brand __________.',
    'Voice|Brand voice',
    'Brand voice is a brand\u2019s consistent verbal personality.'
  ),
  fill(
    'The way a brand adjusts its verbal expression to suit a particular situation is its tone of __________.',
    'Voice|Tone of voice',
    'Tone of voice is how verbal expression adjusts to a particular situation.'
  ),
  fill(
    'The spoken narration heard over visuals in a video advertisement is called a __________-over.',
    'Voice',
    'Narration heard over visuals is a voice-over.'
  ),
  fill(
    'Short text used to guide people through digital interfaces, such as buttons and error messages, is called __________.',
    'Microcopy|UX microcopy',
    'Short interface text such as button labels and error messages is microcopy.'
  ),
  fill(
    'The process of generating several possible ideas and creative directions is known as __________ thinking.',
    'Divergent|Divergent thinking',
    'Generating multiple ideas and directions is divergent thinking.'
  ),
  fill(
    'The process of reviewing and improving existing copy to make it clearer, stronger or more effective is called __________.',
    'Editing|Rewriting|Copy editing',
    'Reviewing and improving existing copy is editing.'
  ),
  fill(
    'The action-oriented instruction that tells an audience what to do next is called a call to __________.',
    'Action|Call to action',
    'A call to action tells the audience what action to take next.'
  )
];
