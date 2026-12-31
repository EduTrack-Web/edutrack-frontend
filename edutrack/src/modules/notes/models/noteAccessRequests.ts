import type { translate } from '@/modules/i18n/services/translator'

type TranslateKey = Parameters<typeof translate>[1]

export const shareButtonLabel = (
  pendingCount: number | undefined,
  t: (key: TranslateKey, parameters?: Record<string, number>) => string,
): string =>
  pendingCount
    ? t('notes.share.pendingRequestsAria', { count: pendingCount })
    : t('notes.editor.shareAria')
