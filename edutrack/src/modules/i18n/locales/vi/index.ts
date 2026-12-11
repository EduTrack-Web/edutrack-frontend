import { calendarVi } from '@/modules/i18n/locales/vi/calendar'
import { chatVi } from '@/modules/i18n/locales/vi/chat'
import { commonVi } from '@/modules/i18n/locales/vi/common'
import { dashboardVi } from '@/modules/i18n/locales/vi/dashboard'
import { notesVi } from '@/modules/i18n/locales/vi/notes'
import { notificationsVi } from '@/modules/i18n/locales/vi/notifications'

export const viTranslations = {
  ...commonVi,
  ...chatVi,
  ...calendarVi,
  ...dashboardVi,
  ...notesVi,
  ...notificationsVi,
} as const
