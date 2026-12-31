import { createBrowserRouter } from 'react-router-dom'

import { PublicLayout } from '@/shared/components/layout/PublicLayout'
import { captureGoogleCalendarOfferFromUrl } from '@/modules/calendar/models/googleCalendarOffer'
import { App } from '@/app/App'
import { GuestOnly, RequireAdmin, RequireAuth } from '@/app/RouteGuards'

captureGoogleCalendarOfferFromUrl()

export const router = createBrowserRouter([
  {
    hydrateFallbackElement: null,
    element: <PublicLayout />,
    children: [
      {
        path: '/',
        lazy: async () => {
          const { LandingPage } = await import('@/modules/landing/views/LandingPage')
          return { Component: () => <GuestOnly><LandingPage /></GuestOnly> }
        },
      },
      {
        path: '/login',
        lazy: async () => {
          const { LoginPage } = await import('@/modules/auth/views/LoginPage')
          return { Component: () => <GuestOnly><LoginPage /></GuestOnly> }
        },
      },
      {
        path: '/register',
        lazy: async () => {
          const { RegisterPage } = await import('@/modules/auth/views/RegisterPage')
          return { Component: () => <GuestOnly><RegisterPage /></GuestOnly> }
        },
      },
      {
        path: '/forgot-password',
        lazy: async () => {
          const { ForgotPasswordPage } = await import('@/modules/auth/views/ForgotPasswordPage')
          return { Component: () => <GuestOnly><ForgotPasswordPage /></GuestOnly> }
        },
      },
      {
        path: '/privacy-policy',
        lazy: async () => {
          const { PrivacyPolicyPage } = await import('@/modules/landing/views/PrivacyPolicyPage')
          return { Component: PrivacyPolicyPage }
        },
      },
      {
        path: '/terms',
        lazy: async () => {
          const { TermsOfServicePage } = await import('@/modules/landing/views/TermsOfServicePage')
          return { Component: TermsOfServicePage }
        },
      },
    ],
  },
  {
    hydrateFallbackElement: null,
    path: '/calendar/public/:publicToken',
    lazy: async () => {
      const { PublicCalendarPage } = await import('@/modules/calendar/views/PublicCalendarPage')
      return { Component: PublicCalendarPage }
    },
  },
  {
    hydrateFallbackElement: null,
    path: '/onboarding',
    lazy: async () => {
      const { ProfileSetupPage } = await import('@/modules/onboarding/views/ProfileSetupPage')
      return { Component: () => <RequireAuth><ProfileSetupPage /></RequireAuth> }
    },
  },
  {
    hydrateFallbackElement: null,
    element: <RequireAuth><App /></RequireAuth>,
    children: [
      {
        path: '/dashboard',
        lazy: async () => {
          const { DashboardPage } = await import('@/modules/dashboard/views/DashboardPage')
          return { Component: DashboardPage }
        },
      },
      {
        path: '/calendar/shared/:shareToken',
        lazy: async () => {
          const { SharedEventPage } = await import('@/modules/calendar/views/SharedEventPage')
          return { Component: SharedEventPage }
        },
      },
      {
        path: '/calendar',
        lazy: async () => {
          const { CalendarPage } = await import('@/modules/calendar/views/CalendarPage')
          return { Component: CalendarPage }
        },
        children: [
          { index: true, element: null },
          { path: ':view', element: null },
        ],
      },
      {
        path: '/notes',
        lazy: async () => {
          const { NotesPage } = await import('@/modules/notes/views/NotesPage')
          return { Component: NotesPage }
        },
      },
      {
        path: '/notes/trash',
        lazy: async () => {
          const { NoteTrashPage } = await import('@/modules/notes/views/NoteTrashPage')
          return { Component: NoteTrashPage }
        },
      },
      {
        path: '/notes/:noteId',
        lazy: async () => {
          const { NoteEditorPage } = await import('@/modules/notes/views/NoteEditorPage')
          return { Component: NoteEditorPage }
        },
      },
      {
        path: '/notifications',
        lazy: async () => {
          const { NotificationsPage } = await import('@/modules/notifications/views/NotificationsPage')
          return { Component: NotificationsPage }
        },
      },
      {
        path: '/chat',
        lazy: async () => {
          const { ChatLayout } = await import('@/modules/chat/views/ChatLayout')
          return { Component: ChatLayout }
        },
        children: [
          {
            index: true,
            lazy: async () => {
              const { ChatHomePage } = await import('@/modules/chat/views/ChatHomePage')
              return { Component: ChatHomePage }
            },
          },
          {
            path: 'contacts',
            lazy: async () => {
              const { ChatPage } = await import('@/modules/chat/views/ChatPage')
              return { Component: ChatPage }
            },
          },
          {
            path: 'requests',
            lazy: async () => {
              const { ChatRequestsPage } = await import('@/modules/chat/views/ChatRequestsPage')
              return { Component: ChatRequestsPage }
            },
          },
          {
            path: 'settings',
            lazy: async () => {
              const { ChatSettingsPage } = await import('@/modules/chat/views/ChatSettingsPage')
              return { Component: ChatSettingsPage }
            },
          },
          {
            path: 'conversations/:conversationId',
            lazy: async () => {
              const { DirectChatPage } = await import('@/modules/chat/views/DirectChatPage')
              return { Component: DirectChatPage }
            },
          },
          {
            path: 'groups/:groupId',
            lazy: async () => {
              const { ChatGroupPage } = await import('@/modules/chat/views/ChatGroupPage')
              return { Component: ChatGroupPage }
            },
          },
        ],
      },
      {
        path: '/chat/join/:token',
        lazy: async () => {
          const { ChatGroupInvitePage } = await import('@/modules/chat/views/ChatGroupInvitePage')
          return { Component: ChatGroupInvitePage }
        },
      },
      {
        path: '/account',
        lazy: async () => {
          const { AccountPage } = await import('@/modules/account/views/AccountPage')
          return { Component: AccountPage }
        },
      },
      {
        path: '/admin',
        lazy: async () => {
          const { AdminPage } = await import('@/modules/admin/views/AdminPage')
          return { Component: () => <RequireAdmin><AdminPage /></RequireAdmin> }
        },
        children: [
          { index: true, element: null },
          { path: ':tab', element: null },
        ],
      },
    ],
  },
  {
    hydrateFallbackElement: null,
    path: '*',
    lazy: async () => {
      const { NotFoundPage } = await import('@/modules/landing/views/NotFoundPage')
      return { Component: NotFoundPage }
    },
  },
])
