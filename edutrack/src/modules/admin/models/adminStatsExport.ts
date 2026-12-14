import type ExcelJS from 'exceljs'
import type { jsPDF } from 'jspdf'
import type { RowInput } from 'jspdf-autotable'

import type { AdminStatsOverview } from '@/modules/admin/models/admin.types'

export type AdminExportFormat = 'pdf' | 'xlsx' | 'csv'
export type AdminExportAction = 'download' | 'print'
export type AdminPaperSize = 'A4' | 'A5' | 'Letter'
export type AdminPaperOrientation = 'portrait' | 'landscape'

export interface AdminStatsExportConfig {
  format: AdminExportFormat
  action?: AdminExportAction
  paperSize: AdminPaperSize
  orientation: AdminPaperOrientation
  includeHeaderFooter: boolean
}

export interface AdminStatsExportLabels {
  reportTitle: string
  periodLabel: string
  generatedAtLabel: string
  sectionGroupCol: string
  metricCol: string
  valueCol: string
  groupUsers: string
  groupFeatures: string
  groupModeration: string
  usersTotal: string
  usersActive: string
  usersPending: string
  usersLocked: string
  usersNewInPeriod: string
  usersActiveInPeriod: string
  eventsCreated: string
  tasksCreated: string
  tasksCompleted: string
  taskCompletionRate: string
  notesCreated: string
  messagesSent: string
  reportsInPeriod: string
  reportsPending: string
  reportsResolved: string
  reportsDismissed: string
  sheetSummaryName: string
  sheetTimeseriesName: string
  timeCol: string
  newUsersCol: string
  eventsCol: string
  tasksCol: string
  notesCol: string
  messagesCol: string
  totalCol: string
  totalRowLabel: string
  headerBrand: string
  pageLabel: string
}

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number }
}

interface FontCache {
  regularBase64: string
  boldBase64: string
}

let cachedFonts: Promise<FontCache | null> | null = null

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer)
  const chunks: string[] = []
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)))
  }
  return btoa(chunks.join(''))
}

const loadVietnameseFonts = (): Promise<FontCache | null> => {
  if (cachedFonts) return cachedFonts
  cachedFonts = (async () => {
    try {
      const [regRes, boldRes] = await Promise.all([
        fetch('/fonts/BeVietnamPro-Regular.ttf'),
        fetch('/fonts/BeVietnamPro-Bold.ttf'),
      ])
      if (!regRes.ok || !boldRes.ok) return null
      const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()])
      return {
        regularBase64: arrayBufferToBase64(regBuf),
        boldBase64: arrayBufferToBase64(boldBuf),
      }
    } catch {
      return null
    }
  })()
  return cachedFonts
}

const formatTimestamp = (locale: string): string =>
  new Date().toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

