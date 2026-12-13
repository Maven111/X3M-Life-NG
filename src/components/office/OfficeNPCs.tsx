'use client';

import React, { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface DialogueTurn {
  speaker: 'player' | 'npc';
  text: string;
}

export interface ColleagueNPCConfig {
  id: string;
  unitCode: 'BU1' | 'BU2' | 'BU3' | 'BU4' | 'RECEPTION';
  name: string;
  role: string;
  position: [number, number, number];
  rotY: number;
  shirtHex: string;
  skinHex: string;
  hairHex: string;
  conversations: DialogueTurn[][];
}

const DYNAMIC_PASSING_EXCHANGES: Array<{ playerLine: string; npcLine: string }> = [
  { playerLine: '"Yoo, howfar na!"', npcLine: '"I deyy, Idan mi!"' },
  { playerLine: '"Boss, howfar na!"', npcLine: '"I deyy, senior man!"' },
  { playerLine: '"My guy, howfar!"', npcLine: '"I deyy, chief!"' },
  { playerLine: '"Coffee don kick in?"', npcLine: '"Second cup already — we move!"' },
  { playerLine: '"Brief looking tight today?"', npcLine: '"No shaking, deadline no go win!"' },
  { playerLine: '"Clean fit today o!"', npcLine: '"Appreciate you, chief!"' },
  { playerLine: '"Ready for 1 PM Jollof?"', npcLine: '"Always ready, senior man!"' }
];

const lastPassingIdxByNpc: Record<string, number> = {};

export function pickRandomPassingGreeting(npcId?: string): { playerLine: string; npcLine: string } {
  const prevIdx = npcId ? lastPassingIdxByNpc[npcId] : undefined;
  let nextIdx = Math.floor(Math.random() * DYNAMIC_PASSING_EXCHANGES.length);
  if (prevIdx !== undefined && DYNAMIC_PASSING_EXCHANGES.length > 1 && nextIdx === prevIdx) {
    nextIdx = (nextIdx + 1) % DYNAMIC_PASSING_EXCHANGES.length;
  }
  if (npcId) {
    lastPassingIdxByNpc[npcId] = nextIdx;
  }
  return DYNAMIC_PASSING_EXCHANGES[nextIdx];
}

export function getBUAlignmentHuddleConversation(npc: ColleagueNPCConfig): DialogueTurn[] {
  return [
    {
      speaker: 'npc',
      text: `"Morning ${npc.unitCode} crew! Quick 10 AM alignment — let's lock today's client deliverables and creative priorities."`
    },
    {
      speaker: 'player',
      text: '"Copy that! I\'m aligned on my deliverables and ready to push before the afternoon review."'
    },
    {
      speaker: 'npc',
      text: '"Sharp! Everyone knows their lanes — keep the energy high and let\'s make something happen."'
    },
    {
      speaker: 'player',
      text: '"Let\'s get it! Heading back to my desk to execute."'
    }
  ];
}

export function pickRandomConversation(npc: ColleagueNPCConfig): DialogueTurn[] {
  const pool = npc.conversations;
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
}

export function deriveLeadRoleTitle(playerJobTitle?: string | null, unitCode?: string): string {
  const unit = (unitCode || 'BU2').toUpperCase();
  const cleaned = (playerJobTitle || 'Creative')
    .trim()
    .replace(/^(junior|associate|mid-level|mid|senior|lead|head of|executive)\s+/i, '')
    .trim();
  const baseRole = cleaned || 'Creative';
  return `Lead ${baseRole} · ${unit}`;
}

const BRAINSTORM_CAMPAIGNS: Array<{ title: string; turns: DialogueTurn[] }> = [
  {
    title: 'Knorr Campaign Brainstorm',
    turns: [
      {
        speaker: 'npc',
        text: '"Team, let\'s crack the Knorr campaign! How do we make everyday Nigerian home cooking feel bold, fresh, and share-worthy?"'
      },
      {
        speaker: 'player',
        text: '"Hey boss, what if we center it on real family kitchen moments — \'Taste That Brings Everyone Home\' with quick recipe reels?"'
      },
      {
        speaker: 'npc',
        text: '"Ooh, that\'s warm and super authentic! Pair it with street-food creators across Lagos and Abuja and we\'ve got a winner."'
      },
      {
        speaker: 'player',
        text: '"Love it — I\'ll flesh out the hero lines and storyboard beats at my desk!"'
      }
    ]
  },
  {
    title: 'FCMB Campaign Brainstorm',
    turns: [
      {
        speaker: 'npc',
        text: '"Alright crew, FCMB wants a fresh digital-first campaign speaking directly to young Nigerian founders and side-hustlers."'
      },
      {
        speaker: 'player',
        text: '"Hey boss, let\'s lean into \'My Hustle, My Bank\' — spotlighting real Lagos entrepreneurs turning small transfers into big dreams."'
      },
      {
        speaker: 'npc',
        text: '"Sharp insight! Grounded, aspirational, and zero banking clichés. Let\'s build the OOH billboards and social cutdowns around that."'
      },
      {
        speaker: 'player',
        text: '"On it — heading back to my seat to tighten the pitch slides!"'
      }
    ]
  },
  {
    title: 'Macallan Brief Brainstorm',
    turns: [
      {
        speaker: 'npc',
        text: '"Team, the Macallan brief just landed — ultra-premium storytelling around craft, patience, and celebrating milestones in Lagos."'
      },
      {
        speaker: 'player',
        text: '"Hey boss, let\'s frame it around \'Crafted for Moments Worth Remembering\' — an intimate private tasting showcase with tactile visual craft."'
      },
      {
        speaker: 'npc',
        text: '"Classy! Quiet luxury over loud hype — that hits Macallan\'s exact tone. Let\'s refine the experiential touchpoints for the deck."'
      },
      {
        speaker: 'player',
        text: '"Say less — I\'ll draft the narrative flow back at my desk!"'
      }
    ]
  },
  {
    title: 'DStv Campaign Brainstorm',
    turns: [
      {
        speaker: 'npc',
        text: '"DStv brief is live! Big football weekend + new Africa Magic drama drop — how do we own living rooms this month?"'
      },
      {
        speaker: 'player',
        text: '"Hey boss, let\'s run \'Every Screen, Every Roar\' — tapping into match-day banter and Sunday evening family watch parties!"'
      },
      {
        speaker: 'npc',
        text: '"Yes! High energy, culturally plugged-in, and built for social memes during live matches. Locking that into the hero concept."'
      },
      {
        speaker: 'player',
        text: '"Awesome — let me head back and spin up the radio + social hooks!"'
      }
    ]
  },
  {
    title: 'Close Up Pitch Brainstorm',
    turns: [
      {
        speaker: 'npc',
        text: '"Close Up Pitch is on the board! They want bold Gen-Z freshness energy that owns confidence up close."'
      },
      {
        speaker: 'player',
        text: '"Hey boss, what about \'Step Closer, Own the Moment\' — bold close-up portraits, Afrobeats rhythm, and campus pop-up activations?"'
      },
      {
        speaker: 'npc',
        text: '"Fire! Youthful, magnetic, and unmistakable Close Up red-and-mint energy. That\'s our winning pitch territory!"'
      },
      {
        speaker: 'player',
        text: '"Locked in — heading back to polish the pitch deck!"'
      }
    ]
  }
];

let lastBrainstormIdx = -1;

export function pickRandomBrainstormConversation(): { title: string; turns: DialogueTurn[] } {
  let idx = Math.floor(Math.random() * BRAINSTORM_CAMPAIGNS.length);
  if (BRAINSTORM_CAMPAIGNS.length > 1 && idx === lastBrainstormIdx) {
    idx = (idx + 1) % BRAINSTORM_CAMPAIGNS.length;
  }
  lastBrainstormIdx = idx;
  return BRAINSTORM_CAMPAIGNS[idx];
}

export function getLeadReviewConversation(npc: ColleagueNPCConfig): DialogueTurn[] {
  return [
    { speaker: 'player', text: '"Hey boss, I brought my latest draft for a quick work review."' },
    {
      speaker: 'npc',
      text: `"Solid structure! Tighten the opening hook and make the X3M brand punch stand out even sharper for ${npc.unitCode}."`
    },
    { speaker: 'player', text: '"Got it, boss — I\'ll apply those tweaks right away at my desk!"' },
    { speaker: 'npc', text: '"Great pace. Head back to your seat and send me the updated version when done."' }
  ];
}

export function getLeadAlignmentConversation(npc: ColleagueNPCConfig): DialogueTurn[] {
  return [
    { speaker: 'player', text: '"Hey boss, checking in for our quick alignment chat."' },
    {
      speaker: 'npc',
      text: `"Appreciate you stopping by! Our top priority for ${npc.unitCode} today is locking deliverables before the afternoon review."`
    },
    { speaker: 'player', text: '"Clear and aligned, boss — I\'m locked in on my deliverables."' },
    { speaker: 'npc', text: '"Love that energy. Let\'s crush today\'s sprint!"' }
  ];
}

export const RECEPTIONIST_NPC: ColleagueNPCConfig = {
  id: 'npc_receptionist',
  unitCode: 'RECEPTION',
  name: 'Sade',
  role: 'Front Desk Experience',
  position: [-6.35, 0, 2.45],
  rotY: 0,
  shirtHex: '#E11D48',
  skinHex: '#7A4B31',
  hairHex: '#18181B',
  conversations: [
    [
      { speaker: 'player', text: '"Heyyy Sade, howfar? Morning!"' },
      { speaker: 'npc', text: '"Morning! Looking sharp today — your BU team is already buzzing inside."' },
      { speaker: 'player', text: '"Nice! Any client drop-offs or briefs at the front desk?"' },
      { speaker: 'npc', text: '"All clear for now — I\'ll ping you if any courier lands!"' }
    ],
    [
      { speaker: 'player', text: '"Lagos traffic nearly finished me today — how\'s the front desk?"' },
      { speaker: 'npc', text: '"Omo, Third Mainland was wild! Glad you made it in cleanly."' },
      { speaker: 'player', text: '"Tell me about it. Let me grab water and lock in!"' },
      { speaker: 'npc', text: '"Have a productive one — catch you at lunch!"' }
    ]
  ]
};

export const BU_COLLEAGUES: Record<'BU1' | 'BU2' | 'BU3' | 'BU4', ColleagueNPCConfig> = {
  BU1: {
    id: 'npc_bu1',
    unitCode: 'BU1',
    name: 'Tunde',
    role: 'Senior Copywriter · BU1',
    position: [-5.1, 0, -4.8],
    rotY: -Math.PI / 2,
    shirtHex: '#BE123C',
    skinHex: '#6F4028',
    hairHex: '#141418',
    conversations: [
      [
        { speaker: 'player', text: '"Heyyy, howfar, what are you working on?"' },
        { speaker: 'npc', text: '"Omo, I\'m polishing headlines for the Lagos flagship billboard campaign — client review is at 4 PM!"' },
        { speaker: 'player', text: '"Mad! Sounds heavy. Make sure the punchline hits hard."' },
        { speaker: 'npc', text: '"Trust me! Let\'s grab Smokey Jollof at 1 PM once I lock this slide."' }
      ],
      [
        { speaker: 'player', text: '"Did you see the Creative Director\'s note on the campaign deck?"' },
        { speaker: 'npc', text: '"Yes o! He loved the Lagos street angle — just wants the CTA punchier."' },
        { speaker: 'player', text: '"Easy fix. Drop it in Slack if you want a quick second pair of eyes."' },
        { speaker: 'npc', text: '"Appreciate you, senior man! Sending it over shortly."' }
      ],
      [
        { speaker: 'player', text: '"What\'s the lunch plan today — Smokey Jollof or Amala?"' },
        { speaker: 'npc', text: '"Abeg, Amala with gbegiri hits different after a morning brainstorm!"' },
        { speaker: 'player', text: '"Say less, count me in when the BU order goes out."' },
        { speaker: 'npc', text: '"Done deal — I\'ll ping your desk at 12:45!"' }
      ]
    ]
  },
  BU2: {
    id: 'npc_bu2',
    unitCode: 'BU2',
    name: 'Amaka',
    role: 'Brand Strategist · BU2',
    position: [3.15, 0, -4.8],
    rotY: -Math.PI / 2,
    shirtHex: '#D97706',
    skinHex: '#8D583B',
    hairHex: '#1F1B18',
    conversations: [
      [
        { speaker: 'player', text: '"Heyyy, howfar, what are you working on?"' },
        { speaker: 'npc', text: '"Hey! Just wrapping consumer insights for the fintech pitch deck — slide 4 nearly finished me!"' },
        { speaker: 'player', text: '"Haha, classic pitch week. You\'ve got this!"' },
        { speaker: 'npc', text: '"Facts! Catch me at the snooker table for one quick game after stand-up."' }
      ],
      [
        { speaker: 'player', text: '"Abeg, is the client call still holding at 2 PM or did they shift it?"' },
        { speaker: 'npc', text: '"Still locked for 2 PM sharp! Account Management just confirmed the Zoom link."' },
        { speaker: 'player', text: '"Good looking out — let me tighten my talking points before then."' },
        { speaker: 'npc', text: '"We\'re going to crush this pitch, no stress!"' }
      ],
      [
        { speaker: 'player', text: '"Omo, Lagos hold-up was serious this morning — you beat the traffic?"' },
        { speaker: 'npc', text: '"Barely! Left home at 6:30 AM and still met bumper-to-bumper at Lekki."' },
        { speaker: 'player', text: '"We deserve extra coffee from the dispenser today for real."' },
        { speaker: 'npc', text: '"100%! Grab me a cup if you head over there!"' }
      ]
    ]
  },
  BU3: {
    id: 'npc_bu3',
    unitCode: 'BU3',
    name: 'Kola',
    role: 'Motion & Social Lead · BU3',
    position: [3.45, 0, 3.6],
    rotY: -Math.PI / 2,
    shirtHex: '#0284C7',
    skinHex: '#5E3622',
    hairHex: '#111827',
    conversations: [
      [
        { speaker: 'player', text: '"Heyyy, howfar, what are you working on?"' },
        { speaker: 'npc', text: '"My guy! Cutting a 15-second reel teaser for the campaign rollout — rendering as we speak."' },
        { speaker: 'player', text: '"Clean! Can\'t wait to see the final cut drop."' },
        { speaker: 'npc', text: '"I\'ll AirDrop you the preview once it exports — grab water at the dispenser behind us if you\'re thirsty!"' }
      ],
      [
        { speaker: 'player', text: '"That Cannes reel reference you guys played earlier was too clean!"' },
        { speaker: 'npc', text: '"Right?! That pacing and sound design is the exact bar we\'re aiming for."' },
        { speaker: 'player', text: '"Road to Cannes energy all year — love to see it."' },
        { speaker: 'npc', text: '"Always! Pull up to BU3 anytime to preview our motion cuts."' }
      ],
      [
        { speaker: 'player', text: '"Friday TGIT is loading — hope BU3 is bringing the playlist?"' },
        { speaker: 'npc', text: '"You already know! Afrobeats classics + fresh Lagos bangers locked in."' },
        { speaker: 'player', text: '"Say no more, I\'m definitely staying for the snooker tournament too."' },
        { speaker: 'npc', text: '"Haha, better warm up your cue shot first, chief!"' }
      ]
    ]
  },
  BU4: {
    id: 'npc_bu4',
    unitCode: 'BU4',
    name: 'Zainab',
    role: 'Experiential Producer · BU4',
    position: [5.15, 0.48, 15.6],
    rotY: Math.PI / 2,
    shirtHex: '#059669',
    skinHex: '#7A4A30',
    hairHex: '#18181B',
    conversations: [
      [
        { speaker: 'player', text: '"Heyyy, howfar, what are you working on?"' },
        { speaker: 'npc', text: '"Hey! Mapping out the weekend pop-up activation layout — stage, lighting, and brand booths!"' },
        { speaker: 'player', text: '"Love the energy up here in BU4. Need an extra pair of eyes?"' },
        { speaker: 'npc', text: '"Always! Pull up anytime you want to bounce ideas."' }
      ],
      [
        { speaker: 'player', text: '"This break-away BU4 pavilion actually feels like a VIP studio!"' },
        { speaker: 'npc', text: '"Facts! Quiet enough to plan big activations, close enough to gist with BU3."' },
        { speaker: 'player', text: '"Smart setup. How\'s vendor sign-off going for Friday?"' },
        { speaker: 'npc', text: '"90% locked — just confirming the sound rig and LED walls!"' }
      ],
      [
        { speaker: 'player', text: '"You\'ve been on your feet all morning — took a coffee break yet?"' },
        { speaker: 'npc', text: '"Not yet o! Been chasing stage mockups since 9 AM."' },
        { speaker: 'player', text: '"Take five minutes and grab a cup at the dispenser by BU3."' },
        { speaker: 'npc', text: '"You\'re right — heading down right after I send this mail!"' }
      ]
    ]
  }
};

function StylizedNPCMesh({
  npc,
  isTalking,
  passingBubble
}: {
  npc: ColleagueNPCConfig;
  isTalking: boolean;
  passingBubble: { playerLine: string; npcLine: string } | null;
}) {
  const torsoRef = useRef<THREE.Group>(null);
  const phase = useRef(npc.position[0] * 0.7 + npc.position[2] * 0.4);

  useFrame(({ clock }) => {
    if (!torsoRef.current) return;
    const t = clock.getElapsedTime() + phase.current;
    torsoRef.current.position.y = Math.sin(t * 2.1) * 0.012;
    torsoRef.current.rotation.z = isTalking ? Math.sin(t * 5.2) * 0.035 : Math.sin(t * 1.1) * 0.01;
  });

  return (
    <group position={npc.position} rotation={[0, npc.rotY, 0]}>
      <group ref={torsoRef}>
        {/* Trousers / Legs */}
        <mesh position={[-0.085, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.062, 0.055, 0.84, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.78} />
        </mesh>
        <mesh position={[0.085, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.062, 0.055, 0.84, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.78} />
        </mesh>

        {/* Shoes */}
        <mesh position={[-0.085, 0.04, 0.03]} castShadow>
          <boxGeometry args={[0.1, 0.08, 0.18]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} />
        </mesh>
        <mesh position={[0.085, 0.04, 0.03]} castShadow>
          <boxGeometry args={[0.1, 0.08, 0.18]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} />
        </mesh>

        {/* Torso / Shirt */}
        <mesh position={[0, 1.08, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.145, 0.54, 12]} />
          <meshStandardMaterial color={npc.shirtHex} roughness={0.62} />
        </mesh>

        {/* Arms */}
        <mesh position={[-0.21, 1.05, 0]} rotation={[0, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.046, 0.04, 0.46, 8]} />
          <meshStandardMaterial color={npc.shirtHex} roughness={0.62} />
        </mesh>
        <mesh position={[0.21, 1.05, 0]} rotation={[0, 0, -0.12]} castShadow>
          <cylinderGeometry args={[0.046, 0.04, 0.46, 8]} />
          <meshStandardMaterial color={npc.shirtHex} roughness={0.62} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 1.49, 0]} castShadow>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color={npc.skinHex} roughness={0.58} />
        </mesh>

        {/* Hair Crown */}
        <mesh position={[0, 1.54, -0.015]} castShadow>
          <sphereGeometry args={[0.136, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={npc.hairHex} roughness={0.75} />
        </mesh>
      </group>

      {isTalking && (
        <Html position={[0, 1.9, 0]} center zIndexRange={[25, 0]}>
          <div className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-display font-bold shadow-lg whitespace-nowrap border border-white/25 animate-bounce">
            {npc.name} · Talking
          </div>
        </Html>
      )}

      {!isTalking && passingBubble && (
        <Html position={[0, 1.98, 0]} center zIndexRange={[25, 0]}>
          <div className="pointer-events-none flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl bg-[#131722]/92 backdrop-blur-md border border-white/20 shadow-xl whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
            <span className="text-[10px] font-body text-amber-300 leading-tight">
              You: {passingBubble.playerLine}
            </span>
            <span className="text-[10px] font-display font-semibold text-white leading-tight">
              {npc.name}: {passingBubble.npcLine}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

const TGIT_CENTER_SPOTS: Record<string, { pos: [number, number, number]; rotY: number }> = {
  npc_receptionist: { pos: [-1.75, 0, -0.4], rotY: Math.PI / 2 },
  npc_bu1: { pos: [-0.95, 0, -1.55], rotY: 0.25 },
  npc_bu2: { pos: [0.45, 0, -1.4], rotY: -0.45 },
  npc_bu3: { pos: [0.65, 0, 0.35], rotY: -Math.PI * 0.72 },
  npc_bu4: { pos: [-0.85, 0, 0.85], rotY: Math.PI * 0.85 }
};

const BU_ALIGNMENT_EXTRAS: Record<
  'BU1' | 'BU2' | 'BU3' | 'BU4',
  Array<{ id: string; name: string; pos: [number, number, number]; rotY: number; shirtHex: string; skinHex: string }>
> = {
  BU1: [
    { id: 'align_bu1_a', name: 'Dami', pos: [-5.65, 0, -4.15], rotY: -0.6, shirtHex: '#E11D48', skinHex: '#7A4A30' },
    { id: 'align_bu1_b', name: 'Femi', pos: [-4.55, 0, -4.15], rotY: 0.7, shirtHex: '#9F1239', skinHex: '#5E3622' }
  ],
  BU2: [
    { id: 'align_bu2_a', name: 'Chidi', pos: [2.65, 0, -4.15], rotY: 0.6, shirtHex: '#F59E0B', skinHex: '#6F4028' },
    { id: 'align_bu2_b', name: 'Ngozi', pos: [3.65, 0, -4.15], rotY: -0.7, shirtHex: '#B45309', skinHex: '#8D583B' }
  ],
  BU3: [
    { id: 'align_bu3_a', name: 'Seyi', pos: [2.95, 0, 4.25], rotY: 0.6, shirtHex: '#0EA5E9', skinHex: '#7A4B31' },
    { id: 'align_bu3_b', name: 'Tola', pos: [3.95, 0, 4.25], rotY: -0.7, shirtHex: '#0369A1', skinHex: '#683D26' }
  ],
  BU4: [
    { id: 'align_bu4_a', name: 'Yemi', pos: [4.65, 0.48, 16.2], rotY: 0.6, shirtHex: '#10B981', skinHex: '#6F4028' },
    { id: 'align_bu4_b', name: 'Bola', pos: [5.65, 0.48, 16.2], rotY: -0.7, shirtHex: '#047857', skinHex: '#8D583B' }
  ]
};

export function OfficeNPCs({
  talkingNpcId,
  passingGreeting,
  tgitGatheringActive = false,
  buAlignmentUnit = null
}: {
  talkingNpcId: string | null;
  passingGreeting: { npcId: string; playerLine: string; npcLine: string } | null;
  tgitGatheringActive?: boolean;
  buAlignmentUnit?: 'BU1' | 'BU2' | 'BU3' | 'BU4' | null;
}) {
  const allNpcs: ColleagueNPCConfig[] = [
    RECEPTIONIST_NPC,
    BU_COLLEAGUES.BU1,
    BU_COLLEAGUES.BU2,
    BU_COLLEAGUES.BU3,
    BU_COLLEAGUES.BU4
  ];

  const alignmentExtras = buAlignmentUnit ? BU_ALIGNMENT_EXTRAS[buAlignmentUnit] : [];

  return (
    <group>
      {allNpcs.map((npc) => {
        const tgitSpot = tgitGatheringActive ? TGIT_CENTER_SPOTS[npc.id] : null;
        const effectiveNpc = tgitSpot
          ? { ...npc, position: tgitSpot.pos, rotY: tgitSpot.rotY }
          : npc;
        return (
          <StylizedNPCMesh
            key={npc.id}
            npc={effectiveNpc}
            isTalking={talkingNpcId === npc.id}
            passingBubble={
              tgitGatheringActive
                ? { playerLine: 'TGIT Vibes!', npcLine: "Thank God It's Thursday!" }
                : passingGreeting?.npcId === npc.id
                ? { playerLine: passingGreeting.playerLine, npcLine: passingGreeting.npcLine }
                : null
            }
          />
        );
      })}

      {/* Extra BU teammates gathered together during the 10 AM BU Alignment huddle */}
      {alignmentExtras.map((extra) => (
        <StylizedNPCMesh
          key={extra.id}
          npc={{
            id: extra.id,
            unitCode: buAlignmentUnit!,
            name: extra.name,
            role: `${buAlignmentUnit} Team`,
            position: extra.pos,
            rotY: extra.rotY,
            shirtHex: extra.shirtHex,
            skinHex: extra.skinHex,
            hairHex: '#18181B',
            conversations: []
          }}
          isTalking={false}
          passingBubble={{ playerLine: `${buAlignmentUnit} Alignment`, npcLine: 'Locked in!' }}
        />
      ))}

      {/* Seated & Actively Typing Agency Colleagues at Non-Assigned Workstations */}
      {SEATED_WORKING_NPCS.map((worker) => (
        <SeatedWorkingNPC key={worker.id} worker={worker} />
      ))}
    </group>
  );
}

interface SeatedWorkerConfig {
  id: string;
  position: [number, number, number];
  rotY: number;
  shirtHex: string;
  skinHex: string;
  hairHex: string;
}

const SEATED_WORKING_NPCS: SeatedWorkerConfig[] = [
  // BU1
  { id: 'seated_bu1_1', position: [-7.8, 0, -5.23], rotY: Math.PI, shirtHex: '#E11D48', skinHex: '#7A4A30', hairHex: '#141418' },
  { id: 'seated_bu1_2', position: [-5.8, 0, -5.23], rotY: Math.PI, shirtHex: '#334155', skinHex: '#5E3622', hairHex: '#18181B' },
  // BU2
  { id: 'seated_bu2_1', position: [5.9, 0, -5.23], rotY: Math.PI, shirtHex: '#D97706', skinHex: '#8D583B', hairHex: '#1F1B18' },
  { id: 'seated_bu2_2', position: [5.9, 0, -4.37], rotY: 0, shirtHex: '#475569', skinHex: '#6F4028', hairHex: '#111827' },
  // BU3
  { id: 'seated_bu3_1', position: [6.3, 0, 3.17], rotY: Math.PI, shirtHex: '#0284C7', skinHex: '#7A4B31', hairHex: '#18181B' },
  // BU4
  { id: 'seated_bu4_1', position: [7.0, 0.48, 15.32], rotY: Math.PI, shirtHex: '#059669', skinHex: '#683D26', hairHex: '#141418' }
];

function SeatedWorkingNPC({ worker }: { worker: SeatedWorkerConfig }) {
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const phase = useRef(worker.position[0] * 1.1 + worker.position[2] * 0.7);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase.current;
    // Subtle realistic keyboard typing motion on both forearms
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -1.22 + Math.sin(t * 9.5) * 0.07;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -1.22 + Math.cos(t * 10.2) * 0.07;
    }
    if (headRef.current) {
      headRef.current.rotation.x = 0.12 + Math.sin(t * 1.4) * 0.03;
    }
  });

  return (
    <group position={worker.position} rotation={[0, worker.rotY, 0]}>
      {/* Seated Thighs resting on 0.46m chair cushion */}
      <mesh position={[-0.085, 0.49, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.062, 0.056, 0.34, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>
      <mesh position={[0.085, 0.49, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.062, 0.056, 0.34, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>

      {/* Lower Legs down to floor */}
      <mesh position={[-0.085, 0.25, 0.29]} castShadow>
        <cylinderGeometry args={[0.054, 0.048, 0.42, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>
      <mesh position={[0.085, 0.25, 0.29]} castShadow>
        <cylinderGeometry args={[0.054, 0.048, 0.42, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.78} />
      </mesh>

      {/* Shoes on floor */}
      <mesh position={[-0.085, 0.04, 0.33]} castShadow>
        <boxGeometry args={[0.095, 0.075, 0.17]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh position={[0.085, 0.04, 0.33]} castShadow>
        <boxGeometry args={[0.095, 0.075, 0.17]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>

      {/* Torso leaning slightly forward toward desk */}
      <mesh position={[0, 0.78, 0.02]} rotation={[0.08, 0, 0]} castShadow>
        <cylinderGeometry args={[0.165, 0.145, 0.5, 12]} />
        <meshStandardMaterial color={worker.shirtHex} roughness={0.62} />
      </mesh>

      {/* Animated Typing Arms reaching forward to keyboard */}
      <mesh ref={leftArmRef} position={[-0.19, 0.84, 0.16]} rotation={[-1.22, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.044, 0.038, 0.4, 8]} />
        <meshStandardMaterial color={worker.shirtHex} roughness={0.62} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.19, 0.84, 0.16]} rotation={[-1.22, 0, -0.12]} castShadow>
        <cylinderGeometry args={[0.044, 0.038, 0.4, 8]} />
        <meshStandardMaterial color={worker.shirtHex} roughness={0.62} />
      </mesh>

      {/* Head & Hair focused on monitor */}
      <group ref={headRef} position={[0, 1.15, 0.05]}>
        <mesh castShadow>
          <sphereGeometry args={[0.126, 14, 14]} />
          <meshStandardMaterial color={worker.skinHex} roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.05, -0.015]} castShadow>
          <sphereGeometry args={[0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={worker.hairHex} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}
