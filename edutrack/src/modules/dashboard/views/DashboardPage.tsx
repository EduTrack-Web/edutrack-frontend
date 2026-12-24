import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type {
  DashboardCategoryBreakdownDto,
  DashboardDailyActivityDto,
  DashboardStatMetricDto,
  DashboardWeekdayKey,
} from '@/modules/dashboard/models/dashboard.types'
import { downloadDashboardExcel } from '@/modules/dashboard/models/dashboardExcelGenerator'
import {
  buildDashboardCsv,
  buildDashboardExportFilename,
  buildDashboardPrintHtml,
  resolveExportCategoryName,
  triggerCsvDownload,
  triggerPdfPrint,
  type DashboardExportConfig,
} from '@/modules/dashboard/models/dashboardExport'
import { formatExplicitPeriodRange } from '@/modules/dashboard/models/dashboardHelpers'
import { downloadDashboardPdf } from '@/modules/dashboard/models/dashboardPdfGenerator'
import '@/modules/dashboard/styles/dashboard.css'
import { useDashboardViewModel } from '@/modules/dashboard/viewmodels/useDashboardViewModel'
import { CustomRangePopover } from '@/modules/dashboard/views/components/CustomRangePopover'
import { DashboardExportModal } from '@/modules/dashboard/views/components/DashboardExportModal'
import { QuarterRangePopover } from '@/modules/dashboard/views/components/QuarterRangePopover'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { resolveNoteDisplayTitle } from '@/modules/notes/config/notes.config'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { GlassSelect } from '@/shared/components/GlassSelect'
import { Icon, type IconName } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'

