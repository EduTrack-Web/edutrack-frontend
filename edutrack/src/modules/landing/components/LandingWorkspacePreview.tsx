import { useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  LANDING_NOTE_SWATCHES,
  LANDING_PREVIEW_TABS,
  type LandingPreviewTabId,
} from '@/modules/landing/models/landingContent'
import { Icon } from '@/shared/components/Icon'

const CALENDAR_VIEWS = [
  { id: 'day', labelKey: 'landing.previewCalViewDay' },
  { id: 'week', labelKey: 'landing.previewCalViewWeek' },
  { id: 'month', labelKey: 'landing.previewCalViewMonth' },
  { id: 'list', labelKey: 'landing.previewCalViewList' },
] as const

const DASH_PERIODS = [
  { id: 'day', labelKey: 'landing.previewDashFilterDay', bars: [45, 70, 55, 85, 60, 75, 50] },
  { id: 'week', labelKey: 'landing.previewDashFilterWeek', bars: [62, 78, 52, 90, 74, 82, 68] },
  { id: 'month', labelKey: 'landing.previewDashFilterMonth', bars: [55, 65, 80, 72, 88, 76, 92] },
  { id: 'year', labelKey: 'landing.previewDashFilterYear', bars: [70, 84, 68, 78, 86, 90, 80] },
] as const

