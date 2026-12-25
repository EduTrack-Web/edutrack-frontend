import type {
  DashboardDateRangeQuery,
  DashboardEventItemDto,
  DashboardNoteItemDto,
  DashboardStatsDto,
} from '@/modules/dashboard/models/dashboard.types'
import type { DashboardNoteChangedPayload } from '@/modules/dashboard/services/dashboardSocket'

export type StoredRangePreset = 'today' | '7days' | 'month' | 'quarter' | 'year' | 'custom'
export type StoredChartMode = 'calendar' | 'messages'
export type StoredActivityMode = 'month' | 'year'

export interface PersistedDashboardFilters {
  preset: StoredRangePreset
  chartMode: StoredChartMode
  customStartDate: string
  customEndDate: string
  selectedYear: number
  selectedQuarter: number
  selectedQuarterYear: number
  activityMode: StoredActivityMode
  activityYear: number
  activityMonth: number
}

export const isValidCustomDateRange = (startDateStr: string, endDateStr: string): boolean => {
  if (!startDateStr || !endDateStr) return false
  const start = new Date(startDateStr)
  const end = new Date(endDateStr)
  return !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end
}

export const isEmptyPeriodStats = (
  loading: boolean,
  error: string | null,
  stats: DashboardStatsDto | null,
): boolean =>
  Boolean(
    !loading &&
      !error &&
      stats &&
      stats.upcomingEvents.error === null &&
      stats.deadlines.error === null &&
      stats.upcomingEvents.value === 0 &&
      stats.deadlines.value === 0,
  )

export const pickUpcomingEvents = (
  events: readonly DashboardEventItemDto[],
  limit: number,
  now = Date.now(),
): DashboardEventItemDto[] => events.filter((event) => Date.parse(event.endAt) >= now).slice(0, limit)

export const applyRealtimeNoteChange = (
  prev: readonly DashboardNoteItemDto[],
  payload: DashboardNoteChangedPayload,
): DashboardNoteItemDto[] => {
  if (
    (payload.action === 'created' ||
      payload.action === 'updated' ||
      payload.action === 'restored') &&
    payload.title &&
    payload.updatedAt
  ) {
    const filtered = prev.filter((item) => item.id !== payload.noteId)
    return [
      { id: payload.noteId, title: payload.title, updatedAt: payload.updatedAt },
      ...filtered,
    ].slice(0, 5)
  }

  if (payload.action === 'trashed' || payload.action === 'deleted') {
    return prev.filter((item) => item.id !== payload.noteId)
  }

  return [...prev]
}

export interface CalendarPickerDay {
  date: string
  dayNumber: number
  inCurrentMonth: boolean
}

const pad2 = (n: number): string => String(n).padStart(2, '0')

