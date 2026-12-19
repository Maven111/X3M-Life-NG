import type { DialogueTurn } from './OfficeNPCs';

export type AgencyRoleTrackKey =
  | 'brand_strategy'
  | 'digital_strategy'
  | 'copywriting'
  | 'art_direction'
  | 'brand_management';

export type ConvoTimeSlot = 'morning' | 'lunch' | 'afternoon' | 'friday' | 'anytime';

export interface ClockContext {
  dayName?: string;
  hour?: number;
}

export interface TaggedConversation {
  id: string;
  slot: ConvoTimeSlot;
  turns: DialogueTurn[];
}

export function resolveRoleTrackKey(playerJobTitle?: string | null): AgencyRoleTrackKey {
  const t = (playerJobTitle || '').toLowerCase();
  if (t.includes('digital') || t.includes('social')) return 'digital_strategy';
  if (t.includes('strateg')) return 'brand_strategy';
  if (t.includes('art') || t.includes('design')) return 'art_direction';
  if (t.includes('account') || t.includes('brand manage') || t.includes('management')) {
    return 'brand_management';
  }
  return 'copywriting';
}

/**
 * True non-sequential Fisher-Yates shuffle bag:
 * Draws randomly without replacement until exhausted, and never repeats the previous draw across reshuffles.
 */
const shuffleBags: Record<string, { queue: string[]; lastId: string | null }> = {};

