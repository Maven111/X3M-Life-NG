export interface DigitalStrategyBankQuestion {
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  explanation: string;
  points?: number;
}

const TF_OPTIONS = [
  { key: 'True', label: 'True' },
  { key: 'False', label: 'False' }
];

/**
 * Master Digital Strategy bank (KB-DIG-001):
 * 50 MCQ, 25 True/False, 25 Fill-in-the-Gap.
 * seed-briefs selects a focused 10-question exam per brief (5 MCQ, 3 True/False, 2 scenario-based MCQ).
 */
export const DIGITAL_STRATEGY_QUESTION_BANK: DigitalStrategyBankQuestion[] = [
  // ---------------------------------------------------------------------------
  // SECTION A: MULTIPLE-CHOICE (1–50)
  // ---------------------------------------------------------------------------
  {
    prompt:
      'A brand wants to increase online sales but has not identified which audience segment is most likely to purchase. What should a digital strategist prioritise before recommending channels?',
    options: [
      { key: 'A', label: 'Increasing the advertising budget' },
      { key: 'B', label: 'Understanding the audience, their needs and purchase behaviour' },
      { key: 'C', label: 'Creating more social media content' },
      { key: 'D', label: 'Choosing the platform with the highest number of users' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Channel choices should follow audience understanding; selecting platforms before defining who you are trying to reach risks wasted spend.'
  },
  {
    prompt:
      'A digital campaign receives thousands of impressions but generates very few website visits. Which metric would best help determine whether the campaign is attracting people to click?',
    options: [
      { key: 'A', label: 'Conversion rate' },
      { key: 'B', label: 'Click-through rate' },
      { key: 'C', label: 'Cost per acquisition' },
      { key: 'D', label: 'Frequency' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Click-through rate compares clicks to impressions, showing how effectively the creative attracts clicks.'
  },
  {
    prompt:
      "A brand's digital campaign is generating high engagement but no meaningful increase in enquiries. What should the strategist investigate first?",
    options: [
      { key: 'A', label: 'Whether the content is entertaining enough' },
      { key: 'B', label: 'Whether engagement is translating into the intended action' },
      { key: 'C', label: 'Whether the brand has enough followers' },
      { key: 'D', label: 'Whether competitors are posting more frequently' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Engagement is only valuable when it supports the campaign objective; investigate the path from engagement to enquiry.'
  },
  {
    prompt: 'Which of the following best describes a digital marketing strategy?',
    options: [
      { key: 'A', label: 'A calendar of social media posts' },
      { key: 'B', label: 'A list of digital platforms a brand wants to use' },
      {
        key: 'C',
        label: 'A coordinated plan for achieving business and marketing objectives through digital channels'
      },
      { key: 'D', label: 'A collection of online advertisements' }
    ],
    correctOptionKey: 'C',
    explanation:
      'A strategy is an integrated plan tied to business and marketing objectives, not just a list of tactics.'
  },
  {
    prompt:
      'A business wants to build long-term customer relationships rather than generate one-time purchases. Which approach is most appropriate?',
    options: [
      { key: 'A', label: 'Retention and relationship marketing' },
      { key: 'B', label: 'Reach optimisation' },
      { key: 'C', label: 'Broad awareness advertising only' },
      { key: 'D', label: 'Competitor keyword bidding' }
    ],
    correctOptionKey: 'A',
    explanation:
      'Retention and relationship marketing focus on repeat value and long-term customer loyalty.'
  },
  {
    prompt:
      'A digital strategist is developing a campaign for a new product. Which combination provides the strongest foundation for the strategy?',
    options: [
      { key: 'A', label: 'Platform trends, popular hashtags and competitor followers' },
      { key: 'B', label: 'Business objectives, audience insights, positioning and channel roles' },
      { key: 'C', label: 'Influencer popularity, posting frequency and visual style' },
      { key: 'D', label: 'Content volume, advertising budget and number of platforms' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Strong strategy starts with objectives, audience insight, positioning, and clear channel roles.'
  },
  {
    prompt:
      'A brand is launching a product in a market where consumers do not understand what the product does. Which campaign objective should take priority?',
    options: [
      { key: 'A', label: 'Retention' },
      { key: 'B', label: 'Conversion' },
      { key: 'C', label: 'Awareness and education' },
      { key: 'D', label: 'Referral' }
    ],
    correctOptionKey: 'C',
    explanation:
      'Consumers must first understand the product; awareness and education are prerequisites for conversion.'
  },
  {
    prompt:
      'A campaign is designed to make people consider a product before purchasing. Which stage of the marketing funnel is most relevant?',
    options: [
      { key: 'A', label: 'Awareness' },
      { key: 'B', label: 'Consideration' },
      { key: 'C', label: 'Retention' },
      { key: 'D', label: 'Advocacy' }
    ],
    correctOptionKey: 'B',
    explanation: 'Consideration is the stage where audiences evaluate a product before purchase.'
  },
  {
    prompt:
      'A strategist recommends using TikTok, Instagram and YouTube for a campaign. What should determine the role of each platform?',
    options: [
      { key: 'A', label: 'The number of trending sounds available' },
      { key: 'B', label: "The audience's behaviour and the campaign's communication objectives" },
      { key: 'C', label: 'The platform with the most celebrity users' },
      { key: 'D', label: 'The platform with the lowest advertising cost in every situation' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Channel roles should be driven by audience behaviour and communication objectives, not platform hype or cost alone.'
  },
  {
    prompt:
      'Which of the following is the clearest example of a measurable digital marketing objective?',
    options: [
      { key: 'A', label: 'Make the brand more exciting' },
      { key: 'B', label: "Improve the brand's online presence" },
      { key: 'C', label: 'Increase qualified website enquiries by 20% within three months' },
      { key: 'D', label: 'Become more popular on social media' }
    ],
    correctOptionKey: 'C',
    explanation: 'A measurable objective specifies a metric, target and timeframe.'
  },
  {
    prompt:
      "An advertiser spends ₦200,000 on a campaign and generates 400 purchases. What is the campaign's cost per acquisition?",
    options: [
      { key: 'A', label: '₦200' },
      { key: 'B', label: '₦400' },
      { key: 'C', label: '₦500' },
      { key: 'D', label: '₦800' }
    ],
    correctOptionKey: 'C',
    explanation: '₦200,000 ÷ 400 purchases = ₦500 CPA.'
  },
  {
    prompt:
      'A campaign has a high click-through rate but a low conversion rate. What is a likely area to investigate?',
    options: [
      { key: 'A', label: 'The relationship between the advertisement and the landing page' },
      { key: 'B', label: 'The number of impressions alone' },
      { key: 'C', label: "The brand's logo design" },
      { key: 'D', label: "The campaign's total reach" }
    ],
    correctOptionKey: 'A',
    explanation:
      'High CTR shows ads attract clicks, so low conversion often signals a mismatch or friction after the click.'
  },
  {
    prompt: 'What does frequency measure in digital advertising?',
    options: [
      { key: 'A', label: 'The number of people who purchased' },
      { key: 'B', label: 'The average number of times each reached person saw an advertisement' },
      { key: 'C', label: 'The number of clicks generated by an advertisement' },
      { key: 'D', label: 'The amount spent on each conversion' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Frequency is total impressions divided by reach — the average exposures per reached person.'
  },
  {
    prompt:
      'A brand wants to reach new people who have never interacted with its digital platforms. Which audience approach is most appropriate?',
    options: [
      { key: 'A', label: 'Retargeting existing website visitors' },
      { key: 'B', label: 'Customer-list remarketing' },
      { key: 'C', label: 'Prospecting' },
      { key: 'D', label: 'Excluding all new audiences' }
    ],
    correctOptionKey: 'C',
    explanation: 'Prospecting targets new audiences outside existing remarketing pools.'
  },
  {
    prompt:
      'A campaign has generated 100,000 impressions and reached 25,000 unique people. What is its average frequency?',
    options: [
      { key: 'A', label: '2' },
      { key: 'B', label: '3' },
      { key: 'C', label: '4' },
      { key: 'D', label: '5' }
    ],
    correctOptionKey: 'C',
    explanation: 'Frequency = impressions ÷ reach = 100,000 ÷ 25,000 = 4.'
  },
  {
    prompt: 'Which statement best describes retargeting?',
    options: [
      { key: 'A', label: 'Advertising exclusively to people who have never heard of a brand' },
      {
        key: 'B',
        label: 'Reaching people who have previously interacted with a brand or its digital assets'
      },
      { key: 'C', label: 'Publishing organic content to existing followers' },
      { key: 'D', label: 'Increasing the number of keywords on a website' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Retargeting (remarketing) re-engages users who have already interacted with the brand.'
  },
  {
    prompt:
      "A campaign's cost per click increases significantly while its conversion rate remains stable. What does this most directly suggest?",
    options: [
      { key: 'A', label: 'The campaign is acquiring traffic at a higher cost' },
      { key: 'B', label: 'The campaign is generating more organic traffic' },
      { key: 'C', label: 'The website has stopped converting visitors' },
      { key: 'D', label: "The campaign's reach has automatically doubled" }
    ],
    correctOptionKey: 'A',
    explanation:
      'Rising CPC means each click costs more; a stable conversion rate does not offset the higher traffic cost.'
  },
  {
    prompt:
      'A brand is running two advertisements with different creative approaches to the same audience. What is the most appropriate reason for doing this?',
    options: [
      { key: 'A', label: 'To guarantee that both advertisements perform equally' },
      { key: 'B', label: 'To compare their performance and identify which approach works better' },
      { key: 'C', label: 'To increase frequency without monitoring results' },
      { key: 'D', label: 'To avoid defining a campaign objective' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Creative testing compares variants to learn which message or format performs better.'
  },
  {
    prompt: 'Which of the following best describes a lookalike audience?',
    options: [
      { key: 'A', label: 'People who have visited the same website at the same time' },
      {
        key: 'B',
        label: 'People who resemble an existing source audience based on platform-defined signals'
      },
      { key: 'C', label: 'People who follow competing brands' },
      { key: 'D', label: 'People who have already purchased the advertised product' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Lookalike audiences are modelled from a source audience’s shared characteristics on the platform.'
  },
  {
    prompt: 'A campaign has a return on ad spend of 5x. What does this mean?',
    options: [
      {
        key: 'A',
        label: 'The brand earned ₦5 for every ₦1 spent on advertising, based on attributed revenue'
      },
      { key: 'B', label: 'The brand generated five impressions for every click' },
      { key: 'C', label: 'The brand acquired five customers for every ₦1 spent' },
      { key: 'D', label: 'The campaign ran for five days' }
    ],
    correctOptionKey: 'A',
    explanation:
      'ROAS compares attributed revenue to ad spend; 5x means ₦5 revenue per ₦1 spent.'
  },
  {
    prompt: 'Which of the following is an example of an organic search result?',
    options: [
      { key: 'A', label: 'A sponsored search advertisement' },
      {
        key: 'B',
        label: 'A search result earned through search engine ranking rather than direct ad placement'
      },
      { key: 'C', label: 'A paid influencer post' },
      { key: 'D', label: 'A display advertisement on a website' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Organic results are earned through ranking relevance rather than paid placement.'
  },
  {
    prompt:
      'A website has useful content but is difficult for search engines to crawl because its pages are poorly structured. Which area should the SEO specialist investigate?',
    options: [
      { key: 'A', label: 'Technical SEO' },
      { key: 'B', label: 'Influencer marketing' },
      { key: 'C', label: 'Email automation' },
      { key: 'D', label: 'Paid social targeting' }
    ],
    correctOptionKey: 'A',
    explanation: 'Crawlability, site structure, and indexing are technical SEO concerns.'
  },
  {
    prompt: 'What is the primary purpose of keyword research?',
    options: [
      { key: 'A', label: 'To identify the most expensive advertising platforms' },
      {
        key: 'B',
        label: 'To understand the search terms and topics people use when looking for information'
      },
      { key: 'C', label: 'To determine the number of followers a brand needs' },
      { key: 'D', label: 'To increase the number of images on a website' }
    ],
    correctOptionKey: 'B',
    explanation: 'Keyword research uncovers audience language and demand for search topics.'
  },
  {
    prompt:
      'A user searches for "best affordable laptops for students in Nigeria". What type of search intent is most likely?',
    options: [
      { key: 'A', label: 'Navigational' },
      { key: 'B', label: 'Commercial investigation' },
      { key: 'C', label: 'Purely transactional' },
      { key: 'D', label: 'Unrelated informational intent' }
    ],
    correctOptionKey: 'B',
    explanation:
      'The searcher is comparing options before buying, which signals commercial investigation.'
  },
  {
    prompt: "Which of the following is most likely to improve a webpage's usefulness to searchers?",
    options: [
      { key: 'A', label: 'Repeating the same keyword unnaturally throughout the page' },
      { key: 'B', label: "Publishing relevant, helpful content that addresses the searcher's needs" },
      { key: 'C', label: 'Hiding text behind invisible elements' },
      { key: 'D', label: 'Adding unrelated keywords to the page title' }
    ],
    correctOptionKey: 'B',
    explanation: 'Helpful, relevant content that satisfies search intent is the foundation of SEO.'
  },
  {
    prompt: 'What is a backlink?',
    options: [
      { key: 'A', label: 'A link from another website pointing to a page on your website' },
      { key: 'B', label: 'A link that takes users back to the previous browser page' },
      { key: 'C', label: 'A link within an email footer' },
      { key: 'D', label: 'A link between two advertisements on the same platform' }
    ],
    correctOptionKey: 'A',
    explanation: 'A backlink is an inbound link from another site to your page.'
  },
  {
    prompt:
      'A website ranks well for a keyword but receives few clicks from search results. Which element should the strategist consider reviewing?',
    options: [
      { key: 'A', label: "The page's title tag and meta description" },
      { key: 'B', label: 'The number of social media followers' },
      { key: 'C', label: "The brand's email frequency" },
      { key: 'D', label: "The website's advertising budget only" }
    ],
    correctOptionKey: 'A',
    explanation:
      'Title tags and meta descriptions influence how compelling a search snippet is to click.'
  },
  {
    prompt:
      'What is the main distinction between SEO and search engine marketing that uses paid search advertisements?',
    options: [
      { key: 'A', label: 'SEO focuses on organic visibility, while paid search uses advertising placements' },
      { key: 'B', label: 'SEO is only for social media, while paid search is only for websites' },
      { key: 'C', label: 'SEO guarantees first position, while paid search does not' },
      { key: 'D', label: 'There is no difference between the two' }
    ],
    correctOptionKey: 'A',
    explanation: 'SEO earns organic rankings; paid search buys ad placements on search results.'
  },
  {
    prompt:
      'A brand consistently publishes educational videos, guides and articles to attract and retain a defined audience. What approach is it using?',
    options: [
      { key: 'A', label: 'Content marketing' },
      { key: 'B', label: 'Direct selling only' },
      { key: 'C', label: 'Media buying' },
      { key: 'D', label: 'Technical SEO only' }
    ],
    correctOptionKey: 'A',
    explanation:
      'Content marketing uses valuable content to attract and retain a defined audience.'
  },
  {
    prompt: 'What is the primary purpose of a content pillar in a social media strategy?',
    options: [
      { key: 'A', label: "To define recurring subject areas that organise the brand's content" },
      { key: 'B', label: 'To determine the advertising budget' },
      { key: 'C', label: 'To calculate the cost per acquisition' },
      { key: 'D', label: "To replace the brand's communication objectives" }
    ],
    correctOptionKey: 'A',
    explanation:
      'A content pillar groups recurring themes that keep content focused and consistent.'
  },
  {
    prompt:
      "A brand's social media page receives strong engagement, but the comments reveal that many users misunderstand its product. What should the strategist recommend?",
    options: [
      { key: 'A', label: 'Stop publishing all educational content' },
      {
        key: 'B',
        label: 'Develop clearer content that addresses product understanding and common questions'
      },
      { key: 'C', label: 'Focus exclusively on giveaways' },
      { key: 'D', label: 'Increase the number of hashtags in every post' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Audience confusion revealed in comments should inform clearer educational content.'
  },
  {
    prompt:
      'Which factor should carry the greatest weight when selecting an influencer for a campaign?',
    options: [
      { key: 'A', label: 'Follower count alone' },
      { key: 'B', label: 'Audience relevance, credibility, engagement quality and campaign fit' },
      { key: 'C', label: "The influencer's most expensive package" },
      { key: 'D', label: 'Whether the influencer is currently trending' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Influencer selection should prioritise audience fit, credibility, and quality engagement.'
  },
  {
    prompt:
      'An influencer has 20,000 followers, but most comments are generic and unrelated to the content. What should a strategist investigate?',
    options: [
      { key: 'A', label: 'Whether the engagement reflects genuine audience interest' },
      { key: 'B', label: 'Whether the influencer can increase their follower count overnight' },
      { key: 'C', label: 'Whether the brand should ignore audience demographics' },
      { key: 'D', label: 'Whether the campaign needs more hashtags' }
    ],
    correctOptionKey: 'A',
    explanation: 'Generic comments can indicate low-quality or artificial engagement.'
  },
  {
    prompt: 'What is the most appropriate use of social listening?',
    options: [
      {
        key: 'A',
        label: 'Monitoring online conversations to understand audience sentiment, needs and emerging issues'
      },
      { key: 'B', label: 'Automatically increasing advertising bids' },
      { key: 'C', label: 'Scheduling posts without reviewing their performance' },
      { key: 'D', label: 'Replacing all customer service channels' }
    ],
    correctOptionKey: 'A',
    explanation: 'Social listening monitors conversations for sentiment, needs, and emerging issues.'
  },
  {
    prompt:
      'A brand wants to build a community around a shared interest rather than simply broadcast product messages. Which content approach is most suitable?',
    options: [
      { key: 'A', label: 'Community-led content and conversations' },
      { key: 'B', label: 'Repeated promotional messages' },
      { key: 'C', label: 'Product price announcements only' },
      { key: 'D', label: 'Unrelated viral content' }
    ],
    correctOptionKey: 'A',
    explanation:
      'Community-led content invites participation and shared interest rather than one-way promotion.'
  },
  {
    prompt: 'What is user-generated content (UGC)?',
    options: [
      { key: 'A', label: 'Content created by consumers or users rather than the brand itself' },
      { key: 'B', label: 'Content created exclusively by an advertising agency' },
      { key: 'C', label: 'Content produced only through paid advertisements' },
      { key: 'D', label: 'Content generated by search engines' }
    ],
    correctOptionKey: 'A',
    explanation: 'UGC is created and shared by consumers rather than the brand.'
  },
  {
    prompt:
      'A brand wants to increase saves and shares on its Instagram content. Which content format is most likely to support that objective?',
    options: [
      { key: 'A', label: 'Useful, reference-worthy content that audiences may want to revisit or share' },
      { key: 'B', label: 'Unrelated promotional announcements' },
      { key: 'C', label: 'Repeated product logos without context' },
      { key: 'D', label: 'Posts with no clear audience value' }
    ],
    correctOptionKey: 'A',
    explanation:
      'Saves and shares are driven by content audiences find useful or worth revisiting.'
  },
  {
    prompt: 'What is the primary purpose of email segmentation?',
    options: [
      { key: 'A', label: 'To send every subscriber exactly the same message' },
      {
        key: 'B',
        label: 'To group subscribers based on relevant characteristics or behaviour for more targeted communication'
      },
      { key: 'C', label: 'To increase the number of emails sent regardless of relevance' },
      { key: 'D', label: 'To remove all inactive subscribers automatically' }
    ],
    correctOptionKey: 'B',
    explanation:
      'Segmentation groups subscribers by relevant characteristics or behaviours for targeted messaging.'
  },
  {
    prompt:
      'A customer abandons a shopping cart without completing a purchase. Which email automation would be most relevant?',
    options: [
      { key: 'A', label: 'Welcome email' },
      { key: 'B', label: 'Abandoned-cart email' },
      { key: 'C', label: 'Birthday email' },
      { key: 'D', label: 'Monthly newsletter' }
    ],
    correctOptionKey: 'B',
    explanation:
      'An abandoned-cart email follows up when a shopper leaves without completing checkout.'
  },
  {
    prompt: 'What does email deliverability refer to?',
    options: [
      {
        key: 'A',
        label: "Whether emails successfully reach recipients' inboxes rather than being rejected or filtered"
      },
      { key: 'B', label: "How many people click a website's homepage" },
      { key: 'C', label: 'How quickly a social media post receives comments' },
      { key: 'D', label: 'The number of products available in an online store' }
    ],
    correctOptionKey: 'A',
    explanation:
      'Deliverability is the ability of emails to reach inboxes instead of bounce or spam folders.'
  },
  {
    prompt:
      'Which metric measures the percentage of delivered emails that resulted in a click on a link?',
    options: [
      { key: 'A', label: 'Open rate' },
      { key: 'B', label: 'Click-through rate' },
      { key: 'C', label: 'Bounce rate' },
      { key: 'D', label: 'Unsubscribe rate' }
    ],
    correctOptionKey: 'B',
    explanation: 'Click-through rate measures clicks relative to delivered emails.'
  },
  {
    prompt:
      'A brand sends promotional emails too frequently, and unsubscribe rates begin to increase. What should the strategist examine?',
    options: [
      { key: 'A', label: 'Email frequency, relevance and audience expectations' },
      { key: 'B', label: "The brand's office location" },
      { key: 'C', label: 'The number of social media followers' },
      { key: 'D', label: "The website's image dimensions" }
    ],
    correctOptionKey: 'A',
    explanation:
      'Rising unsubscribes often signal over-frequency or reduced relevance; review cadence and targeting.'
  },
  {
    prompt: 'What is a conversion in digital marketing?',
    options: [
      { key: 'A', label: 'Any action that represents a desired outcome for a campaign or business' },
      { key: 'B', label: 'Every impression served by an advertising platform' },
      { key: 'C', label: 'Every person who visits a social media profile' },
      { key: 'D', label: 'The number of advertisements created' }
    ],
    correctOptionKey: 'A',
    explanation: 'A conversion is any desired outcome defined by the campaign or business.'
  },
  {
    prompt:
      'A landing page receives 2,000 visitors and generates 100 completed registrations. What is its conversion rate?',
    options: [
      { key: 'A', label: '2%' },
      { key: 'B', label: '5%' },
      { key: 'C', label: '10%' },
      { key: 'D', label: '20%' }
    ],
    correctOptionKey: 'B',
    explanation: '100 ÷ 2,000 = 5% conversion rate.'
  },
  {
    prompt: 'What is the purpose of an analytics event?',
    options: [
      { key: 'A', label: 'To record a specific user interaction or action on a digital property' },
      { key: 'B', label: 'To schedule a brand activation' },
      { key: 'C', label: 'To automatically increase website traffic' },
      { key: 'D', label: 'To replace all campaign objectives' }
    ],
    correctOptionKey: 'A',
    explanation: 'Events track specific interactions such as clicks, form submissions, or purchases.'
  },
  {
    prompt:
      'A digital strategist notices that many users begin a registration process but do not complete it. Which analysis would be most useful?',
    options: [
      { key: 'A', label: 'Funnel analysis' },
      { key: 'B', label: 'Brand awareness analysis only' },
      { key: 'C', label: 'Influencer follower analysis' },
      { key: 'D', label: 'Competitor logo analysis' }
    ],
    correctOptionKey: 'A',
    explanation: 'Funnel analysis locates where users drop off between steps.'
  },
  {
    prompt: 'What is A/B testing?',
    options: [
      {
        key: 'A',
        label:
          'Comparing two versions of an experience or asset to understand which performs better against a defined measure'
      },
      { key: 'B', label: 'Publishing two advertisements without tracking their performance' },
      { key: 'C', label: 'Comparing two unrelated brands' },
      { key: 'D', label: 'Increasing the campaign budget every week' }
    ],
    correctOptionKey: 'A',
    explanation: 'A/B testing compares variants against a defined success metric.'
  },
  {
    prompt: 'A website has a high bounce rate. What is the most responsible interpretation?',
    options: [
      { key: 'A', label: 'Every visitor disliked the website' },
      {
        key: 'B',
        label:
          'Many sessions ended after a single-page interaction, but the meaning depends on the page and measurement setup'
      },
      { key: 'C', label: 'The website has no organic traffic' },
      { key: 'D', label: 'The website has automatically lost all search rankings' }
    ],
    correctOptionKey: 'B',
    explanation: 'A bounce only means a session ended without further interaction; context matters.'
  },
  {
    prompt:
      'Which of the following is a vanity metric when used without further business context?',
    options: [
      { key: 'A', label: 'Qualified leads generated' },
      { key: 'B', label: 'Completed purchases' },
      { key: 'C', label: 'Follower count' },
      { key: 'D', label: 'Customer acquisition cost' }
    ],
    correctOptionKey: 'C',
    explanation: 'Follower count can look impressive without showing business outcomes.'
  },
  {
    prompt:
      'A campaign generates ₦1,000,000 in attributed revenue from ₦200,000 in advertising spend. What is its ROAS?',
    options: [
      { key: 'A', label: '2x' },
      { key: 'B', label: '3x' },
      { key: 'C', label: '5x' },
      { key: 'D', label: '10x' }
    ],
    correctOptionKey: 'C',
    explanation: 'ROAS = ₦1,000,000 ÷ ₦200,000 = 5x.'
  },

  // ---------------------------------------------------------------------------
  // SECTION B: TRUE OR FALSE (51–75)
  // ---------------------------------------------------------------------------
  {
    prompt:
      'A digital strategy should always begin with selecting the social media platforms a brand wants to use.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Strategy begins with objectives and audience insight before selecting channels.'
  },
  {
    prompt: 'A campaign can generate high reach without generating meaningful engagement or conversions.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Reach only measures exposure; it does not guarantee engagement or conversion.'
  },
  {
    prompt:
      'Organic search traffic and paid search traffic are the same because both originate from search engines.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Organic traffic is earned through rankings; paid search comes from purchased ads.'
  },
  {
    prompt:
      'A high follower count automatically means an influencer is suitable for a particular brand campaign.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation:
      'Audience relevance, credibility, and engagement matter more than follower count alone.'
  },
  {
    prompt:
      'Retargeting can be used to reconnect with people who previously visited a website or interacted with a brand.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Retargeting re-engages users who have already interacted with the brand.'
  },
  {
    prompt: "A campaign's success should be judged using metrics that align with its objectives.",
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Evaluation must reflect the campaign objective and intended outcome.'
  },
  {
    prompt: 'A high click-through rate always means a campaign is profitable.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'High CTR shows attention but not conversion, revenue, or profitability.'
  },
  {
    prompt:
      'Search intent helps a strategist understand what a person is trying to achieve through a search query.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation:
      'Search intent explains the goal behind a query and guides content and keyword choices.'
  },
  {
    prompt:
      'Technical SEO can influence how search engines crawl, understand and index a website.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Crawlability, structure, speed, and indexing are core technical SEO factors.'
  },
  {
    prompt: 'Publishing more content automatically guarantees better organic search performance.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Volume alone does not guarantee rankings; relevance, quality, and intent matter.'
  },
  {
    prompt:
      'An email campaign with a large subscriber list will always outperform one with a smaller, more relevant list.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Relevance and engagement often matter more than raw list size.'
  },
  {
    prompt: 'Audience segmentation can improve the relevance of marketing communication.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Segmentation enables more relevant messaging for distinct audience groups.'
  },
  {
    prompt:
      'A brand can use social listening to identify recurring customer complaints and emerging conversations.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Social listening surfaces patterns in sentiment, complaints, and trends.'
  },
  {
    prompt: 'Paid media is the only way to build a sustainable digital presence.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Organic content, SEO, community, and email also build a sustainable presence.'
  },
  {
    prompt:
      'A landing page should provide a clear connection between the advertisement that brought a visitor there and the action the visitor is expected to take.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Message match and a clear next action reduce friction and improve conversions.'
  },
  {
    prompt:
      'A/B testing is most useful when the versions being compared have a clearly defined variable and success measure.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Isolating one variable with a clear success metric makes tests interpretable.'
  },
  {
    prompt: 'Impressions represent the number of unique people who saw an advertisement.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Impressions count total ad views; reach counts unique people.'
  },
  {
    prompt:
      "Reach measures the number of unique people or accounts exposed to a piece of content or advertisement, subject to the platform's measurement method.",
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Reach is unique exposure, though definitions vary by platform.'
  },
  {
    prompt:
      'Frequency can become a concern when the same audience repeatedly sees an advertisement without meaningful improvement in results.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation:
      'Excessive frequency can annoy audiences when repeated exposure stops driving results.'
  },
  {
    prompt:
      'Attribution models are used to assign credit for conversions across marketing touchpoints.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Attribution models distribute conversion credit across touchpoints.'
  },
  {
    prompt:
      'Last-click attribution gives all conversion credit to the final tracked click before a conversion.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'Last-click attributes full credit to the final tracked click.'
  },
  {
    prompt:
      'A digital strategist should ignore customer feedback if campaign analytics show positive results.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation: 'Analytics and customer feedback together reveal issues metrics may miss.'
  },
  {
    prompt:
      'Influencer marketing performance can be evaluated through metrics beyond likes and comments, including clicks, leads and sales.',
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation:
      'Business outcomes such as clicks, leads, and sales are stronger influencer measures.'
  },
  {
    prompt:
      "A campaign's cost per acquisition is calculated by dividing the total campaign cost by the number of acquisitions generated.",
    options: TF_OPTIONS,
    correctOptionKey: 'True',
    explanation: 'CPA = total campaign cost ÷ number of acquisitions.'
  },
  {
    prompt:
      'A brand should use the same message, format and content approach on every digital platform, regardless of audience behaviour.',
    options: TF_OPTIONS,
    correctOptionKey: 'False',
    explanation:
      "Each platform's audience behaviour and format should shape the communication approach."
  },

  // ---------------------------------------------------------------------------
  // SECTION C: FILL IN THE GAP (76–100)
  // ---------------------------------------------------------------------------
  {
    prompt:
      'The process of dividing a broad audience into smaller groups based on shared characteristics, needs or behaviours is called audience __________.',
    options: [],
    correctOptionKey: 'Segmentation',
    explanation: 'Dividing an audience into smaller groups by shared characteristics is segmentation.'
  },
  {
    prompt:
      'The specific result a digital campaign is designed to achieve is its campaign __________.',
    options: [],
    correctOptionKey: 'Objective|Goal',
    explanation: 'The specific result a campaign is designed to achieve is its objective.'
  },
  {
    prompt:
      'A document that outlines the campaign challenge, audience, objectives, proposition, deliverables and constraints is commonly called a creative or campaign __________.',
    options: [],
    correctOptionKey: 'Brief|Creative brief|Campaign brief',
    explanation:
      'A creative or campaign brief documents the challenge, audience, objectives, deliverables, and constraints.'
  },
  {
    prompt:
      'The process of identifying what audiences are saying, feeling and discussing across digital platforms is known as social __________.',
    options: [],
    correctOptionKey: 'Listening|Social listening',
    explanation: 'Social listening is monitoring online conversation and sentiment.'
  },
  {
    prompt:
      "A brand's distinctive place in the minds of its target audience compared with competitors is its brand __________.",
    options: [],
    correctOptionKey: 'Positioning|Brand positioning',
    explanation:
      "Brand positioning is a brand's distinctive place in the target audience's mind versus competitors."
  },
  {
    prompt:
      'The average amount an advertiser pays for each click on an advertisement is called cost per __________.',
    options: [],
    correctOptionKey: 'Click|CPC',
    explanation: 'Cost per click (CPC) is the average cost for each click.'
  },
  {
    prompt:
      'The percentage of impressions that result in clicks is known as the click-through __________.',
    options: [],
    correctOptionKey: 'Rate|CTR',
    explanation: 'Click-through rate (CTR) is clicks as a percentage of impressions.'
  },
  {
    prompt: 'The average number of times a person is exposed to an advertisement is known as __________.',
    options: [],
    correctOptionKey: 'Frequency',
    explanation: 'Frequency is the average number of exposures per reached person.'
  },
  {
    prompt:
      'Advertising to people who have previously interacted with a brand or its digital assets is called __________.',
    options: [],
    correctOptionKey: 'Retargeting|Remarketing',
    explanation:
      'Retargeting (or remarketing) advertises to people who previously interacted with the brand.'
  },
  {
    prompt:
      'The amount spent on advertising divided by the number of conversions or acquisitions is known as cost per __________.',
    options: [],
    correctOptionKey: 'Acquisition|CPA',
    explanation: 'Cost per acquisition (CPA) divides spend by conversions or acquisitions.'
  },
  {
    prompt:
      'The metric that compares revenue attributed to advertising with the amount spent on that advertising is called return on ad __________.',
    options: [],
    correctOptionKey: 'Spend|Ad spend|ROAS',
    explanation:
      'Return on ad spend (ROAS) compares attributed revenue with advertising spend.'
  },
  {
    prompt:
      "The process of improving a website's visibility in unpaid search engine results is called search engine __________.",
    options: [],
    correctOptionKey: 'Optimisation|Optimization|SEO',
    explanation: 'Search engine optimisation (SEO) improves unpaid search visibility.'
  },
  {
    prompt:
      'Words and phrases that people enter into search engines when looking for information are called __________.',
    options: [],
    correctOptionKey: 'Keywords|Keyword|Search terms|Search term',
    explanation: 'Keywords (search terms) are the words people enter into search engines.'
  },
  {
    prompt:
      'A link from an external website that points to your website is known as a __________.',
    options: [],
    correctOptionKey: 'Backlink|Back link|Inbound link',
    explanation: 'An external website linking to your page creates a backlink.'
  },
  {
    prompt:
      "The process of understanding the reason behind a user's search query is known as search __________ analysis.",
    options: [],
    correctOptionKey: 'Intent',
    explanation: "Search intent analysis identifies the reason behind a user's query."
  },
  {
    prompt:
      "A planned group of recurring content themes used to organise a brand's content strategy is known as a content __________.",
    options: [],
    correctOptionKey: 'Pillar|Content pillar',
    explanation: 'A content pillar is a recurring theme that organises content strategy.'
  },
  {
    prompt:
      'Content created and shared by consumers rather than the brand itself is called user-__________ content.',
    options: [],
    correctOptionKey: 'Generated',
    explanation: 'User-generated content (UGC) is created by consumers rather than the brand.'
  },
  {
    prompt:
      'The practice of grouping email subscribers according to shared characteristics or behaviours is known as email __________.',
    options: [],
    correctOptionKey: 'Segmentation',
    explanation:
      'Email segmentation groups subscribers by shared characteristics or behaviours.'
  },
  {
    prompt:
      'An automated email sent to a customer who adds products to a cart but does not complete the purchase is called an __________-cart email.',
    options: [],
    correctOptionKey: 'Abandoned',
    explanation: 'An abandoned-cart email follows up on an unfinished purchase.'
  },
  {
    prompt:
      'The process of working with influential individuals or content creators to communicate a brand message to their audiences is called __________ marketing.',
    options: [],
    correctOptionKey: 'Influencer|Influencer marketing',
    explanation:
      'Influencer marketing partners with creators to communicate brand messages.'
  },
  {
    prompt:
      'A specific action taken by a user on a website or application, such as clicking a button or completing a form, can be recorded as an analytics __________.',
    options: [],
    correctOptionKey: 'Event',
    explanation: 'Analytics events record specific user actions such as clicks or form submissions.'
  },
  {
    prompt:
      'The process of comparing two versions of a webpage, advertisement or other digital asset to determine which performs better is called __________ testing.',
    options: [],
    correctOptionKey: 'A/B|AB',
    explanation: 'A/B testing compares two versions to see which performs better.'
  },
  {
    prompt:
      'The percentage of users who complete a desired action out of the total number of users who were exposed to the relevant opportunity is commonly called the __________ rate.',
    options: [],
    correctOptionKey: 'Conversion',
    explanation:
      'Conversion rate is completed desired actions divided by total opportunities.'
  },
  {
    prompt:
      'The process of analysing the steps users take before completing or abandoning a desired action is known as funnel __________.',
    options: [],
    correctOptionKey: 'Analysis',
    explanation: 'Funnel analysis examines steps and drop-off before completing a desired action.'
  },
  {
    prompt:
      'The practice of assigning credit to different marketing touchpoints that contributed to a conversion is called conversion __________.',
    options: [],
    correctOptionKey: 'Attribution',
    explanation:
      'Conversion attribution assigns credit to marketing touchpoints that contributed to a conversion.'
  }
];