const escapeCsvCell = (value: string | number): string => {
  const raw = String(value)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`
  }
  return safe
}

const escapeHtml = (value: string | number): string =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const buildSummaryRows = (
  stats: AdminStatsOverview,
  labels: AdminStatsExportLabels,
): ReadonlyArray<{ group: string; label: string; value: number; isPercent?: boolean }> => [
  { group: labels.groupUsers, label: labels.usersTotal, value: stats.users.total },
  { group: labels.groupUsers, label: labels.usersActive, value: stats.users.active },
  { group: labels.groupUsers, label: labels.usersPending, value: stats.users.pending },
  { group: labels.groupUsers, label: labels.usersLocked, value: stats.users.locked },
  { group: labels.groupUsers, label: labels.usersNewInPeriod, value: stats.users.newInPeriod },
  { group: labels.groupUsers, label: labels.usersActiveInPeriod, value: stats.users.activeInPeriod },
  { group: labels.groupFeatures, label: labels.eventsCreated, value: stats.features.eventsCreated },
  { group: labels.groupFeatures, label: labels.tasksCreated, value: stats.features.tasksCreated },
  { group: labels.groupFeatures, label: labels.tasksCompleted, value: stats.features.tasksCompleted },
  {
    group: labels.groupFeatures,
    label: labels.taskCompletionRate,
    value: stats.features.taskCompletionRate,
    isPercent: true,
  },
  { group: labels.groupFeatures, label: labels.notesCreated, value: stats.features.notesCreated },
  { group: labels.groupFeatures, label: labels.messagesSent, value: stats.features.messagesSent },
  { group: labels.groupModeration, label: labels.reportsInPeriod, value: stats.moderation.totalReportsInPeriod },
  { group: labels.groupModeration, label: labels.reportsPending, value: stats.moderation.pendingReportsTotal },
  { group: labels.groupModeration, label: labels.reportsResolved, value: stats.moderation.resolvedInPeriod },
  { group: labels.groupModeration, label: labels.reportsDismissed, value: stats.moderation.dismissedInPeriod },
]

export const downloadAdminStatsCsv = (
  stats: AdminStatsOverview,
  labels: AdminStatsExportLabels,
  locale: string,
): void => {
  const csvRow = (cells: ReadonlyArray<string | number>): string => cells.map(escapeCsvCell).join(',')
  const summaryRows = buildSummaryRows(stats, labels)

  const lines: string[] = [
    csvRow([labels.reportTitle]),
    csvRow([labels.periodLabel, `${stats.range.from} -> ${stats.range.to}`]),
    csvRow([labels.generatedAtLabel, formatTimestamp(locale)]),
    '',
    csvRow([labels.sectionGroupCol, labels.metricCol, labels.valueCol]),
    ...summaryRows.map((row) =>
      csvRow([row.group, row.label, row.isPercent ? `${row.value}%` : row.value]),
    ),
    '',
    csvRow([
      labels.timeCol,
      labels.newUsersCol,
      labels.eventsCol,
      labels.tasksCol,
      labels.notesCol,
      labels.messagesCol,
      labels.totalCol,
    ]),
    ...stats.timeseries.map((point) => {
      const total = point.newUsers + point.events + point.tasks + point.notes + point.messages
      return csvRow([
        point.label,
        point.newUsers,
        point.events,
        point.tasks,
        point.notes,
        point.messages,
        total,
      ])
    }),
  ]

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
  triggerBlobDownload(blob, `edutrack-admin-stats-${stats.range.from}-to-${stats.range.to}.csv`)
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

const ZEBRA_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
}

const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF1F5F9' },
}

const sanitizeSheetName = (raw: string): string => {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, '').trim()
  return (cleaned || 'EduTrack').slice(0, 31)
}

export const downloadAdminStatsExcel = async (
  stats: AdminStatsOverview,
  labels: AdminStatsExportLabels,
  locale: string,
): Promise<void> => {
  const excelModule = await import('exceljs')
  const WorkbookCtor = excelModule.Workbook ?? excelModule.default?.Workbook
  if (!WorkbookCtor) {
    throw new Error('Unable to initialize Excel workbook generator.')
  }

  const workbook = new WorkbookCtor()
  workbook.creator = 'EduTrack Admin'
  workbook.created = new Date()

  // Sheet 1: Summary KPI
  const summarySheet = workbook.addWorksheet(sanitizeSheetName(labels.sheetSummaryName))
  summarySheet.columns = [
    { width: 22 },
    { width: 38 },
    { width: 18 },
  ]

  const titleRow = summarySheet.addRow([labels.reportTitle])
  titleRow.font = { bold: true, size: 14, color: { argb: 'FF021024' } }
  summarySheet.mergeCells('A1:C1')

  const periodRow = summarySheet.addRow([labels.periodLabel, `${stats.range.from} -> ${stats.range.to}`])
  periodRow.font = { size: 10, color: { argb: 'FF334155' } }
  const timeRow = summarySheet.addRow([labels.generatedAtLabel, formatTimestamp(locale)])
  timeRow.font = { size: 10, color: { argb: 'FF334155' } }
  summarySheet.addRow([])

  const summaryHeader = summarySheet.addRow([
    labels.sectionGroupCol,
    labels.metricCol,
    labels.valueCol,
  ])
  summaryHeader.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FF021024' } }
    cell.fill = HEADER_FILL
    cell.border = THIN_BORDER
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
  })
  summaryHeader.getCell(3).alignment = { vertical: 'middle', horizontal: 'right' }

  const summaryRows = buildSummaryRows(stats, labels)
  summaryRows.forEach((item, index) => {
    const row = summarySheet.addRow([
      item.group,
      item.label,
      item.isPercent ? item.value / 100 : item.value,
    ])
    row.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER
      cell.font = { size: 10, color: { argb: 'FF0F172A' } }
      if (index % 2 === 1) {
        cell.fill = ZEBRA_FILL
      }
      if (colNumber === 3) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' }
        cell.numFmt = item.isPercent ? '0.0%' : '#,##0'
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' }
      }
    })
  })

  // Sheet 2: Timeseries
  const tsSheet = workbook.addWorksheet(sanitizeSheetName(labels.sheetTimeseriesName))
  tsSheet.columns = [
    { width: 16 },
    { width: 16 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
  ]

  const tsTitle = tsSheet.addRow([`${labels.reportTitle} — ${labels.sheetTimeseriesName}`])
  tsTitle.font = { bold: true, size: 13, color: { argb: 'FF021024' } }
  tsSheet.mergeCells('A1:G1')
  tsSheet.addRow([labels.periodLabel, `${stats.range.from} -> ${stats.range.to}`])
  tsSheet.addRow([])

  const tsHeader = tsSheet.addRow([
    labels.timeCol,
    labels.newUsersCol,
    labels.eventsCol,
    labels.tasksCol,
    labels.notesCol,
    labels.messagesCol,
    labels.totalCol,
  ])
  tsHeader.eachCell((cell, colNumber) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FF021024' } }
    cell.fill = HEADER_FILL
    cell.border = THIN_BORDER
    cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 ? 'left' : 'right' }
  })

  let sumUsers = 0
  let sumEvents = 0
  let sumTasks = 0
  let sumNotes = 0
  let sumMessages = 0

  stats.timeseries.forEach((point, index) => {
    const total = point.newUsers + point.events + point.tasks + point.notes + point.messages
    sumUsers += point.newUsers
    sumEvents += point.events
    sumTasks += point.tasks
    sumNotes += point.notes
    sumMessages += point.messages

    const row = tsSheet.addRow([
      point.label,
      point.newUsers,
      point.events,
      point.tasks,
      point.notes,
      point.messages,
      total,
    ])
    row.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER
      cell.font = { size: 10, color: { argb: 'FF0F172A' } }
      if (index % 2 === 1) {
        cell.fill = ZEBRA_FILL
      }
      if (colNumber > 1) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' }
        cell.numFmt = '#,##0'
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' }
      }
    })
  })

  const grandTotal = sumUsers + sumEvents + sumTasks + sumNotes + sumMessages
  const totalRow = tsSheet.addRow([
    labels.totalRowLabel,
    sumUsers,
    sumEvents,
    sumTasks,
    sumNotes,
    sumMessages,
    grandTotal,
  ])
  totalRow.eachCell((cell, colNumber) => {
    cell.border = THIN_BORDER
    cell.fill = TOTAL_FILL
    cell.font = { bold: true, size: 10, color: { argb: 'FF021024' } }
    if (colNumber > 1) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' }
      cell.numFmt = '#,##0'
    } else {
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  triggerBlobDownload(blob, `edutrack-admin-stats-${stats.range.from}-to-${stats.range.to}.xlsx`)
}

export const downloadAdminStatsPdf = async (
  stats: AdminStatsOverview,
  config: AdminStatsExportConfig,
  labels: AdminStatsExportLabels,
  locale: string,
): Promise<void> => {
  const [{ jsPDF: JsPdfCtor }, autoTableModule, fonts] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadVietnameseFonts(),
  ])

  const autoTable = autoTableModule.default
  const formatMap: Record<AdminPaperSize, 'a4' | 'a5' | 'letter'> = {
    A4: 'a4',
    A5: 'a5',
    Letter: 'letter',
  }

  const doc = new JsPdfCtor({
    orientation: config.orientation,
    unit: 'mm',
    format: formatMap[config.paperSize],
  }) as JsPdfWithAutoTable

  let fontFamily = 'helvetica'
  if (fonts) {
    doc.addFileToVFS('BeVietnamPro-Regular.ttf', fonts.regularBase64)
    doc.addFont('BeVietnamPro-Regular.ttf', 'BeVietnamPro', 'normal')
    doc.addFileToVFS('BeVietnamPro-Bold.ttf', fonts.boldBase64)
    doc.addFont('BeVietnamPro-Bold.ttf', 'BeVietnamPro', 'bold')
    fontFamily = 'BeVietnamPro'
  }

  const margin = 16
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const generatedText = formatTimestamp(locale)

  let cursorY = config.includeHeaderFooter ? margin + 6 : margin

  doc.setFont(fontFamily, 'bold')
  doc.setFontSize(14)
  doc.setTextColor(2, 16, 36)
  doc.text(labels.reportTitle, margin, cursorY)
  cursorY += 6

  doc.setFont(fontFamily, 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(71, 85, 105)
  doc.text(`${labels.periodLabel}: ${stats.range.from} -> ${stats.range.to}`, margin, cursorY)
  cursorY += 5
  doc.text(`${labels.generatedAtLabel}: ${generatedText}`, margin, cursorY)
  cursorY += 6

  const summaryRows: RowInput[] = buildSummaryRows(stats, labels).map((item) => [
    item.group,
    item.label,
    item.isPercent ? `${item.value}%` : item.value.toLocaleString(locale),
  ])

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin, top: margin + 4, bottom: margin + 6 },
    head: [[labels.sectionGroupCol, labels.metricCol, labels.valueCol]],
    body: summaryRows,
    styles: { font: fontFamily, fontSize: 8.5, cellPadding: 2.2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [227, 245, 255], textColor: [2, 16, 36], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      2: { halign: 'right' },
    },
  })

  const afterSummaryY = (doc.lastAutoTable?.finalY ?? cursorY + 40) + 8
  const tsRows: RowInput[] = stats.timeseries.map((point) => {
    const total = point.newUsers + point.events + point.tasks + point.notes + point.messages
    return [
      point.label,
      point.newUsers.toLocaleString(locale),
      point.events.toLocaleString(locale),
      point.tasks.toLocaleString(locale),
      point.notes.toLocaleString(locale),
      point.messages.toLocaleString(locale),
      total.toLocaleString(locale),
    ]
  })

  autoTable(doc, {
    startY: afterSummaryY,
    margin: { left: margin, right: margin, top: margin + 4, bottom: margin + 6 },
    head: [[
      labels.timeCol,
      labels.newUsersCol,
      labels.eventsCol,
      labels.tasksCol,
      labels.notesCol,
      labels.messagesCol,
      labels.totalCol,
    ]],
    body: tsRows,
    styles: { font: fontFamily, fontSize: 8, cellPadding: 2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [227, 245, 255], textColor: [2, 16, 36], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold' },
    },
  })

  if (config.includeHeaderFooter) {
    const pageCount = doc.getNumberOfPages()
    for (let pageIndex = 1; pageIndex <= pageCount; pageIndex += 1) {
      doc.setPage(pageIndex)
      doc.setFont(fontFamily, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text(labels.headerBrand, margin, 9)
      doc.text(`${stats.range.from} -> ${stats.range.to}`, pageWidth - margin, 9, {
        align: 'right',
      })
      doc.text(`${labels.generatedAtLabel}: ${generatedText}`, margin, pageHeight - 8)
      doc.text(`${labels.pageLabel} ${pageIndex}/${pageCount}`, pageWidth - margin, pageHeight - 8, {
        align: 'right',
      })
    }
  }

  doc.save(`edutrack-admin-stats-${stats.range.from}-to-${stats.range.to}.pdf`)
}

export const printAdminStatsReport = (
  stats: AdminStatsOverview,
  config: AdminStatsExportConfig,
  labels: AdminStatsExportLabels,
  locale: string,
): void => {
  const generatedText = formatTimestamp(locale)
  const summaryRows = buildSummaryRows(stats, labels)

  const summaryHtml = summaryRows
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.group)}</td>
        <td>${escapeHtml(item.label)}</td>
        <td class="num">${escapeHtml(item.isPercent ? `${item.value}%` : item.value.toLocaleString(locale))}</td>
      </tr>`,
    )
    .join('')

  const timeseriesHtml = stats.timeseries
    .map((point) => {
      const total = point.newUsers + point.events + point.tasks + point.notes + point.messages
      return `
      <tr>
        <td>${escapeHtml(point.label)}</td>
        <td class="num">${escapeHtml(point.newUsers.toLocaleString(locale))}</td>
        <td class="num">${escapeHtml(point.events.toLocaleString(locale))}</td>
        <td class="num">${escapeHtml(point.tasks.toLocaleString(locale))}</td>
        <td class="num">${escapeHtml(point.notes.toLocaleString(locale))}</td>
        <td class="num">${escapeHtml(point.messages.toLocaleString(locale))}</td>
        <td class="num strong">${escapeHtml(total.toLocaleString(locale))}</td>
      </tr>`
    })
    .join('')

  const headerFooterBlock = config.includeHeaderFooter
    ? `
    <div class="doc-meta-bar">
      <span>${escapeHtml(labels.headerBrand)}</span>
      <span>${escapeHtml(labels.generatedAtLabel)}: ${escapeHtml(generatedText)}</span>
    </div>`
    : ''

  const html = `<!doctype html>
<html lang="${escapeHtml(locale)}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(labels.reportTitle)}</title>
  <style>
    @page {
      size: ${config.paperSize} ${config.orientation};
      margin: 16mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Be Vietnam Pro', 'Segoe UI', Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 11px;
      line-height: 1.45;
    }
    .doc-meta-bar {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin-bottom: 12px;
    }
    h1 {
      margin: 0 0 4px;
      font-size: 18px;
      color: #021024;
    }
    .subtitle {
      margin: 0 0 14px;
      color: #475569;
      font-size: 11px;
    }
    h2 {
      margin: 16px 0 8px;
      font-size: 13px;
      color: #052659;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #e3f5ff;
      color: #021024;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .strong {
      font-weight: 700;
    }
  </style>
</head>
<body>
  ${headerFooterBlock}
  <h1>${escapeHtml(labels.reportTitle)}</h1>
  <p class="subtitle">${escapeHtml(labels.periodLabel)}: ${escapeHtml(stats.range.from)} &rarr; ${escapeHtml(stats.range.to)}</p>

  <h2>${escapeHtml(labels.sheetSummaryName)}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(labels.sectionGroupCol)}</th>
        <th>${escapeHtml(labels.metricCol)}</th>
        <th class="num">${escapeHtml(labels.valueCol)}</th>
      </tr>
    </thead>
    <tbody>${summaryHtml}</tbody>
  </table>

  <h2>${escapeHtml(labels.sheetTimeseriesName)}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(labels.timeCol)}</th>
        <th class="num">${escapeHtml(labels.newUsersCol)}</th>
        <th class="num">${escapeHtml(labels.eventsCol)}</th>
        <th class="num">${escapeHtml(labels.tasksCol)}</th>
        <th class="num">${escapeHtml(labels.notesCol)}</th>
        <th class="num">${escapeHtml(labels.messagesCol)}</th>
        <th class="num">${escapeHtml(labels.totalCol)}</th>
      </tr>
    </thead>
    <tbody>${timeseriesHtml}</tbody>
  </table>
</body>
</html>`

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
  doc.write(html)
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
    window.setTimeout(cleanup, 120_000)
  }, 150)
}
