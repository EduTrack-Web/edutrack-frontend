import { adminEn } from '@/modules/i18n/locales/en/admin'
import { calendarEn } from '@/modules/i18n/locales/en/calendar'
import { chatEn } from '@/modules/i18n/locales/en/chat'
import { commonEn } from '@/modules/i18n/locales/en/common'
import { dashboardEn } from '@/modules/i18n/locales/en/dashboard'
import { notesEn } from '@/modules/i18n/locales/en/notes'
import { notificationsEn } from '@/modules/i18n/locales/en/notifications'
import type { viTranslations } from '@/modules/i18n/locales/vi'

export const enTranslations = {
  ...commonEn,
  ...adminEn,
  ...chatEn,
  ...calendarEn,
  ...dashboardEn,
  ...notesEn,
  ...notificationsEn,
} as const satisfies Record<keyof typeof viTranslations, string>
