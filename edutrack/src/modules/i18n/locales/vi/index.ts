import { accountVi } from '@/modules/i18n/locales/vi/account'
import { adminVi } from '@/modules/i18n/locales/vi/admin'
import { authVi } from '@/modules/i18n/locales/vi/auth'
import { calendarVi } from '@/modules/i18n/locales/vi/calendar'
import { chatVi } from '@/modules/i18n/locales/vi/chat'
import { commonVi } from '@/modules/i18n/locales/vi/common'
import { dashboardVi } from '@/modules/i18n/locales/vi/dashboard'
import { landingVi } from '@/modules/i18n/locales/vi/landing'
import { notesVi } from '@/modules/i18n/locales/vi/notes'
import { notificationsVi } from '@/modules/i18n/locales/vi/notifications'
import { onboardingVi } from '@/modules/i18n/locales/vi/onboarding'

export const viTranslations = {
  ...commonVi,
  ...authVi,
  ...landingVi,
  ...onboardingVi,
  ...accountVi,
  ...adminVi,
  ...chatVi,
  ...calendarVi,
  ...dashboardVi,
  ...notesVi,
  ...notificationsVi,
} as const
