import type {
  DashboardAnalyticsDto,
  DashboardConnectionsSummaryDto,
  DashboardEventItemDto,
  DashboardNoteItemDto,
  DashboardStatsDto,
  DashboardWeekdayKey,
} from '@/modules/dashboard/models/dashboard.types'

export type ExportFormat = 'pdf' | 'xlsx' | 'csv'
export type PdfExportAction = 'download' | 'print'
export type PaperSize = 'A4' | 'A5' | 'Letter'
export type PaperOrientation = 'portrait' | 'landscape'
export type MarginPreset = 'normal' | 'narrow' | 'wide' | 'custom'

export interface PageMarginsMm {
  top: number
  right: number
  bottom: number
  left: number
}

export interface DashboardExportConfig {
  format: ExportFormat
  action?: PdfExportAction
  paperSize: PaperSize
  orientation: PaperOrientation
  marginPreset: MarginPreset
  customMargins: PageMarginsMm
  includeHeaderFooter: boolean
}

export interface DashboardExportLabels {
  reportTitle: string
  exportedBy: string
  period: string
  generatedAt: string
  upcomingEvents: string
  deadlines: string
  overdueTasks: string
  connections: string
  recentNotes: string
  totalHours: string
  completionRate: string
  chartActivityTitle: string
  chartCategoryTitle: string
  sheetSummaryTitle: string
  sheetActivityTitle: string
  sheetCategoryTitle: string
  sheetTabName: string
  totalLabel: string
  notesSummaryTitle: string
  chartActivityEmpty: string
  chartCategoryEmpty: string
  legendEvents: string
  legendTasks: string
  personalCalendar: string
  tasksCalendar: string
  sharedCalendar: string
  otherCalendars: string
  linkedNotes: string
  unlinkedNotes: string
  friends: string
  groups: string
  incomingRequests: string
  outgoingRequests: string
  messagesInRange: string
  titleCol: string
  typeCol: string
  timeCol: string
  statusCol: string
  categoryCol: string
  hoursCol: string
  percentCol: string
  weekdayCol: string
  eventsHoursCol: string
  tasksHoursCol: string
  messagesCol: string
  typeEvent: string
  typeTask: string
  typeHoliday: string
  statusCompleted: string
  statusPending: string
  statusOverdue: string
  emptyRow: string
}

export interface DashboardExportPayload {
  userName: string
  username: string
  periodLabel: string
  exportedAt: Date
  locale: string
  weekdayNames?: Record<DashboardWeekdayKey, string>
  stats: DashboardStatsDto | null
  analytics: DashboardAnalyticsDto | null
  upcomingEvents: DashboardEventItemDto[]
  deadlines: DashboardEventItemDto[]
  overdueTasks: DashboardEventItemDto[]
  recentNotes: DashboardNoteItemDto[]
  connections: DashboardConnectionsSummaryDto
  labels: DashboardExportLabels
}

const DEFAULT_WEEKDAY_NAMES: Record<DashboardWeekdayKey, string> = {
  mon: 'T2',
  tue: 'T3',
  wed: 'T4',
  thu: 'T5',
  fri: 'T6',
  sat: 'T7',
  sun: 'CN',
}

const clampMargin = (val: number): number => {
  if (!Number.isFinite(val)) return 20
  return Math.min(50, Math.max(5, Math.round(val)))
}

