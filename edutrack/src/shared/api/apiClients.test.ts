import { afterEach, describe, expect, it, vi } from 'vitest'

import { accountApi } from '@/modules/account/services/accountApi'
import { adminApi } from '@/modules/admin/services/admin.api'
import { authApi } from '@/modules/auth/services/authApi'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { chatApi } from '@/modules/chat/services/chatApi'
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi'
import { notesApi } from '@/modules/notes/services/notesApi'
import { notificationApi } from '@/modules/notifications/services/notificationApi'
import { API_BASE_URL, clearCsrfToken } from '@/shared/api/httpClient'

const okJson = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

describe('Frontend typed REST API clients', () => {
  afterEach(() => {
    clearCsrfToken()
    vi.unstubAllGlobals()
  })

  it('dispatches authApi, accountApi, and notificationApi endpoints with expected HTTP methods', async () => {
    const calls: Array<{ url: string; method: string }> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method ?? 'GET'
        calls.push({ url, method })
        if (url.endsWith('/auth/csrf-token')) return okJson({ csrfToken: 'csrf-tok' })
        return okJson({ notifications: [], unreadCount: 0, user: {}, otpId: 'otp-1' })
      }),
    )

    await authApi.login('an@edu.vn', 'Pass@123')
    await authApi.register({ fullName: 'An', email: 'an@edu.vn', password: 'P@1', confirmPassword: 'P@1' })
    await authApi.verifyRegistration('otp-1', '123456')
    await authApi.verifyTwoFactor('otp-1', '123456')
    await authApi.forgotPassword('an@edu.vn')
    await authApi.resendOtp('otp-1', 'registration')
    await authApi.me()
    await authApi.logout()
    expect(authApi.googleLoginUrl).toBe(`${API_BASE_URL}/auth/google/authorizations`)

    await accountApi.getProfile()
    await accountApi.updateProfile({ fullName: 'An Mới' })
    await accountApi.checkUsername('an_2026')
    await accountApi.setupProfile({ userType: 'student' })
    await accountApi.getSessions()
    await accountApi.revokeOtherSessions()
    await accountApi.send2faOtp()
    await accountApi.unlinkGoogle()
    await accountApi.sendDeleteAccountOtp()
    expect(accountApi.getGoogleLinkUrl()).toBe(`${API_BASE_URL}/auth/google/authorizations?action=link`)

    await notificationApi.getNotifications()
    await notificationApi.markAsRead('n-1')
    await notificationApi.markAllAsRead()
    await notificationApi.deleteNotification('n-1')

    expect(calls.some((c) => c.url.endsWith('/auth/sessions') && c.method === 'POST')).toBe(true)
    expect(calls.some((c) => c.url.endsWith('/users/me/profile-completion') && c.method === 'PATCH')).toBe(true)
    expect(calls.some((c) => c.url.endsWith('/notifications/n-1') && c.method === 'DELETE')).toBe(true)
  })

  it('serializes dashboardApi, notesApi, and adminApi query parameters cleanly', async () => {
    const urls: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input)
        urls.push(url)
        if (url.endsWith('/auth/csrf-token')) return okJson({ csrfToken: 'csrf-tok' })
        return okJson({ notes: [], invalidTagIds: [], events: [], tags: [], items: [] })
      }),
    )

    await dashboardApi.getStats({ preset: 'today' })
    await dashboardApi.getUpcomingEvents({ quarter: 4, year: 2026 })
    await dashboardApi.getDeadlines({ year: 2026 })
    await dashboardApi.getOverdueTasks()
    await dashboardApi.getRecentNotes()
    await dashboardApi.getConnections()
    await dashboardApi.getAnalytics({ startDate: '2026-12-01', endDate: '2026-12-23' })
    await dashboardApi.getActivityLog({ year: 2026, month: 12 })

    await notesApi.getNotes('ôn thi', ['t1', 't2'])
    await notesApi.createNote()
    await notesApi.duplicateNote('n1', 'en')
    await notesApi.searchLinkableEvents('họp', '2026-12-01', '2026-12-31')
    await notesApi.getTrashedNotes()
    await notesApi.restoreNote('n1')
    await notesApi.deletePermanently('n1')

    await adminApi.getSystemHealth()
    await adminApi.getUsers({ page: 1, limit: 15, search: 'minh', status: 'active', role: 'all', sortBy: 'createdAt', sortOrder: 'desc' })
    await adminApi.lockUser('u1', 'Spam')
    await adminApi.unlockUser('u1')
    await adminApi.updateUserRole('u1', 'admin')
    await adminApi.revokeUserSessions('u1')
    await adminApi.getReports({ page: 1, limit: 10, status: 'pending', reasonCategory: 'all' })
    await adminApi.bulkResolveReports({ reportIds: ['r1'], action: 'dismiss', deleteContent: false })
    await adminApi.getStatsOverview({ preset: '30d' })
    await adminApi.getMaintenanceSummary(7, 30)
    await adminApi.getMaintenanceItems('pending_users', 7, 30)
    await adminApi.runMaintenanceCleanup({ target: 'pending_users', pendingDays: 7, notificationDays: 30 })

    // calendarApi endpoints & ICS export
    const fakeLink = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
    vi.stubGlobal('document', {
      cookie: '',
      createElement: () => fakeLink,
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    })
    vi.stubGlobal('window', {
      URL: { createObjectURL: () => 'blob:ics', revokeObjectURL: vi.fn() },
    })
    await calendarApi.getPreferences()
    await calendarApi.updatePreferences({ weekStartsOn: 1 })
    await calendarApi.getLunarDates('2026-12-01', '2026-12-31')
    await calendarApi.getHolidays('2026-01-01', '2026-12-31')
    await calendarApi.getCategories()
    await calendarApi.createCategory({ name: 'Học tập', color: '#2563EB' })
    await calendarApi.updateCategory('cat-1', { name: 'Đồ án' })
    await calendarApi.toggleCategoryVisibility('cat-1', true)
    await calendarApi.setOnlyCategoryVisible('cat-1')
    await calendarApi.setAllCategoriesVisibility(true)
    await calendarApi.deleteCategory('cat-1')
    await calendarApi.exportCategoryIcs('cat-1')
    await calendarApi.importCategoryIcs('cat-1', 'BEGIN:VCALENDAR')
    await calendarApi.getEvents({ from: '2026-12-01', to: '2026-12-31', entryType: 'event', isCompleted: false, q: 'họp' })
    await calendarApi.getEventById('ev-1')
    await calendarApi.createEvent({ entryType: 'event', title: 'Họp', priority: 'medium', startDate: '2026-12-23T02:00:00Z', endDate: '2026-12-23T03:00:00Z' })
    await calendarApi.parseNaturalLanguage({ text: 'Họp sáng mai', timeZone: 'Asia/Ho_Chi_Minh', preferredEntryType: 'event' })
    await calendarApi.updateEvent('ev-1', { title: 'Họp 2', mode: 'this', targetDate: '2026-12-23T02:00:00Z' })
    await calendarApi.deleteEvent('ev-1', 'all', '2026-12-23', 'local_only')
    await calendarApi.toggleTaskComplete('ev-1', true, 'this', '2026-12-23T02:00:00Z')
    await calendarApi.respondInvite('ev-1', 'accepted')
    await calendarApi.resolveGuest('minh')
    await calendarApi.leaveEvent('ev-1')
    expect(calendarApi.getGoogleSyncStreamUrl()).toBe(`${API_BASE_URL}/calendar/google/stream`)
    await calendarApi.createGoogleAuthorization({ mode: 'add' })
    await calendarApi.getGoogleIntegrations()
    await calendarApi.updateGoogleIntegrationSettings('int-1', { syncToGoogleEnabled: true })
    await calendarApi.refreshGoogleCalendars('int-1')
    await calendarApi.syncGoogleIntegration('int-1')
    await calendarApi.unlinkGoogleIntegration('int-1')
    await calendarApi.toggleGoogleCalendarVisibility('cal-1', true)
    await calendarApi.syncSingleGoogleCalendar('cal-1')
    await calendarApi.retryGoogleSyncJob('job-1')
    await calendarApi.getGoogleConflicts()
    await calendarApi.resolveGoogleConflict('conf-1', { choice: 'local' })
    await calendarApi.enableEventShare('ev-1', false)
    await calendarApi.getSharedEvent('tok-1')
    await calendarApi.requestJoinSharedEvent('tok-1', 'Cho em vào')
    await calendarApi.respondJoinRequest('ev-1', 'req-1', 'approved')
    await calendarApi.getPublicCalendar('pub-1')
    await calendarApi.exportPublicCalendarIcs('pub-1')
    await calendarApi.subscribePublicCalendar('pub-1')

    // chatApi & extended notesApi endpoints
    await chatApi.searchMessages('báo cáo')
    await chatApi.getDirectConversations()
    await chatApi.openSelfDirectConversation()
    await chatApi.getDirectConversation('dc-1')
    await chatApi.getDirectConversationMessages('dc-1', 'c-1')
    await chatApi.sendDirectConversationMessage('dc-1', 'Chào bạn', 'cid-1')
    await chatApi.editDirectConversationMessage('dc-1', 'm-1', 'Chào lại')
    await chatApi.recallDirectConversationMessage('dc-1', 'm-1')
    await chatApi.deleteDirectConversationMessageForMe('dc-1', 'm-1')
    await chatApi.pinDirectConversationMessage('dc-1', 'm-1')
    await chatApi.toggleDirectConversationMessageReaction('dc-1', 'm-1', '👍')
    await chatApi.markDirectConversationAsRead('dc-1')
    await chatApi.getGroups()
    await chatApi.createGroup({ name: 'Nhóm Đồ án', description: 'Học tập', participantIds: ['u2', 'u3'], historyVisibility: 'all' })
    await chatApi.getGroup('g-1')
    await chatApi.updateGroup('g-1', { name: 'Nhóm Mới' })
    await chatApi.addGroupMembers('g-1', ['u4'])
    await chatApi.updateGroupMemberRole('g-1', 'u4', 'manager')
    await chatApi.markGroupAsRead('g-1')
    await chatApi.createGroupInviteLink('g-1')
    await chatApi.previewGroupInvite('inv-1')
    await chatApi.getGroupInvitations()
    await chatApi.acceptGroupInvitation('inv-1')
    await chatApi.joinGroupByInvite('inv-1', [{ question: 'Lý do?', answer: 'Học nhóm' }])
    await chatApi.getChannels()
    await chatApi.getGroupMessages('g-1')
    await chatApi.sendGroupMessage('g-1', 'Hello', 'cid-2')
    expect(chatApi.getAttachmentUrl('att-1', true)).toBe(`${API_BASE_URL}/chat/attachments/att-1?download=1`)
    await chatApi.voteGroupPoll('g-1', 'm-2', ['opt-1'])
    await chatApi.closeGroupPoll('g-1', 'm-2')
    await chatApi.editGroupMessage('g-1', 'm-2', 'Edited')
    await chatApi.recallGroupMessage('g-1', 'm-2')
    await chatApi.pinGroupMessage('g-1', 'm-2')
    await chatApi.getGroupArchive('g-1')
    await chatApi.getFriends('an')
    await chatApi.searchUsers('an')
    await chatApi.getUserProfile('u2')
    await chatApi.getFriendRequests()
    await chatApi.sendFriendRequest('an_2026')
    await chatApi.acceptFriendRequest('fr-1')
    await chatApi.blockUser('u3')
    await chatApi.reportMessage({ targetType: 'group_message', messageId: 'm-1', reasonCategory: 'spam' })
    await chatApi.getPreferences()
    await chatApi.updatePreferences({ showActivityStatus: true })

    await notesApi.getNote('n1')
    await notesApi.updateNote('n1', { title: 'Sửa', content: { type: 'doc', content: [] }, background: 'default' })
    await notesApi.createTag('Học tập', '#2563EB')
    await notesApi.getCollaborators('n1')
    await notesApi.setCollaborator('n1', 'u2', 'edit')
    await notesApi.getComments('n1')
    await notesApi.createComment('n1', 'Hay quá', 'Đoạn 1')
    await notesApi.createAccessRequest('n1', 'edit', 'Cho em sửa')
    await notesApi.respondAccessRequest('n1', 'ar-1', 'approved', 'edit')

    expect(urls.some((u) => u.includes('/dashboard/stats?preset=today'))).toBe(true)
    expect(urls.some((u) => u.includes('/dashboard/upcoming-events?quarter=4&year=2026'))).toBe(true)
    expect(urls.some((u) => u.includes('/notes?q=%C3%B4n+thi&tagIds=t1%2Ct2'))).toBe(true)
    expect(urls.some((u) => u.includes('/admin/users?page=1&limit=15&status=active&role=all&search=minh'))).toBe(true)
    expect(urls.some((u) => u.includes('/calendar/events?from=2026-12-01'))).toBe(true)
    expect(urls.some((u) => u.includes('/chat/groups/g-1/poll/close') || u.includes('/chat/groups/g-1/messages/m-2/poll/close'))).toBe(true)
  })
})
