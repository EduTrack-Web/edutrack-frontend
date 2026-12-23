import { afterEach, describe, expect, it, vi } from 'vitest'

const savedFiles: string[] = []

vi.mock('jspdf', () => ({
  jsPDF: class MockDashboardPdf {
    public lastAutoTable?: { finalY: number }
    public internal = { pageSize: { getWidth: () => 297, getHeight: () => 210 } }
    public addFileToVFS() {}
    public addFont() {}
    public setFont() {}
    public setFontSize() {}
    public setTextColor() {}
    public setDrawColor() {}
    public setLineWidth() {}
    public setFillColor() {}
    public line() {}
    public rect() {}
    public roundedRect() {}
    public circle() {}
    public text() {}
    public getTextWidth(txt: string) {
      return txt.length * 1.5
    }
    public addImage() {}
    public addPage() {}
    public getNumberOfPages() {
      return 1
    }
    public setPage() {}
    public save(name: string) {
      savedFiles.push(name)
    }
  },
}))

vi.mock('jspdf-autotable', () => ({
  default: (doc: { lastAutoTable?: { finalY: number } }) => {
    doc.lastAutoTable = { finalY: 140 }
  },
}))

import type { DashboardExportConfig, DashboardExportLabels, DashboardExportPayload } from '@/modules/dashboard/models/dashboardExport'
import { downloadDashboardPdf } from '@/modules/dashboard/models/dashboardPdfGenerator'

const labels: DashboardExportLabels = {
  reportTitle: 'Báo cáo Dashboard',
  exportedBy: 'Người xuất',
  period: 'Khoảng thời gian',
  generatedAt: 'Xuất lúc',
  upcomingEvents: 'Sự kiện sắp tới',
  deadlines: 'Hạn chót',
  overdueTasks: 'Quá hạn',
  connections: 'Kết nối',
  recentNotes: 'Ghi chú gần nhất',
  totalHours: 'Tổng giờ',
  completionRate: 'Tỷ lệ hoàn thành',
  chartActivityTitle: 'Hoạt động',
  chartCategoryTitle: 'Phân bố lịch',
  sheetSummaryTitle: 'Tổng quan',
  sheetActivityTitle: 'Hoạt động chi tiết',
  sheetCategoryTitle: 'Danh mục',
  sheetTabName: 'Dashboard',
  totalLabel: 'Tổng cộng',
  notesSummaryTitle: 'Tóm tắt ghi chú',
  chartActivityEmpty: 'Chưa có hoạt động',
  chartCategoryEmpty: 'Chưa có danh mục',
  legendEvents: 'Sự kiện',
  legendTasks: 'Nhiệm vụ',
  personalCalendar: 'Lịch cá nhân',
  tasksCalendar: 'Nhiệm vụ',
  sharedCalendar: 'Lịch chia sẻ',
  otherCalendars: 'Lịch khác',
  linkedNotes: 'Gắn sự kiện',
  unlinkedNotes: 'Độc lập',
  friends: 'Bạn bè',
  groups: 'Nhóm',
  incomingRequests: 'Lời mời đến',
  outgoingRequests: 'Lời mời đi',
  messagesInRange: 'Tin nhắn',
  titleCol: 'Tiêu đề',
  typeCol: 'Loại',
  timeCol: 'Thời gian',
  statusCol: 'Trạng thái',
  categoryCol: 'Lịch',
  hoursCol: 'Giờ',
  percentCol: 'Phần trăm',
  weekdayCol: 'Ngày',
  eventsHoursCol: 'Sự kiện (giờ)',
  tasksHoursCol: 'Nhiệm vụ (giờ)',
  messagesCol: 'Tin nhắn',
  typeEvent: 'Sự kiện',
  typeTask: 'Nhiệm vụ',
  typeHoliday: 'Ngày lễ',
  statusCompleted: 'Xong',
  statusPending: 'Chưa xong',
  statusOverdue: 'Trễ',
  emptyRow: 'Không có dữ liệu',
}

