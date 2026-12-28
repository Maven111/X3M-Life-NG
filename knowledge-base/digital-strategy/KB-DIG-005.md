# DOCUMENT 5: DIGITAL TRACKING, ANALYTICS AND MEASUREMENT

**Document ID:** KB-DIG-005  
**Category:** Analytics and Measurement  
**Difficulty:** Beginner to Advanced  

## 5.1 WHAT IS DIGITAL TRACKING?

Digital tracking is the process of collecting information about interactions with digital campaigns, websites, apps and other touchpoints.

It helps marketers understand what people do after encountering or interacting with a campaign.

Tracking can capture actions such as:

- Ad impressions.
- Ad clicks.
- Website visits.
- Page views.
- Button clicks.
- Form submissions.
- Newsletter signups.
- Product views.
- Add-to-cart actions.
- Purchases.
- App installs.
- In-app activity.

Tracking should be designed around the campaign objective.

If the objective is newsletter signups, the strategist must ensure the signup action can be recorded and reported.

## 5.2 TRACKING VS ANALYTICS

Tracking is the collection of activity data.

Analytics is the process of interpreting that data to understand performance and inform decisions.

Example:

Tracking records that 500 people clicked an advert and 40 completed a form.

Analytics helps the team understand:
- The conversion rate.
- The cost per lead.
- Which campaign generated the leads.
- Whether the leads were qualified.
- Which audience or creative performed better.
- What should be improved.

Collecting data is not the same as understanding it.

## 5.3 CONVERSION TRACKING

A conversion is a valuable action completed by a user.

Examples include:

- A purchase.
- A completed registration.
- A newsletter signup.
- A lead form submission.
- A booking.
- An app install.
- A phone call.
- A qualified enquiry.

A conversion event should reflect an action that matters to the business.

### Conversion tracking setup considerations

1. Define the conversion action.
2. Decide where it happens.
3. Implement the required tracking method.
4. Ensure the correct event is recorded.
5. Test the event.
6. Confirm the data reaches the reporting platform.
7. Check for duplicate or missing events.
8. Review attribution and reporting settings.

Tracking may use platform tags, analytics events, SDKs, server-side integrations or other approved methods.

### Common tracking tools

- Google tag.
- Google Analytics 4.
- Google Ads conversion tracking.
- Meta Pixel.
- Meta Conversions API.
- Tag management tools.
- App analytics SDKs.
- CRM and marketing automation integrations.

The exact setup depends on the website, platform, privacy requirements and campaign design.

## 5.4 GOOGLE ANALYTICS 4

Google Analytics 4, commonly called GA4, is an analytics platform for measuring activity across websites and apps.

It uses an event-based measurement model.

Examples of events include:
- `page_view`
- `session_start`
- `scroll`
- `click`
- `form_submit`
- `purchase`

The exact events collected depend on the property's configuration and implementation.

### Events

An event records an interaction or occurrence.

Example:

A user clicks the "Apply Now" button. The website may send an event recording that interaction.

### Key events

A key event is an event that has been identified as particularly important to the business.

Examples:
- Purchase.
- Account registration.
- Lead submission.
- Subscription completion.

A key event should represent meaningful value, not simply an action that is easy to count.

### Parameters

Event parameters provide additional information about an event.

For example, a purchase event may include:
- Transaction ID.
- Currency.
- Purchase value.
- Product information.

## 5.5 TRACKING CODES AND UTM PARAMETERS

UTM parameters are tags added to URLs to help identify where website traffic came from and which campaign referred it.

Common UTM parameters include:

**utm_source:** Identifies the source of traffic.

Examples: `google`, `instagram`, `newsletter`.

**utm_medium:** Identifies the marketing medium.

Examples: `cpc`, `email`, `social`, `display`.

**utm_campaign:** Identifies the campaign.

Example: `summer_product_launch`.

**utm_content:** Helps distinguish different links or creative variations.

Example: `video_a`, `banner_b`.

**utm_term:** Can identify paid search keywords or other term-related information.

Example:

`https://example.com/product?utm_source=instagram&utm_medium=paid_social&utm_campaign=product_launch&utm_content=video_a`

This URL can help analytics tools identify that a visitor arrived through a particular Instagram campaign and creative variation.

### UTM best practices

- Use consistent naming conventions.
- Keep names clear and descriptive.
- Use the correct source and medium.
- Apply tags consistently across campaign links.
- Avoid creating multiple spellings for the same platform.
- Maintain a central naming convention.
- Test tagged URLs before campaign launch.

UTM parameters help identify campaign traffic. They do not independently prove that a campaign caused a purchase.

## 5.6 ATTRIBUTION

Attribution is the process of assigning credit to marketing touchpoints that contributed to a conversion.

A customer may interact with several channels before purchasing.

Example:

1. Sees a creator's Instagram post.
2. Searches for the brand on Google.
3. Visits the website.
4. Leaves without buying.
5. Clicks a retargeting advert.
6. Completes a purchase.

Which channel deserves credit?

Different attribution models answer this question differently.

### Common attribution approaches

**Last-click attribution:** Gives credit to the last eligible interaction before the conversion.

**First-click attribution:** Gives credit to the first recorded interaction.

**Linear attribution:** Distributes credit across eligible touchpoints.