export function LandingWorkspacePreview() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<LandingPreviewTabId>('calendar')
  const [calView, setCalView] = useState<(typeof CALENDAR_VIEWS)[number]['id']>('week')
  const [sampleTaskDone, setSampleTaskDone] = useState(true)
  const [noteSwatchId, setNoteSwatchId] = useState<string>('mint')
  const [noteCheckDone, setNoteCheckDone] = useState(false)
  const [chatMode, setChatMode] = useState<'direct' | 'group'>('group')
  const [dashPeriodId, setDashPeriodId] = useState<(typeof DASH_PERIODS)[number]['id']>('week')

  const activeNoteSwatch = LANDING_NOTE_SWATCHES.find((item) => item.id === noteSwatchId) ?? {
    id: 'default',
    lightClass: 'bg-slate-50 border-slate-200',
    darkClass: 'dark:bg-white/[0.04] dark:border-white/12',
    dotClass: 'bg-white border-slate-300',
  }
  const activeDashPeriod =
    DASH_PERIODS.find((item) => item.id === dashPeriodId) ?? DASH_PERIODS[1]

  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Subtle architectural dot-grid backdrop instead of blurry gradient blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10 rounded-3xl bg-[radial-gradient(#7da0ca_1px,transparent_1px)] [background-size:18px_18px] opacity-35 dark:opacity-20"
      />

      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_50px_rgb(5_38_89_/_0.1)] dark:border-white/12 dark:bg-gradient-to-b dark:from-[#0b1526] dark:to-[#070f1c] dark:shadow-[0_24px_60px_rgb(0_0_0_/_0.36)]">
        {/* Clean window header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-white/10 dark:bg-[#070e1a] sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-palette-900 text-[11px] font-black text-palette-100 dark:bg-palette-200 dark:text-palette-950">
              E
            </span>
            <p className="truncate text-xs font-extrabold text-palette-950 dark:text-white sm:text-sm">
              {t('landing.previewWindowTitle')}
            </p>
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-slate-300 dark:bg-white/20" />
            <span className="size-2.5 rounded-full bg-slate-300 dark:bg-white/20" />
            <span className="size-2.5 rounded-full bg-palette-700/70 dark:bg-palette-200/70" />
          </div>
        </div>

        {/* 4-module interactive switcher */}
        <div
          aria-label={t('landing.previewTabsAria')}
          className="grid grid-cols-2 gap-1.5 border-b border-slate-200/80 bg-slate-50/60 p-2 sm:grid-cols-4 dark:border-white/10 dark:bg-[#050b15]"
          role="tablist"
        >
          {LANDING_PREVIEW_TABS.map((tab) => {
            const selected = activeTab === tab.id
            return (
              <button
                aria-selected={selected}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-palette-500 ${selected
                  ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                  : 'text-slate-600 hover:bg-white hover:text-palette-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                  }`}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                type="button"
              >
                <Icon className="size-4 shrink-0" name={tab.icon} />
                <span className="truncate">{t(tab.labelKey)}</span>
              </button>
            )
          })}
        </div>

        {/* Stable-height tab panel */}
        <div className="min-h-[19.5rem] p-4 sm:min-h-[20rem] sm:p-5" role="tabpanel">
          {activeTab === 'calendar' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
                {CALENDAR_VIEWS.map((view) => {
                  const active = calView === view.id
                  return (
                    <button
                      aria-pressed={active}
                      className={`min-h-9 flex-1 rounded-lg px-2.5 text-xs font-bold transition ${active
                        ? 'bg-white text-palette-950 shadow-xs dark:bg-palette-200 dark:text-palette-950'
                        : 'text-slate-600 hover:text-palette-950 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      key={view.id}
                      onClick={() => setCalView(view.id)}
                      type="button"
                    >
                      {t(view.labelKey)}
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.04]">
                  <span
                    aria-hidden="true"
                    className="mt-1 h-8 w-1 shrink-0 rounded-full bg-palette-900 dark:bg-palette-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-palette-950 sm:text-sm dark:text-white">
                      {t('landing.previewCalItem1Title')}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {t('landing.previewCalItem1Meta')}
                    </p>
                  </div>
                </div>

                <button
                  aria-pressed={sampleTaskDone}
                  className="flex min-h-11 w-full items-start gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 text-left transition hover:border-palette-500/70 dark:border-white/12 dark:bg-white/[0.03] dark:hover:border-palette-200/40"
                  onClick={() => setSampleTaskDone((prev) => !prev)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition ${sampleTaskDone
                      ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950'
                      : 'border-slate-300 bg-white text-transparent dark:border-white/30 dark:bg-transparent'
                      }`}
                  >
                    <Icon className="size-3.5" name="check" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-xs font-extrabold sm:text-sm ${sampleTaskDone
                        ? 'text-slate-500 line-through dark:text-slate-400'
                        : 'text-palette-950 dark:text-white'
                        }`}
                    >
                      {t('landing.previewCalItem2Title')}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-300">
                      {t('landing.previewCalItem2Meta')}
                    </span>
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                  <Icon className="size-3.5 text-palette-700 dark:text-palette-200" name="refresh" />
                  {t('landing.previewCalSyncBadge')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                  <Icon className="size-3.5 text-palette-700 dark:text-palette-200" name="calendar" />
                  {t('landing.previewCalLunarBadge')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                  {t('landing.previewCalIcsBadge')}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-3.5">
              <div
                className={`rounded-2xl border p-4 transition-colors duration-200 ${activeNoteSwatch.lightClass} ${activeNoteSwatch.darkClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-palette-900 px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-palette-200 dark:text-palette-950">
                      {t('landing.previewNoteTagSample1')}
                    </span>
                    <span className="rounded-full border border-palette-700/30 bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-palette-900 dark:border-white/15 dark:bg-white/10 dark:text-palette-100">
                      {t('landing.previewNoteTagSample2')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5" role="group" aria-label={t('landing.previewNoteColorLabel')}>
                    {LANDING_NOTE_SWATCHES.map((swatch) => (
                      <button
                        aria-label={t('landing.previewNoteColorLabel')}
                        aria-pressed={noteSwatchId === swatch.id}
                        className={`size-6 rounded-full border transition ${swatch.dotClass} ${
                          noteSwatchId === swatch.id
                            ? 'ring-2 ring-palette-900 ring-offset-1 dark:ring-palette-200 dark:ring-offset-[#0b1526]'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                        key={swatch.id}
                        onClick={() => setNoteSwatchId(swatch.id)}
                        type="button"
                      />
                    ))}
                  </div>
                </div>

                <h3 className="mt-3 text-sm font-black text-palette-950 sm:text-base dark:text-white">
                  {t('landing.previewNoteTitle')}
                </h3>
                <p className="mt-1.5 text-xs leading-5 text-slate-700 dark:text-slate-200">
                  {t('landing.previewNoteBody')}
                </p>

                <button
                  aria-pressed={noteCheckDone}
                  className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-xl border border-black/10 bg-white/75 px-3 py-1.5 text-left text-xs font-bold text-palette-950 transition hover:bg-white dark:border-white/10 dark:bg-white/8 dark:text-white dark:hover:bg-white/12"
                  onClick={() => setNoteCheckDone((prev) => !prev)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-4 shrink-0 place-items-center rounded border ${noteCheckDone
                      ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950'
                      : 'border-slate-400 bg-white text-transparent dark:border-white/40 dark:bg-transparent'
                      }`}
                  >
                    <Icon className="size-3" name="check" />
                  </span>
                  <span className={noteCheckDone ? 'line-through opacity-70' : ''}>
                    {t('landing.previewNoteCheckSample')}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/75 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.04]">
                <Icon className="size-4 shrink-0 text-palette-700 dark:text-palette-200" name="link" />
                <span className="text-xs font-bold text-palette-950 dark:text-white">
                  {t('landing.previewNoteLinkedEvent')}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
                <button
                  aria-pressed={chatMode === 'direct'}
                  className={`min-h-9 rounded-lg px-3 text-xs font-bold transition ${chatMode === 'direct'
                    ? 'bg-white text-palette-950 shadow-xs dark:bg-palette-200 dark:text-palette-950'
                    : 'text-slate-600 hover:text-palette-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  onClick={() => setChatMode('direct')}
                  type="button"
                >
                  {t('landing.previewChatChannel1')}
                </button>
                <button
                  aria-pressed={chatMode === 'group'}
                  className={`min-h-9 rounded-lg px-3 text-xs font-bold transition ${chatMode === 'group'
                    ? 'bg-white text-palette-950 shadow-xs dark:bg-palette-200 dark:text-palette-950'
                    : 'text-slate-600 hover:text-palette-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  onClick={() => setChatMode('group')}
                  type="button"
                >
                  {t('landing.previewChatChannel2')}
                </button>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="rounded-xl bg-white px-3 py-2.5 text-xs leading-5 text-slate-700 shadow-2xs dark:bg-[#070e1a] dark:text-slate-200">
                  {t('landing.previewChatMsgSample')}
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-palette-200 bg-palette-50/75 px-3 py-2 dark:border-palette-200/20 dark:bg-[#0c1a30]">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950">
                    <Icon className="size-4" name="calendar" />
                  </span>
                  <span className="truncate text-xs font-bold text-palette-950 dark:text-white">
                    {t('landing.previewChatSharedCard')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                  <Icon className="size-3.5 text-palette-700 dark:text-palette-200" name="notes" />
                  {t('landing.previewChatAction1')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                  <Icon className="size-3.5 text-palette-700 dark:text-palette-200" name="calendar" />
                  {t('landing.previewChatAction2')}
                </span>
                {chatMode === 'group' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 dark:border-white/15 dark:bg-white/8 dark:text-palette-100">
                    <Icon className="size-3.5 text-palette-700 dark:text-palette-200" name="checkCircle" />
                    {t('landing.previewChatAction3')}
                  </span>
                )}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
                {DASH_PERIODS.map((period) => {
                  const active = dashPeriodId === period.id
                  return (
                    <button
                      aria-pressed={active}
                      className={`min-h-9 rounded-lg px-2 text-xs font-bold transition ${active
                        ? 'bg-white text-palette-950 shadow-xs dark:bg-palette-200 dark:text-palette-950'
                        : 'text-slate-600 hover:text-palette-950 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      key={period.id}
                      onClick={() => setDashPeriodId(period.id)}
                      type="button"
                    >
                      {t(period.labelKey)}
                    </button>
                  )
                })}
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-extrabold text-palette-950 dark:text-white">
                  {t('landing.previewDashChartTitle')}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                  {t('landing.previewDashChartHint')}
                </p>

                {/* Pure schematic bars illustrating activity rhythm without synthetic numbers */}
                <div
                  aria-hidden="true"
                  className="mt-4 flex h-24 items-end justify-between gap-2 border-b border-slate-200 pb-1 dark:border-white/10"
                >
                  {activeDashPeriod.bars.map((height, index) => (
                    <div
                      className="flex-1 rounded-t-lg bg-palette-900/85 transition-all duration-300 dark:bg-palette-500/75"
                      key={index}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t('landing.previewDashExportTitle')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-palette-100 px-2 py-0.5 text-[11px] font-extrabold text-palette-900 dark:bg-white/12 dark:text-palette-100">
                    PDF
                  </span>
                  <span className="rounded-md bg-palette-100 px-2 py-0.5 text-[11px] font-extrabold text-palette-900 dark:bg-white/12 dark:text-palette-100">
                    XLSX
                  </span>
                  <span className="rounded-md bg-palette-100 px-2 py-0.5 text-[11px] font-extrabold text-palette-900 dark:bg-white/12 dark:text-palette-100">
                    CSV
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