export const toLocalIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`

export const formatIsoDateDisplay = (iso: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return ''
  return `${match[3]}/${match[2]}/${match[1]}`
}

export const buildCalendarMonthGrid = (year: number, month: number): CalendarPickerDay[] => {
  const firstOfMonth = new Date(year, month - 1, 1)
  const firstDow = firstOfMonth.getDay()
  const leading = firstDow === 0 ? 6 : firstDow - 1
  const daysInMonth = new Date(year, month, 0).getDate()
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7
  const cells: CalendarPickerDay[] = []

  for (let idx = 0; idx < totalCells; idx += 1) {
    const cellDate = new Date(year, month - 1, 1 - leading + idx)
    cells.push({
      date: toLocalIsoDate(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month - 1 && cellDate.getFullYear() === year,
    })
  }
  return cells
}

export interface FloatingBoxRect {
  left: number
  top: number
  width: number
  maxHeight: number
}

export const computeFloatingPosition = (
  triggerRect: { left: number; top: number; bottom: number; width: number },
  viewport: { width: number; height: number },
  desiredWidth: number,
  desiredHeight: number,
  minWidth = 176,
): FloatingBoxRect => {
  const margin = 12
  const availableW = Math.max(160, viewport.width - margin * 2)
  const width = Math.min(Math.max(triggerRect.width, desiredWidth, minWidth), availableW)
  const left = Math.min(Math.max(margin, triggerRect.left), Math.max(margin, viewport.width - width - margin))
  const fitsBelow = triggerRect.bottom + 8 + desiredHeight <= viewport.height - margin
  const top = fitsBelow
    ? triggerRect.bottom + 8
    : Math.max(margin, triggerRect.top - desiredHeight - 8)
  const maxHeight = Math.max(180, viewport.height - top - margin)
  return { left, top, width, maxHeight }
}

const formatLocalDateByLocale = (date: Date, locale: string): string =>
  date.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

export interface ExplicitPeriodParams {
  preset: 'today' | '7days' | 'month' | 'quarter' | 'year' | 'custom'
  selectedYear: number
  selectedQuarter: number
  selectedQuarterYear: number
  customStartDate: string
  customEndDate: string
  locale: string
  labels: {
    today: string
    next7Days: string
    monthLabel: (month: number, year: number) => string
    quarterLabel: (quarter: number, year: number) => string
    yearLabel: (year: number) => string
  }
  now?: Date
}

export const formatExplicitPeriodRange = ({
  preset,
  selectedYear,
  selectedQuarter,
  selectedQuarterYear,
  customStartDate,
  customEndDate,
  locale,
  labels,
  now = new Date(),
}: ExplicitPeriodParams): string => {
  if (preset === 'today') {
    return `${labels.today} (${formatLocalDateByLocale(now, locale)})`
  }
  if (preset === '7days') {
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    return `${labels.next7Days} (${formatLocalDateByLocale(now, locale)} – ${formatLocalDateByLocale(end, locale)})`
  }
  if (preset === 'month') {
    const y = now.getFullYear()
    const m = now.getMonth() + 1
    const start = new Date(y, m - 1, 1)
    const end = new Date(y, m, 0)
    return `${labels.monthLabel(m, y)} (${formatLocalDateByLocale(start, locale)} – ${formatLocalDateByLocale(end, locale)})`
  }
  if (preset === 'quarter') {
    const startMonth = (selectedQuarter - 1) * 3 + 1
    const start = new Date(selectedQuarterYear, startMonth - 1, 1)
    const end = new Date(selectedQuarterYear, startMonth + 2, 0)
    return `${labels.quarterLabel(selectedQuarter, selectedQuarterYear)} (${formatLocalDateByLocale(start, locale)} – ${formatLocalDateByLocale(end, locale)})`
  }
  if (preset === 'year') {
    const start = new Date(selectedYear, 0, 1)
    const end = new Date(selectedYear, 11, 31)
    return `${labels.yearLabel(selectedYear)} (${formatLocalDateByLocale(start, locale)} – ${formatLocalDateByLocale(end, locale)})`
  }
  const parsedStart = customStartDate ? new Date(`${customStartDate}T12:00:00`) : null
  const parsedEnd = customEndDate ? new Date(`${customEndDate}T12:00:00`) : null
  const startLabel =
    parsedStart && !Number.isNaN(parsedStart.getTime())
      ? formatLocalDateByLocale(parsedStart, locale)
      : '...'
  const endLabel =
    parsedEnd && !Number.isNaN(parsedEnd.getTime())
      ? formatLocalDateByLocale(parsedEnd, locale)
      : '...'
  return `${startLabel} – ${endLabel}`
}

const VALID_PRESETS = new Set<StoredRangePreset>([
  'today',
  '7days',
  'month',
  'quarter',
  'year',
  'custom',
])
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const isIntegerInRange = (val: unknown, min: number, max: number): val is number =>
  typeof val === 'number' && Number.isInteger(val) && val >= min && val <= max

export const getDashboardFilterStorageKey = (userId?: string | null): string =>
  `edutrack:dashboard-filters:${userId?.trim() || 'anonymous'}`

export const getDefaultDashboardFilters = (now = new Date()): PersistedDashboardFilters => {
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const quarter = Math.floor((month - 1) / 3) + 1
  return {
    preset: 'today',
    chartMode: 'calendar',
    customStartDate: '',
    customEndDate: '',
    selectedYear: year,
    selectedQuarter: quarter,
    selectedQuarterYear: year,
    activityMode: 'month',
    activityYear: year,
    activityMonth: month,
  }
}

export const loadDashboardFilters = (
  storageKey: string,
  now = new Date(),
): PersistedDashboardFilters => {
  const defaults = getDefaultDashboardFilters(now)
  if (typeof window === 'undefined') return defaults

  try {
    const raw = window.sessionStorage.getItem(storageKey)
    if (!raw) return defaults
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return defaults

    const obj = parsed as Record<string, unknown>
    const rawPreset = obj.preset
    let preset: StoredRangePreset =
      typeof rawPreset === 'string' && VALID_PRESETS.has(rawPreset as StoredRangePreset)
        ? (rawPreset as StoredRangePreset)
        : defaults.preset

    const customStartDate =
      typeof obj.customStartDate === 'string' && ISO_DATE_RE.test(obj.customStartDate)
        ? obj.customStartDate
        : ''
    const customEndDate =
      typeof obj.customEndDate === 'string' && ISO_DATE_RE.test(obj.customEndDate)
        ? obj.customEndDate
        : ''

    if (preset === 'custom' && !isValidCustomDateRange(customStartDate, customEndDate)) {
      preset = defaults.preset
    }

    return {
      preset,
      chartMode: obj.chartMode === 'messages' ? 'messages' : 'calendar',
      customStartDate,
      customEndDate,
      selectedYear: isIntegerInRange(obj.selectedYear, 2000, 2100)
        ? obj.selectedYear
        : defaults.selectedYear,
      selectedQuarter: isIntegerInRange(obj.selectedQuarter, 1, 4)
        ? obj.selectedQuarter
        : defaults.selectedQuarter,
      selectedQuarterYear: isIntegerInRange(obj.selectedQuarterYear, 2000, 2100)
        ? obj.selectedQuarterYear
        : defaults.selectedQuarterYear,
      activityMode: obj.activityMode === 'year' ? 'year' : 'month',
      activityYear: isIntegerInRange(obj.activityYear, 2000, 2100)
        ? obj.activityYear
        : defaults.activityYear,
      activityMonth: isIntegerInRange(obj.activityMonth, 1, 12)
        ? obj.activityMonth
        : defaults.activityMonth,
    }
  } catch {
    return defaults
  }
}

export const saveDashboardFilters = (
  storageKey: string,
  filters: PersistedDashboardFilters,
): void => {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(filters))
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export const buildQueryFromFilters = (
  filters: PersistedDashboardFilters,
): DashboardDateRangeQuery => {
  switch (filters.preset) {
    case '7days':
      return { preset: '7days' }
    case 'month':
      return { preset: 'month' }
    case 'quarter':
      return { quarter: filters.selectedQuarter, year: filters.selectedQuarterYear }
    case 'year':
      return { year: filters.selectedYear }
    case 'custom':
      return isValidCustomDateRange(filters.customStartDate, filters.customEndDate)
        ? { startDate: filters.customStartDate, endDate: filters.customEndDate }
        : { preset: 'today' }
    case 'today':
    default:
      return { preset: 'today' }
  }
}
