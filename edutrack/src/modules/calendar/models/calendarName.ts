import type { TranslationKey } from '@/modules/i18n/services/translator'

export const TASK_CALENDAR_NAME = 'Nhiệm vụ & Deadline'

// Lịch mặc định đổi tên theo ngôn ngữ; lịch người dùng đặt giữ nguyên.
export const calendarDisplayName = (name: string, t: (key: TranslationKey) => string): string =>
  name === TASK_CALENDAR_NAME ? t('calendar.event.tabTask') : name
