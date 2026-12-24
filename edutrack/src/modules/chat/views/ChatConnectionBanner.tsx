import { useSyncExternalStore } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Dòng báo mất kết nối ở đầu khung trò chuyện, tự ẩn khi kết nối lại. */
export function ChatConnectionBanner({ isSocketDown }: { isSocketDown: boolean }) {
  const { t } = useTranslation()
  // Trình duyệt báo mất mạng ngay, còn socket phải chờ hết hạn ping mới biết.
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
  if (isOnline && !isSocketDown) return null

  return (
    <p className="shrink-0 bg-amber-100 px-3 py-1 text-center text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200" role="status">
      {t('chat.connection.lost')}
    </p>
  )
}
