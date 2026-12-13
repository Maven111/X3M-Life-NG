'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Palette,
  Smile,
  Scissors,
  Shirt,
  Briefcase,
  Check,
  PenTool,
  Compass,
  TrendingUp,
  Shuffle,
  RotateCcw
} from 'lucide-react';
import { Button, Alert, Badge, BrandLogo } from '@/components/ui';
import { PulsatingXBackground } from '@/components/ui/PulsatingXBackground';
import { LogoutButton } from '@/components/auth/LogoutButton';
import {
  ACCESSORY_OPTIONS,
  BOTTOM_OPTIONS,
  BUILD_OPTIONS,
  DEFAULT_CHARACTER_APPEARANCE,
  DEFAULT_FACE_SLIDERS,
  FABRIC_OPTIONS,
  GENDER_OPTIONS,
  HAIRSTYLE_OPTIONS_BY_GENDER,
  HEADWEAR_OPTIONS,
  OUTFIT_COLOR_OPTIONS,
  SHOE_OPTIONS,
  SKIN_TONE_OPTIONS,
  TOP_OPTIONS,
  getOutfitColorSwatch,
  getSkinToneHex,
  type AccessoryValue,
  type BottomKeyValue,
  type BuildValue,
  type FabricValue,
  type FaceSliders,
  type GenderPresentationValue,
  type HairstyleValue,
  type HeadwearValue,
  type OutfitColorValue,
  type ShoeKeyValue,
  type SkinToneValue,
  type TopKeyValue
} from '@/config/character-options';
import {
  CharacterStudioFBX,
  preloadCharacterBundle,
  type FBXStudioAnim
} from '@/components/onboarding/CharacterStudioFBX';
import {
  AccessoryVisual,
  BottomVisual,
  GenderPortraitVisual,
  HairstyleVisual,
  HeadwearVisual,
  ShoeVisual,
  TopVisual
} from '@/components/onboarding/CustomizationVisuals';

type StudioTab = 'identity' | 'look' | 'hair' | 'wardrobe' | 'track';
type LookSubTab = 'body' | 'face';
type WardrobeSubTab = 'tops' | 'shorts' | 'shoes' | 'headwear' | 'accessories';

interface TrackOption {
  code: string;
  name: string;
  description: string;
  entryRole: {
    title: string;
    level: number;
    description: string;
    salaryBand: {
      minSalary: number;
      maxSalary: number;
      currency: string;
    };
  } | null;
}

const STUDIO_TABS: Array<{
  id: StudioTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'identity', label: 'Identity', icon: User },
  { id: 'look', label: 'Look', icon: Smile },
  { id: 'hair', label: 'Hair', icon: Scissors },
  { id: 'wardrobe', label: 'Wardrobe', icon: Shirt },
  { id: 'track', label: 'Track', icon: Briefcase }
];

const FACE_SLIDER_FIELDS: Array<{ key: keyof FaceSliders; label: string }> = [
  { key: 'jaw', label: 'Jaw' },
  { key: 'cheeks', label: 'Cheeks' },
  { key: 'noseWidth', label: 'Nose Width' },
  { key: 'lips', label: 'Lips' },
  { key: 'eyeSize', label: 'Eye Size' },
  { key: 'chin', label: 'Chin' }
];

function getTrackIcon(code: string) {
  switch (code) {
    case 'COPYWRITING':
      return PenTool;
    case 'ART_DIRECTION':
      return Palette;
    case 'BRAND_STRATEGY':
      return Compass;
    case 'DIGITAL_STRATEGY':
      return TrendingUp;
    default:
      return Briefcase;
  }
}