const formatDateTime = (iso: string, locale: string, allDay?: boolean): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  if (allDay) {
    return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
  }
  return date.toLocaleString(locale, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const currentYear = new Date().getFullYear()
const availableYears = Array.from({ length: 10 }, (_, idx) => currentYear - idx)
const availableMonths = Array.from({ length: 12 }, (_, idx) => idx + 1)

const renderAvatar = (avatarUrl: string | undefined, fullName: string) => {
  const resolved = formatAvatarUrl(avatarUrl)
  if (resolved) {
    return (
      <img
        alt={fullName}
        className="size-9 shrink-0 rounded-full object-cover"
        src={resolved}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-palette-200 text-xs font-black text-palette-900 dark:bg-white/15 dark:text-white"
    >
      {fullName.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

const WEEKDAY_KEYS: DashboardWeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

const weekdayTranslationKey = (dayKey: DashboardWeekdayKey) => {
  switch (dayKey) {
    case 'mon':
      return 'dashboard.weekday.mon' as const
    case 'tue':
      return 'dashboard.weekday.tue' as const
    case 'wed':
      return 'dashboard.weekday.wed' as const
    case 'thu':
      return 'dashboard.weekday.thu' as const
    case 'fri':
      return 'dashboard.weekday.fri' as const
    case 'sat':
      return 'dashboard.weekday.sat' as const
    case 'sun':
      return 'dashboard.weekday.sun' as const
  }
}

interface KpiCardProps {
  label: string
  metric: DashboardStatMetricDto | undefined
  loading: boolean
  onRetry: () => void
  retryLabel: string
  icon: IconName
  subtext?: string
  accentBarPercent?: number
  valueClassName?: string
  showSparkline?: boolean
}

function KpiCard({
  label,
  metric,
  loading,
  onRetry,
  retryLabel,
  icon,
  subtext,
  accentBarPercent,
  valueClassName = 'text-palette-900 dark:text-white',
  showSparkline = false,
}: KpiCardProps) {
  return (
    <article className="content-card flex h-full flex-col justify-between gap-2.5 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-bold text-slate-600 dark:text-slate-300">{label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200">
          <Icon className="size-3.5" name={icon} />
        </span>
      </div>

      {metric?.error ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{metric.error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-8 shrink-0 items-center rounded-lg bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            {retryLabel}
          </button>
        </div>
      ) : (
        <div className="flex items-baseline justify-between gap-2">
          <span className={`text-xl font-black tabular-nums sm:text-2xl ${valueClassName}`}>
            {loading ? '…' : (metric?.value ?? 0)}
          </span>
          {showSparkline && (
            <svg width="48" height="18" viewBox="0 0 56 20" fill="none" aria-hidden="true">
              <polyline
                points="2,17 13,12 24,14 35,7 45,9 54,3"
                stroke="currentColor"
                className="text-palette-700 dark:text-palette-200"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      )}

      {typeof accentBarPercent === 'number' ? (
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-palette-100 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-palette-700 transition-all duration-300 dark:bg-palette-500"
              style={{ width: `${Math.min(100, Math.max(0, accentBarPercent))}%` }}
            />
          </div>
          {subtext && <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtext}</p>}
        </div>
      ) : (
        subtext && (
          <p className="truncate border-t border-palette-200/50 pt-1.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
            {subtext}
          </p>
        )
      )}
    </article>
  )
}

interface BarChartProps {
  items: DashboardDailyActivityDto[]
  mode: 'calendar' | 'messages'
  getDayLabel: (dayKey: DashboardWeekdayKey) => string
  emptyLabel: string
  ariaLabel: string
}

function DailyActivityBarChart({ items, mode, getDayLabel, emptyLabel, ariaLabel }: BarChartProps) {
  const hasAnyValue = items.some((item) =>
    mode === 'calendar'
      ? item.eventHours > 0 || item.taskHours > 0
      : item.groupMessages > 0 || item.directMessages > 0,
  )

  if (!hasAnyValue) {
    return (
      <div className="flex flex-1 items-center justify-center py-12 text-center text-xs text-slate-500 dark:text-slate-400">
        {emptyLabel}
      </div>
    )
  }

  const maxVal = Math.max(
    mode === 'calendar' ? 4 : 5,
    ...items.map((item) =>
      mode === 'calendar'
        ? Math.max(item.eventHours, item.taskHours)
        : Math.max(item.groupMessages, item.directMessages),
    ),
  )

  const chartBottom = 175
  const chartHeight = 145
  const unitSuffix = mode === 'calendar' ? 'h' : ''

  return (
    <div className="flex w-full flex-1 items-center overflow-x-auto py-1">
      <svg
        viewBox="0 0 580 210"
        className="my-auto h-auto w-full min-w-[420px]"
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = chartBottom - chartHeight * ratio
          const tick = Math.round(maxVal * ratio * 10) / 10
          return (
            <g key={ratio}>
              <line
                x1="40"
                y1={y}
                x2="565"
                y2={y}
                stroke="currentColor"
                className="text-palette-200/70 dark:text-white/10"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x="32"
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-medium"
              >
                {tick}
                {unitSuffix}
              </text>
            </g>
          )
        })}

        {items.map((item, idx) => {
          const xBase = 62 + idx * 74
          const v1 = mode === 'calendar' ? item.eventHours : item.groupMessages
          const v2 = mode === 'calendar' ? item.taskHours : item.directMessages
          const h1 = Math.max(v1 > 0 ? 4 : 0, (v1 / maxVal) * chartHeight)
          const h2 = Math.max(v2 > 0 ? 4 : 0, (v2 / maxVal) * chartHeight)

          return (
            <g key={item.dayKey}>
              <rect
                x={xBase}
                y={chartBottom - h1}
                width="18"
                height={h1}
                rx="4"
                className="fill-palette-900 dark:fill-palette-200"
              />
              <rect
                x={xBase + 22}
                y={chartBottom - h2}
                width="18"
                height={h2}
                rx="4"
                className="fill-amber-500 dark:fill-amber-400"
              />
              <text
                x={xBase + 20}
                y="196"
                textAnchor="middle"
                className="fill-slate-600 text-[12px] font-semibold dark:fill-slate-300"
              >
                {getDayLabel(item.dayKey)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

interface CategoryDonutProps {
  categories: DashboardCategoryBreakdownDto[]
  totalHours: number
  totalLabel: string
  personalLabel: string
  tasksLabel: string
  sharedLabel: string
  otherLabel: string
}

function CategoryDonut({
  categories,
  totalHours,
  totalLabel,
  personalLabel,
  tasksLabel,
  sharedLabel,
  otherLabel,
}: CategoryDonutProps) {
  const { t } = useTranslation()
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const sumHours = categories.reduce((sum, cat) => sum + Math.max(0, cat.hours), 0)
  const safeDenominator = sumHours > 0 ? sumHours : 1

  const segments = categories.reduce<
    Array<DashboardCategoryBreakdownDto & { dash: number; offset: number }>
  >((acc, cat) => {
    const previousTotal = acc.reduce((sum, item) => sum + item.dash, 0)
    const dash = (Math.max(0, cat.hours) / safeDenominator) * circumference
    acc.push({ ...cat, dash, offset: -previousTotal })
    return acc
  }, [])

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex flex-1 items-center justify-center py-2">
        <div className="relative flex size-40 items-center justify-center">
          <svg viewBox="0 0 150 150" className="size-full -rotate-90" aria-hidden="true">
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-palette-100 dark:text-white/10"
              strokeWidth="18"
            />
            {segments.map((seg) => (
              <circle
                key={seg.id}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-black text-palette-900 tabular-nums dark:text-white">
              {totalHours}h
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {totalLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between gap-2 rounded-xl bg-palette-50/70 px-3 py-2 text-xs dark:bg-white/5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <span className="truncate font-semibold text-palette-950 dark:text-slate-200">
                {resolveExportCategoryName(cat, {
                  personalCalendar: personalLabel,
                  tasksCalendar: tasksLabel,
                  sharedCalendar: sharedLabel,
                  otherCalendars: otherLabel,
                  myCalendar: t('calendar.googleDirection.myCalendar'),
                })}
              </span>
            </div>
            <span className="shrink-0 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
              {cat.hours}h ({cat.percent}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DashboardPage() {
  const vm = useDashboardViewModel()
  const { user } = useAuth()
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [selectedActivityKey, setSelectedActivityKey] = useState<string | null>(null)

  const dateLocale = language === 'EN' ? 'en-US' : 'vi-VN'
  const retryLabel = t('dashboard.action.retry')

  const analytics = vm.analytics.data
  const totalEventHours = analytics?.totalHours ?? 0
  const completionPercent = analytics?.completionRate.percent ?? 0
  const completedCount = analytics?.completionRate.completed ?? 0
  const totalCompletionCount = analytics?.completionRate.total ?? 0
  const overdueCount = vm.stats.data?.overdueTasks.value ?? 0

  const overdueColorClass =
    overdueCount === 0
      ? 'text-palette-900 dark:text-white'
      : overdueCount <= 3
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-rose-600 dark:text-rose-400'

  const overdueSubtext =
    overdueCount === 0
      ? t('dashboard.stats.overdueOk')
      : overdueCount <= 3
        ? t('dashboard.stats.overdueWarning')
        : t('dashboard.stats.overdueNeedAction')

  const sumEventHours = (analytics?.dailyActivity ?? []).reduce((s, d) => s + d.eventHours, 0)
  const sumTaskHours = (analytics?.dailyActivity ?? []).reduce((s, d) => s + d.taskHours, 0)

  const linkedNotes = analytics?.notesSummary.linkedNotesCount ?? 0
  const totalNotes = analytics?.notesSummary.totalNotes ?? 0
  const unlinkedNotes = analytics?.notesSummary.unlinkedNotesCount ?? 0
  const linkedPercent = totalNotes > 0 ? Math.round((linkedNotes / totalNotes) * 100) : 0

  const pendingRequestsTotal =
    vm.connections.data.incomingRequestsCount + vm.connections.data.outgoingRequestsCount

  const yearOptions = availableYears.map((year) => ({
    value: String(year),
    label: t('dashboard.filter.yearOption', { year }),
  }))

  const monthOptions = availableMonths.map((month) => ({
    value: String(month),
    label: t('dashboard.activity.monthOption', { month }),
  }))

  const activityModeOptions = [
    { value: 'month' as const, label: t('dashboard.activity.modeMonth') },
    { value: 'year' as const, label: t('dashboard.activity.modeYear') },
  ]

  const activePeriodLabel = formatExplicitPeriodRange({
    preset: vm.preset,
    selectedYear: vm.selectedYear,
    selectedQuarter: vm.selectedQuarter,
    selectedQuarterYear: vm.selectedQuarterYear,
    customStartDate: vm.customStartDate,
    customEndDate: vm.customEndDate,
    locale: dateLocale,
    labels: {
      today: t('dashboard.filter.today'),
      next7Days: t('dashboard.filter.next7Days'),
      monthLabel: (month, year) =>
        `${t('dashboard.activity.monthOption', { month })}/${year}`,
      quarterLabel: (quarter, year) =>
        t('dashboard.filter.quarterYearOption', { quarter, year }),
      yearLabel: (year) => t('dashboard.filter.yearOption', { year }),
    },
  })

  const handleExport = async (config: DashboardExportConfig) => {
    const exportedAt = new Date()
    const payload = {
      userName: user?.fullName ?? 'EduTrack User',
      username: user?.username ?? 'user',
      periodLabel: activePeriodLabel,
      exportedAt,
      locale: dateLocale,
      weekdayNames: {
        mon: t('dashboard.weekday.mon'),
        tue: t('dashboard.weekday.tue'),
        wed: t('dashboard.weekday.wed'),
        thu: t('dashboard.weekday.thu'),
        fri: t('dashboard.weekday.fri'),
        sat: t('dashboard.weekday.sat'),
        sun: t('dashboard.weekday.sun'),
      },
      stats: vm.stats.data,
      analytics: vm.analytics.data,
      upcomingEvents: vm.upcomingEvents.data,
      deadlines: vm.deadlines.data,
      overdueTasks: vm.overdueTasks.data,
      recentNotes: vm.recentNotes.data,
      connections: vm.connections.data,
      labels: {
        reportTitle: t('dashboard.export.reportTitle'),
        exportedBy: t('dashboard.export.exportedBy'),
        period: t('dashboard.export.period'),
        generatedAt: t('dashboard.export.generatedAt'),
        upcomingEvents: t('dashboard.stats.upcomingEvents'),
        deadlines: t('dashboard.stats.deadlines'),
        overdueTasks: t('dashboard.stats.overdueTasks'),
        connections: t('dashboard.stats.connections'),
        recentNotes: t('dashboard.section.recentNotes'),
        totalHours: t('dashboard.charts.categoryTotal'),
        completionRate: t('dashboard.export.completionRateLabel'),
        chartActivityTitle: t('dashboard.export.chartActivityTitle'),
        chartCategoryTitle: t('dashboard.export.chartCategoryTitle'),
        sheetSummaryTitle: t('dashboard.export.sheetSummaryTitle'),
        sheetActivityTitle: t('dashboard.export.sheetActivityTitle'),
        sheetCategoryTitle: t('dashboard.export.sheetCategoryTitle'),
        sheetTabName: t('dashboard.export.sheetTabName'),
        totalLabel: t('dashboard.export.totalLabel'),
        notesSummaryTitle: t('dashboard.export.notesSummaryTitle'),
        chartActivityEmpty: t('dashboard.charts.activityEmpty'),
        chartCategoryEmpty: t('dashboard.charts.categoryEmpty'),
        legendEvents: t('dashboard.charts.legendEvents', {
          hours: Math.round(sumEventHours * 10) / 10,
        }),
        legendTasks: t('dashboard.charts.legendTasks', {
          hours: Math.round(sumTaskHours * 10) / 10,
        }),
        personalCalendar: t('dashboard.charts.categoryPersonal'),
        tasksCalendar: t('dashboard.charts.categoryTasks'),
        sharedCalendar: t('dashboard.charts.categoryShared'),
        otherCalendars: t('dashboard.charts.categoryOther'),
        linkedNotes: t('dashboard.notes.linkedLabel', { count: linkedNotes }),
        unlinkedNotes: t('dashboard.notes.unlinkedLabel', { count: unlinkedNotes }),
        friends: t('dashboard.connections.friends'),
        groups: t('dashboard.connections.groups'),
        incomingRequests: t('dashboard.export.incomingRequestsLabel'),
        outgoingRequests: t('dashboard.export.outgoingRequestsLabel'),
        messagesInRange: t('dashboard.charts.modeMessages'),
        titleCol: t('dashboard.export.colTitle'),
        typeCol: t('dashboard.export.colType'),
        timeCol: t('dashboard.export.colTime'),
        statusCol: t('dashboard.export.colStatus'),
        categoryCol: t('dashboard.export.colCategory'),
        hoursCol: t('dashboard.export.colHours'),
        percentCol: t('dashboard.export.colPercent'),
        weekdayCol: t('dashboard.export.colWeekday'),
        eventsHoursCol: t('dashboard.export.colEventsHours'),
        tasksHoursCol: t('dashboard.export.colTasksHours'),
        messagesCol: t('dashboard.export.colMessages'),
        typeEvent: t('dashboard.export.typeEvent'),
        typeTask: t('dashboard.export.typeTask'),
        typeHoliday: t('dashboard.export.typeHoliday'),
        statusCompleted: t('dashboard.export.statusCompleted'),
        statusPending: t('dashboard.export.statusPending'),
        statusOverdue: t('dashboard.export.statusOverdue'),
        emptyRow: t('dashboard.export.emptyRow'),
      },
    }

    const filenameFor = (extension: 'pdf' | 'xlsx' | 'csv') =>
      buildDashboardExportFilename({
        extension,
        preset: vm.preset,
        language,
        selectedYear: vm.selectedYear,
        selectedQuarter: vm.selectedQuarter,
        selectedQuarterYear: vm.selectedQuarterYear,
        customStartDate: vm.customStartDate,
        customEndDate: vm.customEndDate,
        exportedAt,
      })

    if (config.format === 'csv') {
      const csv = buildDashboardCsv(payload)
      const filename = filenameFor('csv')
      triggerCsvDownload(csv, filename)
      showToast(t('dashboard.export.csvDownloadedToast', { file: filename }), 'success')
      return
    }

    if (config.format === 'xlsx') {
      const filename = filenameFor('xlsx')
      showToast(t('dashboard.export.excelGeneratingToast'), 'info')
      try {
        await downloadDashboardExcel(payload, filename)
        showToast(t('dashboard.export.excelDownloadedToast', { file: filename }), 'success')
      } catch {
        showToast(t('dashboard.export.excelErrorToast'), 'error')
      }
      return
    }

    if (config.action === 'print') {
      const html = buildDashboardPrintHtml(payload, config)
      triggerPdfPrint(html)
      showToast(t('dashboard.export.pdfReadyToast'), 'info')
      return
    }

    const filename = filenameFor('pdf')
    showToast(t('dashboard.export.pdfGeneratingToast'), 'info')
    try {
      await downloadDashboardPdf(payload, config, filename)
      showToast(t('dashboard.export.pdfDownloadedToast', { file: filename }), 'success')
    } catch {
      showToast(t('dashboard.export.pdfErrorToast'), 'error')
    }
  }

  const presetButtonClass = (active: boolean) =>
    `flex h-8 w-full min-w-0 items-center justify-center rounded-lg px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:w-auto sm:px-2.5 sm:text-xs ${
      active
        ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
        : 'text-palette-900 hover:bg-palette-100 dark:text-slate-200 dark:hover:bg-white/10'
    }`

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-6">
      {/* 1. BALANCED TWO-ROW HEADER: TITLE + PAIRED ACTIONS, THEN RESPONSIVE DATE FILTER */}
      <section className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
            {t('dashboard.title')}
          </h1>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
            >
              <svg
                aria-hidden="true"
                className="size-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span>{t('dashboard.quickAction.export')}</span>
            </button>

            <Link
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto"
              to="/calendar?create=1"
            >
              <Icon className="size-4 shrink-0" name="plus" />
              <span>{t('dashboard.quickAction.calendar')}</span>
            </Link>
          </div>
        </div>

        <div className="flex items-center">
          <div
            role="group"
            aria-label={t('dashboard.filter.ariaLabel')}
            className="grid w-full grid-cols-3 gap-1 rounded-xl border border-palette-200/80 bg-white/80 p-1 dark:border-white/10 dark:bg-white/5 sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center"
          >
            <button
              type="button"
              onClick={() => vm.setPreset('today')}
              className={presetButtonClass(vm.preset === 'today')}
            >
              {t('dashboard.filter.today')}
            </button>
            <button
              type="button"
              onClick={() => vm.setPreset('7days')}
              className={presetButtonClass(vm.preset === '7days')}
            >
              {t('dashboard.filter.next7Days')}
            </button>
            <button
              type="button"
              onClick={() => vm.setPreset('month')}
              className={presetButtonClass(vm.preset === 'month')}
            >
              {t('dashboard.filter.thisMonth')}
            </button>
            <QuarterRangePopover
              active={vm.preset === 'quarter'}
              selectedQuarter={vm.selectedQuarter}
              selectedYear={vm.selectedQuarterYear}
              yearOptions={yearOptions}
              triggerClassName={presetButtonClass(vm.preset === 'quarter')}
              onApply={vm.applyQuarterRange}
            />
            <GlassSelect<string>
              ariaLabel={t('dashboard.filter.selectYearLabel')}
              className={`preset-pill-trigger ${vm.preset === 'year' ? 'is-active' : ''}`}
              menuClassName="hover-scrollbar glass-select-menu--compact"
              displayLabel={
                vm.preset === 'year'
                  ? t('dashboard.filter.yearOption', { year: vm.selectedYear })
                  : t('dashboard.filter.pastYears')
              }
              value={String(vm.selectedYear)}
              onChange={(val) => vm.applyYearRange(Number(val))}
              options={yearOptions}
            />
            <CustomRangePopover
              active={vm.preset === 'custom'}
              startDate={vm.customStartDate}
              endDate={vm.customEndDate}
              triggerClassName={presetButtonClass(vm.preset === 'custom')}
              onStartDateChange={vm.setCustomStartDate}
              onEndDateChange={vm.setCustomEndDate}
              onApply={vm.applyCustomRange}
            />
          </div>
        </div>
      </section>

      {/* 2. ROW 1: 4 HERO KPI CARDS (2x2 ON MOBILE) */}
      <section aria-label={t('dashboard.stats.ariaLabel')} className="space-y-3">
        {vm.stats.error && (
          <div className="content-card flex flex-wrap items-center justify-between gap-3 border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              {vm.stats.error}
            </p>
            <button
              type="button"
              onClick={vm.stats.retry}
              className="h-9 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700"
            >
              {retryLabel}
            </button>
          </div>
        )}
        {(!vm.stats.error || vm.stats.data) && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <KpiCard
                label={t('dashboard.stats.upcomingEvents')}
                metric={vm.stats.data?.upcomingEvents}
                loading={vm.stats.loading}
                onRetry={vm.stats.retry}
                retryLabel={retryLabel}
                icon="calendar"
                showSparkline
                subtext={t('dashboard.stats.hoursUnit', { hours: totalEventHours })}
              />
              <KpiCard
                label={t('dashboard.stats.deadlines')}
                metric={vm.stats.data?.deadlines}
                loading={vm.stats.loading}
                onRetry={vm.stats.retry}
                retryLabel={retryLabel}
                icon="clock"
                accentBarPercent={completionPercent}
                subtext={t('dashboard.stats.completionSubtext', {
                  percent: completionPercent,
                  completed: completedCount,
                  total: totalCompletionCount,
                })}
              />
              <KpiCard
                label={t('dashboard.stats.overdueTasks')}
                metric={vm.stats.data?.overdueTasks}
                loading={vm.stats.loading}
                onRetry={vm.stats.retry}
                retryLabel={retryLabel}
                icon="trendUp"
                valueClassName={overdueColorClass}
                subtext={overdueSubtext}
              />
              <KpiCard
                label={t('dashboard.stats.connections')}
                metric={vm.stats.data?.connections}
                loading={vm.stats.loading}
                onRetry={vm.stats.retry}
                retryLabel={retryLabel}
                icon="chat"
                subtext={t('dashboard.stats.connectionsSubtext', {
                  groups: vm.connections.data.groupsCount,
                  pending: pendingRequestsTotal,
                })}
              />
            </div>
          </>
        )}
      </section>

      {/* 3. ROW 2: ANALYTICS CHARTS (7 COLS + 5 COLS) */}
      <section
        aria-label={t('dashboard.charts.ariaLabel')}
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <article className="content-card flex flex-col gap-4 p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
                {t('dashboard.charts.activityTitle')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {vm.chartMode === 'calendar'
                  ? t('dashboard.charts.activitySubtitleCalendar')
                  : t('dashboard.charts.activitySubtitleMessages')}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={t('dashboard.charts.modeLabel')}
              className="inline-flex items-center gap-1 rounded-xl bg-palette-100/80 p-1 dark:bg-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={vm.chartMode === 'calendar'}
                onClick={() => vm.setChartMode('calendar')}
                className={`h-8 rounded-lg px-2.5 text-xs font-bold transition ${
                  vm.chartMode === 'calendar'
                    ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                    : 'text-slate-600 hover:text-palette-900 dark:text-slate-300'
                }`}
              >
                {t('dashboard.charts.modeCalendar')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={vm.chartMode === 'messages'}
                onClick={() => vm.setChartMode('messages')}
                className={`h-8 rounded-lg px-2.5 text-xs font-bold transition ${
                  vm.chartMode === 'messages'
                    ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                    : 'text-slate-600 hover:text-palette-900 dark:text-slate-300'
                }`}
              >
                {t('dashboard.charts.modeMessages')}
              </button>
            </div>
          </div>

          {vm.analytics.error && (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.analytics.error}</span>
              <button
                type="button"
                onClick={vm.analytics.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          )}
          {vm.analytics.loading && !analytics ? (
            <p className="py-12 text-center text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : (!vm.analytics.error || analytics) && (
            <div className="flex flex-1 flex-col justify-between gap-3">
              <DailyActivityBarChart
                items={analytics?.dailyActivity ?? []}
                mode={vm.chartMode}
                getDayLabel={(dayKey) => t(weekdayTranslationKey(dayKey))}
                emptyLabel={t('dashboard.charts.activityEmpty')}
                ariaLabel={t('dashboard.charts.activityTitle')}
              />
              <div className="flex flex-wrap items-center gap-4 border-t border-palette-200/60 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <span className="size-2.5 rounded-sm bg-palette-900 dark:bg-palette-200" />
                  {vm.chartMode === 'calendar'
                    ? t('dashboard.charts.legendEvents', {
                        hours: Math.round(sumEventHours * 10) / 10,
                      })
                    : t('dashboard.charts.legendGroupMsgs', {
                        count: analytics?.messagingSummary.groupMessages ?? 0,
                      })}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="size-2.5 rounded-sm bg-amber-500 dark:bg-amber-400" />
                  {vm.chartMode === 'calendar'
                    ? t('dashboard.charts.legendTasks', {
                        hours: Math.round(sumTaskHours * 10) / 10,
                      })
                    : t('dashboard.charts.legendDirectMsgs', {
                        count: analytics?.messagingSummary.directMessages ?? 0,
                      })}
                </span>
              </div>
            </div>
          )}
        </article>

        <article className="content-card flex flex-col gap-4 p-4 sm:p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.charts.categoryTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.charts.categorySubtitle')}
            </p>
          </div>

          {vm.analytics.error && (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.analytics.error}</span>
              <button
                type="button"
                onClick={vm.analytics.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          )}
          {vm.analytics.loading && !analytics ? (
            <p className="py-12 text-center text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : (vm.analytics.error && !analytics) ? null : (analytics?.categoryBreakdown.length ?? 0) === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12 text-center text-xs text-slate-500">
              {t('dashboard.charts.categoryEmpty')}
            </div>
          ) : (
            <CategoryDonut
              categories={analytics?.categoryBreakdown ?? []}
              totalHours={totalEventHours}
              totalLabel={t('dashboard.charts.categoryTotal')}
              personalLabel={t('dashboard.charts.categoryPersonal')}
              tasksLabel={t('dashboard.charts.categoryTasks')}
              sharedLabel={t('dashboard.charts.categoryShared')}
              otherLabel={t('dashboard.charts.categoryOther')}
            />
          )}
        </article>
      </section>

      {/* 4. ROW 3: UPCOMING EVENTS + DEADLINES & OVERDUE */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="content-card flex flex-col gap-3 p-4 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-palette-200/70 pb-3 dark:border-white/10">
            <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.section.upcomingEvents')}
            </h2>
            <Link
              className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
              to="/calendar"
            >
              {t('dashboard.section.openCalendar')}
            </Link>
          </div>

          {vm.upcomingEvents.error ? (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.upcomingEvents.error}</span>
              <button
                type="button"
                onClick={vm.upcomingEvents.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          ) : vm.upcomingEvents.loading ? (
            <p className="text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : vm.upcomingEvents.data.length === 0 ? (
            <p className="text-xs text-slate-500">{t('dashboard.section.emptyEvents')}</p>
          ) : (
            <div className="space-y-2">
              {vm.upcomingEvents.data.slice(0, 6).map((ev) => (
                <Link
                  key={ev.id}
                  to={
                    ev.eventId
                      ? `/calendar?linkedEventId=${encodeURIComponent(ev.eventId)}`
                      : '/calendar'
                  }
                  className="flex items-center justify-between gap-3 rounded-xl border border-palette-200/60 bg-white/60 p-3 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-palette-100 px-2 py-0.5 text-[11px] font-bold text-palette-700 dark:bg-white/10 dark:text-palette-200">
                        {ev.entryType === 'holiday'
                          ? t('dashboard.badge.holiday')
                          : ev.entryType === 'task'
                            ? t('dashboard.badge.task')
                            : ev.isGuest
                              ? t('dashboard.badge.guest')
                              : t('dashboard.badge.event')}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDateTime(ev.startAt, dateLocale, ev.allDay)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-palette-950 dark:text-white">
                      {ev.title}
                    </p>
                  </div>
                  <Icon className="size-4 shrink-0 text-palette-600 dark:text-palette-300" name="arrowRight" />
                </Link>
              ))}
            </div>
          )}
        </article>

        <div className="space-y-4 lg:col-span-5">
          <article className="content-card flex flex-col gap-3 p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-palette-200/70 pb-3 dark:border-white/10">
              <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
                {t('dashboard.section.deadlines')}
              </h2>
              <Link
                className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
                to="/calendar"
              >
                {t('dashboard.section.details')}
              </Link>
            </div>
            {vm.deadlines.error ? (
              <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                <span>{vm.deadlines.error}</span>
                <button
                  type="button"
                  onClick={vm.deadlines.retry}
                  className="h-8 px-2 font-bold underline"
                >
                  {retryLabel}
                </button>
              </div>
            ) : vm.deadlines.loading ? (
              <p className="text-xs text-slate-500">{t('dashboard.loading')}</p>
            ) : vm.deadlines.data.length === 0 ? (
              <p className="text-xs text-slate-500">{t('dashboard.section.emptyDeadlines')}</p>
            ) : (
              <div className="space-y-2">
                {vm.deadlines.data.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    to={
                      item.eventId
                        ? `/calendar?linkedEventId=${encodeURIComponent(item.eventId)}`
                        : '/calendar'
                    }
                    className="block rounded-xl border border-palette-200/50 bg-white/50 p-2.5 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <p className="truncate text-sm font-bold text-palette-950 dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {t('dashboard.label.dueAt', {
                        time: formatDateTime(item.endAt, dateLocale, item.allDay),
                      })}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </article>

          <article className="content-card flex flex-col gap-3 p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-palette-200/70 pb-3 dark:border-white/10">
              <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
                {t('dashboard.section.overdueTasks')}
              </h2>
              <Link
                className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
                to="/calendar"
              >
                {t('dashboard.section.handle')}
              </Link>
            </div>
            {vm.overdueTasks.error ? (
              <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                <span>{vm.overdueTasks.error}</span>
                <button
                  type="button"
                  onClick={vm.overdueTasks.retry}
                  className="h-8 px-2 font-bold underline"
                >
                  {retryLabel}
                </button>
              </div>
            ) : vm.overdueTasks.loading ? (
              <p className="text-xs text-slate-500">{t('dashboard.loading')}</p>
            ) : vm.overdueTasks.data.length === 0 ? (
              <p className="text-xs text-slate-500">{t('dashboard.section.emptyOverdue')}</p>
            ) : (
              <div className="space-y-2">
                {vm.overdueTasks.data.slice(0, 4).map((task) => (
                  <Link
                    key={task.id}
                    to={
                      task.eventId
                        ? `/calendar?linkedEventId=${encodeURIComponent(task.eventId)}`
                        : '/calendar'
                    }
                    className="block rounded-xl border border-rose-200/70 bg-rose-50/40 p-2.5 transition hover:bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20"
                  >
                    <p className="truncate text-sm font-bold text-rose-900 dark:text-rose-200">
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-rose-600 tabular-nums dark:text-rose-400">
                      {t('dashboard.label.overdueAt', {
                        time: formatDateTime(task.endAt, dateLocale, task.allDay),
                      })}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </article>
        </div>
      </section>

      {/* 5. ROW 4: 3 EQUAL CARDS (CONNECTIONS & CHAT, RECENT NOTES, 28-DAY HEATMAP) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Card 1: Connections & Chat Summary */}
        <article className="content-card flex h-full flex-col gap-3 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-palette-200/70 pb-3 dark:border-white/10">
            <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.section.connectionsTitle')}
            </h2>
            <Link
              className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
              to="/chat"
            >
              {t('dashboard.section.openChat')}
            </Link>
          </div>

          {vm.connections.error ? (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.connections.error}</span>
              <button
                type="button"
                onClick={vm.connections.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          ) : vm.connections.loading ? (
            <p className="text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : (
            <div className="hover-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto pr-0.5 max-h-[340px]">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span>
                    {t('dashboard.connections.incoming', {
                      count: vm.connections.data.incomingRequestsCount,
                    })}
                  </span>
                  <Link className="text-palette-700 hover:underline dark:text-palette-200" to="/chat/requests">
                    {t('dashboard.connections.viewRequests')}
                  </Link>
                </div>
                {vm.connections.data.incomingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500">{t('dashboard.connections.emptyIncoming')}</p>
                ) : (
                  <div className="space-y-2">
                    {vm.connections.data.incomingRequests.map((req) => {
                      const busy = vm.processingRequestId === req.id
                      return (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-palette-200/60 bg-white/60 px-2.5 py-2 dark:border-white/10 dark:bg-white/5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {renderAvatar(req.avatarUrl, req.fullName)}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-palette-950 dark:text-white">
                                {req.fullName}
                              </p>
                              <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                @{req.username}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void vm.acceptFriendRequest(req.id)}
                              className="h-7 rounded-lg bg-palette-700 px-2.5 text-[11px] font-bold text-white transition hover:bg-palette-900 disabled:opacity-50"
                            >
                              {t('dashboard.connections.accept')}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void vm.declineFriendRequest(req.id)}
                              className="h-7 rounded-lg border border-palette-200/80 bg-white/80 px-2 text-[11px] font-bold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-rose-950/30"
                            >
                              {t('dashboard.connections.decline')}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-palette-200/60 pt-2.5 dark:border-white/10">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t('dashboard.connections.outgoing', {
                    count: vm.connections.data.outgoingRequestsCount,
                  })}
                </p>
                {vm.connections.data.outgoingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500">{t('dashboard.connections.emptyOutgoing')}</p>
                ) : (
                  <div className="space-y-2">
                    {vm.connections.data.outgoingRequests.map((req) => {
                      const busy = vm.processingRequestId === req.id
                      return (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-palette-200/60 bg-white/60 px-2.5 py-2 dark:border-white/10 dark:bg-white/5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {renderAvatar(req.avatarUrl, req.fullName)}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-palette-950 dark:text-white">
                                {req.fullName}
                              </p>
                              <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                @{req.username}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void vm.revokeFriendRequest(req.id)}
                            className="h-7 shrink-0 rounded-lg border border-palette-200/80 bg-white/80 px-2.5 text-[11px] font-bold text-palette-900 transition hover:bg-palette-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                          >
                            {t('dashboard.connections.revoke')}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </article>

        {/* Card 2: Recent Notes */}
        <article className="content-card flex h-full flex-col gap-3 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-palette-200/70 pb-3 dark:border-white/10">
            <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.section.recentNotes')}
            </h2>
            <Link
              className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
              to="/notes"
            >
              {t('dashboard.section.viewAll')}
            </Link>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.notes.linkedPercent', { percent: linkedPercent })}
            </p>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-palette-100 dark:bg-white/10">
              <div
                className="h-full bg-palette-900 dark:bg-palette-200"
                style={{ width: `${linkedPercent}%` }}
              />
              <div
                className="h-full bg-amber-500 dark:bg-amber-400"
                style={{ width: `${100 - linkedPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-palette-900 dark:text-palette-200">
                {t('dashboard.notes.linkedLabel', { count: linkedNotes })}
              </span>
              <span className="text-amber-700 dark:text-amber-300">
                {t('dashboard.notes.unlinkedLabel', { count: unlinkedNotes })}
              </span>
            </div>
          </div>

          {vm.recentNotes.error ? (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.recentNotes.error}</span>
              <button
                type="button"
                onClick={vm.recentNotes.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          ) : vm.recentNotes.loading ? (
            <p className="text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : vm.recentNotes.data.length === 0 ? (
            <p className="text-xs text-slate-500">{t('dashboard.section.emptyNotes')}</p>
          ) : (
            <div className="space-y-2">
              {vm.recentNotes.data.map((note) => (
                <Link
                  key={note.id}
                  to={`/notes/${encodeURIComponent(note.id)}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-palette-200/50 bg-white/50 p-2.5 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <span className="truncate text-sm font-bold text-palette-950 dark:text-white">
                    {resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDateTime(note.updatedAt, dateLocale)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </article>

        {/* Card 3: Activity Log (Month / Year Calendar) */}
        <article className="content-card flex h-full flex-col gap-3 p-4 sm:p-6 md:col-span-2 lg:col-span-1">
          <div className="flex flex-col gap-2.5 border-b border-palette-200/70 pb-3 dark:border-white/10">
            <div>
              <h2 className="text-base font-extrabold text-palette-900 dark:text-white">
                {t('dashboard.section.heatmapTitle')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('dashboard.section.heatmapSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <GlassSelect<'month' | 'year'>
                ariaLabel={t('dashboard.activity.modeLabel')}
                className="glass-select-trigger--compact min-w-[106px]"
                menuClassName="hover-scrollbar glass-select-menu--compact"
                value={vm.activityMode}
                onChange={(val) => {
                  vm.setActivityMode(val)
                  setSelectedActivityKey(null)
                }}
                options={activityModeOptions}
              />
              {vm.activityMode === 'month' && (
                <GlassSelect<string>
                  ariaLabel={t('dashboard.activity.selectMonth')}
                  className="glass-select-trigger--compact min-w-[96px]"
                  menuClassName="hover-scrollbar glass-select-menu--compact"
                  value={String(vm.activityMonth)}
                  onChange={(val) => {
                    vm.setActivityMonth(Number(val))
                    setSelectedActivityKey(null)
                  }}
                  options={monthOptions}
                />
              )}
              <GlassSelect<string>
                ariaLabel={t('dashboard.activity.selectYear')}
                className="glass-select-trigger--compact min-w-[104px]"
                menuClassName="hover-scrollbar glass-select-menu--compact"
                value={String(vm.activityYear)}
                onChange={(val) => {
                  vm.setActivityYear(Number(val))
                  setSelectedActivityKey(null)
                }}
                options={yearOptions}
              />
            </div>
          </div>

          {vm.activityLog.error ? (
            <div className="flex items-center justify-between rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{vm.activityLog.error}</span>
              <button
                type="button"
                onClick={vm.activityLog.retry}
                className="h-8 px-2 font-bold underline"
              >
                {retryLabel}
              </button>
            </div>
          ) : vm.activityLog.loading || !vm.activityLog.data ? (
            <p className="py-8 text-center text-xs text-slate-500">{t('dashboard.loading')}</p>
          ) : vm.activityLog.data.mode === 'month' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
                {WEEKDAY_KEYS.map((dayKey) => (
                  <span key={dayKey}>{t(weekdayTranslationKey(dayKey))}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1" role="grid" aria-label={t('dashboard.section.heatmapTitle')}>
                {Array.from({ length: vm.activityLog.data.leadingEmptyDays }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-7" aria-hidden="true" />
                ))}
                {vm.activityLog.data.days.map((cell) => {
                  const isSelected = selectedActivityKey === cell.date
                  const levelClass =
                    cell.level === 0
                      ? 'bg-palette-100/70 text-slate-500 dark:bg-white/5 dark:text-slate-400'
                      : cell.level === 1
                        ? 'bg-palette-200 text-palette-950 dark:bg-palette-700/40 dark:text-white'
                        : cell.level === 2
                          ? 'bg-palette-500 text-white dark:bg-palette-700/75 dark:text-white'
                          : 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() =>
                        setSelectedActivityKey((prev) => (prev === cell.date ? null : cell.date))
                      }
                      title={t('dashboard.activity.dayDetail', {
                        date: cell.date,
                        tasks: cell.completedTasks,
                        notes: cell.editedNotes,
                      })}
                      aria-pressed={isSelected}
                      className={`grid h-7 w-full place-items-center rounded-md text-[11px] font-bold tabular-nums transition hover:brightness-95 ${levelClass} ${
                        isSelected ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                      }`}
                    >
                      {cell.dayNumber}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="grid" aria-label={t('dashboard.section.heatmapTitle')}>
              {vm.activityLog.data.months.map((mCell) => {
                const key = `month-${mCell.month}`
                const isSelected = selectedActivityKey === key
                const levelClass =
                  mCell.level === 0
                    ? 'bg-palette-100/70 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                    : mCell.level === 1
                      ? 'bg-palette-200 text-palette-950 dark:bg-palette-700/40 dark:text-white'
                      : mCell.level === 2
                        ? 'bg-palette-500 text-white dark:bg-palette-700/75 dark:text-white'
                        : 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedActivityKey((prev) => (prev === key ? null : key))}
                    title={t('dashboard.activity.monthDetail', {
                      month: mCell.month,
                      year: vm.activityLog.data!.year,
                      tasks: mCell.completedTasks,
                      notes: mCell.editedNotes,
                    })}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 transition hover:brightness-95 ${levelClass} ${
                      isSelected ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                    }`}
                  >
                    <span className="text-[11px] font-bold">
                      {t('dashboard.activity.monthOption', { month: mCell.month })}
                    </span>
                    <span className="text-sm font-black tabular-nums">{mCell.count}</span>
                  </button>
                )
              })}
            </div>
          )}

          {(() => {
            const log = vm.activityLog.data
            const selectedDay =
              log?.mode === 'month'
                ? log.days.find((d) => d.date === selectedActivityKey)
                : undefined
            const selectedMonth =
              log?.mode === 'year'
                ? log.months.find((m) => `month-${m.month}` === selectedActivityKey)
                : undefined

            return (
              <div className="mt-auto space-y-2 border-t border-palette-200/60 pt-2.5 dark:border-white/10">
                <p className="text-xs font-semibold text-palette-900 dark:text-slate-200">
                  {selectedDay
                    ? t('dashboard.activity.dayDetail', {
                        date: selectedDay.date,
                        tasks: selectedDay.completedTasks,
                        notes: selectedDay.editedNotes,
                      })
                    : selectedMonth && log
                      ? t('dashboard.activity.monthDetail', {
                          month: selectedMonth.month,
                          year: log.year,
                          tasks: selectedMonth.completedTasks,
                          notes: selectedMonth.editedNotes,
                        })
                      : t('dashboard.activity.clickHint')}
                </p>
                <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{t('dashboard.heatmap.less')}</span>
                  <span className="size-3 rounded-xs bg-palette-100/70 dark:bg-white/5" />
                  <span className="size-3 rounded-xs bg-palette-200 dark:bg-palette-700/40" />
                  <span className="size-3 rounded-xs bg-palette-500 dark:bg-palette-700/75" />
                  <span className="size-3 rounded-xs bg-palette-900 dark:bg-palette-200" />
                  <span>{t('dashboard.heatmap.more')}</span>
                </div>
              </div>
            )
          })()}
        </article>
      </section>

      <DashboardExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onExport={handleExport}
      />
    </div>
  )
}
