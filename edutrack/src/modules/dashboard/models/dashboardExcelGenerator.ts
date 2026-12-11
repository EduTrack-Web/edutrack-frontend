import type ExcelJS from 'exceljs'

import type { DashboardWeekdayKey } from '@/modules/dashboard/models/dashboard.types'
import {
  formatExportTimestamp,
  resolveExportCategoryName,
  translateExportEntryType,
  translateExportStatus,
  type DashboardExportPayload,
} from './dashboardExport'

const DEFAULT_WEEKDAY_NAMES: Record<DashboardWeekdayKey, string> = {
  mon: 'T2',
  tue: 'T3',
  wed: 'T4',
  thu: 'T5',
  fri: 'T6',
  sat: 'T7',
  sun: 'CN',
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
}

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE3F5FF' },
}

const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF1F5F9' },
}

const ZEBRA_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
}

const sanitizeSheetName = (raw: string): string => {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, '').trim()
  return (cleaned || 'EduTrack').slice(0, 31)
}

/**
 * Builds a styled, single-worksheet Excel workbook matching the active dashboard filters and locale.
 */
export const buildDashboardWorkbook = async (
  payload: DashboardExportPayload,
): Promise<ExcelJS.Workbook> => {
  const excelModule = await import('exceljs')
  const WorkbookCtor =
    excelModule.Workbook ??
    (excelModule as unknown as { default?: { Workbook?: typeof ExcelJS.Workbook } }).default
      ?.Workbook
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook constructor is unavailable')
  }

  const workbook = new WorkbookCtor()
  workbook.creator = 'EduTrack'
  workbook.created = payload.exportedAt

  const { labels } = payload
  const weekdays = payload.weekdayNames ?? DEFAULT_WEEKDAY_NAMES
  const sheet = workbook.addWorksheet(sanitizeSheetName(labels.sheetTabName), {
    views: [{ showGridLines: true }],
  })

  // Track single-cell widths per column index (1-based) so auto-fit never truncates data
  // while ignoring merged full-width banners/metadata rows.
  const colMaxLengths = [16, 16, 16, 16]
  const recordColWidth = (colIdx: number, val: string | number | null | undefined) => {
    const len = val == null ? 0 : String(val).length
    const prev = colMaxLengths[colIdx] ?? 16
    if (len > prev) colMaxLengths[colIdx] = len
  }

  let rowIdx = 1

  // 1. Report Title Banner (A1:D1)
  sheet.mergeCells(rowIdx, 1, rowIdx, 4)
  const titleCell = sheet.getCell(rowIdx, 1)
  titleCell.value = labels.reportTitle
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF052659' } }
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
  sheet.getRow(rowIdx).height = 28
  rowIdx += 1

  // 2. Metadata Rows
  const metadataRows: Array<[string, string]> = [
    [labels.exportedBy, `${payload.userName} (@${payload.username})`],
    [labels.period, payload.periodLabel],
    [
      labels.generatedAt,
      formatExportTimestamp(payload.exportedAt.toISOString(), payload.locale),
    ],
  ]
  for (const [metaLabel, metaValue] of metadataRows) {
    const row = sheet.getRow(rowIdx)
    row.getCell(1).value = metaLabel
    row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } }
    sheet.mergeCells(rowIdx, 2, rowIdx, 4)
    row.getCell(2).value = metaValue
    row.getCell(2).font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } }
    row.height = 19
    recordColWidth(0, metaLabel)
    rowIdx += 1
  }
  rowIdx += 1

  const addSectionTitle = (title: string) => {
    const row = sheet.getRow(rowIdx)
    const cell = row.getCell(1)
    cell.value = title
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF052659' } }
    row.height = 22
    rowIdx += 1
  }

  const addTableHeader = (headers: string[]) => {
    const row = sheet.getRow(rowIdx)
    row.height = 22
    headers.forEach((headerText, idx) => {
      const cell = row.getCell(idx + 1)
      cell.value = headerText
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF052659' } }
      cell.fill = HEADER_FILL
      cell.border = THIN_BORDER
      cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }
      recordColWidth(idx, headerText)
    })
    rowIdx += 1
  }

  const addTableRow = (values: Array<string | number>, rowIndexInTable: number) => {
    const row = sheet.getRow(rowIdx)
    row.height = 20
    values.forEach((val, idx) => {
      const cell = row.getCell(idx + 1)
      cell.value = val
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF021024' } }
      cell.border = THIN_BORDER
      if (rowIndexInTable % 2 === 1) {
        cell.fill = ZEBRA_FILL
      }
      const isNum = typeof val === 'number'
      cell.alignment = {
        horizontal: isNum ? 'right' : 'left',
        vertical: 'middle',
        wrapText: !isNum,
      }
      recordColWidth(idx, val)
    })
    rowIdx += 1
  }

  const addEmptyRow = (colSpan: number) => {
    const row = sheet.getRow(rowIdx)
    row.height = 20
    if (colSpan > 1) {
      sheet.mergeCells(rowIdx, 1, rowIdx, colSpan)
    }
    const cell = row.getCell(1)
    cell.value = labels.emptyRow
    cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } }
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    for (let c = 1; c <= colSpan; c += 1) {
      row.getCell(c).border = THIN_BORDER
    }
    rowIdx += 1
  }

  const addFormulaTotalRow = (
    totalLabel: string,
    formulas: Array<{ formula: string; result: number }>,
  ) => {
    const row = sheet.getRow(rowIdx)
    row.height = 21
    const labelCell = row.getCell(1)
    labelCell.value = totalLabel
    labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF052659' } }
    labelCell.fill = TOTAL_FILL
    labelCell.border = THIN_BORDER
    labelCell.alignment = { horizontal: 'left', vertical: 'middle' }
    recordColWidth(0, totalLabel)

    formulas.forEach((item, idx) => {
      const cell = row.getCell(idx + 2)
      cell.value = { formula: item.formula, result: item.result }
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF052659' } }
      cell.fill = TOTAL_FILL
      cell.border = THIN_BORDER
      cell.alignment = { horizontal: 'right', vertical: 'middle' }
      recordColWidth(idx + 1, item.result)
    })
    rowIdx += 1
  }

  // 3. Overview Metrics
  addSectionTitle(labels.sheetSummaryTitle)
  const metricRows: Array<[string, number]> = [
    [labels.upcomingEvents, payload.stats?.upcomingEvents.value ?? 0],
    [labels.deadlines, payload.stats?.deadlines.value ?? 0],
    [labels.overdueTasks, payload.stats?.overdueTasks.value ?? 0],
    [labels.connections, payload.connections.friendsCount],
    [`${labels.totalHours} (h)`, payload.analytics?.totalHours ?? 0],
    [`${labels.completionRate} (%)`, payload.analytics?.completionRate.percent ?? 0],
  ]
  metricRows.forEach((pair, idx) => addTableRow(pair, idx))
  rowIdx += 1

  // 4. Daily Activity Breakdown
  addSectionTitle(labels.sheetActivityTitle)
  addTableHeader([
    labels.weekdayCol,
    labels.eventsHoursCol,
    labels.tasksHoursCol,
    labels.messagesCol,
  ])
  const daily = payload.analytics?.dailyActivity ?? []
  if (daily.length === 0) {
    addEmptyRow(4)
  } else {
    const startRow = rowIdx
    let sumEventH = 0
    let sumTaskH = 0
    let sumMessages = 0
    daily.forEach((d, idx) => {
      const msgCount = d.groupMessages + d.directMessages
      sumEventH += d.eventHours
      sumTaskH += d.taskHours
      sumMessages += msgCount
      addTableRow(
        [weekdays[d.dayKey] ?? d.dayKey, d.eventHours, d.taskHours, msgCount],
        idx,
      )
    })
    const endRow = rowIdx - 1
    addFormulaTotalRow(labels.totalLabel, [
      { formula: `SUM(B${startRow}:B${endRow})`, result: Math.round(sumEventH * 10) / 10 },
      { formula: `SUM(C${startRow}:C${endRow})`, result: Math.round(sumTaskH * 10) / 10 },
      { formula: `SUM(D${startRow}:D${endRow})`, result: sumMessages },
    ])
  }
  rowIdx += 1

  // 5. Category Breakdown
  addSectionTitle(labels.sheetCategoryTitle)
  addTableHeader([labels.categoryCol, labels.hoursCol, labels.percentCol])
  const categories = payload.analytics?.categoryBreakdown ?? []
  if (categories.length === 0) {
    addEmptyRow(3)
  } else {
    const startRow = rowIdx
    let sumHours = 0
    let sumPercent = 0
    categories.forEach((cat, idx) => {
      sumHours += cat.hours
      sumPercent += cat.percent
      addTableRow([resolveExportCategoryName(cat, labels), cat.hours, cat.percent], idx)
    })
    const endRow = rowIdx - 1
    addFormulaTotalRow(labels.totalLabel, [
      { formula: `SUM(B${startRow}:B${endRow})`, result: Math.round(sumHours * 10) / 10 },
      { formula: `SUM(C${startRow}:C${endRow})`, result: Math.round(sumPercent * 10) / 10 },
    ])
  }
  rowIdx += 1

  // 6. Event / Deadline / Overdue Sections
  const appendEventSection = (
    title: string,
    items: typeof payload.upcomingEvents,
    useEnd: boolean,
    forceOverdue = false,
  ) => {
    addSectionTitle(title)
    addTableHeader([labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol])
    if (items.length === 0) {
      addEmptyRow(4)
    } else {
      items.forEach((ev, idx) =>
        addTableRow(
          [
            ev.title,
            translateExportEntryType(ev.entryType, labels),
            formatExportTimestamp(useEnd ? ev.endAt : ev.startAt, payload.locale, ev.allDay),
            translateExportStatus(ev, labels, forceOverdue),
          ],
          idx,
        ),
      )
    }
    rowIdx += 1
  }

  appendEventSection(labels.upcomingEvents, payload.upcomingEvents, false)
  appendEventSection(labels.deadlines, payload.deadlines, true)
  appendEventSection(labels.overdueTasks, payload.overdueTasks, true, true)

  // 7. Recent Notes
  addSectionTitle(labels.recentNotes)
  addTableHeader([labels.titleCol, labels.timeCol])
  if (payload.recentNotes.length === 0) {
    addEmptyRow(2)
  } else {
    payload.recentNotes.forEach((note, idx) =>
      addTableRow([note.title, formatExportTimestamp(note.updatedAt, payload.locale)], idx),
    )
  }
  rowIdx += 1

  // 8. Connections & Messaging
  addSectionTitle(labels.connections)
  const connRows: Array<[string, number]> = [
    [labels.friends, payload.connections.friendsCount],
    [labels.groups, payload.connections.groupsCount],
    [labels.incomingRequests, payload.connections.incomingRequestsCount],
    [labels.outgoingRequests, payload.connections.outgoingRequestsCount],
    [labels.messagesInRange, payload.analytics?.messagingSummary.totalMessages ?? 0],
  ]
  connRows.forEach((pair, idx) => addTableRow(pair, idx))

  // Apply auto-fitted column widths across A..D
  colMaxLengths.forEach((len, idx) => {
    sheet.getColumn(idx + 1).width = Math.min(52, Math.max(16, len + 5))
  })

  return workbook
}

/**
 * Generates and downloads a formatted Excel (.xlsx) workbook in the browser.
 */
export const downloadDashboardExcel = async (
  payload: DashboardExportPayload,
  filename: string,
): Promise<void> => {
  const workbook = await buildDashboardWorkbook(payload)
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
