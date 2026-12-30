export interface BrandStrategyBankQuestion {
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
): BrandStrategyBankQuestion => ({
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
): BrandStrategyBankQuestion => ({
  prompt,
  options: TF_OPTIONS,
  correctOptionKey,
  explanation
});

const fill = (
  prompt: string,
  correctOptionKey: string,
  explanation: string
): BrandStrategyBankQuestion => ({
  prompt,
  options: [],
  correctOptionKey,
  explanation
});

/**
 * Master Brand Strategy bank (ASSESS-BS-001 / KB-BS-001):
 * 50 MCQ, 25 True/False, 25 Fill-in-the-Gap.
 * seed-briefs selects a focused 10-question exam per brief (5 MCQ, 3 True/False, 2 scenario-based MCQ).
 */
export const BRAND_STRATEGY_QUESTION_BANK: BrandStrategyBankQuestion[] = [
  // ---------------------------------------------------------------------------
  // SECTION A: MULTIPLE-CHOICE (1–50)
  // ---------------------------------------------------------------------------
  mcq(
    'What is the primary purpose of brand strategy?',
    'To create attractive visual identities for brands.',
    'To define what a brand should stand for, whom it should matter to and how it should compete.',
    'To increase social media engagement.',
    'To determine the frequency of advertising campaigns.',
    'B',
    'Brand strategy defines the brand\u2019s meaning, audience and competitive approach over the long term.'
  ),
  mcq(
    'A company changes its logo, typography and packaging but does not change its market position or consumer perception. What has it primarily undertaken?',
    'Brand repositioning.',
    'Brand extension.',
    'Brand identity refresh.',
    'Market segmentation.',
    'C',
    'Changing visual identity without changing positioning is an identity refresh.'
  ),
  mcq(
    'Which statement best explains the difference between brand strategy and advertising strategy?',
    'Brand strategy focuses on long-term brand meaning, while advertising strategy determines how communication can influence an audience.',
    'Brand strategy focuses only on sales, while advertising strategy focuses only on awareness.',
    'Brand strategy is for large companies, while advertising strategy is for small companies.',
    'They are different names for the same activity.',
    'A',
    'Brand strategy sets long-term meaning and direction; advertising strategy determines how communication influences an audience.'
  ),
  mcq(
    'A brand is widely recognised but consumers do not understand what makes it different from competitors. Which issue is most evident?',
    'Poor brand awareness.',
    'Weak brand differentiation.',
    'Low distribution coverage.',
    'Poor brand architecture.',
    'B',
    'Recognition without a meaningful distinction points to weak differentiation.'
  ),
  mcq(
    'Which of the following best describes brand image?',
    'The visual identity created by the design team.',
    'The intended personality written in the brand guidelines.',
    'The actual perceptions and associations held by the audience.',
    'The brand\u2019s official mission statement.',
    'C',
    'Brand image is the perception held in consumers\u2019 minds, not the intended identity.'
  ),
  mcq(
    'A parent purchases a cereal brand for their child, who consumes it daily. In this situation, the child is primarily the:',
    'Distributor.',
    'Consumer.',
    'Retailer.',
    'Competitor.',
    'B',
    'The child uses/consumes the product, making them the consumer even though the parent purchased it.'
  ),
  mcq(
    'A consumer chooses a particular fashion brand because it communicates their personality and social status. Which type of need is most evident?',
    'Functional need.',
    'Technical need.',
    'Symbolic need.',
    'Distribution need.',
    'C',
    'Symbolic needs relate to identity, self-expression and social status.'
  ),
  mcq(
    'A strategist discovers that consumers frequently purchase small quantities of a product because they cannot afford larger packs. Which consumer factor is most directly influencing this behaviour?',
    'Purchasing power.',
    'Brand personality.',
    'Visual identity.',
    'Brand architecture.',
    'A',
    'Affordability constraints reflect the consumer\u2019s purchasing power.'
  ),
  mcq(
    'Which of the following best explains a consumer pain point?',
    'A feature that makes a product more expensive.',
    'A problem or frustration that makes a consumer\u2019s experience difficult.',
    'A brand\u2019s preferred advertising channel.',
    'A competitor\u2019s communication strategy.',
    'B',
    'A pain point is a problem or frustration in the consumer\u2019s experience.'
  ),
  mcq(
    'A customer repeatedly buys the same detergent because it is familiar and has worked reliably for years. Which factor is most likely influencing the behaviour?',
    'Brand familiarity and trust.',
    'Geographic segmentation alone.',
    'Brand extension.',
    'Product diversification.',
    'A',
    'Habitual repeat purchase is driven by familiarity and established trust.'
  ),
  mcq(
    'A consumer says they want affordable products but consistently purchases premium alternatives. What should a strategist investigate first?',
    'Whether the consumer understands the brand logo.',
    'The underlying motivations and value perceptions influencing their choices.',
    'Whether competitors have more social media followers.',
    'Whether the brand should change its tagline.',
    'B',
    'Stated preferences can conflict with behaviour; investigate motivations and perceived value.'
  ),
  mcq(
    'A banking brand wants to reach business owners who need reliable payment solutions. Which segmentation approach would be most useful for understanding their shared needs?',
    'Needs-based segmentation.',
    'Random segmentation.',
    'Colour-based segmentation.',
    'Geographic segmentation alone.',
    'A',
    'Grouping business owners by the need for reliable payments is needs-based segmentation.'
  ),
  mcq(
    'Which of these is an example of behavioural segmentation?',
    'Grouping consumers by age.',
    'Grouping consumers by state of residence.',
    'Grouping consumers by purchase frequency.',
    'Grouping consumers by educational qualification.',
    'C',
    'Purchase frequency is a behaviour, unlike demographic or geographic traits.'
  ),
  mcq(
    'A company identifies several market segments but decides to focus on the group with the strongest commercial potential and the closest fit with its capabilities. Which STP activity is this?',
    'Segmentation.',
    'Targeting.',
    'Positioning.',
    'Repositioning.',
    'B',
    'Selecting priority segments to serve is targeting.'
  ),
  mcq(
    'Which statement best describes a primary target audience?',
    'Every person who has ever interacted with the brand.',
    'The group a brand or campaign most needs to influence.',
    'Only people who already purchase the brand.',
    'Every competitor operating in the category.',
    'B',
    'The primary target audience is the priority group the brand or campaign must influence.'
  ),
  mcq(
    'A strategist conducts one-on-one interviews to understand why customers distrust a particular category. What type of research is this?',
    'Quantitative research.',
    'Qualitative research.',
    'Experimental sales research.',
    'Distribution research.',
    'B',
    'In-depth interviews exploring motivations are qualitative research.'
  ),
  mcq(
    'Which research method is most suitable when a brand wants to measure what percentage of consumers recognise its logo?',
    'Ethnographic observation.',
    'In-depth interviews alone.',
    'Quantitative survey research.',
    'Informal team discussions.',
    'C',
    'Measuring a percentage across consumers requires a quantitative survey.'
  ),
  mcq(
    'A research report reveals that 70% of surveyed consumers prefer buying products with convenient packaging. This is best described as:',
    'A research finding.',
    'A brand promise.',
    'A positioning statement.',
    'A creative concept.',
    'A',
    'The statistic is a research finding; it becomes an insight only when interpreted for meaning.'
  ),
  mcq(
    'Which statement best distinguishes a consumer insight from an observation?',
    'An insight is always shorter than an observation.',
    'An insight reveals a deeper motivation or tension behind behaviour.',
    'An insight is simply a consumer demographic.',
    'An insight is a list of product features.',
    'B',
    'Insights explain the deeper motivation or tension underlying observable behaviour.'
  ),
  mcq(
    'A strategist discovers that young professionals want to save money but feel that constantly denying themselves enjoyable experiences makes life less rewarding. What does this reveal?',
    'A consumer tension.',
    'A brand architecture problem.',
    'A distribution strategy.',
    'A product specification.',
    'A',
    'Competing desires to save and enjoy life create a consumer tension.'
  ),
  mcq(
    'Which of the following is the strongest example of an insight?',
    'Many people buy bottled water.',
    'Young adults use social media frequently.',
    'People want to eat healthier food.',
    'People want to make healthier choices but often struggle to maintain them when convenience and time pressure take priority.',
    'D',
    'It reveals an underlying tension between intention and everyday constraints.'
  ),
  mcq(
    'A researcher asks respondents leading questions that encourage them to agree with a particular statement. What research problem may arise?',
    'Brand dilution.',
    'Research bias.',
    'Market penetration.',
    'Brand extension.',
    'B',
    'Leading questions can introduce research bias and distort findings.'
  ),
  mcq(
    'A strategist notices that people increasingly discuss a particular lifestyle trend online. What should they establish before treating it as a cultural insight?',
    'Whether the trend has a meaningful connection to people\u2019s values, behaviour or social context.',
    'Whether the trend has received the most likes.',
    'Whether competitors have copied it.',
    'Whether the brand\u2019s logo matches the trend.',
    'A',
    'A trend becomes a cultural insight only when connected to meaningful values, behaviour or context.'
  ),
  mcq(
    'Which statement best describes the relationship between qualitative and quantitative research?',
    'Qualitative research measures numbers, while quantitative research explores emotions.',
    'Both methods are interchangeable.',
    'Qualitative research explores depth and motivation, while quantitative research measures patterns and scale.',
    'Quantitative research is always more accurate.',
    'C',
    'Qualitative research explores depth and motivation; quantitative research measures patterns at scale.'
  ),
  mcq(
    'A brand discovers that customers complain about high prices. Before recommending a price reduction, what should the strategist investigate?',
    'Whether the brand needs a new logo.',
    'Whether the concern comes from affordability, weak perceived value or comparison with competitors.',
    'Whether the brand should increase its advertising frequency.',
    'Whether the brand should change its corporate colours.',
    'B',
    'Price complaints can stem from affordability, perceived value or competitive comparison.'
  ),
  mcq(
    'What is the primary purpose of brand positioning?',
    'To determine the brand\u2019s office location.',
    'To establish the distinctive place the brand seeks to occupy in consumers\u2019 minds.',
    'To create a list of all available products.',
    'To determine the number of employees in the company.',
    'B',
    'Positioning defines the distinctive place a brand seeks to own in consumers\u2019 minds.'
  ),
  mcq(
    'A new mobile banking brand offers secure transfers, reliable customer support and easy account access. These are basic expectations consumers may have of any credible banking option. They are examples of:',
    'Points of difference.',
    'Points of parity.',
    'Brand personality traits.',
    'Cultural insights.',
    'B',
    'Category table-stakes benefits expected of credible competitors are points of parity.'
  ),
  mcq(
    'A toothpaste brand claims to offer a unique flavour experience that competitors do not provide, and consumers find that benefit meaningful. This could represent a:',
    'Point of difference.',
    'Point of parity.',
    'Research limitation.',
    'Brand extension.',
    'A',
    'A meaningful benefit competitors do not offer is a point of difference.'
  ),
  mcq(
    'What does a competitive frame of reference establish?',
    'The brand\u2019s internal reporting structure.',
    'The alternatives or category against which consumers evaluate the brand.',
    'The brand\u2019s annual marketing budget.',
    'The number of creative campaigns produced.',
    'B',
    'The competitive frame defines the alternatives consumers compare the brand against.'
  ),
  mcq(
    'A brand positioning statement typically includes which combination?',
    'Logo, colour, typography and packaging.',
    'Target audience, competitive frame, distinctive benefit and reason to believe.',
    'Revenue, expenses, salaries and profit.',
    'Campaign dates, media spend and impressions.',
    'B',
    'Positioning statements combine target, frame, distinctive benefit and reason to believe.'
  ),
  mcq(
    'Which of the following best describes a brand proposition?',
    'The central value or benefit a brand promises to deliver.',
    'A list of all competitors in a market.',
    'A brand\u2019s visual identity guidelines.',
    'A record of previous advertising campaigns.',
    'A',
    'A brand proposition is the central value or benefit promised to the audience.'
  ),
  mcq(
    'A food brand claims that its product saves consumers preparation time. What would provide a strong reason to believe?',
    'A celebrity wearing the brand\u2019s colours.',
    'Evidence that the product can be prepared faster than relevant alternatives.',
    'A larger social media following.',
    'A more expensive packaging design.',
    'B',
    'A reason to believe is credible evidence supporting the promised benefit.'
  ),
  mcq(
    'Which statement best explains the difference between a product feature and a consumer benefit?',
    'A feature explains what a product does, while a benefit explains why that matters to the consumer.',
    'A feature is emotional, while a benefit is always technical.',
    'A feature is used in research, while a benefit is used in finance.',
    'There is no difference.',
    'A',
    'Features describe what a product has or does; benefits explain why that matters to consumers.'
  ),
  mcq(
    'A brand\u2019s tagline communicates an appealing message, but the company has no operational capability to deliver the implied experience. What is the biggest strategic concern?',
    'The tagline is too short.',
    'The brand promise lacks credibility.',
    'The audience is too large.',
    'The brand has too many competitors.',
    'B',
    'An undeliverable promise lacks credibility and creates a trust gap.'
  ),
  mcq(
    'A company changes its target audience, proposition and competitive position because its existing image no longer fits market realities. This is an example of:',
    'Brand recognition.',
    'Brand repositioning.',
    'Brand recall.',
    'Brand endorsement.',
    'B',
    'Changing audience, proposition and competitive position is brand repositioning.'
  ),
  mcq(
    'A cinema competes with other cinemas but also loses customers to streaming platforms and gaming. Streaming platforms and gaming are examples of:',
    'Direct competitors only.',
    'Indirect competitors or substitute alternatives.',
    'Brand endorsers.',
    'Internal stakeholders.',
    'B',
    'Streaming and gaming are substitute alternatives competing for the same need or occasion.'
  ),
  mcq(
    'What is the main purpose of competitor mapping?',
    'To identify employee responsibilities.',
    'To visually compare brands using relevant competitive dimensions.',
    'To determine a brand\u2019s social media password.',
    'To calculate production costs.',
    'B',
    'Competitor mapping compares brands visually on dimensions relevant to consumers and strategy.'
  ),
  mcq(
    'A strategist identifies an audience need that no major competitor appears to address adequately. What might this represent?',
    'A potential white space.',
    'A brand identity system.',
    'A research bias.',
    'A brand extension.',
    'A',
    'An under-served audience need unaddressed by major competitors is a white space opportunity.'
  ),
  mcq(
    'A company sells several products under one dominant brand name, with each product having a descriptive name. Which brand architecture model does this most closely resemble?',
    'House of Brands.',
    'Branded House.',
    'Independent Brand Portfolio.',
    'Unendorsed Architecture.',
    'B',
    'A dominant master brand across multiple offerings is a branded house.'
  ),
  mcq(
    'An organisation owns several distinct product brands, each with its own identity and positioning, while the parent company remains largely invisible to consumers. This is:',
    'Branded House.',
    'House of Brands.',
    'Single Product Architecture.',
    'Line Extension.',
    'B',
    'A house of brands keeps distinct product brands independent from the parent.'
  ),
  mcq(
    'A soft drink brand introduces a new flavour within its existing product category. This is an example of:',
    'Category extension.',
    'Line extension.',
    'Brand repositioning.',
    'Brand architecture restructuring.',
    'B',
    'A new variation within an existing category is a line extension.'
  ),
  mcq(
    'Which statement best describes brand equity?',
    'The total number of products a company sells.',
    'The additional value associated with a brand and the meaning consumers attach to it.',
    'The company\u2019s advertising expenditure.',
    'The number of competitors in the market.',
    'B',
    'Brand equity is the added value and meaning consumers attach to a brand.'
  ),
  mcq(
    'According to Keller\u2019s Customer-Based Brand Equity model, which stage represents the strongest relationship between a brand and its consumers?',
    'Brand salience.',
    'Brand performance.',
    'Brand resonance.',
    'Brand imagery.',
    'C',
    'Brand resonance is the highest level of loyalty, community and active relationship.'
  ),
  mcq(
    'Which of the following is most directly associated with Aaker\u2019s brand equity framework?',
    'Brand loyalty, perceived quality, awareness and brand associations.',
    'Media reach, impressions, clicks and conversions.',
    'Product distribution, warehouse size and logistics.',
    'Political, economic, social and technological factors.',
    'A',
    'Aaker\u2019s framework includes loyalty, perceived quality, awareness and associations.'
  ),
  mcq(
    'A brand is recognised by consumers, but they cannot remember it without seeing its logo or packaging. Which measure is being demonstrated?',
    'Brand recall.',
    'Brand recognition.',
    'Brand loyalty.',
    'Brand resonance.',
    'B',
    'Identifying a brand with cues present is recognition; remembering it without cues is recall.'
  ),
  mcq(
    'A company is losing market share because consumers no longer see its products as relevant. According to Rumelt\u2019s strategy framework, what should happen first?',
    'Launch a new advertising campaign immediately.',
    'Diagnose the central challenge before deciding on a guiding policy.',
    'Change the brand\u2019s colours.',
    'Increase the number of social media posts.',
    'B',
    'Rumelt\u2019s kernel begins with diagnosis, followed by guiding policy and coherent actions.'
  ),
  mcq(
    'Which of the following best represents a strategic recommendation rather than a tactical activity?',
    'Publish three Instagram posts every week.',
    'Place adverts on five radio stations.',
    'Make the brand more relevant to first-time business owners by simplifying the way it communicates financial value.',
    'Use a 30-second video in the next campaign.',
    'C',
    'A strategic recommendation defines a direction; tactics are specific executions.'
  ),
  mcq(
    'In the Get-Who-To-By framework, what does the "By" represent?',
    'The campaign budget.',
    'The strategic approach through which the desired change will be achieved.',
    'The brand\u2019s company registration details.',
    'The media channels selected for execution.',
    'B',
    'Get-Who-To-By frames the audience, desired change and strategic approach.'
  ),
  mcq(
    'A strategist presents research findings but does not explain what they mean for the brand\u2019s decisions. What is missing?',
    'A strategic implication.',
    'A visual identity.',
    'A product extension.',
    'A media plan.',
    'A',
    'Findings must be interpreted into strategic implications to guide decisions.'
  ),
  mcq(
    'A brand wants to be seen as environmentally responsible but continues to make unsupported sustainability claims. What is the most appropriate strategic concern?',
    'Brand salience.',
    'Brand architecture.',
    'Greenwashing and loss of credibility.',
    'Market segmentation.',
    'C',
    'Unsupported sustainability claims risk greenwashing and damage brand credibility.'
  ),

  // ---------------------------------------------------------------------------
  // SECTION B: TRUE OR FALSE (51–75)
  // ---------------------------------------------------------------------------
  tf(
    'A brand is simply the visual identity created by a company\u2019s design team.',
    'False',
    'A brand is the overall perception and experience held by audiences, not just visual identity.'
  ),
  tf(
    'Brand strategy should influence more than advertising campaigns. It can also guide product, service and customer experience decisions.',
    'True',
    'Brand strategy guides products, services and experiences, not only communication.'
  ),
  tf(
    'The person who purchases a product must always be the person who consumes it.',
    'False',
    'Purchasers and consumers can be different people, as when a parent buys for a child.'
  ),
  tf(
    'Demographic segmentation alone can fully explain why consumers make particular purchasing decisions.',
    'False',
    'Demographics describe who people are; motivations and behaviour require deeper understanding.'
  ),
  tf(
    'Psychographic segmentation considers consumers\u2019 values, interests, attitudes and lifestyles.',
    'True',
    'Psychographics group consumers by values, interests, attitudes and lifestyles.'
  ),
  tf(
    'A target audience is the same thing as everyone who could potentially purchase a product.',
    'False',
    'A target audience is the priority group; the total potential market includes everyone who could buy.'
  ),
  tf(
    'A consumer insight should reveal something meaningful about an underlying motivation, behaviour or tension.',
    'True',
    'Insights uncover meaningful motivations, behaviours or tensions behind observations.'
  ),
  tf(
    'Every research observation automatically qualifies as a consumer insight.',
    'False',
    'Observations are raw facts; insights interpret what those facts mean.'
  ),
  tf(
    'Qualitative research is particularly useful for exploring why consumers think, feel or behave in certain ways.',
    'True',
    'Qualitative methods explore motivations, feelings and experiences in depth.'
  ),
  tf(
    'Quantitative research is generally used to explore individual motivations through unstructured conversations.',
    'False',
    'Quantitative research measures patterns at scale; qualitative methods explore motivations through discussion.'
  ),
  tf(
    'Cultural trends and cultural insights mean exactly the same thing.',
    'False',
    'A trend is surface behaviour; a cultural insight explains the deeper meaning or tension behind it.'
  ),
  tf(
    'Consumer tensions can provide useful starting points for brand strategy and creative development.',
    'True',
    'Consumer tensions often reveal the richest opportunities for positioning and creative ideas.'
  ),
  tf(
    'A brand\u2019s positioning should consider consumer relevance, competitive differentiation and brand credibility.',
    'True',
    'Effective positioning balances relevance, differentiation and credibility.'
  ),
  tf(
    'A point of parity is a benefit that makes a brand completely different from all its competitors.',
    'False',
    'Points of parity are shared category expectations; points of difference drive distinction.'
  ),
  tf(
    'A brand can have a distinctive visual identity without necessarily having a meaningful competitive advantage.',
    'True',
    'Visual distinctiveness alone does not create a meaningful strategic or competitive advantage.'
  ),
  tf(
    'A positioning statement and a consumer-facing tagline serve exactly the same purpose.',
    'False',
    'A positioning statement guides internal strategy; a tagline is an external creative expression.'
  ),
  tf(
    'A reason to believe provides support or evidence that makes a brand promise credible.',
    'True',
    'Reasons to believe supply proof that makes the brand promise credible.'
  ),
  tf(
    'A product feature and a consumer benefit are interchangeable terms.',
    'False',
    'Features describe what a product does; benefits explain why that matters to consumers.'
  ),
  tf(
    'A brand can have high awareness but low consideration among its target audience.',
    'True',
    'Consumers may know a brand well yet not consider it for purchase.'
  ),
  tf(
    'Repeat purchase always proves that consumers have an emotional attachment to a brand.',
    'False',
    'Repeat purchase can be driven by habit, availability or price rather than emotional attachment.'
  ),
  tf(
    'A branded house uses one dominant master brand across multiple offerings.',
    'True',
    'A branded house uses a single master brand across multiple offerings.'
  ),
  tf(
    'A house of brands requires every product to use the same visual identity and positioning.',
    'False',
    'A house of brands gives each product brand its own identity and positioning.'
  ),
  tf(
    'Introducing a new flavour within an existing product category is an example of a line extension.',
    'True',
    'A new flavour within an existing category is a line extension.'
  ),
  tf(
    'A brand\u2019s purpose should be reflected in its actual behaviour and decisions.',
    'True',
    'A credible brand purpose must be lived through behaviour and decisions.'
  ),
  tf(
    'A strong strategic recommendation should identify a meaningful direction rather than simply list unrelated tactics.',
    'True',
    'Strategy sets direction and coherence; tactics are specific activities that serve it.'
  ),

  // ---------------------------------------------------------------------------
  // SECTION C: FILL IN THE GAP (76–100)
  // ---------------------------------------------------------------------------
  fill(
    'The process of dividing a broad market into smaller groups with shared characteristics or needs is called market __________.',
    'Segmentation|Market segmentation',
    'Dividing a broad market into groups with shared characteristics or needs is market segmentation.'
  ),
  fill(
    'The selected group of consumers a brand prioritises is its target __________.',
    'Audience|Market segment',
    'The priority group a brand chooses to serve is its target audience or market segment.'
  ),
  fill(
    'The deeper motivation, tension or behaviour that reveals an opportunity for a brand is known as a consumer __________.',
    'Insight|Consumer insight',
    'A consumer insight reveals deeper motivations, tensions or behaviours.'
  ),
  fill(
    'Research that explores people\u2019s motivations, attitudes and experiences through interviews and discussions is called __________ research.',
    'Qualitative|Qualitative research',
    'Interviews and discussions exploring motivations and experiences are qualitative research.'
  ),
  fill(
    'The distinctive place a brand seeks to occupy in the minds of its audience is its brand __________.',
    'Positioning|Brand positioning',
    'Brand positioning is the distinctive place a brand seeks in the audience\u2019s mind.'
  ),
  fill(
    'The central value or benefit a brand promises to deliver to its audience is its brand __________.',
    'Proposition|Value proposition',
    'A brand proposition is the central value or benefit promised to the audience.'
  ),
  fill(
    'Evidence that supports a brand\u2019s promise and makes it credible is known as a reason to __________.',
    'Believe|Belief',
    'A reason to believe provides evidence that makes the brand promise credible.'
  ),
  fill(
    'The alternatives or category against which consumers evaluate a brand form its competitive frame of __________.',
    'Reference|Competitive reference',
    'The competitive frame of reference is the set of alternatives consumers compare a brand against.'
  ),
  fill(
    'A meaningful distinction that gives consumers a reason to choose one brand over alternatives is called __________.',
    'Differentiation',
    'Meaningful distinction that gives consumers a reason to choose a brand is differentiation.'
  ),
  fill(
    'The shared category benefits or associations a brand needs to compete credibly are called points of __________.',
    'Parity|Points of parity',
    'Shared category expectations necessary for credibility are points of parity.'
  ),
  fill(
    'A conflict between two or more consumer desires, beliefs or needs is known as a consumer __________.',
    'Tension|Consumer tension',
    'A conflict between competing consumer desires, beliefs or needs is consumer tension.'
  ),
  fill(
    'The actual perceptions and associations held by consumers about a brand make up its brand __________.',
    'Image|Brand image',
    'Brand image is the actual perception and associations held by consumers.'
  ),
  fill(
    'The additional value associated with a brand and the meaning consumers attach to it is called brand __________.',
    'Equity|Brand equity',
    'The added value and meaning consumers attach to a brand is brand equity.'
  ),
  fill(
    'The ability of consumers to identify a brand when they are presented with its name, logo or other cues is brand __________.',
    'Recognition|Brand recognition',
    'Identifying a brand with cues present is brand recognition.'
  ),
  fill(
    'The ability of consumers to remember a brand without being shown its identity is brand __________.',
    'Recall|Brand recall',
    'Remembering a brand without cues is brand recall.'
  ),
  fill(
    'The structure and relationships between a company\u2019s brands, sub-brands and offerings is known as brand __________.',
    'Architecture|Brand architecture',
    'Brand architecture describes the structure and relationships among a company\u2019s brands.'
  ),
  fill(
    'A company structure that uses one dominant master brand across multiple products is called a branded __________.',
    'House|Branded house',
    'A branded house uses one dominant master brand across multiple offerings.'
  ),
  fill(
    'Introducing a new product variation within an existing category is known as a line __________.',
    'Extension|Line extension',
    'A new variation within an existing category is a line extension.'
  ),
  fill(
    'The process of changing how a brand is understood relative to its audience and competitors is called brand __________.',
    'Repositioning|Brand repositioning',
    'Changing how a brand is understood relative to audiences and competitors is repositioning.'
  ),
  fill(
    'A potential market opportunity that appears under-served or insufficiently addressed by competitors is called a white __________.',
    'Space|White space',
    'An under-served opportunity unaddressed by competitors is white space.'
  ),
  fill(
    'The strategic process of dividing a market, selecting priority segments and establishing a brand position is abbreviated as __________.',
    'STP|Segmentation, targeting and positioning',
    'STP stands for segmentation, targeting and positioning.'
  ),
  fill(
    'The central message or benefit a communication should leave with the audience is known as a Single-Minded __________.',
    'Proposition|SMP',
    'A single-minded proposition is the central message or benefit communication should leave.'
  ),
  fill(
    'The framework that examines Political, Economic, Social, Technological, Legal and Environmental factors is called __________ analysis.',
    'PESTLE|PESTLE analysis',
    'PESTLE examines political, economic, social, technological, legal and environmental factors.'
  ),
  fill(
    'In Richard Rumelt\u2019s strategy framework, the three major components are diagnosis, guiding policy and coherent __________.',
    'Actions|Coherent actions',
    'Rumelt\u2019s kernel comprises diagnosis, guiding policy and coherent actions.'
  ),
  fill(
    'The framework that asks who to influence, what change to create and the strategic approach to achieving it is called Get-Who-To-__________.',
    'By|Get-Who-To-By',
    'Get-Who-To-By frames who to influence, the change to create and the approach to achieve it.'
  )
];