export default function OnboardingPage() {
  const router = useRouter();
  const displayNameInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<StudioTab>('identity');
  const [lookSubTab, setLookSubTab] = useState<LookSubTab>('body');
  const [wardrobeSubTab, setWardrobeSubTab] = useState<WardrobeSubTab>('tops');
  const [activeAnim, setActiveAnim] = useState<FBXStudioAnim>('Idle');

  const [tracks, setTracks] = useState<TrackOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [displayName, setDisplayName] = useState('');
  const [genderPresentation, setGenderPresentation] = useState<GenderPresentationValue>(
    DEFAULT_CHARACTER_APPEARANCE.genderPresentation
  );
  const [skinTone, setSkinTone] = useState<SkinToneValue>(DEFAULT_CHARACTER_APPEARANCE.skinTone);
  const [build, setBuild] = useState<BuildValue>(DEFAULT_CHARACTER_APPEARANCE.build);
  const [height, setHeight] = useState<number>(DEFAULT_CHARACTER_APPEARANCE.height);
  const [face, setFace] = useState<FaceSliders>(DEFAULT_FACE_SLIDERS);
  const [hairstyle, setHairstyle] = useState<HairstyleValue>(
    DEFAULT_CHARACTER_APPEARANCE.hairstyle
  );
  const [topKey, setTopKey] = useState<TopKeyValue>(DEFAULT_CHARACTER_APPEARANCE.topKey);
  const [bottomKey, setBottomKey] = useState<BottomKeyValue>(
    DEFAULT_CHARACTER_APPEARANCE.bottomKey
  );
  const [shoeKey, setShoeKey] = useState<ShoeKeyValue>(DEFAULT_CHARACTER_APPEARANCE.shoeKey);
  const [headwear, setHeadwear] = useState<HeadwearValue>(DEFAULT_CHARACTER_APPEARANCE.headwear);
  const [outfitColor, setOutfitColor] = useState<OutfitColorValue>(
    DEFAULT_CHARACTER_APPEARANCE.outfitColor
  );
  const [secondColor, setSecondColor] = useState<OutfitColorValue>(
    DEFAULT_CHARACTER_APPEARANCE.secondColor
  );
  const [fabric, setFabric] = useState<FabricValue>(DEFAULT_CHARACTER_APPEARANCE.fabric);
  const [accessories, setAccessories] = useState<AccessoryValue[]>(
    DEFAULT_CHARACTER_APPEARANCE.accessories
  );
  const [careerTrackCode, setCareerTrackCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [studioMounted, setStudioMounted] = useState(false);

  useEffect(() => {
    preloadCharacterBundle();
    setStudioMounted(true);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [meRes, optRes] = await Promise.all([
          fetch('/api/player/me'),
          fetch('/api/onboarding/options')
        ]);

        if (meRes.status === 401) {
          router.push('/auth?mode=login');
          return;
        }
        const meData = await meRes.json();
        if (meData.authenticated && !meData.needsOnboarding) {
          router.push('/dashboard');
          return;
        }

        const usernameDefault = meData.player?.username || meData.player?.fullName || '';
        if (usernameDefault && active) {
          setDisplayName((prev) => prev || usernameDefault);
        }

        if (!optRes.ok) {
          throw new Error('Failed to load career tracks.');
        }
        const optData = await optRes.json();
        if (!active) return;

        setTracks(optData.careerTracks || []);
        if (optData.careerTracks?.length > 0) {
          setCareerTrackCode(optData.careerTracks[0].code);
        }
      } catch (err: unknown) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load onboarding data.');
      } finally {
        if (active) setLoadingOptions(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [router]);

  const handleGenderChange = (nextGender: GenderPresentationValue) => {
    setGenderPresentation(nextGender);
    const validHairstyles: readonly { readonly value: HairstyleValue; readonly label: string }[] =
      HAIRSTYLE_OPTIONS_BY_GENDER[nextGender];
    if (!validHairstyles.some((h) => h.value === hairstyle) && validHairstyles.length > 0) {
      setHairstyle(validHairstyles[0].value);
    }
  };

  const toggleAccessory = (acc: AccessoryValue) => {
    setAccessories((prev) =>
      prev.includes(acc) ? prev.filter((item) => item !== acc) : [...prev, acc]
    );
  };

  const handleRandomizeFace = () => {
    const rnd = () => Math.round(25 + Math.random() * 55);
    setFace({
      jaw: rnd(),
      cheeks: rnd(),
      noseWidth: rnd(),
      lips: rnd(),
      eyeSize: rnd(),
      chin: rnd()
    });
  };

  const handleRandomize = () => {
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const hairList: readonly { readonly value: HairstyleValue; readonly label: string }[] =
      HAIRSTYLE_OPTIONS_BY_GENDER[genderPresentation];
    setSkinTone(pick(SKIN_TONE_OPTIONS).value);
    setBuild(pick(BUILD_OPTIONS).value);
    handleRandomizeFace();
    setHairstyle(pick(hairList).value);
    setTopKey(pick(TOP_OPTIONS).value);
    setBottomKey(pick(BOTTOM_OPTIONS).value);
    setShoeKey(pick(SHOE_OPTIONS).value);
    setHeadwear(pick(HEADWEAR_OPTIONS).value);
    setOutfitColor(pick(OUTFIT_COLOR_OPTIONS).value);
    setSecondColor(pick(OUTFIT_COLOR_OPTIONS).value);
    setFabric(pick(FABRIC_OPTIONS).value);
    setAccessories(ACCESSORY_OPTIONS.filter(() => Math.random() > 0.55).map((a) => a.value));
  };

  const handleTagClick = () => {
    setActiveTab('identity');
    setTimeout(() => {
      displayNameInputRef.current?.focus();
    }, 50);
  };

  const handleCompleteOnboarding = async () => {
    setErrorMsg(null);
    if (displayName.trim().length < 2) {
      setActiveTab('identity');
      setErrorMsg('Please enter an Employee Display Name (at least 2 characters).');
      return;
    }
    if (!careerTrackCode) {
      setActiveTab('track');
      setErrorMsg('Please select your entry-level career track.');
      return;
    }

    setSubmitting(true);
    try {
      const persistedAccessories = [
        ...accessories,
        `build:${build}`,
        `height:${height}`,
        `face:${face.jaw},${face.cheeks},${face.noseWidth},${face.lips},${face.eyeSize},${face.chin}`,
        `bottom:${bottomKey}`,
        `shoe:${shoeKey}`,
        `headwear:${headwear}`,
        `color2:${secondColor}`,
        `fabric:${fabric}`
      ];

      const res = await fetch('/api/player/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          genderPresentation,
          skinTone,
          hairstyle,
          outfitKey: topKey,
          outfitColor,
          accessories: persistedAccessories,
          careerTrackCode
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete onboarding.');
        return;
      }

      router.push('/office?arrive=1');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      const isNetworkError =
        err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg);
      setErrorMsg(
        isNetworkError
          ? 'Cannot reach the X3M server right now. Please check your connection or refresh and try again.'
          : msg || 'Unexpected error while saving profile.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const genderHairstyles = HAIRSTYLE_OPTIONS_BY_GENDER[genderPresentation];
  const selectedTrack = tracks.find((t) => t.code === careerTrackCode);
  const skinHex = getSkinToneHex(skinTone);
  const { hex: outfitPrimaryHex } = getOutfitColorSwatch(outfitColor);
  const { hex: outfitSecondaryHex } = getOutfitColorSwatch(secondColor);
  const activeTabIndex = STUDIO_TABS.findIndex((t) => t.id === activeTab);
  const isReadyToJoin = displayName.trim().length >= 2 && Boolean(careerTrackCode);

  if (loadingOptions) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center bg-brand-charcoal text-brand-white p-6">
        {/* Signature X3M Lagos Studio Ambient Glow matching onboarding theme */}
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 52% at 14% 12%, rgba(211,47,47,0.34) 0%, transparent 65%), radial-gradient(ellipse 60% 50% at 88% 18%, rgba(249,168,37,0.22) 0%, transparent 60%), radial-gradient(ellipse 65% 48% at 50% 96%, rgba(183,28,28,0.24) 0%, transparent 65%)'
          }}
          aria-hidden="true"
        />
        <PulsatingXBackground variant="dark" />
        <div className="relative z-10 text-center space-y-3 max-w-md">
          <div className="w-10 h-10 mx-auto border-4 border-brand-white/20 border-t-primary rounded-full animate-spin" />
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-brand-white">
              Stepping into X3M Ideas
            </h1>
            <p className="text-sm font-body text-brand-white/80">
              1st Cannes Lion Winner in Nigeria &amp; Africa
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-brand-charcoal text-foreground flex flex-col">
      {/* Signature X3M Lagos Studio Ambient Glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 52% at 14% 12%, rgba(211,47,47,0.34) 0%, transparent 65%), radial-gradient(ellipse 60% 50% at 88% 18%, rgba(249,168,37,0.22) 0%, transparent 60%), radial-gradient(ellipse 65% 48% at 50% 96%, rgba(183,28,28,0.24) 0%, transparent 65%)'
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '48px 48px'
        }}
        aria-hidden="true"
      />

      {/* Minimal Brand Header — 6th 48px grid box from left/right (240px) & 2nd box from top (48px..96px) on desktop */}
      <header className="relative z-10 w-full px-4 sm:px-8 lg:px-[240px] pt-5 lg:pt-[48px] pb-2 lg:pb-0">
        <div className="h-[48px] flex items-center justify-between gap-4">
          <BrandLogo size="md" variant="light" className="sm:h-11" />
          <LogoutButton />
        </div>
      </header>

      {/* UNIQUE SINGLE-MODAL X3M STUDIO */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-3 pb-10 flex flex-col justify-center">
        <div className="mb-4 flex justify-center">
          <div className="inline-flex items-center px-7 py-2.5 rounded-full bg-brand-white text-brand-charcoal shadow-elevation-3 border border-brand-white/90">
            <h1 className="text-sm sm:text-base font-display font-extrabold tracking-tight text-brand-charcoal">
              X3M Ideas Talent Onboarding
            </h1>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4">
            <Alert variant="error" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          </div>
        )}

        <div className="rounded-[28px] bg-surface/95 backdrop-blur-xl border border-brand-white/20 shadow-elevation-5 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* LEFT COLUMN (5/12): X3M 3D FBX Character Turntable */}
          <div className="lg:col-span-5 flex flex-col">
            {studioMounted ? (
              <CharacterStudioFBX
                displayName={displayName}
                gender={genderPresentation}
                skinTone={skinTone}
                build={build}
                height={height}
                face={face}
                hairstyle={hairstyle}
                topKey={topKey}
                bottomKey={bottomKey}
                shoeKey={shoeKey}
                headwear={headwear}
                outfitColor={outfitColor}
                secondColor={secondColor}
                fabric={fabric}
                accessories={accessories}
                trackName={selectedTrack?.name}
                activeAnim={activeAnim}
                cameraFocus={
                  (activeTab === 'look' && lookSubTab === 'face') ||
                  (activeTab === 'wardrobe' && wardrobeSubTab === 'accessories')
                    ? 'face'
                    : activeTab === 'hair' ||
                        (activeTab === 'wardrobe' && wardrobeSubTab === 'headwear')
                      ? 'head'
                      : 'full'
                }
                onToggleAnim={() =>
                  setActiveAnim((prev) => (prev === 'Idle' ? 'Walking' : 'Idle'))
                }
                onRandomize={handleRandomize}
                onTagClick={handleTagClick}
              />
            ) : (
              <div
                className="w-full h-[470px] lg:h-full lg:min-h-[580px] rounded-[24px] border border-brand-white/12 flex flex-col items-center justify-center text-brand-white"
                style={{
                  background:
                    'radial-gradient(ellipse 85% 65% at 50% 30%, #2C1C1F 0%, #191B22 55%, #111318 100%)'
                }}
              >
                <div className="w-10 h-10 border-[3px] border-brand-white/20 border-t-tertiary rounded-full animate-spin" />
                <p className="mt-3 text-xs font-display font-bold text-brand-white/85">
                  Initializing X3M 3D Studio...
                </p>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (7/12): Horizontal X3M Brand Tabs + Visual Customization Deck */}
          <div className="lg:col-span-7 flex flex-col justify-between min-h-[560px]">
            <div className="space-y-4">
              {/* Studio Title + Brand-Coloured Pill Tab Bar */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-foreground">
                      Build Your <span className="text-primary">X3M Ideas</span> Persona
                    </h1>
                    <p className="text-xs text-surface-foreground/70 font-body">
                      Customize your character and pick your entry-level career track.
                    </p>
                  </div>
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider px-2.5 py-1 rounded-m3-full bg-primary/10 text-primary border border-primary/25">
                    Step {activeTabIndex + 1} / {STUDIO_TABS.length}
                  </span>
                </div>

                {/* Horizontal X3M Brand Pill Tabs */}
                <nav
                  aria-label="Customization sections"
                  className="grid grid-cols-5 gap-1.5 p-1.5 rounded-2xl bg-surface-container border border-outline-variant/50"
                >
                  {STUDIO_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2.5 px-2 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1.5 text-[11px] sm:text-xs font-display font-bold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-brand-gradient-primary text-brand-white shadow-elevation-2'
                            : 'text-surface-foreground/75 hover:text-primary hover:bg-primary/5'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* ACTIVE VISUAL PANEL */}
              <div className="min-h-[370px]">
                {/* TAB 1: IDENTITY */}
                {activeTab === 'identity' && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-surface-foreground/80 mb-1.5 font-heading">
                        Employee Display Name
                      </label>
                      <input
                        ref={displayNameInputRef}
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Your agency handle"
                        className="w-full px-4 py-3 rounded-xl bg-surface-container text-foreground border border-outline/40 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm font-body"
                      />
                      <p className="text-[11px] text-surface-foreground/60 mt-1.5 font-body">
                        Pre-filled with your username — displayed on your X3M Staff Pass.
                      </p>
                    </div>

                    <div>
                      <div className="mb-2.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-surface-foreground/80 font-heading">
                          Select Gender Presentation
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3.5">
                        {GENDER_OPTIONS.map((opt) => {
                          const active = genderPresentation === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleGenderChange(opt.value)}
                              className={`p-4 rounded-2xl border-2 transition-all flex items-center gap-3.5 text-left cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary/10 shadow-elevation-2'
                                  : 'border-outline-variant/60 bg-surface-container/50 hover:border-primary/50'
                              }`}
                            >
                              <GenderPortraitVisual gender={opt.value} skinHex={skinHex} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-sm font-display font-extrabold text-foreground">
                                    {opt.label}
                                  </span>
                                  {active && (
                                    <span className="w-5 h-5 rounded-full bg-primary text-brand-white flex items-center justify-center">
                                      <Check className="w-3 h-3" />
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-surface-foreground/70 font-body mt-0.5">
                                  {opt.value === 'female'
                                    ? 'Braids, locs, puffs & bob styles'
                                    : 'Low cut, clean shave, waves & locs'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-tertiary/10 border border-tertiary/35 text-xs font-body text-foreground font-bold">
                      HR will automatically assign you to BU1, BU2, BU3, or BU4 when you join X3M Ideas.
                    </div>
                  </div>
                )}

                {/* TAB 2: YOUR LOOK (Body: Skin Tone, Build, Height | Face: Facial Feature Sliders) */}
                {activeTab === 'look' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-display font-extrabold text-foreground">
                          Your Look
                        </h2>
                        <p className="text-xs text-surface-foreground/70 font-body">
                          Skin tone, build, height, and facial features.
                        </p>
                      </div>

                      {/* X3M-Branded Body / Face Sub-Tabs */}
                      <div className="inline-flex items-center gap-1.5 p-1 rounded-m3-full bg-surface-container border border-outline-variant/50">
                        {(
                          [
                            { id: 'body', label: 'Body', icon: User },
                            { id: 'face', label: 'Face', icon: Smile }
                          ] as const
                        ).map((sub) => {
                          const SubIcon = sub.icon;
                          const active = lookSubTab === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => setLookSubTab(sub.id)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-m3-full text-xs font-display font-bold transition-all cursor-pointer ${
                                active
                                  ? 'bg-brand-gradient-primary text-brand-white shadow-elevation-1'
                                  : 'text-foreground/75 hover:text-primary'
                              }`}
                            >
                              <SubIcon className="w-3.5 h-3.5" />
                              <span>{sub.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* LOOK -> BODY SUB-TAB */}
                    {lookSubTab === 'body' && (
                      <div className="space-y-4">
                        {/* 12 Skin Tone Swatches */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                              Skin Tone
                            </span>
                            <Badge variant="primary" size="sm">
                              {SKIN_TONE_OPTIONS.find((s) => s.value === skinTone)?.label}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-6 gap-2.5">
                            {SKIN_TONE_OPTIONS.map((tone) => {
                              const active = skinTone === tone.value;
                              return (
                                <button
                                  key={tone.value}
                                  type="button"
                                  title={tone.label}
                                  onClick={() => setSkinTone(tone.value)}
                                  className={`w-10 h-10 sm:w-11 sm:h-11 mx-auto rounded-full border-2 flex items-center justify-center transition-all cursor-pointer ${
                                    active
                                      ? 'border-primary scale-110 ring-2 ring-tertiary shadow-elevation-2'
                                      : 'border-brand-white/80 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: tone.hex }}
                                >
                                  {active && (
                                    <Check
                                      className={`w-4 h-4 ${
                                        tone.value === 'fair_ivory' || tone.value === 'warm_peach'
                                          ? 'text-brand-charcoal'
                                          : 'text-brand-white drop-shadow'
                                      }`}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Body Build */}
                        <div className="space-y-2">
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                            Build
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {BUILD_OPTIONS.map((opt) => {
                              const active = build === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setBuild(opt.value)}
                                  className={`px-4 py-1.5 rounded-m3-full text-xs font-display font-bold border transition-all cursor-pointer ${
                                    active
                                      ? 'bg-brand-gradient-primary text-brand-white border-transparent shadow-elevation-1'
                                      : 'bg-surface-container text-foreground/80 border-outline-variant/60 hover:border-primary hover:text-primary'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Height Slider */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                              Height
                            </span>
                            <span className="text-xs font-display font-bold text-primary">
                              {Math.round((172 * height) / 100)} cm ·{' '}
                              {height < 96 ? 'Compact' : height > 104 ? 'Tall' : 'Average'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={90}
                            max={110}
                            step={1}
                            value={height}
                            onChange={(e) => setHeight(Number(e.target.value))}
                            className="w-full accent-primary cursor-pointer"
                          />
                        </div>
                      </div>
                    )}

                    {/* LOOK -> FACE SUB-TAB */}
                    {lookSubTab === 'face' && (
                      <div className="space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container/60 border border-outline-variant/40">
                          <div className="flex items-center gap-3">
                            <GenderPortraitVisual gender={genderPresentation} skinHex={skinHex} />
                            <div>
                              <div className="text-xs font-display font-bold text-foreground">
                                Facial Sculpting
                              </div>
                              <div className="text-[11px] font-body text-surface-foreground/70">
                                Fine-tune proportions live on your 3D character.
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleRandomizeFace}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-m3-full bg-brand-gradient-primary text-brand-white text-xs font-display font-bold shadow-elevation-1 cursor-pointer"
                            >
                              <Shuffle className="w-3.5 h-3.5" />
                              <span>Surprise Me</span>
                            </button>
                            <button
                              type="button"
                              title="Reset Face"
                              onClick={() => setFace(DEFAULT_FACE_SLIDERS)}
                              className="p-1.5 rounded-m3-full bg-surface text-foreground/75 hover:text-primary border border-outline-variant/60 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2.5 max-h-[225px] overflow-y-auto pr-1">
                          {FACE_SLIDER_FIELDS.map((field) => (
                            <div
                              key={field.key}
                              className="grid grid-cols-[100px_1fr_32px] items-center gap-3"
                            >
                              <label className="text-xs font-display font-bold text-foreground">
                                {field.label}
                              </label>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={face[field.key]}
                                onChange={(e) =>
                                  setFace((prev) => ({
                                    ...prev,
                                    [field.key]: Number(e.target.value)
                                  }))
                                }
                                className="w-full accent-primary cursor-pointer"
                              />
                              <span className="text-[11px] font-display font-bold text-surface-foreground/70 text-right">
                                {face[field.key]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: HAIRCUTS (Rich Gender-Adaptive Illustrated Grid) */}
                {activeTab === 'hair' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-display font-extrabold text-foreground">
                        Signature Hairstyles
                      </h2>
                      <Badge variant="primary" size="sm" className="capitalize">
                        {genderPresentation} Collection
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 max-h-[330px] overflow-y-auto pr-1">
                      {genderHairstyles.map((cut) => {
                        const active = hairstyle === cut.value;
                        return (
                          <button
                            key={cut.value}
                            type="button"
                            onClick={() => setHairstyle(cut.value)}
                            className={`p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer ${
                              active
                                ? 'border-primary bg-primary/10 shadow-elevation-2'
                                : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                            }`}
                          >
                            <HairstyleVisual hairstyle={cut.value} skinHex={skinHex} />
                            <span className="text-[11px] font-display font-bold text-foreground leading-tight">
                              {cut.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 4: WARDROBE (Tops, Shorts, Shoes, Headwear, Accessories + Colour / Second Colour / Fabric) */}
                {activeTab === 'wardrobe' && (
                  <div className="space-y-3.5">
                    {/* Sub-category X3M Brand Pills */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'tops', label: 'Tops' },
                          { id: 'shorts', label: 'Shorts' },
                          { id: 'shoes', label: 'Shoes' },
                          { id: 'headwear', label: 'Headwear' },
                          { id: 'accessories', label: `Accessories (${accessories.length})` }
                        ] as const
                      ).map((sub) => {
                        const active = wardrobeSubTab === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setWardrobeSubTab(sub.id)}
                            className={`px-3.5 py-1.5 rounded-m3-full text-xs font-display font-bold transition-all cursor-pointer border ${
                              active
                                ? 'bg-brand-gradient-primary text-brand-white border-transparent shadow-elevation-1'
                                : 'bg-surface-container text-foreground/80 border-outline-variant/60 hover:border-primary hover:text-primary'
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* TOPS + LIVE COLOUR / SECOND COLOUR / FABRIC CONTROLS */}
                    {wardrobeSubTab === 'tops' && (
                      <div className="space-y-3.5 max-h-[330px] overflow-y-auto pr-1">
                        <div className="grid grid-cols-2 gap-2.5">
                          {TOP_OPTIONS.map((top) => {
                            const active = topKey === top.value;
                            return (
                              <button
                                key={top.value}
                                type="button"
                                onClick={() => setTopKey(top.value)}
                                className={`p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 text-center cursor-pointer ${
                                  active
                                    ? 'border-primary bg-primary/10 shadow-elevation-1'
                                    : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                                }`}
                              >
                                <TopVisual
                                  topKey={top.value}
                                  primaryHex={outfitPrimaryHex}
                                  secondaryHex={outfitSecondaryHex}
                                  fabric={fabric}
                                />
                                <span className="text-[11px] font-display font-bold text-foreground leading-tight">
                                  {top.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Colour Swatches */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                            Colour
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {OUTFIT_COLOR_OPTIONS.map((color) => {
                              const active = outfitColor === color.value;
                              return (
                                <button
                                  key={color.value}
                                  type="button"
                                  title={color.label}
                                  onClick={() => setOutfitColor(color.value)}
                                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                                    active
                                      ? 'border-primary scale-110 ring-2 ring-tertiary'
                                      : 'border-brand-white/80 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: color.hex }}
                                >
                                  {active && (
                                    <Check
                                      className={`w-3.5 h-3.5 ${
                                        color.value === 'crisp_ivory' || color.value === 'warm_sand'
                                          ? 'text-brand-charcoal'
                                          : 'text-brand-white'
                                      }`}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Second Colour Swatches */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                            Second Colour
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {OUTFIT_COLOR_OPTIONS.map((color) => {
                              const active = secondColor === color.value;
                              return (
                                <button
                                  key={color.value}
                                  type="button"
                                  title={color.label}
                                  onClick={() => setSecondColor(color.value)}
                                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                                    active
                                      ? 'border-primary scale-110 ring-2 ring-tertiary'
                                      : 'border-brand-white/70 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: color.hex }}
                                />
                              );
                            })}
                          </div>
                        </div>

                        {/* Fabric Pattern Pills */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-foreground/75 font-heading">
                            Fabric
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {FABRIC_OPTIONS.map((f) => {
                              const active = fabric === f.value;
                              return (
                                <button
                                  key={f.value}
                                  type="button"
                                  onClick={() => setFabric(f.value)}
                                  className={`px-3.5 py-1.5 rounded-m3-full text-xs font-display font-bold border transition-all cursor-pointer ${
                                    active
                                      ? 'bg-primary text-brand-white border-primary shadow-elevation-1'
                                      : 'bg-surface-container text-foreground/80 border-outline-variant/60 hover:border-primary'
                                  }`}
                                >
                                  {f.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SHORTS / BOTTOMS */}
                    {wardrobeSubTab === 'shorts' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {BOTTOM_OPTIONS.map((item) => {
                          const active = bottomKey === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setBottomKey(item.value)}
                              className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 text-center cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary/10 shadow-elevation-2'
                                  : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                              }`}
                            >
                              <BottomVisual bottomKey={item.value} />
                              <span className="text-xs font-display font-bold text-foreground">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* SHOES */}
                    {wardrobeSubTab === 'shoes' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {SHOE_OPTIONS.map((shoe) => {
                          const active = shoeKey === shoe.value;
                          return (
                            <button
                              key={shoe.value}
                              type="button"
                              onClick={() => setShoeKey(shoe.value)}
                              className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 text-center cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary/10 shadow-elevation-2'
                                  : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                              }`}
                            >
                              <ShoeVisual shoeKey={shoe.value} />
                              <span className="text-xs font-display font-bold text-foreground">
                                {shoe.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* HEADWEAR */}
                    {wardrobeSubTab === 'headwear' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {HEADWEAR_OPTIONS.map((item) => {
                          const active = headwear === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setHeadwear(item.value)}
                              className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 text-center cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary/10 shadow-elevation-2'
                                  : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                              }`}
                            >
                              <HeadwearVisual
                                headwear={item.value}
                                primaryHex={outfitPrimaryHex}
                                secondaryHex={outfitSecondaryHex}
                              />
                              <span className="text-xs font-display font-bold text-foreground">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* ACCESSORIES (Glasses & Earrings) */}
                    {wardrobeSubTab === 'accessories' && (
                      <div className="grid grid-cols-2 gap-3">
                        {ACCESSORY_OPTIONS.map((acc) => {
                          const active = accessories.includes(acc.value);
                          return (
                            <button
                              key={acc.value}
                              type="button"
                              onClick={() => toggleAccessory(acc.value)}
                              className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                                active
                                  ? 'border-primary bg-primary/10 shadow-elevation-2'
                                  : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                              }`}
                            >
                              <AccessoryVisual
                                accessory={acc.value}
                                gender={genderPresentation}
                              />
                              <span className="text-xs font-display font-bold text-foreground">
                                {acc.label}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-m3-full ${
                                  active
                                    ? 'bg-primary text-brand-white'
                                    : 'bg-surface-container text-surface-foreground/60'
                                }`}
                              >
                                {active ? 'Equipped' : 'Add'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 5: CAREER TRACK */}
                {activeTab === 'track' && (
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-display font-extrabold text-foreground">
                        Select Your Track.
                      </h2>
                      <Badge variant="primary" size="sm">
                        Ignite Grade
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                      {tracks.map((track) => {
                        const active = careerTrackCode === track.code;
                        const TrackIcon = getTrackIcon(track.code);
                        return (
                          <button
                            key={track.code}
                            type="button"
                            onClick={() => setCareerTrackCode(track.code)}
                            className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                              active
                                ? 'border-primary bg-primary/10 shadow-elevation-2'
                                : 'border-outline-variant/50 bg-surface-container/50 hover:border-primary/50'
                            }`}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                active
                                  ? 'bg-brand-gradient-primary text-brand-white shadow-elevation-1'
                                  : 'bg-primary/10 text-primary'
                              }`}
                            >
                              <TrackIcon className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs sm:text-sm font-display font-bold text-foreground">
                                  {track.name}
                                </span>
                                {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                              </div>
                              {track.entryRole && (
                                <div className="text-[11px] font-semibold text-primary mt-0.5">
                                  {track.entryRole.title} · ₦
                                  {track.entryRole.salaryBand.minSalary.toLocaleString()}–₦
                                  {track.entryRole.salaryBand.maxSalary.toLocaleString()}/mo
                                </div>
                              )}
                              <p className="text-[11px] text-surface-foreground/70 mt-1 font-body line-clamp-2">
                                {track.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Clean Footer with X3M Brand CTA (Back/Next Buttons Removed) */}
            <div className="mt-5 pt-4 border-t border-outline-variant/40 flex justify-end">
              <Button
                type="button"
                variant="primary-gradient"
                size="md"
                disabled={submitting || !isReadyToJoin}
                onClick={handleCompleteOnboarding}
                className="w-full sm:w-auto shadow-elevation-2 px-8 py-3"
              >
                {submitting ? 'Assigning BU & Joining...' : 'Complete Onboarding & Join X3M'}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
