import { adminVi } from '@/modules/i18n/locales/vi/admin'
import { calendarVi } from '@/modules/i18n/locales/vi/calendar'
import { chatVi } from '@/modules/i18n/locales/vi/chat'
import { commonVi } from '@/modules/i18n/locales/vi/common'
import { notesVi } from '@/modules/i18n/locales/vi/notes'

export const viTranslations = {
  ...commonVi,
  ...adminVi,
  ...chatVi,
  ...calendarVi,
  ...notesVi,
} as const
