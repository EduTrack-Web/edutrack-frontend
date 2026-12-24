import { useCallback, useMemo, useRef, useState, type PropsWithChildren } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { ToastLevel, ToastMessage } from '@/shared/models/toast'
import { Icon, type IconName } from '@/shared/components/Icon'
import { ToastContext } from '@/shared/viewmodels/toastContext'

const iconByLevel: Record<ToastLevel, IconName> = { error: 'error', warning: 'warning', info: 'info', success: 'check' }
const toneByLevel: Record<ToastLevel, string> = { error: 'text-rose-400', warning: 'text-amber-400', info: 'text-sky-300', success: 'text-emerald-400' }

export function ToastProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation()
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const nextId = useRef(0)
  const remove = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])
  const showToast = useCallback((message: string, level: ToastLevel = 'info') => {
    const id = ++nextId.current
    // Riêng trang Lịch hiện thông báo ở giữa phía dưới.
    const placement = window.location.pathname.startsWith('/calendar') ? 'bottom' as const : 'top' as const
    setToasts((current) => [...current, { id, message, level, placement }].slice(-4))
    window.setTimeout(() => remove(id), 5000)
  }, [remove])
  const value = useMemo(() => ({ showToast }), [showToast])
  const labelByLevel: Record<ToastLevel, string> = {
    error: t('common.toast.error'),
    warning: t('common.toast.warning'),
    info: t('common.toast.info'),
    success: t('common.toast.success'),
  }

  const closeButton = (id: number, className: string) => <button className={`pointer-events-auto grid shrink-0 place-items-center rounded-full ${className}`} aria-label={t('common.toast.closeAria')} type="button" onClick={() => remove(id)}><Icon className="size-4" name="close" /></button>

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-3 top-3 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-3 sm:right-4 sm:top-4" aria-live="polite">
        {toasts.filter((toast) => toast.placement !== 'bottom').map((toast) => (
          <div className={`toast toast-${toast.level}`} key={toast.id} role={toast.level === 'error' ? 'alert' : 'status'}>
            <span className="toast-icon"><Icon name={iconByLevel[toast.level]} /></span>
            <div className="min-w-0 flex-1"><p className="text-sm font-black">{labelByLevel[toast.level]}</p><p className="mt-1 text-sm leading-5">{toast.message}</p></div>
            {closeButton(toast.id, 'size-8 hover:bg-black/5')}
          </div>
        ))}
      </div>
      <div className="toast-stack-bottom pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
        {toasts.filter((toast) => toast.placement === 'bottom').map((toast) => (
          <div className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900 py-2 pr-2 pl-3.5 text-xs font-medium leading-5 text-white shadow-xl dark:border-white/15 dark:bg-slate-800" key={toast.id} role={toast.level === 'error' ? 'alert' : 'status'}>
            <span className={toneByLevel[toast.level]} title={labelByLevel[toast.level]}><Icon className="size-4" name={iconByLevel[toast.level]} /></span>
            <span className="min-w-0">{toast.message}</span>
            {closeButton(toast.id, 'size-7 text-slate-300 hover:bg-white/10 hover:text-white')}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
