import type { TranslationKey } from '@/modules/i18n/services/translator'
import type { NoteBackground } from '@/modules/notes/config/notes.config'
import type { IconName } from '@/shared/components/Icon'

export type LandingPreviewTabId = 'calendar' | 'notes' | 'chat' | 'dashboard'

export interface LandingPreviewTab {
  id: LandingPreviewTabId
  icon: IconName
  labelKey: TranslationKey
}

export interface LandingFeaturePillar {
  id: string
  icon: IconName
  titleKey: TranslationKey
  descriptionKey: TranslationKey
}

export interface LandingFlowStep {
  icon: IconName
  titleKey: TranslationKey
  descriptionKey: TranslationKey
}

export interface LandingNoteSwatch {
  id: NoteBackground
  lightClass: string
  darkClass: string
  dotClass: string
}

export const LANDING_PREVIEW_TABS: readonly LandingPreviewTab[] = [
  { id: 'calendar', icon: 'calendar', labelKey: 'landing.previewTabCalendar' },
  { id: 'notes', icon: 'notes', labelKey: 'landing.previewTabNotes' },
  { id: 'chat', icon: 'chat', labelKey: 'landing.previewTabChat' },
  { id: 'dashboard', icon: 'dashboard', labelKey: 'landing.previewTabDashboard' },
]

export const LANDING_NOTE_SWATCHES: readonly LandingNoteSwatch[] = [
  {
    id: 'white',
    lightClass: 'note-light bg-white border-slate-200',
    darkClass: '',
    dotClass: 'bg-white border-slate-300',
  },
  {
    id: 'navy',
    lightClass: 'dark note-dark bg-[#0b1424] border-white/12',
    darkClass: '',
    dotClass: 'bg-[#0b1424] border-slate-400',
  },
  {
    id: 'mint',
    lightClass: 'bg-[#e6f6f1] border-[#b7e2d6]',
    darkClass: 'dark:bg-[#143d3b] dark:border-[#2c6e6a]',
    dotClass: 'bg-[#b8e2d8] border-[#548383]/40',
  },
  {
    id: 'yellow',
    lightClass: 'bg-[#fff6d6] border-[#f0de9b]',
    darkClass: 'dark:bg-[#423819] dark:border-[#705e27]',
    dotClass: 'bg-[#ffe58a] border-amber-400/50',
  },
  {
    id: 'lavender',
    lightClass: 'bg-[#f1eeff] border-[#d6cdfa]',
    darkClass: 'dark:bg-[#2f284f] dark:border-[#53468a]',
    dotClass: 'bg-[#d9ceff] border-indigo-300/60',
  },
]

export const LANDING_FEATURE_PILLARS: readonly LandingFeaturePillar[] = [
  {
    id: 'calendar',
    icon: 'calendar',
    titleKey: 'landing.pillar1Title',
    descriptionKey: 'landing.pillar1Desc',
  },
  {
    id: 'notes',
    icon: 'notes',
    titleKey: 'landing.pillar2Title',
    descriptionKey: 'landing.pillar2Desc',
  },
  {
    id: 'chat',
    icon: 'chat',
    titleKey: 'landing.pillar3Title',
    descriptionKey: 'landing.pillar3Desc',
  },
  {
    id: 'dashboard',
    icon: 'trendUp',
    titleKey: 'landing.pillar4Title',
    descriptionKey: 'landing.pillar4Desc',
  },
]

export const LANDING_FLOW_STEPS: readonly LandingFlowStep[] = [
  {
    icon: 'calendar',
    titleKey: 'landing.flowStep1Title',
    descriptionKey: 'landing.flowStep1Desc',
  },
  {
    icon: 'link',
    titleKey: 'landing.flowStep2Title',
    descriptionKey: 'landing.flowStep2Desc',
  },
  {
    icon: 'checkCircle',
    titleKey: 'landing.flowStep3Title',
    descriptionKey: 'landing.flowStep3Desc',
  },
]