**Data-driven attribution:** Uses available data and modelling to distribute credit based on the contribution of touchpoints.

Attribution models are simplifications of customer behaviour. They do not provide perfect proof of causation.

### Attribution vs incrementality

Attribution assigns credit according to a model.

Incrementality attempts to estimate the additional outcomes caused by marketing activity compared with what would have happened without that activity.

A campaign may receive attribution credit for conversions that would have happened anyway. Incrementality testing helps investigate whether the campaign generated genuinely additional value.

## 5.7 ESSENTIAL DIGITAL MARKETING METRICS

### Reach

The number of unique people or accounts exposed to content or advertising, according to the platform's measurement method.

### Impressions

The number of times an advert or piece of content is displayed.

One person can generate multiple impressions.

### Frequency

The average number of times a reached person was exposed to the advert.

**Formula:**

Frequency = Impressions ÷ Reach

### Engagement

Interactions with content, such as likes, comments, shares, saves, clicks or other platform-defined actions.

The exact engagement calculation depends on the platform and reporting convention.

### Engagement rate

A ratio that measures engagement relative to a chosen base, such as reach, impressions or followers.

**Example formula:**

Engagement rate by reach = Engagements ÷ Reach × 100

Always state which denominator is being used.

### Click-through rate (CTR)

The percentage of impressions that generated clicks.

**Formula:**

CTR = Clicks ÷ Impressions × 100

Example:

An advert receives 20,000 impressions and 400 clicks.

CTR = 400 ÷ 20,000 × 100 = 2%.

### Cost per click (CPC)

The average cost paid for each click.

**Formula:**

CPC = Advertising Spend ÷ Clicks

Example:

Spend = ₦100,000  
Clicks = 2,000

CPC = ₦50.

### Cost per thousand impressions (CPM)

The cost of delivering one thousand impressions.

**Formula:**

CPM = Advertising Spend ÷ Impressions × 1,000

### Cost per lead (CPL)

The average advertising cost of generating a lead.

**Formula:**

CPL = Advertising Spend ÷ Leads Generated

### Cost per acquisition (CPA)

The average cost of acquiring a customer or completing a defined acquisition action.

**Formula:**

CPA = Advertising Spend ÷ Acquisitions

The meaning of acquisition must be defined before calculating the metric.

### Conversion rate

The percentage of users or sessions that complete a desired action.

**Formula:**

Conversion Rate = Conversions ÷ Relevant Visitors or Sessions × 100

The denominator must be clearly stated.

### Return on ad spend (ROAS)

The revenue attributed to advertising divided by the advertising spend.

**Formula:**

ROAS = Attributed Revenue ÷ Advertising Spend

Example:

Advertising spend = ₦200,000  
Attributed revenue = ₦1,000,000

ROAS = 5

This means ₦5 in attributed revenue was generated for every ₦1 spent on advertising.

ROAS is not the same as profit or return on investment. It does not automatically account for product costs, fulfilment, salaries, agency fees or other business expenses.

### Return on investment (ROI)

A measure of the return generated relative to the investment.

A common simplified formula is:

ROI = (Return − Investment Cost) ÷ Investment Cost × 100

The meaning of return and investment cost should be defined for the specific analysis.

### Customer acquisition cost (CAC)

The total cost of acquiring customers over a defined period, divided by the number of new customers acquired.

CAC may include more than advertising spend, depending on the calculation method.

### Customer lifetime value (CLV or LTV)

An estimate of the value a customer generates over the relationship with a business.

It may consider revenue, purchase frequency, retention and margins, depending on the model.

## 5.8 METRIC INTERPRETATION

Metrics should be interpreted in context.

A high CTR does not automatically mean a campaign is successful.

A campaign can generate many clicks but few conversions because:
- The audience is poorly qualified.
- The offer is unattractive.
- The landing page is confusing.
- The product is too expensive.
- The checkout process is difficult.
- The advert makes a promise the destination does not fulfil.

Similarly, a low CPC does not automatically indicate good performance if the traffic does not contribute to the objective.

A strategist should connect platform metrics to the business outcome.

## 5.9 REPORTING AND INSIGHT GENERATION

A useful digital report should explain:

1. What was the objective?
2. What happened?
3. How did performance compare with the target?
4. What contributed to the result?
5. What did the data reveal about the audience?
6. What did not work?
7. What should happen next?

A report should not simply list numbers.

Example:

Weak observation:
"Instagram generated 10,000 clicks."

Stronger interpretation:
"Instagram generated the highest traffic volume, but visitors from this channel completed fewer registrations than visitors from Search. The team should investigate audience intent and landing-page behaviour before increasing Instagram spend."

The second statement connects performance to a decision.

## 5.10 DATA QUALITY AND TRACKING ERRORS

Poor tracking can lead to incorrect strategic decisions.

Common issues include:

- Missing tags.
- Incorrect event names.
- Duplicate conversion events.
- Incorrect conversion values.
- Broken UTM parameters.
- Cross-domain tracking problems.
- Misconfigured analytics properties.
- Incorrect attribution settings.
- Inconsistent campaign naming.
- Unrecorded offline conversions.
- Consent and privacy restrictions.

A strategist should question suspicious data instead of treating every dashboard figure as accurate.
