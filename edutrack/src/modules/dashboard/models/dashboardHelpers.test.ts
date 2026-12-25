import { describe, expect, it, vi } from 'vitest'

import { buildDashboardWorkbook } from '@/modules/dashboard/models/dashboardExcelGenerator'
import {
  buildDashboardCsv,
  buildDashboardExportFilename,
  buildDashboardPrintHtml,
  resolveExportMargins,
  type DashboardExportPayload,
} from '@/modules/dashboard/models/dashboardExport'
import {
  applyRealtimeNoteChange,
  buildCalendarMonthGrid,
  buildQueryFromFilters,
  computeFloatingPosition,
  formatExplicitPeriodRange,
  formatIsoDateDisplay,
  getDashboardFilterStorageKey,
  isEmptyPeriodStats,
  isValidCustomDateRange,
  loadDashboardFilters,
  pickUpcomingEvents,
  saveDashboardFilters,
} from '@/modules/dashboard/models/dashboardHelpers'
import type { DashboardStatsDto } from '@/modules/dashboard/models/dashboard.types'
import { translate } from '@/modules/i18n/services/translator'

describe('dashboard helpers & i18n', () => {
  it('validates custom date ranges accurately', () => {
    expect(isValidCustomDateRange('', '2026-12-10')).toBe(false)
    expect(isValidCustomDateRange('2026-12-12', '2026-12-10')).toBe(false)
    expect(isValidCustomDateRange('2026-12-10', '2026-12-10')).toBe(true)
    expect(isValidCustomDateRange('2026-12-01', '2026-12-10')).toBe(true)
  })

  it('lists only events that have not ended as upcoming', () => {
    const event = (id: string, startAt: string, endAt: string) =>
      ({ id, title: id, startAt, endAt, allDay: false, entryType: 'event' }) as const
    const events = [
      event('ended', '2026-12-01T08:00:00.000Z', '2026-12-01T09:00:00.000Z'),
      event('ongoing', '2026-12-25T08:00:00.000Z', '2026-12-25T10:00:00.000Z'),
      event('holiday', '2026-12-25T00:00:00.000+07:00', '2026-12-25T23:59:59.999+07:00'),
      event('next', '2026-12-26T08:00:00.000Z', '2026-12-26T09:00:00.000Z'),
    ]
    const now = Date.parse('2026-12-25T09:00:00.000Z')

    expect(pickUpcomingEvents(events, 6, now).map((item) => item.id)).toEqual(['ongoing', 'holiday', 'next'])
    expect(pickUpcomingEvents(events, 2, now).map((item) => item.id)).toEqual(['ongoing', 'holiday'])
  })

  it('detects empty period based on range-filtered metrics', () => {
    const emptyStats: DashboardStatsDto = {
      upcomingEvents: { value: 0, error: null },
      deadlines: { value: 0, error: null },
      overdueTasks: { value: 1, error: null },
      recentNotes: { value: 3, error: null },
      connections: { value: 2, error: null },
    }
    expect(isEmptyPeriodStats(false, null, emptyStats)).toBe(true)

    const nonEmptyStats: DashboardStatsDto = {
      ...emptyStats,
      upcomingEvents: { value: 2, error: null },
    }
    expect(isEmptyPeriodStats(false, null, nonEmptyStats)).toBe(false)

    const partialErrorStats: DashboardStatsDto = {
      ...emptyStats,
      deadlines: { value: null, error: 'err' },
    }
    expect(isEmptyPeriodStats(false, null, partialErrorStats)).toBe(false)
  })

  it('prepends updated notes and caps recent notes at 5 in realtime', () => {
    const initial = [
      { id: '1', title: 'N1', updatedAt: '2026-12-09T01:00:00.000Z' },
      { id: '2', title: 'N2', updatedAt: '2026-12-09T02:00:00.000Z' },
      { id: '3', title: 'N3', updatedAt: '2026-12-09T03:00:00.000Z' },
      { id: '4', title: 'N4', updatedAt: '2026-12-09T04:00:00.000Z' },
      { id: '5', title: 'N5', updatedAt: '2026-12-09T05:00:00.000Z' },
    ]
    const updated = applyRealtimeNoteChange(initial, {
      action: 'updated',
      noteId: '3',
      title: 'N3 edited',
      updatedAt: '2026-12-09T06:00:00.000Z',
    })
    expect(updated).toHaveLength(5)
    expect(updated[0]).toEqual({
      id: '3',
      title: 'N3 edited',
      updatedAt: '2026-12-09T06:00:00.000Z',
    })

    const trashed = applyRealtimeNoteChange(updated, { action: 'trashed', noteId: '3' })
    expect(trashed.some((n) => n.id === '3')).toBe(false)
  })

  it('provides exact Vietnamese spec messages via i18n', () => {
    expect(translate('VI', 'dashboard.error.invalidDateRange')).toBe('Khoảng thời gian không hợp lệ')
    expect(translate('VI', 'dashboard.error.statsAll')).toBe('Không thể tải thống kê')
    expect(translate('VI', 'dashboard.emptyPeriod')).toBe('Chưa có dữ liệu trong khoảng thời gian này')
    expect(translate('VI', 'dashboard.action.retry')).toBe('Thử lại')
    expect(translate('VI', 'dashboard.section.recentNotes')).toBe('Ghi chú gần nhất')
    expect(translate('EN', 'dashboard.error.statsAll')).toBe('Unable to load statistics')
  })

  it('builds print HTML, clean CSV, and single-sheet Excel workbook with numeric values', { timeout: 15_000 }, async () => {
    const margins = resolveExportMargins({
      format: 'pdf',
      paperSize: 'Letter',
      orientation: 'landscape',
      marginPreset: 'custom',
      customMargins: { top: 15, right: 12, bottom: 15, left: 12 },
      includeHeaderFooter: true,
    })
    expect(margins).toEqual({ top: 15, right: 12, bottom: 15, left: 12 })

    const payload: DashboardExportPayload = {
      userName: 'Nguyễn Văn A',
      username: 'nguyenvana',
      periodLabel: '7 ngày tới',
      exportedAt: new Date('2026-12-09T10:00:00.000Z'),
      locale: 'vi-VN',
      stats: {
        upcomingEvents: { value: 2, error: null },
        deadlines: { value: 1, error: null },
        overdueTasks: { value: 0, error: null },
        recentNotes: { value: 1, error: null },
        connections: { value: 5, error: null },
      },
      analytics: {
        totalEvents: 2,
        totalHours: 4.5,
        completionRate: { completed: 1, total: 2, percent: 50 },
        dailyActivity: [
          { dayKey: 'mon', eventHours: 2.5, taskHours: 1, groupMessages: 3, directMessages: 1 },
          { dayKey: 'tue', eventHours: 1, taskHours: 0, groupMessages: 0, directMessages: 0 },
          { dayKey: 'wed', eventHours: 0, taskHours: 0, groupMessages: 0, directMessages: 0 },
          { dayKey: 'thu', eventHours: 0, taskHours: 0, groupMessages: 0, directMessages: 0 },
          { dayKey: 'fri', eventHours: 0, taskHours: 0, groupMessages: 0, directMessages: 0 },
          { dayKey: 'sat', eventHours: 0, taskHours: 0, groupMessages: 0, directMessages: 0 },
          { dayKey: 'sun', eventHours: 0, taskHours: 0, groupMessages: 0, directMessages: 0 },
        ],
        categoryBreakdown: [
          { id: 'own:lịch của tôi', name: 'Lịch của tôi', color: '#052659', hours: 3, percent: 50 },
          { id: 'tasks', name: 'Nhiệm vụ', color: '#D97706', hours: 1.5, percent: 25 },
          { id: 'shared', name: 'Lịch chia sẻ', color: '#0D9488', hours: 1.5, percent: 25 },
        ],
        notesSummary: { totalNotes: 2, linkedNotesCount: 1, unlinkedNotesCount: 1 },
        messagingSummary: { totalMessages: 4, groupMessages: 3, directMessages: 1, topChannels: [] },
        heatmap: [],
      },
      upcomingEvents: [
        {
          id: 'ev-1',
          title: 'Họp nhóm',
          startAt: '2026-12-09T02:00:00.000Z',
          endAt: '2026-12-09T03:00:00.000Z',
          allDay: false,
          entryType: 'event' as const,
          isCompleted: false,
        },
      ],
      deadlines: [],
      overdueTasks: [],
      recentNotes: [],
      connections: {
        friendsCount: 5,
        groupsCount: 2,
        incomingRequestsCount: 1,
        outgoingRequestsCount: 0,
        incomingRequests: [],
        outgoingRequests: [],
      },
      labels: {
        reportTitle: 'Báo cáo tổng quan',
        exportedBy: 'Người xuất',
        period: 'Khoảng thống kê',
        generatedAt: 'Xuất bản lúc',
        upcomingEvents: 'Sự kiện trong kỳ',
        deadlines: 'Thời hạn',
        overdueTasks: 'Quá hạn',
        connections: 'Bạn bè',
        recentNotes: 'Ghi chú gần nhất',
        totalHours: 'Tổng kỳ',
        completionRate: 'Tỷ lệ hoàn thành',
        chartActivityTitle: 'Biểu đồ phân bổ hoạt động theo ngày',
        chartCategoryTitle: 'Biểu đồ cơ cấu nhóm lịch biểu',
        sheetSummaryTitle: 'Chỉ số tổng quan',
        sheetActivityTitle: 'Phân bổ hoạt động theo ngày',
        sheetCategoryTitle: 'Cơ cấu nhóm lịch biểu',
        sheetTabName: 'Báo cáo tổng quan',
        totalLabel: 'Tổng cộng',
        notesSummaryTitle: 'Tóm tắt ghi chú',
        chartActivityEmpty: 'Chưa có dữ liệu',
        chartCategoryEmpty: 'Chưa có dữ liệu',
        legendEvents: 'Sự kiện (3.5h)',
        legendTasks: 'Nhiệm vụ (1h)',
        personalCalendar: 'Lịch cá nhân',
        tasksCalendar: 'Nhiệm vụ',
        sharedCalendar: 'Lịch chia sẻ',
        otherCalendars: 'Các lịch còn lại',
        linkedNotes: 'Gắn sự kiện (1)',
        unlinkedNotes: 'Độc lập (1)',
        friends: 'Bạn bè',
        groups: 'Nhóm chat',
        incomingRequests: 'Lời mời nhận được',
        outgoingRequests: 'Lời mời đã gửi',
        messagesInRange: 'Tin nhắn',
        titleCol: 'Tiêu đề',
        typeCol: 'Loại',
        timeCol: 'Thời gian',
        statusCol: 'Trạng thái',
        categoryCol: 'Nhóm lịch',
        hoursCol: 'Số giờ (h)',
        percentCol: 'Tỷ trọng (%)',
        weekdayCol: 'Ngày',
        eventsHoursCol: 'Sự kiện (giờ)',
        tasksHoursCol: 'Nhiệm vụ (giờ)',
        messagesCol: 'Tin nhắn',
        typeEvent: 'Sự kiện',
        typeTask: 'Nhiệm vụ',
        typeHoliday: 'Ngày lễ',
        statusCompleted: 'Đã hoàn thành',
        statusPending: 'Chưa hoàn thành',
        statusOverdue: 'Quá hạn',
        emptyRow: 'Không có dữ liệu',
      },
    }

    const html = buildDashboardPrintHtml(payload, {
      format: 'pdf',
      paperSize: 'Letter',
      orientation: 'landscape',
      marginPreset: 'custom',
      customMargins: { top: 15, right: 12, bottom: 15, left: 12 },
      includeHeaderFooter: true,
    })
    expect(html).toContain('size: Letter landscape;')
    expect(html).toContain('margin: 15mm 12mm 15mm 12mm;')
    expect(html).not.toContain('@top-right')
    expect(html).toContain('@bottom-right')
    expect(html).toContain('Nguyễn Văn A (@nguyenvana)')
    expect(html).toContain('viewBox="0 0 440 162"')
    expect(html).toContain('viewBox="0 0 120 120"')
    expect(html).toContain('Lịch chia sẻ')
    expect(html).toContain('print-color-adjust: exact')
    expect(html.match(/Xuất bản lúc:/g)?.length).toBe(1)
    expect(html).not.toContain('<footer class="doc-footer">')
    expect(html).toContain('<td>Sự kiện</td>')
    expect(html).toContain('<td>Chưa hoàn thành</td>')

    const csv = buildDashboardCsv(payload)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"Báo cáo tổng quan"')
    expect(csv).not.toContain('---')
    expect(csv).toContain('"Phân bổ hoạt động theo ngày"')
    expect(csv).toContain('"Cơ cấu nhóm lịch biểu"')
    expect(csv).toContain('"Bạn bè","5"')
    expect(csv).toContain('"Nhiệm vụ","1.5","25"')
    expect(csv).toContain('"Lịch chia sẻ","1.5","25"')
    expect(csv).toContain('"Họp nhóm","Sự kiện"')

    const workbook = await buildDashboardWorkbook(payload)
    expect(workbook.worksheets).toHaveLength(1)
    const sheet = workbook.worksheets[0]
    expect(sheet?.name).toBe('Báo cáo tổng quan')
    expect(sheet?.getCell(1, 1).value).toBe('Báo cáo tổng quan')
    const serializedValues: unknown[] = []
    sheet?.eachRow((row) => {
      row.eachCell((cell) => {
        serializedValues.push(cell.value)
      })
    })
    expect(serializedValues).toContain('Chỉ số tổng quan')
    expect(serializedValues).toContain('Phân bổ hoạt động theo ngày')
    expect(serializedValues).toContain('Nhiệm vụ')
    expect(serializedValues).toContain('Lịch chia sẻ')
    expect(serializedValues).toContain(1.5)
    expect(serializedValues).toContain(25)
    expect(sheet?.getColumn(1).width).toBeGreaterThanOrEqual(16)
  })

  it('builds localized export filenames with active period and minute timestamp', () => {
    const exportedAt = new Date(2026, 11, 11, 17, 9, 0)
    expect(
      buildDashboardExportFilename({
        extension: 'pdf',
        preset: 'today',
        language: 'VI',
        selectedYear: 2026,
        selectedQuarter: 4,
        selectedQuarterYear: 2026,
        customStartDate: '',
        customEndDate: '',
        exportedAt,
      }),
    ).toBe('Báo cáo ngày 11 tháng 12 năm 2026 - 1709-11122026.pdf')

    expect(
      buildDashboardExportFilename({
        extension: 'xlsx',
        preset: 'quarter',
        language: 'EN',
        selectedYear: 2026,
        selectedQuarter: 2,
        selectedQuarterYear: 2026,
        customStartDate: '',
        customEndDate: '',
        exportedAt,
      }),
    ).toBe('Report Q2 2026 - 1709-11122026.xlsx')

    expect(
      buildDashboardExportFilename({
        extension: 'csv',
        preset: 'custom',
        language: 'VI',
        selectedYear: 2026,
        selectedQuarter: 4,
        selectedQuarterYear: 2026,
        customStartDate: '2026-12-01',
        customEndDate: '2026-12-11',
        exportedAt,
      }),
    ).toBe('Báo cáo từ 01-12-2026 đến 11-12-2026 - 1709-11122026.csv')
  })

  it('formats explicit date ranges for month and quarter presets', () => {
    const label = formatExplicitPeriodRange({
      preset: 'quarter',
      selectedYear: 2026,
      selectedQuarter: 3,
      selectedQuarterYear: 2026,
      customStartDate: '',
      customEndDate: '',
      locale: 'vi-VN',
      labels: {
        today: 'Hôm nay',
        next7Days: '7 ngày tới',
        monthLabel: (m, y) => `Tháng ${m}/${y}`,
        quarterLabel: (q, y) => `Q${q}/${y}`,
        yearLabel: (y) => `Năm ${y}`,
      },
      now: new Date('2026-12-10T05:00:00.000Z'),
    })
    expect(label).toBe('Q3/2026 (01/07/2026 – 30/09/2026)')
  })

  it('formats ISO date display and builds Monday-aligned calendar grid for GlassDatePicker', () => {
    expect(formatIsoDateDisplay('2026-12-09')).toBe('09/12/2026')
    expect(formatIsoDateDisplay('')).toBe('')
    expect(formatIsoDateDisplay('invalid')).toBe('')

    const dec2026 = buildCalendarMonthGrid(2026, 12)
    expect(dec2026.length % 7).toBe(0)
    expect(dec2026[0]).toEqual({ date: '2026-11-30', dayNumber: 30, inCurrentMonth: false })
    expect(dec2026[1]).toEqual({ date: '2026-12-01', dayNumber: 1, inCurrentMonth: true })
    expect(dec2026.filter((d) => d.inCurrentMonth)).toHaveLength(31)

    expect(translate('VI', 'dashboard.stats.connections')).toBe('Bạn bè')
    expect(translate('EN', 'dashboard.stats.connections')).toBe('Friends')
    expect(translate('VI', 'dashboard.filter.today')).toBe('Hôm nay')
    expect(translate('EN', 'dashboard.filter.today')).toBe('Today')
    expect(translate('VI', 'dashboard.section.heatmapTitle')).toBe('Nhật ký hoạt động')
    expect(translate('EN', 'dashboard.section.heatmapTitle')).toBe('Activity Log')

    const clamped = computeFloatingPosition(
      { left: 1100, top: 700, bottom: 732, width: 120 },
      { width: 390, height: 844 },
      304,
      230,
      260,
    )
    expect(clamped.width).toBeLessThanOrEqual(390 - 24)
    expect(clamped.left).toBeGreaterThanOrEqual(12)
    expect(clamped.left + clamped.width).toBeLessThanOrEqual(390 - 12)
    expect(clamped.top).toBeGreaterThanOrEqual(12)
  })

  it('persists and validates dashboard filters across route changes in sessionStorage', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, val)
        },
        removeItem: (key: string) => {
          store.delete(key)
        },
      },
    })

    try {
      const key = getDashboardFilterStorageKey('user-123')
      expect(key).toBe('edutrack:dashboard-filters:user-123')

      saveDashboardFilters(key, {
        preset: 'custom',
        chartMode: 'messages',
        customStartDate: '2026-11-01',
        customEndDate: '2026-11-30',
        selectedYear: 2025,
        selectedQuarter: 2,
        selectedQuarterYear: 2026,
        activityMode: 'year',
        activityYear: 2025,
        activityMonth: 11,
      })

      const restored = loadDashboardFilters(key, new Date('2026-12-11T10:00:00Z'))
      expect(restored.preset).toBe('custom')
      expect(restored.customStartDate).toBe('2026-11-01')
      expect(restored.customEndDate).toBe('2026-11-30')
      expect(restored.chartMode).toBe('messages')
      expect(restored.activityMode).toBe('year')
      expect(buildQueryFromFilters(restored)).toEqual({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      })

      store.set(
        key,
        JSON.stringify({
          preset: 'custom',
          customStartDate: '2026-12-10',
          customEndDate: '2026-12-01',
          selectedQuarter: 99,
        }),
      )
      const sanitized = loadDashboardFilters(key, new Date('2026-12-11T10:00:00Z'))
      expect(sanitized.preset).toBe('today')
      expect(sanitized.selectedQuarter).toBe(4)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
