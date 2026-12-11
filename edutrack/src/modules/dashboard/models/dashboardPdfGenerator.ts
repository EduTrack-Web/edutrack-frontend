import type { jsPDF } from 'jspdf'
import type { RowInput } from 'jspdf-autotable'

import {
  buildActivityBarChartSvgString,
  buildCategoryDonutRingSvgString,
  formatExportTimestamp,
  resolveExportCategoryName,
  resolveExportMargins,
  translateExportEntryType,
  translateExportStatus,
  type DashboardExportConfig,
  type DashboardExportPayload,
} from '@/modules/dashboard/models/dashboardExport'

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

const svgToPngDataUrl = (svgMarkup: string, widthPx: number, heightPx: number): Promise<string> =>
  new Promise((resolve, reject) => {
    const scale = 3
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = widthPx * scale
        canvas.height = heightPx * scale
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Canvas context unavailable'))
          return
        }
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/png'))
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Unable to rasterize SVG chart'))
    }
    img.src = url
  })

const parseHexColor = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    const r = clean.charAt(0)
    const g = clean.charAt(1)
    const b = clean.charAt(2)
    return [parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16)]
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ]
  }
  return [5, 38, 89]
}

const ellipsizeToWidth = (doc: jsPDF, text: string, maxWidthMm: number): string => {
  if (doc.getTextWidth(text) <= maxWidthMm) return text
  let trimmed = text
  while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}…`) > maxWidthMm) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

export const downloadDashboardPdf = async (
  payload: DashboardExportPayload,
  config: DashboardExportConfig,
  filename: string,
): Promise<string> => {
  const [{ jsPDF: JsPdfCtor }, autoTableModule, fonts] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadVietnameseFonts(),
  ])
  const autoTable = autoTableModule.default

  const formatMap: Record<DashboardExportConfig['paperSize'], 'a4' | 'a5' | 'letter'> = {
    A4: 'a4',
    A5: 'a5',
    Letter: 'letter',
  }

  const doc = new JsPdfCtor({
    orientation: config.orientation,
    unit: 'mm',
    format: formatMap[config.paperSize],
  }) as JsPdfWithAutoTable

  const fontName = fonts ? 'BeVietnamPro' : 'helvetica'
  if (fonts) {
    doc.addFileToVFS('BeVietnamPro-Regular.ttf', fonts.regularBase64)
    doc.addFont('BeVietnamPro-Regular.ttf', 'BeVietnamPro', 'normal')
    doc.addFileToVFS('BeVietnamPro-Bold.ttf', fonts.boldBase64)
    doc.addFont('BeVietnamPro-Bold.ttf', 'BeVietnamPro', 'bold')
  }

  const margins = resolveExportMargins(config)
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const contentW = pageW - margins.left - margins.right
  const footerReserve = config.includeHeaderFooter ? 8 : 0
  const runningHeaderOffset = config.includeHeaderFooter ? 6 : 0
  const topStart = margins.top + runningHeaderOffset
  const bottomLimit = pageH - margins.bottom - footerReserve
  const isCompactPaper = config.paperSize === 'A5' && config.orientation === 'portrait'

  const { labels } = payload
  const publishedText = formatExportTimestamp(payload.exportedAt.toISOString(), payload.locale)
  const userText = `${payload.userName} (@${payload.username})`

  let cursorY = topStart

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > bottomLimit) {
      doc.addPage()
      cursorY = topStart
    }
  }

  // Document Header (no generatedAt here; generatedAt belongs only to page footer)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(14)
  doc.setTextColor(5, 38, 89)
  doc.text(labels.reportTitle, margins.left, cursorY + 4)
  cursorY += 8

  doc.setFont(fontName, 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  const leftMeta = `${labels.exportedBy}: ${userText}`
  const rightMeta = `${labels.period}: ${payload.periodLabel}`
  if (isCompactPaper) {
    doc.text(ellipsizeToWidth(doc, leftMeta, contentW), margins.left, cursorY + 2)
    cursorY += 4.5
    doc.text(ellipsizeToWidth(doc, rightMeta, contentW), margins.left, cursorY + 2)
    cursorY += 4.5
  } else {
    doc.text(ellipsizeToWidth(doc, leftMeta, contentW * 0.48), margins.left, cursorY + 2)
    doc.text(ellipsizeToWidth(doc, rightMeta, contentW * 0.5), pageW - margins.right, cursorY + 2, {
      align: 'right',
    })
    cursorY += 5
  }

  doc.setDrawColor(5, 38, 89)
  doc.setLineWidth(0.5)
  doc.line(margins.left, cursorY, pageW - margins.right, cursorY)
  cursorY += 4.5

  // 4 KPI Boxes
  const kpiItems = [
    { label: labels.upcomingEvents, value: String(payload.stats?.upcomingEvents.value ?? 0) },
    { label: labels.deadlines, value: String(payload.stats?.deadlines.value ?? 0) },
    { label: labels.overdueTasks, value: String(payload.stats?.overdueTasks.value ?? 0) },
    { label: labels.connections, value: String(payload.connections.friendsCount) },
  ]
  const kpiCols = isCompactPaper ? 2 : 4
  const kpiGap = 3
  const kpiBoxW = (contentW - kpiGap * (kpiCols - 1)) / kpiCols
  const kpiBoxH = 14
  const kpiRows = Math.ceil(kpiItems.length / kpiCols)

  ensureSpace(kpiRows * (kpiBoxH + kpiGap) + 2)

  kpiItems.forEach((item, idx) => {
    const col = idx % kpiCols
    const row = Math.floor(idx / kpiCols)
    const x = margins.left + col * (kpiBoxW + kpiGap)
    const y = cursorY + row * (kpiBoxH + kpiGap)

    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(203, 213, 225)
    doc.setLineWidth(0.25)
    doc.roundedRect(x, y, kpiBoxW, kpiBoxH, 2, 2, 'FD')

    doc.setFont(fontName, 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(71, 85, 105)
    doc.text(ellipsizeToWidth(doc, item.label, kpiBoxW - 4), x + 2.5, y + 4.8)

    doc.setFont(fontName, 'bold')
    doc.setFontSize(12)
    doc.setTextColor(5, 38, 89)
    doc.text(item.value, x + 2.5, y + 11.2)
  })
  cursorY += kpiRows * (kpiBoxH + kpiGap) + 2

  // Charts Section
  const barSvg = buildActivityBarChartSvgString(payload)
  const donutSvg = buildCategoryDonutRingSvgString(payload)
  const [barPng, donutPng] = await Promise.all([
    barSvg ? svgToPngDataUrl(barSvg, 440, 162).catch(() => null) : Promise.resolve(null),
    donutSvg ? svgToPngDataUrl(donutSvg, 120, 120).catch(() => null) : Promise.resolve(null),
  ])

  const cardH = 44
  if (isCompactPaper) {
    ensureSpace(cardH * 2 + 6)
  } else {
    ensureSpace(cardH + 4)
  }

  const drawChartFrame = (x: number, y: number, w: number, h: number, title: string) => {
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(203, 213, 225)
    doc.setLineWidth(0.25)
    doc.roundedRect(x, y, w, h, 2, 2, 'FD')
    doc.setFont(fontName, 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(5, 38, 89)
    doc.text(ellipsizeToWidth(doc, title, w - 6), x + 3, y + 5.2)
  }

  const barW = isCompactPaper ? contentW : contentW * 0.54
  const donutW = isCompactPaper ? contentW : contentW - barW - 3
  const donutX = isCompactPaper ? margins.left : margins.left + barW + 3
  const donutY = isCompactPaper ? cursorY + cardH + 3 : cursorY

  // Left: Bar Chart
  drawChartFrame(margins.left, cursorY, barW, cardH, labels.chartActivityTitle)
  if (barPng) {
    const imgW = barW - 6
    const imgH = Math.min(30, imgW * (162 / 440))
    doc.addImage(barPng, 'PNG', margins.left + 3, cursorY + 7, imgW, imgH)
    doc.setFont(fontName, 'normal')
    doc.setFontSize(7)
    doc.setTextColor(71, 85, 105)
    doc.setFillColor(5, 38, 89)
    doc.rect(margins.left + 3, cursorY + cardH - 5.2, 2.2, 2.2, 'F')
    doc.text(labels.legendEvents, margins.left + 6.5, cursorY + cardH - 3.3)
    const evLegendW = doc.getTextWidth(labels.legendEvents)
    doc.setFillColor(217, 119, 6)
    doc.rect(margins.left + 10 + evLegendW, cursorY + cardH - 5.2, 2.2, 2.2, 'F')
    doc.text(labels.legendTasks, margins.left + 13.5 + evLegendW, cursorY + cardH - 3.3)
  } else {
    doc.setFont(fontName, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(labels.chartActivityEmpty, margins.left + barW / 2, cursorY + cardH / 2 + 2, {
      align: 'center',
    })
  }

  // Right: Category Donut Chart + Clean Native Vector Legend
  drawChartFrame(donutX, donutY, donutW, cardH, labels.chartCategoryTitle)
  const categories = payload.analytics?.categoryBreakdown ?? []
  if (donutPng && categories.length > 0) {
    const ringSize = Math.min(26, donutW * 0.32)
    doc.addImage(donutPng, 'PNG', donutX + 3, donutY + 9, ringSize, ringSize)
    const legendX = donutX + ringSize + 6
    const legendMaxW = donutW - ringSize - 9
    doc.setFont(fontName, 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(5, 38, 89)
    doc.text(`${payload.analytics?.totalHours ?? 0}h`, legendX, donutY + 11.5)

    categories.slice(0, 5).forEach((cat, idx) => {
      const rowY = donutY + 16.5 + idx * 4.8
      const [r, g, b] = parseHexColor(cat.color)
      doc.setFillColor(r, g, b)
      doc.circle(legendX + 1.2, rowY - 1, 1.1, 'F')

      const catLabel = resolveExportCategoryName(cat, labels)
      const valStr = `${cat.hours}h (${cat.percent}%)`

      doc.setFont(fontName, 'bold')
      doc.setFontSize(7)
      const valW = doc.getTextWidth(valStr)
      doc.setTextColor(30, 41, 59)
      doc.text(valStr, donutX + donutW - 3, rowY, { align: 'right' })

      doc.setFont(fontName, 'normal')
      const nameMaxW = Math.max(12, legendMaxW - valW - 5)
      doc.text(ellipsizeToWidth(doc, catLabel, nameMaxW), legendX + 3.5, rowY)
    })
  } else {
    doc.setFont(fontName, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(labels.chartCategoryEmpty, donutX + donutW / 2, donutY + cardH / 2 + 2, {
      align: 'center',
    })
  }

  cursorY = (isCompactPaper ? donutY + cardH : cursorY + cardH) + 5

  // Section + Table helper
  const drawTableSection = (
    heading: string,
    head: RowInput[],
    body: RowInput[],
  ) => {
    ensureSpace(22)
    doc.setFillColor(84, 131, 131)
    doc.rect(margins.left, cursorY + 0.5, 1, 4.2, 'F')
    doc.setFont(fontName, 'bold')
    doc.setFontSize(10)
    doc.setTextColor(5, 38, 89)
    doc.text(ellipsizeToWidth(doc, heading, contentW - 4), margins.left + 2.5, cursorY + 4)
    cursorY += 6

    autoTable(doc, {
      startY: cursorY,
      head,
      body,
      margin: {
        top: topStart,
        right: margins.right,
        bottom: margins.bottom + footerReserve,
        left: margins.left,
      },
      styles: {
        font: fontName,
        fontSize: 8,
        cellPadding: 2,
        textColor: [2, 16, 36],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: {
        font: fontName,
        fontStyle: 'bold',
        fillColor: [227, 245, 255],
        textColor: [5, 38, 89],
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    })
    cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 10) + 5
  }

  const eventRowsOrEmpty = (
    items: typeof payload.upcomingEvents,
    useEnd: boolean,
    forceOverdue = false,
  ): RowInput[] =>
    items.length === 0
      ? [[{ content: labels.emptyRow, colSpan: 4, styles: { halign: 'center', textColor: [100, 116, 139] } }]]
      : items.map((ev) => [
          ev.title,
          translateExportEntryType(ev.entryType, labels),
          formatExportTimestamp(useEnd ? ev.endAt : ev.startAt, payload.locale, ev.allDay),
          translateExportStatus(ev, labels, forceOverdue),
        ])

  drawTableSection(
    `${labels.upcomingEvents} (${labels.totalHours}: ${payload.analytics?.totalHours ?? 0}h)`,
    [[labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol]],
    eventRowsOrEmpty(payload.upcomingEvents, false),
  )

  drawTableSection(
    `${labels.deadlines} (${labels.completionRate}: ${payload.analytics?.completionRate.percent ?? 0}%)`,
    [[labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol]],
    eventRowsOrEmpty(payload.deadlines, true),
  )

  drawTableSection(
    labels.overdueTasks,
    [[labels.titleCol, labels.typeCol, labels.timeCol, labels.statusCol]],
    eventRowsOrEmpty(payload.overdueTasks, true, true),
  )

  const noteBody: RowInput[] =
    payload.recentNotes.length === 0
      ? [[{ content: labels.emptyRow, colSpan: 2, styles: { halign: 'center', textColor: [100, 116, 139] } }]]
      : payload.recentNotes.map((n) => [
          n.title,
          formatExportTimestamp(n.updatedAt, payload.locale),
        ])

  drawTableSection(labels.recentNotes, [[labels.titleCol, labels.timeCol]], noteBody)

  drawTableSection(
    labels.connections,
    [],
    [
      [
        labels.friends,
        payload.connections.friendsCount,
        labels.groups,
        payload.connections.groupsCount,
      ],
      [
        labels.incomingRequests,
        payload.connections.incomingRequestsCount,
        labels.outgoingRequests,
        payload.connections.outgoingRequestsCount,
      ],
    ],
  )

  // Add single running header & footer per page if enabled
  if (config.includeHeaderFooter) {
    const totalPages = doc.getNumberOfPages()
    const headerY = Math.max(5, margins.top * 0.65)
    const footerY = pageH - Math.max(5, margins.bottom * 0.45)

    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page)

      doc.setFont(fontName, 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(5, 38, 89)
      doc.text('EduTrack', margins.left, headerY)

      doc.setFont(fontName, 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text(`${labels.generatedAt}: ${publishedText}`, margins.left, footerY)
      doc.text(`${page} / ${totalPages}`, pageW - margins.right, footerY, { align: 'right' })
    }
  }

  doc.save(filename)
  return filename
}