function pickFromShuffleBag<T extends { id: string }>(bagKey: string, items: T[]): T {
  if (items.length === 1) return items[0];
  let bag = shuffleBags[bagKey];
  if (!bag) {
    bag = { queue: [], lastId: null };
    shuffleBags[bagKey] = bag;
  }

  const validIds = new Set(items.map((i) => i.id));
  bag.queue = bag.queue.filter((id) => validIds.has(id));

  if (bag.queue.length === 0) {
    const ids = items.map((i) => i.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    // Avoid immediate repeat across bag boundary
    if (bag.lastId && ids[0] === bag.lastId && ids.length > 1) {
      [ids[0], ids[ids.length - 1]] = [ids[ids.length - 1], ids[0]];
    }
    bag.queue = ids;
  }

  const nextId = bag.queue.shift()!;
  bag.lastId = nextId;
  return items.find((i) => i.id === nextId) ?? items[0];
}

function matchesClockSlot(slot: ConvoTimeSlot, clock?: ClockContext): boolean {
  if (slot === 'anytime') return true;
  const hour = clock?.hour ?? 10;
  const day = (clock?.dayName || '').toLowerCase();
  if (slot === 'friday') return day === 'friday';
  if (slot === 'morning') return hour < 12;
  if (slot === 'lunch') return hour >= 12 && hour < 15;
  if (slot === 'afternoon') return hour >= 14;
  return true;
}

function buildRoleConversations(leadName: string): Record<AgencyRoleTrackKey, TaggedConversation[]> {
  return {
    brand_strategy: [
      {
        id: 'bs_1',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"I've gone through the brief. I think we're still looking at this from the brand's perspective, not the consumer's."`
          },
          { speaker: 'npc', text: '"Good. So what do you think the consumer actually cares about?"' },
          {
            speaker: 'player',
            text: `"I think we need to understand what they're trying to solve before we start talking about what the brand wants to say."`
          },
          {
            speaker: 'npc',
            text: `"Exactly. Don't rush to the big idea. Find the tension first and let's see what we have — I want to see where we are by COD."`
          }
        ]
      },
      {
        id: 'bs_2',
        slot: 'anytime',
        turns: [
          { speaker: 'player', text: `"I've got three possible insights for the presentation."` },
          { speaker: 'npc', text: '"Three insights or three observations?"' },
          {
            speaker: 'player',
            text: `"(Laughs) Okay, fair point. I'm still working on the tension behind them."`
          },
          {
            speaker: 'npc',
            text: `"That's where the work is. An insight should make someone stop and say, 'That's actually true.' So get to work!"`
          }
        ]
      },
      {
        id: 'bs_3',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Most of the competitors are communicating the same benefit. They're all saying they're reliable and affordable."`
          },
          { speaker: 'npc', text: '"So where does that leave our brand?"' },
          {
            speaker: 'player',
            text: `"We need to find a different way into the conversation. Something the others aren't already saying."`
          },
          {
            speaker: 'npc',
            text: `"Good. Don't just tell me what everyone is doing. Show me where the opportunity is, and take us to the blue ocean."`
          }
        ]
      },
      {
        id: 'bs_4',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"Hiii ${leadName}, the client wants us to target Gen Z and older families in the same campaign."`
          },
          { speaker: 'npc', text: '"And what happens when you try to speak to everyone at once?"' },
          {
            speaker: 'player',
            text: '"We end up sounding generic and connecting with nobody. I think we should anchor on one cultural truth that bridges both."'
          },
          {
            speaker: 'npc',
            text: '"Spot on. Sharpen that single unifying truth before we brief creative this afternoon."'
          }
        ]
      },
      {
        id: 'bs_5',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Boss ${leadName}, I've mapped out the consumer journey for the FCMB retail pitch."`
          },
          { speaker: 'npc', text: '"Where is the biggest drop-off in trust?"' },
          {
            speaker: 'player',
            text: '"Right at onboarding — people feel traditional banks overcomplicate simple money moves."'
          },
          {
            speaker: 'npc',
            text: `"Now that's a real human friction. Build the strategic proposition straight out of that."`
          }
        ]
      },
      {
        id: 'bs_6',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Good morning ${leadName}, I pulled fresh Lagos consumer survey data for the Knorr deck."`
          },
          { speaker: 'npc', text: `"Nice. What's the one surprise in the numbers?"` },
          {
            speaker: 'player',
            text: '"Young professionals cook more at home during the week than we assumed — they just want fast flavour without stress."'
          },
          {
            speaker: 'npc',
            text: '"Gold. Highlight that on slide 3 — creative is going to run wild with that insight."'
          }
        ]
      }
    ],

    digital_strategy: [
      {
        id: 'ds_1',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Hiii ${leadName}, the campaign is getting good engagement, but the conversion rate is still below target."`
          },
          { speaker: 'npc', text: '"What do you think is causing the drop-off?"' },
          {
            speaker: 'player',
            text: `"I'm checking the audience segments and the landing page journey. We might be getting attention from the wrong people."`
          },
          {
            speaker: 'npc',
            text: `"Good. Engagement is nice, but we need to know if it's moving the business."`
          },
          { speaker: 'player', text: '"Alright boss, will get back to you on that."' }
        ]
      },
      {
        id: 'ds_2',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Hello ${leadName}, I think we should put more of the campaign budget into TikTok and Instagram."`
          },
          { speaker: 'npc', text: `"What's your rationale?"` },
          {
            speaker: 'player',
            text: '"The audience is already having football conversations there. We can build around match reactions, banter and fan content."'
          },
          {
            speaker: 'npc',
            text: '"Makes sense. Just make sure the platform choice is driven by audience behaviour, not because everyone is using TikTok."'
          },
          { speaker: 'player', text: '"Alright boss, thank you."' }
        ]
      },
      {
        id: 'ds_3',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"I've completed the monthly report. Reach and impressions are up by 25%."`
          },
          { speaker: 'npc', text: '"Nice. What about the actual campaign objective?"' },
          {
            speaker: 'player',
            text: '"Click-through rate improved too, but cost per acquisition increased slightly."'
          },
          {
            speaker: 'npc',
            text: `"Then that's what we need to investigate. Don't let the big numbers distract you from the important ones."`
          },
          { speaker: 'player', text: '"Okay, on it."' }
        ]
      },
      {
        id: 'ds_4',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Howfar ${leadName}, our influencer shortlist for the Close Up rollout is ready for review."`
          },
          { speaker: 'npc', text: '"Are we looking at follower count or actual comment quality?"' },
          {
            speaker: 'player',
            text: '"Filtered by real engagement rate and Lagos youth audience overlap — dropped two big names with dead comments."'
          },
          {
            speaker: 'npc',
            text: '"Smart call. Micro-creators with real community beat vanity numbers every time."'
          }
        ]
      },
      {
        id: 'ds_5',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Boss ${leadName}, the DStv match-day thread is trending — should we push a real-time reactive post?"`
          },
          { speaker: 'npc', text: '"Is it witty and strictly on-brand without forcing the joke?"' },
          {
            speaker: 'player',
            text: '"Yes! Short banter hook tied straight to the live match moment."'
          },
          {
            speaker: 'npc',
            text: '"Ship it fast while the conversation is hot — timing is everything on social."'
          }
        ]
      },
      {
        id: 'ds_6',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"Hey ${leadName}, A/B test results on the paid media creatives just came in."`
          },
          { speaker: 'npc', text: '"Which cut held attention past the first three seconds?"' },
          {
            speaker: 'player',
            text: '"The vertical UGC-style video beat the polished studio cut by 40% on thumb-stop rate."'
          },
          {
            speaker: 'npc',
            text: '"Reallocate spend to the winner immediately and share that learning with Creative."'
          }
        ]
      }
    ],

    copywriting: [
      {
        id: 'cw_1',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Hiii ${leadName}, I've sent the headline options to your email."`
          },
          {
            speaker: 'npc',
            text: `"I've seen them. They're good, but they sound like something any brand could say."`
          },
          {
            speaker: 'player',
            text: '"So you think we should make them more specific to the brand?"'
          },
          {
            speaker: 'npc',
            text: `"Exactly. Give me something with a point of view. Don't just write something that sounds nice."`
          }
        ]
      },
      {
        id: 'cw_2',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: '"Boss, I have the Close Up captions and the FCMB copies to finish before 3."'
          },
          { speaker: 'npc', text: '"How far have you gone?"' },
          {
            speaker: 'player',
            text: `"Close Up is almost done. I'm trying to work on the feedback on FCMB copy options."`
          },
          {
            speaker: 'npc',
            text: `"Finish the first draft. We can refine it together. Don't spend two hours trying to find one perfect word."`
          }
        ]
      },
      {
        id: 'cw_3',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"I've drafted the copy options for the Knorr thematic to reflect the creative device and concept you suggested."`
          },
          {
            speaker: 'npc',
            text: '"Does it sound like something someone would actually say, and on-brand?"'
          },
          { speaker: 'player', text: '"Ohh yes."' },
          {
            speaker: 'npc',
            text: `"Checking the deck now... Alright so, loosen it up a bit. We're talking to people, and don't forget the angle we're speaking from."`
          }
        ]
      },
      {
        id: 'cw_4',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Hey ${leadName}, I've trimmed the 60-second radio script down to 45 seconds without losing the punchline."`
          },
          { speaker: 'npc', text: '"Read the opening line out loud — does it hook you in 3 seconds?"' },
          {
            speaker: 'player',
            text: '"It opens with a relatable Lagos traffic moment before flipping into the brand promise."'
          },
          {
            speaker: 'npc',
            text: '"Love that rhythm. Tighten the sign-off CTA and we\'re good to record."'
          }
        ]
      },
      {
        id: 'cw_5',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Boss ${leadName}, I'm writing the manifesto for the Macallan private showcase."`
          },
          { speaker: 'npc', text: '"Remember — quiet luxury. Every word has to earn its place."' },
          {
            speaker: 'player',
            text: '"Got it. Stripping out the loud adjectives and focusing on craft, patience, and legacy."'
          },
          {
            speaker: 'npc',
            text: '"Now you\'re talking. Send me two tight versions before lunch."'
          }
        ]
      },
      {
        id: 'cw_6',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"Hiii ${leadName}, the billboard headline looks long once Art placed it on the Third Mainland mockup."`
          },
          { speaker: 'npc', text: '"If a driver at 60km/h can\'t read it in two seconds, cut it in half."' },
          {
            speaker: 'player',
            text: '"Fair! I can land the exact same tension in five punchy words."'
          },
          {
            speaker: 'npc',
            text: '"Do that and send straight to Art so they can lock the layout before COB."'
          }
        ]
      }
    ],

    art_direction: [
      {
        id: 'ad_1',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Howfar ${leadName}, I've explored two visual directions for the Vaseline campaign."`
          },
          { speaker: 'npc', text: `"What's the thinking behind the first one?"` },
          {
            speaker: 'player',
            text: `"It's more product-focused. The second one shows the lifestyle feeling of having healthy-looking skin."`
          },
          {
            speaker: 'npc',
            text: '"I prefer the second route. It gives us a story, not just a product shot."'
          },
          { speaker: 'player', text: '"Alright, executing now, should be ready by COB."' }
        ]
      },
      {
        id: 'ad_2',
        slot: 'anytime',
        turns: [
          { speaker: 'player', text: `"I've updated the design based on the feedback."` },
          {
            speaker: 'npc',
            text: '"The layout is cleaner now, but the headline is still fighting with the image."'
          },
          { speaker: 'player', text: '"Should I reduce the headline size?"' },
          {
            speaker: 'npc',
            text: `"Try that, but don't lose the hierarchy. The audience should know where to look first."`
          }
        ]
      },
      {
        id: 'ad_3',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"The reference looks great, but I don't think we can execute it with the production budget we have."`
          },
          { speaker: 'npc', text: '"What can we realistically achieve?"' },
          {
            speaker: 'player',
            text: '"We can recreate the energy with a simpler set-up and stronger post-production."'
          },
          {
            speaker: 'npc',
            text: `"That's the thinking I want. Don't just tell me what we can't do. Find another way to make it work."`
          },
          { speaker: 'player', text: '"Okayyy."' }
        ]
      },
      {
        id: 'ad_4',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Hiii ${leadName}, I refreshed the key visual palette for the Close Up pitch deck."`
          },
          { speaker: 'npc', text: '"Let\'s see — does the product still pop cleanly on mobile screens?"' },
          {
            speaker: 'player',
            text: '"Yes! Boosted the contrast around the pack and simplified the background lighting."'
          },
          {
            speaker: 'npc',
            text: '"Clean craft. Export the social resizes so Digital can test them today."'
          }
        ]
      },
      {
        id: 'ad_5',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Boss ${leadName}, I'm putting together the moodboard for the Macallan tasting shoot."`
          },
          { speaker: 'npc', text: '"Keep the lighting warm, architectural, and unhurried."' },
          {
            speaker: 'player',
            text: '"Definitely — rich amber highlights, deep shadows, and natural textures."'
          },
          {
            speaker: 'npc',
            text: '"Love it. Walk me through the final frames right after lunch."'
          }
        ]
      },
      {
        id: 'ad_6',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"Hey ${leadName}, the typography on the DStv OOH board feels a bit safe."`
          },
          { speaker: 'npc', text: '"Push it! Football and drama deserve bold kinetic energy."' },
          {
            speaker: 'player',
            text: '"I\'ll test a tighter display weight with dynamic motion framing."'
          },
          {
            speaker: 'npc',
            text: '"Yes — give it swagger without sacrificing legibility from the road."'
          }
        ]
      }
    ],

    brand_management: [
      {
        id: 'bm_1',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Helloo ${leadName}, the client has sent feedback on the Royco presentation. They want us to explore another route."`
          },
          { speaker: 'npc', text: `"Did they explain what isn't working for them?"` },
          {
            speaker: 'player',
            text: `"They like the idea, but they're not convinced about the execution."`
          },
          {
            speaker: 'npc',
            text: `"Alright. Let's understand the concern before we start changing things. We shouldn't throw away a good idea because of unclear feedback."`
          }
        ]
      },
      {
        id: 'bm_2',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: '"The DStv team wants to review the campaign rollout tomorrow."'
          },
          { speaker: 'npc', text: '"Have you aligned with strategy, creative and digital?"' },
          {
            speaker: 'player',
            text: `"Yes. Everyone has sent in their updates. I'm putting the presentation together now."`
          },
          {
            speaker: 'npc',
            text: '"Good. Make sure we have clear answers on deliverables, timelines and what success looks like."'
          }
        ]
      },
      {
        id: 'bm_3',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"I've followed up with the FCMB team again. We're still waiting for approval."`
          },
          { speaker: 'npc', text: '"Is there anything outstanding from our end?"' },
          {
            speaker: 'player',
            text: `"No, we've sent the revised artwork and the final copy."`
          },
          {
            speaker: 'npc',
            text: '"Okay. Keep the team updated. We need to manage the timeline before this starts affecting production."'
          }
        ]
      },
      {
        id: 'bm_4',
        slot: 'anytime',
        turns: [
          {
            speaker: 'player',
            text: `"Hey ${leadName}, the client just asked to add two extra video cutdowns to this week's scope."`
          },
          { speaker: 'npc', text: '"Did we flag the timeline and budget impact before saying yes?"' },
          {
            speaker: 'player',
            text: '"I told them we\'d check studio capacity first and revert with a revised schedule."'
          },
          {
            speaker: 'npc',
            text: '"Pro move. Protect the creative team\'s bandwidth while keeping the client confident."'
          }
        ]
      },
      {
        id: 'bm_5',
        slot: 'morning',
        turns: [
          {
            speaker: 'player',
            text: `"Good morning ${leadName}, I've drafted the contact report from yesterday's Knorr alignment call."`
          },
          { speaker: 'npc', text: '"Are all action owners and sign-off dates clearly spelled out?"' },
          {
            speaker: 'player',
            text: '"Yes — every deliverable has an owner and a firm Wednesday deadline."'
          },
          {
            speaker: 'npc',
            text: '"Clean work. Circulate it now so there are zero surprises later this week."'
          }
        ]
      },
      {
        id: 'bm_6',
        slot: 'afternoon',
        turns: [
          {
            speaker: 'player',
            text: `"Boss ${leadName}, we're doing a quick dry run of the Close Up pitch deck at 4 PM."`
          },
          { speaker: 'npc', text: '"Make sure every transition between Strategy and Creative feels seamless."' },
          {
            speaker: 'player',
            text: '"Already synced with both leads — we\'re timing it to stay sharp under 20 minutes."'
          },
          {
            speaker: 'npc',
            text: '"Love that discipline. A crisp rehearsal wins the room before we even walk in."'
          }
        ]
      }
    ]
  };
}

export const RANDOM_COLLEAGUE_CONVERSATIONS: TaggedConversation[] = [
  // 1. Morning / Lagos Traffic (from script)
  {
    id: 'col_traffic',
    slot: 'morning',
    turns: [
      { speaker: 'npc', text: `"Omo, you're just coming?"` },
      {
        speaker: 'player',
        text: '"Lagos traffic, my brother. I left home early, but Lagos had other plans."'
      },
      { speaker: 'npc', text: '"We hear you. Just hope your boss hears the same story."' }
    ]
  },
  // 2. TGIF / End-of-week banter (from script)
  {
    id: 'col_friday',
    slot: 'friday',
    turns: [
      { speaker: 'player', text: '"Finally, Friday!"' },
      { speaker: 'npc', text: `"You say finally like you've finished all your work."` },
      { speaker: 'player', text: `"Please, don't remind me. Let me enjoy this moment first."` }
    ]
  },
  // 3. Lunch convo (from script)
  {
    id: 'col_lunch_order',
    slot: 'lunch',
    turns: [
      { speaker: 'npc', text: '"Have you eaten?"' },
      { speaker: 'player', text: `"Not yet. I'm thinking of ordering something."` },
      { speaker: 'npc', text: `"Let's order together. Delivery fee is not smiling these days."` }
    ]
  },
  // 4. Office gist (from script)
  {
    id: 'col_final_touches',
    slot: 'anytime',
    turns: [
      { speaker: 'npc', text: '"How far with that presentation?"' },
      { speaker: 'player', text: `"I'm almost there. Just putting the final touches."` },
      { speaker: 'npc', text: `"That's what you said an hour ago."` },
      { speaker: 'player', text: `"And I'm still putting the final touches. Abeg no rush me oo."` }
    ]
  },
  // 5. Mirrored Morning Coffee banter
  {
    id: 'col_morning_coffee',
    slot: 'morning',
    turns: [
      { speaker: 'npc', text: '"You look like you haven\'t touched coffee yet."' },
      { speaker: 'player', text: '"Don\'t even start — my brain is still buffering from Third Mainland."' },
      { speaker: 'npc', text: '"Head to the dispenser by BU3 before stand-up catches you!"' }
    ]
  },
  // 6. Mirrored Lunch Jollof vs Amala banter
  {
    id: 'col_lunch_debate',
    slot: 'lunch',
    turns: [
      { speaker: 'player', text: '"Smokey Jollof or Amala today?"' },
      { speaker: 'npc', text: '"If I eat Amala now, I might sleep through the 3 PM client review."' },
      { speaker: 'player', text: '"Haha, valid! Jollof and grilled chicken it is then."' }
    ]
  },
  // 7. Mirrored Client Feedback banter
  {
    id: 'col_client_tweaks',
    slot: 'afternoon',
    turns: [
      { speaker: 'npc', text: '"Client just sent \'one tiny tweak\' on the deck."' },
      { speaker: 'player', text: '"Omo, in agency language, \'one tiny tweak\' means four slides."' },
      { speaker: 'npc', text: '"Exactly! Let me grab water first before I even open that email."' }
    ]
  },
  // 8. Mirrored Snooker Break banter
  {
    id: 'col_snooker_break',
    slot: 'afternoon',
    turns: [
      { speaker: 'player', text: '"Quick snooker break after this deck?"' },
      { speaker: 'npc', text: '"Only if you\'re ready to lose — I\'ve been practicing my break shot."' },
      { speaker: 'player', text: '"Big talk! Meet me between BU1 and BU2 in ten minutes."' }
    ]
  },
  // 9. Mirrored Creative Spark banter
  {
    id: 'col_creative_spark',
    slot: 'anytime',
    turns: [
      { speaker: 'player', text: '"Ever notice how the best headline always shows up right after you close your laptop?"' },
      { speaker: 'npc', text: '"Every single time! Or right when you\'re standing by the water dispenser."' },
      { speaker: 'player', text: '"Agency life — inspiration never respects 9 to 5."' }
    ]
  },
  // 10. Mirrored AC / Studio vibe banter
  {
    id: 'col_studio_vibe',
    slot: 'anytime',
    turns: [
      { speaker: 'npc', text: '"Is it just me or is the creative floor extra loud today?"' },
      { speaker: 'player', text: '"Pitch week energy! Everybody is chasing deadlines and arguing over fonts."' },
      { speaker: 'npc', text: '"Wouldn\'t trade it though — that\'s when the best work drops."' }
    ]
  }
];

export function pickRoleSpecificLeadConversation(
  playerJobTitle: string | null | undefined,
  leadName: string,
  clock?: ClockContext
): DialogueTurn[] {
  const trackKey = resolveRoleTrackKey(playerJobTitle);
  const allForTrack = buildRoleConversations(leadName)[trackKey];
  const timeMatched = allForTrack.filter((c) => matchesClockSlot(c.slot, clock));
  const pool = timeMatched.length > 0 ? timeMatched : allForTrack;
  return pickFromShuffleBag(`role_${trackKey}`, pool).turns;
}

export function pickRandomOfficeColleagueConversation(
  npcId?: string,
  clock?: ClockContext
): DialogueTurn[] {
  const timeMatched = RANDOM_COLLEAGUE_CONVERSATIONS.filter((c) =>
    matchesClockSlot(c.slot, clock)
  );
  const pool = timeMatched.length > 0 ? timeMatched : RANDOM_COLLEAGUE_CONVERSATIONS;
  return pickFromShuffleBag(`colleague_${npcId || 'global'}`, pool).turns;
}
