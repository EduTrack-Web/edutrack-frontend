import { afterEach, describe, expect, it, vi } from 'vitest'

const savedPdfNames: string[] = []

vi.mock('jspdf', () => ({
  jsPDF: class MockJsPdf {
    public lastAutoTable?: { finalY: number }
    public internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } }
    public addFileToVFS() {}
    public addFont() {}
    public setFont() {}
    public setFontSize() {}
    public setTextColor() {}
    public text() {}
    public getNumberOfPages() {
      return 2
    }
    public setPage() {}
    public save(name: string) {
      savedPdfNames.push(name)
    }
  },
}))

vi.mock('jspdf-autotable', () => ({
  default: (doc: { lastAutoTable?: { finalY: number } }) => {
    doc.lastAutoTable = { finalY: 95 }
  },
}))

import type { AdminStatsOverview } from '@/modules/admin/models/admin.types'
import {
  type AdminStatsExportLabels,
  downloadAdminStatsCsv,
  downloadAdminStatsExcel,
  downloadAdminStatsPdf,
  printAdminStatsReport,
} from '@/modules/admin/models/adminStatsExport'

const sampleStats: AdminStatsOverview = {
  range: { preset: '30d', from: '2026-12-01', to: '2026-12-23', granularity: 'day', days: 23 },
  users: { total: 100, active: 80, pending: 10, locked: 10, newInPeriod: 15, activeInPeriod: 60 },
  features: { eventsCreated: 200, tasksCreated: 50, tasksCompleted: 25, taskCompletionRate: 50, notesCreated: 90, messagesSent: 400 },
  moderation: { totalReportsInPeriod: 4, pendingReportsTotal: 1, resolvedInPeriod: 2, dismissedInPeriod: 1 },
  timeseries: [
    { key: '2026-12-01', label: '01/12', newUsers: 2, events: 5, tasks: 1, notes: 3, messages: 10 },
  ],
}

const sampleLabels: AdminStatsExportLabels = {
  reportTitle: 'Báo cáo thống kê Admin',
  periodLabel: 'Giai đoạn',
  generatedAtLabel: 'Xuất lúc',
  sectionGroupCol: 'Nhóm',
  metricCol: 'Chỉ số',
  valueCol: 'Giá trị',
  groupUsers: 'Người dùng',
  groupFeatures: 'Tính năng',
  groupModeration: 'Kiểm duyệt',
  usersTotal: 'Tổng',
  usersActive: 'Hoạt động',
  usersPending: 'Chờ',
  usersLocked: 'Khóa',
  usersNewInPeriod: 'Mới',
  usersActiveInPeriod: 'Hoạt động kỳ',
  eventsCreated: 'Sự kiện',
  tasksCreated: 'Nhiệm vụ',
  tasksCompleted: 'Hoàn thành',
  taskCompletionRate: 'Tỷ lệ',
  notesCreated: 'Ghi chú',
  messagesSent: 'Tin nhắn',
  reportsInPeriod: 'Phát sinh',
  reportsPending: 'Chờ duyệt',
  reportsResolved: 'Đã xử lý',
  reportsDismissed: 'Bỏ qua',
  sheetSummaryName: 'Tổng quan [Kỳ]',
  sheetTimeseriesName: 'Xu hướng',
  timeCol: 'Thời gian',
  newUsersCol: 'User mới',
  eventsCol: 'Sự kiện',
  tasksCol: 'Nhiệm vụ',
  notesCol: 'Ghi chú',
  messagesCol: 'Tin nhắn',
  totalCol: 'Tổng',
  totalRowLabel: 'Tổng cộng',
  headerBrand: 'EduTrack Admin',
  pageLabel: 'Trang',
}

describe('adminStatsExport utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('generates UTF-8 BOM CSV with formula neutralization and triggers download', async () => {
    const blobs: Blob[] = []
    let clickedName = ''
    const fakeAnchor = {
      href: '',
      download: '',
      style: { display: '' },
      click: () => {
        clickedName = fakeAnchor.download
      },
      remove: () => undefined,
    }

    vi.stubGlobal('document', {
      createElement: () => fakeAnchor,
      body: { appendChild: () => undefined, removeChild: () => undefined },
    })
    vi.stubGlobal('window', { setTimeout: globalThis.setTimeout })
    vi.stubGlobal('URL', {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob)
        return 'blob:csv-mock'
      },
      revokeObjectURL: () => undefined,
    })

    downloadAdminStatsCsv(
      {
        ...sampleStats,
        timeseries: [{ ...sampleStats.timeseries[0]!, label: '=CMD()' }],
      },
      sampleLabels,
      'vi-VN',
    )

    expect(clickedName).toBe('edutrack-admin-stats-2026-12-01-to-2026-12-23.csv')
    expect(blobs).toHaveLength(1)
    const csvText = await blobs[0]!.text()
    expect(csvText).toContain("'=CMD(),2,5,1,3,10,21")
    expect(csvText).toContain('50%')
  })

  it('builds 2-sheet ExcelJS workbook cleanly for admin statistics', { timeout: 15_000 }, async () => {
    const blobs: Blob[] = []
    let clickedName = ''
    const fakeAnchor = {
      href: '',
      download: '',
      style: { display: '' },
      click: () => {
        clickedName = fakeAnchor.download
      },
      remove: () => undefined,
    }

    vi.stubGlobal('document', {
      createElement: () => fakeAnchor,
      body: { appendChild: () => undefined, removeChild: () => undefined },
    })
    vi.stubGlobal('window', { setTimeout: globalThis.setTimeout })
    vi.stubGlobal('URL', {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob)
        return 'blob:xlsx-mock'
      },
      revokeObjectURL: () => undefined,
    })

    await downloadAdminStatsExcel(sampleStats, sampleLabels, 'vi-VN')
    expect(clickedName).toBe('edutrack-admin-stats-2026-12-01-to-2026-12-23.xlsx')
    expect(blobs).toHaveLength(1)
    expect(blobs[0]!.size).toBeGreaterThan(1000)
  })

  it('generates Admin stats PDF via jsPDF and triggers hidden iframe print report', async () => {
    savedPdfNames.length = 0
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))

    await downloadAdminStatsPdf(
      sampleStats,
      { format: 'pdf', paperSize: 'A4', orientation: 'portrait', includeHeaderFooter: true },
      sampleLabels,
      'vi-VN',
    )
    expect(savedPdfNames).toEqual(['edutrack-admin-stats-2026-12-01-to-2026-12-23.pdf'])

    let writtenHtml = ''
    let printed = false
    const fakeIframe = {
      style: { position: '', right: '', bottom: '', width: '', height: '', border: '' },
      parentNode: { mock: true },
      contentWindow: {
        document: {
          open: vi.fn(),
          write: (html: string) => {
            writtenHtml = html
          },
          close: vi.fn(),
        },
        addEventListener: (_evt: string, cb: () => void) => cb(),
        focus: vi.fn(),
        print: () => {
          printed = true
        },
      },
    }
    vi.stubGlobal('document', {
      createElement: () => fakeIframe,
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    })
    vi.stubGlobal('window', {
      setTimeout: (fn: () => void) => {
        fn()
        return 1
      },
    })

    printAdminStatsReport(
      sampleStats,
      { format: 'pdf', paperSize: 'A4', orientation: 'landscape', includeHeaderFooter: true },
      sampleLabels,
      'en-US',
    )
    expect(writtenHtml).toContain('Báo cáo thống kê Admin')
    expect(writtenHtml).toContain('2026-12-01')
    expect(printed).toBe(true)
  })
})