describe('dashboardPdfGenerator', () => {
  afterEach(() => {
    savedFiles.length = 0
    vi.unstubAllGlobals()
  })

  it('generates PDF across landscape A4 (with rasterized charts & tables) and compact portrait A5 (empty states)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    vi.stubGlobal('URL', {
      createObjectURL: () => 'blob:svg',
      revokeObjectURL: vi.fn(),
    })
    const fakeCtx = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() }
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => 'data:image/png;base64,AA' }),
    })
    class MockImage {
      public onload: (() => void) | null = null
      public onerror: (() => void) | null = null
      public set src(_v: string) {
        if (this.onload) this.onload()
      }
    }
    vi.stubGlobal('Image', MockImage)

    const richPayload: DashboardExportPayload = {
      locale: 'vi',
      exportedAt: new Date('2026-12-23T05:00:00.000Z'),
      userName: 'Tuyet Minh',
      username: 'minh_2026',
      periodLabel: '2026-12-17 -> 2026-12-23',
      stats: {
        upcomingEvents: { value: 2, error: null },
        deadlines: { value: 1, error: null },
        overdueTasks: { value: 1, error: null },
        recentNotes: { value: 1, error: null },
        connections: { value: 4, error: null },
      },
      analytics: {
        totalEvents: 2,
        totalHours: 12,
        completionRate: { completed: 1, total: 2, percent: 50 },
        dailyActivity: [{ dayKey: 'wed', eventHours: 8, taskHours: 4, groupMessages: 3, directMessages: 1 }],
        categoryBreakdown: [{ id: 'own:lịch', name: 'Học tập', color: '#2563EB', hours: 12, percent: 100 }],
        notesSummary: { totalNotes: 2, linkedNotesCount: 1, unlinkedNotesCount: 1 },
        messagingSummary: { totalMessages: 4, groupMessages: 3, directMessages: 1, topChannels: [] },
        heatmap: [],
      },
      upcomingEvents: [
        { id: 'e1', entryType: 'event', title: 'Họp đồ án', startAt: '2026-12-23T08:00:00Z', endAt: '2026-12-23T09:00:00Z', allDay: false, isCompleted: false },
      ],
      deadlines: [
        { id: 't1', entryType: 'task', title: 'Nộp PDF', startAt: '2026-12-23T10:00:00Z', endAt: '2026-12-23T11:00:00Z', allDay: false, isCompleted: true },
      ],
      overdueTasks: [],
      recentNotes: [{ id: 'n1', title: 'Ghi chú ôn tập', updatedAt: '2026-12-23T04:00:00Z' }],
      connections: {
        friendsCount: 4,
        groupsCount: 2,
        incomingRequestsCount: 1,
        outgoingRequestsCount: 0,
        incomingRequests: [],
        outgoingRequests: [],
      },
      labels,
    }

    const a4Config: DashboardExportConfig = {
      format: 'pdf',
      paperSize: 'A4',
      orientation: 'landscape',
      marginPreset: 'normal',
      customMargins: { top: 15, right: 15, bottom: 15, left: 15 },
      includeHeaderFooter: true,
    }
    const out1 = await downloadDashboardPdf(richPayload, a4Config, 'dashboard-a4.pdf')
    expect(out1).toBe('dashboard-a4.pdf')

    const emptyPayload: DashboardExportPayload = {
      ...richPayload,
      analytics: null,
      upcomingEvents: [],
      deadlines: [],
      overdueTasks: [],
      recentNotes: [],
    }
    const a5Config: DashboardExportConfig = {
      format: 'pdf',
      paperSize: 'A5',
      orientation: 'portrait',
      marginPreset: 'narrow',
      customMargins: { top: 10, right: 10, bottom: 10, left: 10 },
      includeHeaderFooter: false,
    }
    const out2 = await downloadDashboardPdf(emptyPayload, a5Config, 'dashboard-a5.pdf')
    expect(out2).toBe('dashboard-a5.pdf')
    expect(savedFiles).toEqual(['dashboard-a4.pdf', 'dashboard-a5.pdf'])
  })
})
