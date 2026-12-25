import type { TranslationKey } from '@/modules/i18n/services/translator'

export const TASK_CALENDAR_NAME = 'Nhiệm vụ & Deadline'

export const calendarDisplayName = (name: string, t: (key: TranslationKey) => string): string =>
  name === TASK_CALENDAR_NAME ? t('calendar.event.tabTask') : name