export const resolveExportMargins = (config: DashboardExportConfig): PageMarginsMm => {
  switch (config.marginPreset) {
    case 'narrow':
      return { top: 10, right: 10, bottom: 10, left: 10 }
    case 'wide':
      return { top: 25, right: 25, bottom: 25, left: 25 }
    case 'custom':
      return {
        top: clampMargin(config.customMargins.top),
        right: clampMargin(config.customMargins.right),
        bottom: clampMargin(config.customMargins.bottom),
        left: clampMargin(config.customMargins.left),
      }
    case 'normal':
    default:
      return { top: 20, right: 20, bottom: 20, left: 20 }
  }
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const csvCell = (value: string | number): string => {
  const str = String(value ?? '')
  return `"${str.replace(/"/g, '""')}"`
}

export const formatExportTimestamp = (iso: string, locale: string, allDay?: boolean): string => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  if (allDay) {
    return d.toLocaleDateString(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }
  return d.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export interface ExportFilenameParams {
  extension: ExportFormat
  preset: 'today' | '7days' | 'month' | 'quarter' | 'year' | 'custom'
  language: 'VI' | 'EN'
  selectedYear: number
  selectedQuarter: number
  selectedQuarterYear: number
  customStartDate: string
  customEndDate: string
  exportedAt: Date
  now?: Date
}

const pad2 = (n: number): string => String(n).padStart(2, '0')

const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

const formatDmyHyphen = (d: Date): string =>
  `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`

const isoToDmyHyphen = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : 'custom'
}

const resolveExportPeriodPart = ({
  preset,
  language,
  selectedYear,
  selectedQuarter,
  selectedQuarterYear,
  customStartDate,
  customEndDate,
  now,
}: Omit<ExportFilenameParams, 'extension' | 'exportedAt'> & { now: Date }): string => {
  const isEn = language === 'EN'
  if (preset === 'today') {
    const d = now.getDate()
    const m = now.getMonth()
    const y = now.getFullYear()
    return isEn
      ? `Report ${d} ${EN_SHORT_MONTHS[m] ?? String(m + 1)} ${y}`
      : `Báo cáo ngày ${d} tháng ${m + 1} năm ${y}`
  }
  if (preset === '7days') {
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    return isEn
      ? `Report 7 days ${formatDmyHyphen(now)} to ${formatDmyHyphen(end)}`
      : `Báo cáo 7 ngày từ ${formatDmyHyphen(now)} đến ${formatDmyHyphen(end)}`
  }
  if (preset === 'month') {
    const m = now.getMonth()
    const y = now.getFullYear()
    return isEn
      ? `Report ${EN_SHORT_MONTHS[m] ?? String(m + 1)} ${y}`
      : `Báo cáo tháng ${m + 1} năm ${y}`
  }
  if (preset === 'quarter') {
    return isEn
      ? `Report Q${selectedQuarter} ${selectedQuarterYear}`
      : `Báo cáo quý ${selectedQuarter} năm ${selectedQuarterYear}`
  }
  if (preset === 'year') {
    return isEn ? `Report ${selectedYear}` : `Báo cáo năm ${selectedYear}`
  }
  const s = isoToDmyHyphen(customStartDate)
  const e = isoToDmyHyphen(customEndDate)
  return isEn ? `Report ${s} to ${e}` : `Báo cáo từ ${s} đến ${e}`
}

/**
 * Builds an OS-safe, human-readable export filename incorporating the active period and minute-level timestamp.
 */
export const buildDashboardExportFilename = ({
  extension,
  preset,
  language,
  selectedYear,
  selectedQuarter,
  selectedQuarterYear,
  customStartDate,
  customEndDate,
  exportedAt,
  now = exportedAt,
}: ExportFilenameParams): string => {
  const stamp = `${pad2(exportedAt.getHours())}${pad2(exportedAt.getMinutes())}-${pad2(exportedAt.getDate())}${pad2(exportedAt.getMonth() + 1)}${exportedAt.getFullYear()}`
  const periodPart = resolveExportPeriodPart({
    preset,
    language,
    selectedYear,
    selectedQuarter,
    selectedQuarterYear,
    customStartDate,
    customEndDate,
    now,
  })
  const rawName = `${periodPart} - ${stamp}.${extension}`
  return rawName.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim()
}

const formatTimestamp = formatExportTimestamp

export const translateExportEntryType = (
  entryType: DashboardEventItemDto['entryType'],
  labels: DashboardExportLabels,
): string => {
  if (entryType === 'task') return labels.typeTask
  if (entryType === 'holiday') return labels.typeHoliday
  return labels.typeEvent
}

export const translateExportStatus = (
  ev: DashboardEventItemDto,
  labels: DashboardExportLabels,
  forceOverdue = false,
): string => {
  if (forceOverdue) return labels.statusOverdue
  return ev.isCompleted ? labels.statusCompleted : labels.statusPending
}

const translateEntryType = translateExportEntryType
const translateStatus = translateExportStatus

/**
 * Resolves a human-readable, localized display label for a schedule category item.
 */
export const resolveExportCategoryName = (
  cat: { id?: string; name: string | null; isOther?: boolean },
  labels: {
    personalCalendar: string
    tasksCalendar?: string
    sharedCalendar?: string
    otherCalendars: string
    myCalendar?: string
  },
): string => {
  if (cat.isOther) return labels.otherCalendars
  if (cat.id === 'tasks') return labels.tasksCalendar ?? cat.name ?? labels.personalCalendar
  if (cat.id === 'shared') return labels.sharedCalendar ?? cat.name ?? labels.personalCalendar
  // Máy chủ gọi lịch chính của Gmail là "Lịch của tôi (địa chỉ)"; đổi nhãn theo ngôn ngữ giao diện.
  if (labels.myCalendar && cat.name) return cat.name.replace(/^Lịch của tôi(?= \()/, labels.myCalendar)
  return cat.name ?? labels.personalCalendar
}

export const buildActivityBarChartSvgString = (payload: DashboardExportPayload): string | null => {
  const items = payload.analytics?.dailyActivity ?? []
  const weekdays = payload.weekdayNames ?? DEFAULT_WEEKDAY_NAMES
  const hasValues = items.some((d) => d.eventHours > 0 || d.taskHours > 0)
  if (!hasValues) return null

  const maxVal = Math.max(4, ...items.map((d) => Math.max(d.eventHours, d.taskHours)))
  const bottomY = 132
  const chartH = 108

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const y = (bottomY - chartH * ratio).toFixed(1)
      const tick = Math.round(maxVal * ratio * 10) / 10
      return `<line x1="34" y1="${y}" x2="430" y2="${y}" stroke="#cbd5e1" stroke-dasharray="${ratio === 0 ? '' : '3 3'}" />
        <text x="28" y="${Number(y) + 3}" text-anchor="end" fill="#64748b" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="9">${tick}h</text>`
    })
    .join('')

  const bars = items
    .map((item, idx) => {
      const groupX = 48 + idx * 54
      const evH = (item.eventHours / maxVal) * chartH
      const tskH = (item.taskHours / maxVal) * chartH
      return `<rect x="${groupX}" y="${(bottomY - evH).toFixed(1)}" width="15" height="${Math.max(0, evH).toFixed(1)}" rx="3" fill="#052659" />
        <rect x="${groupX + 19}" y="${(bottomY - tskH).toFixed(1)}" width="15" height="${Math.max(0, tskH).toFixed(1)}" rx="3" fill="#D97706" />
        <text x="${groupX + 17}" y="${bottomY + 14}" text-anchor="middle" fill="#334155" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="9.5" font-weight="600">${escapeHtml(weekdays[item.dayKey] ?? item.dayKey)}</text>`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 162" width="440" height="162" role="img" aria-label="${escapeHtml(payload.labels.chartActivityTitle)}">
      ${gridLines}
      ${bars}
    </svg>`
}

const renderActivityBarChartSvg = (payload: DashboardExportPayload): string => {
  const svg = buildActivityBarChartSvgString(payload)
  if (!svg) {
    return `<p class="empty-inline">${escapeHtml(payload.labels.chartActivityEmpty)}</p>`
  }
  return `${svg.replace('width="440" height="162"', 'width="100%" height="145"')}
    <div class="legend-row">
      <span><i class="swatch" style="background:#052659"></i>${escapeHtml(payload.labels.legendEvents)}</span>
      <span><i class="swatch" style="background:#D97706"></i>${escapeHtml(payload.labels.legendTasks)}</span>
    </div>`
}

export const buildCategoryDonutRingSvgString = (payload: DashboardExportPayload): string | null => {
  const categories = payload.analytics?.categoryBreakdown ?? []
  if (categories.length === 0) return null

  const radius = 44
  const circumference = 2 * Math.PI * radius
  let cumulativePercent = 0

  const circles = categories
    .map((cat) => {
      const dash = (cat.percent / 100) * circumference
      const offset = -(cumulativePercent / 100) * circumference
      cumulativePercent += cat.percent
      return `<circle cx="60" cy="60" r="${radius}" fill="none" stroke="${escapeHtml(cat.color)}" stroke-width="14" stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 60 60)" />`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${escapeHtml(payload.labels.chartCategoryTitle)}">
      <circle cx="60" cy="60" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="14" />
      ${circles}
    </svg>`
}

const renderCategoryDonutSvg = (payload: DashboardExportPayload): string => {
  const categories = payload.analytics?.categoryBreakdown ?? []
  const totalHours = payload.analytics?.totalHours ?? 0
  const ringSvg = buildCategoryDonutRingSvgString(payload)
  if (!ringSvg || categories.length === 0) {
    return `<p class="empty-inline">${escapeHtml(payload.labels.chartCategoryEmpty)}</p>`
  }

  const legendItems = categories
    .map((cat) => {
      const label = resolveExportCategoryName(cat, payload.labels)
      return `<div class="cat-item">
          <span class="cat-name"><i class="dot" style="background:${escapeHtml(cat.color)}"></i>${escapeHtml(label)}</span>
          <span class="cat-val">${cat.hours}h (${cat.percent}%)</span>
        </div>`
    })
    .join('')

  return `<div class="donut-wrap">
      ${ringSvg.replace('width="120" height="120"', 'width="104" height="104" style="flex-shrink:0"')}
      <div class="donut-meta">
        <div class="donut-total">${totalHours}h</div>
        <div class="cat-list">${legendItems}</div>
      </div>
    </div>`
}

export const buildDashboardCsv = (payload: DashboardExportPayload): string => {
  const { labels } = payload
  const weekdays = payload.weekdayNames ?? DEFAULT_WEEKDAY_NAMES
  const rows: string[] = []
  const pushRow = (...cells: Array<string | number>) => {
    rows.push(cells.map(csvCell).join(','))
  }

  pushRow(labels.reportTitle)
  pushRow(labels.exportedBy, `${payload.userName} (@${payload.username})`)
  pushRow(labels.period, payload.periodLabel)
  pushRow(labels.generatedAt, formatTimestamp(payload.exportedAt.toISOString(), payload.locale))
  rows.push('')

  pushRow(labels.sheetSummaryTitle)
  pushRow(labels.upcomingEvents, payload.stats?.upcomingEvents.value ?? 0)
  pushRow(labels.deadlines, payload.stats?.deadlines.value ?? 0)
  pushRow(labels.overdueTasks, payload.stats?.overdueTasks.value ?? 0)
  pushRow(labels.connections, payload.connections.friendsCount)
  pushRow(`${labels.totalHours} (h)`, payload.analytics?.totalHours ?? 0)
  pushRow(`${labels.completionRate} (%)`, payload.analytics?.completionRate.percent ?? 0)
  rows.push('')

  pushRow(labels.sheetActivityTitle)
  pushRow(labels.weekdayCol, labels.eventsHoursCol, labels.tasksHoursCol, labels.messagesCol)
  for (const d of payload.analytics?.dailyActivity ?? []) {
    pushRow(
      weekdays[d.dayKey] ?? d.dayKey,
      d.eventHours,
      d.taskHours,
      d.groupMessages + d.directMessages,
    )
  }
  rows.push('')

  pushRow(labels.sheetCategoryTitle)
  pushRow(labels.categoryCol, labels.hoursCol, labels.percentCol)
  if ((payload.analytics?.categoryBreakdown.length ?? 0) === 0) {
    pushRow(labels.emptyRow)
  } else {
    for (const cat of payload.analytics?.categoryBreakdown ?? []) {
      pushRow(resolveExportCategoryName(cat, labels), cat.hours, cat.percent)
    }
  }
  rows.push('')

  pushRow(labels.upcomingEvents)
  pushRow(labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol)
  if (payload.upcomingEvents.length === 0) {
    pushRow(labels.emptyRow)
  } else {
    for (const ev of payload.upcomingEvents) {
      pushRow(
        ev.title,
        translateEntryType(ev.entryType, labels),
        formatTimestamp(ev.startAt, payload.locale, ev.allDay),
        translateStatus(ev, labels),
      )
    }
  }
  rows.push('')

  pushRow(labels.deadlines)
  pushRow(labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol)
  if (payload.deadlines.length === 0) {
    pushRow(labels.emptyRow)
  } else {
    for (const item of payload.deadlines) {
      pushRow(
        item.title,
        translateEntryType(item.entryType, labels),
        formatTimestamp(item.endAt, payload.locale, item.allDay),
        translateStatus(item, labels),
      )
    }
  }
  rows.push('')

  pushRow(labels.overdueTasks)
  pushRow(labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol)
  if (payload.overdueTasks.length === 0) {
    pushRow(labels.emptyRow)
  } else {
    for (const task of payload.overdueTasks) {
      pushRow(
        task.title,
        translateEntryType(task.entryType, labels),
        formatTimestamp(task.endAt, payload.locale, task.allDay),
        translateStatus(task, labels, true),
      )
    }
  }
  rows.push('')

  pushRow(labels.recentNotes)
  pushRow(labels.titleCol, labels.timeCol)
  if (payload.recentNotes.length === 0) {
    pushRow(labels.emptyRow)
  } else {
    for (const note of payload.recentNotes) {
      pushRow(note.title, formatTimestamp(note.updatedAt, payload.locale))
    }
  }
  rows.push('')

  pushRow(labels.connections)
  pushRow(labels.friends, payload.connections.friendsCount)
  pushRow(labels.groups, payload.connections.groupsCount)
  pushRow(labels.incomingRequests, payload.connections.incomingRequestsCount)
  pushRow(labels.outgoingRequests, payload.connections.outgoingRequestsCount)
  pushRow(labels.messagesInRange, payload.analytics?.messagingSummary.totalMessages ?? 0)

  return `\uFEFF${rows.join('\r\n')}`
}

export const buildDashboardPrintHtml = (
  payload: DashboardExportPayload,
  config: DashboardExportConfig,
): string => {
  const margins = resolveExportMargins(config)
  const { labels } = payload
  const publishedText = formatTimestamp(payload.exportedAt.toISOString(), payload.locale)
  const userText = `${payload.userName} (@${payload.username})`
  const isCompactPaper = config.paperSize === 'A5' && config.orientation === 'portrait'

  const renderEventRows = (
    items: DashboardEventItemDto[],
    useEnd = false,
    forceOverdue = false,
  ) => {
    if (items.length === 0) {
      return `<tr><td colspan="4" class="empty">${escapeHtml(labels.emptyRow)}</td></tr>`
    }
    return items
      .map(
        (ev) => `
        <tr>
          <td>${escapeHtml(ev.title)}</td>
          <td>${escapeHtml(translateEntryType(ev.entryType, labels))}</td>
          <td>${escapeHtml(formatTimestamp(useEnd ? ev.endAt : ev.startAt, payload.locale, ev.allDay))}</td>
          <td>${escapeHtml(translateStatus(ev, labels, forceOverdue))}</td>
        </tr>`,
      )
      .join('')
  }

  const renderNoteRows = () => {
    if (payload.recentNotes.length === 0) {
      return `<tr><td colspan="2" class="empty">${escapeHtml(labels.emptyRow)}</td></tr>`
    }
    return payload.recentNotes
      .map(
        (note) => `
        <tr>
          <td>${escapeHtml(note.title)}</td>
          <td>${escapeHtml(formatTimestamp(note.updatedAt, payload.locale))}</td>
        </tr>`,
      )
      .join('')
  }

  return `<!DOCTYPE html>
<html lang="${payload.locale === 'en-US' ? 'en' : 'vi'}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(labels.reportTitle)}</title>
  <style>
    @page {
      size: ${config.paperSize} ${config.orientation};
      margin: ${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;
      ${
        config.includeHeaderFooter
          ? `
      @top-left {
        content: "EduTrack";
        font-family: Inter, system-ui, sans-serif;
        font-size: 9pt;
        font-weight: 700;
        color: #052659;
      }
      @bottom-left {
        content: "${escapeHtml(labels.generatedAt)}: ${escapeHtml(publishedText)}";
        font-family: Inter, system-ui, sans-serif;
        font-size: 8.5pt;
        color: #64748b;
      }
      @bottom-right {
        content: counter(page) " / " counter(pages);
        font-family: Inter, system-ui, sans-serif;
        font-size: 8.5pt;
        color: #64748b;
      }`
          : ''
      }
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: Inter, "Segoe UI", system-ui, sans-serif;
      color: #021024;
      font-size: 10pt;
      line-height: 1.45;
      margin: 0;
    }
    .doc-header {
      border-bottom: 2px solid #052659;
      padding-bottom: 10px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      flex-wrap: wrap;
    }
    .doc-header h1 {
      font-size: 15pt;
      margin: 0 0 4px 0;
      color: #052659;
    }
    .meta { font-size: 9pt; color: #475569; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(${isCompactPaper ? 2 : 4}, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .kpi-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      background: #f8fafc;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .kpi-label { font-size: 8pt; color: #475569; font-weight: 600; }
    .kpi-value { font-size: 14pt; font-weight: 800; color: #052659; margin-top: 2px; }
    .charts-grid {
      display: grid;
      grid-template-columns: ${isCompactPaper ? '1fr' : '1.25fr 1fr'};
      gap: 10px;
      margin-bottom: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .chart-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .chart-title {
      font-size: 9.5pt;
      font-weight: 700;
      color: #052659;
      margin: 0 0 6px 0;
    }
    .legend-row {
      display: flex;
      gap: 12px;
      font-size: 8pt;
      color: #475569;
      margin-top: 4px;
    }
    .swatch, .dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 2px;
      margin-right: 4px;
      vertical-align: middle;
    }
    .dot { border-radius: 9999px; }
    .donut-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .donut-meta { flex: 1; min-width: 0; }
    .donut-total { font-size: 11pt; font-weight: 800; color: #052659; margin-bottom: 4px; }
    .cat-list { display: flex; flex-direction: column; gap: 3px; }
    .cat-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      font-size: 8pt;
      color: #1e293b;
    }
    .cat-name { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cat-val { font-weight: 600; white-space: nowrap; flex-shrink: 0; }
    .empty-inline { color: #64748b; font-style: italic; font-size: 8.5pt; margin: 16px 0; text-align: center; }
    h2 {
      font-size: 11pt;
      color: #052659;
      margin: 12px 0 6px 0;
      border-left: 3px solid #548383;
      padding-left: 8px;
      page-break-after: avoid;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 9pt;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 5px 8px;
      text-align: left;
    }
    th {
      background: #e3f5ff;
      color: #052659;
      font-weight: 700;
    }
    .empty { color: #64748b; font-style: italic; text-align: center; }
  </style>
</head>
<body>
  <header class="doc-header">
    <div>
      <h1>${escapeHtml(labels.reportTitle)}</h1>
      <div class="meta">${escapeHtml(labels.exportedBy)}: ${escapeHtml(userText)}</div>
    </div>
    <div class="meta" style="text-align:right">
      <div>${escapeHtml(labels.period)}: <strong>${escapeHtml(payload.periodLabel)}</strong></div>
    </div>
  </header>

  <section class="kpi-grid">
    <div class="kpi-box">
      <div class="kpi-label">${escapeHtml(labels.upcomingEvents)}</div>
      <div class="kpi-value">${payload.stats?.upcomingEvents.value ?? 0}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">${escapeHtml(labels.deadlines)}</div>
      <div class="kpi-value">${payload.stats?.deadlines.value ?? 0}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">${escapeHtml(labels.overdueTasks)}</div>
      <div class="kpi-value">${payload.stats?.overdueTasks.value ?? 0}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">${escapeHtml(labels.connections)}</div>
      <div class="kpi-value">${payload.connections.friendsCount}</div>
    </div>
  </section>

  <section class="charts-grid">
    <div class="chart-card">
      <h3 class="chart-title">${escapeHtml(labels.chartActivityTitle)}</h3>
      ${renderActivityBarChartSvg(payload)}
    </div>
    <div class="chart-card">
      <h3 class="chart-title">${escapeHtml(labels.chartCategoryTitle)}</h3>
      ${renderCategoryDonutSvg(payload)}
    </div>
  </section>

  <h2>${escapeHtml(labels.upcomingEvents)} (${escapeHtml(labels.totalHours)}: ${payload.analytics?.totalHours ?? 0}h)</h2>
  <table>
    <thead><tr><th>${escapeHtml(labels.titleCol)}</th><th>${escapeHtml(labels.typeCol)}</th><th>${escapeHtml(labels.timeCol)}</th><th>${escapeHtml(labels.statusCol)}</th></tr></thead>
    <tbody>${renderEventRows(payload.upcomingEvents, false)}</tbody>
  </table>

  <h2>${escapeHtml(labels.deadlines)} (${escapeHtml(labels.completionRate)}: ${payload.analytics?.completionRate.percent ?? 0}%)</h2>
  <table>
    <thead><tr><th>${escapeHtml(labels.titleCol)}</th><th>${escapeHtml(labels.typeCol)}</th><th>${escapeHtml(labels.timeCol)}</th><th>${escapeHtml(labels.statusCol)}</th></tr></thead>
    <tbody>${renderEventRows(payload.deadlines, true)}</tbody>
  </table>

  <h2>${escapeHtml(labels.overdueTasks)}</h2>
  <table>
    <thead><tr><th>${escapeHtml(labels.titleCol)}</th><th>${escapeHtml(labels.typeCol)}</th><th>${escapeHtml(labels.timeCol)}</th><th>${escapeHtml(labels.statusCol)}</th></tr></thead>
    <tbody>${renderEventRows(payload.overdueTasks, true, true)}</tbody>
  </table>

  <h2>${escapeHtml(labels.recentNotes)}</h2>
  <table>
    <thead><tr><th>${escapeHtml(labels.titleCol)}</th><th>${escapeHtml(labels.timeCol)}</th></tr></thead>
    <tbody>${renderNoteRows()}</tbody>
  </table>

  <h2>${escapeHtml(labels.connections)}</h2>
  <table>
    <tbody>
      <tr><th>${escapeHtml(labels.friends)}</th><td>${payload.connections.friendsCount}</td><th>${escapeHtml(labels.groups)}</th><td>${payload.connections.groupsCount}</td></tr>
      <tr><th>${escapeHtml(labels.incomingRequests)}</th><td>${payload.connections.incomingRequestsCount}</td><th>${escapeHtml(labels.outgoingRequests)}</th><td>${payload.connections.outgoingRequestsCount}</td></tr>
    </tbody>
  </table>
</body>
</html>`
}

export const triggerCsvDownload = (csvContent: string, filename: string): void => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const triggerPdfPrint = (htmlContent: string): void => {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }

  const cleanup = () => {
    if (iframe.parentNode) {
      document.body.removeChild(iframe)
    }
  }

  doc.open()
  doc.write(htmlContent)
  doc.close()

  window.setTimeout(() => {
    const win = iframe.contentWindow
    if (!win) {
      cleanup()
      return
    }
    win.addEventListener('afterprint', cleanup, { once: true })
    win.focus()
    win.print()
    // ponytail: fallback cleanup after 120s in case a headless/embedded browser never dispatches afterprint
    window.setTimeout(cleanup, 120_000)
  }, 150)
}
