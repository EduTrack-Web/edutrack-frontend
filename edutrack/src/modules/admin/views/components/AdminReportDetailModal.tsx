import { type FormEvent, useState } from 'react'

import type {
  AdminReportDetail,
  ResolveReportPayload,
  ViolationResolutionAction,
} from '@/modules/admin/models/admin.types'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface AdminReportDetailModalProps {
  currentUserId?: string
  report: AdminReportDetail | null
  isLoading: boolean
  isSubmitting: boolean
  fieldErrors: Readonly<Record<string, string>>
  onClearFieldError: (field: string) => void
  onClose: () => void
  onResolve: (reportId: string, payload: ResolveReportPayload) => Promise<boolean>
}

export function AdminReportDetailModal(props: AdminReportDetailModalProps) {
  if (!props.report && !props.isLoading) return null
  return <AdminReportDetailModalBody key={props.report?.id ?? 'loading'} {...props} />
}

function AdminReportDetailModalBody({
  currentUserId,
  report,
  isLoading,
  isSubmitting,
  fieldErrors,
  onClearFieldError,
  onClose,
  onResolve,
}: AdminReportDetailModalProps) {
  const { t, language } = useTranslation()
  const locale = interfaceLocale(language)
  const [action, setAction] = useState<ViolationResolutionAction>('dismiss')
  const [deleteContent, setDeleteContent] = useState(true)
  const [resolutionNote, setResolutionNote] = useState('')
  const [lockReason, setLockReason] = useState('')
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})

  const canLockReportedUser = Boolean(
    report &&
      report.reportedUser.role !== 'admin' &&
      report.reportedUser.id !== currentUserId &&
      report.reportedUser.status === 'active',
  )

  const mergedErrors = { ...localErrors, ...fieldErrors }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!report || isSubmitting) return

    const nextErrors: Record<string, string> = {}
    const trimmedNote = resolutionNote.trim()
    const trimmedLockReason = lockReason.trim()

    if (trimmedNote.length > 500) {
      nextErrors.resolutionNote = t('admin.reports.modal.errorNoteLength')
    }
    if (action === 'warn_user' && trimmedNote.length < 5) {
      nextErrors.resolutionNote = t('admin.reports.modal.errorWarnLength')
    }
    if (action === 'lock_user' && (trimmedLockReason.length < 5 || trimmedLockReason.length > 500)) {
      nextErrors.lockReason = t('admin.reports.modal.errorLockReasonLength')
    }

    if (Object.keys(nextErrors).length > 0) {
      setLocalErrors(nextErrors)
      return
    }

    const ok = await onResolve(report.id, {
      action,
      deleteContent: action === 'delete_content' ? true : action === 'dismiss' ? false : deleteContent,
      ...(trimmedNote ? { resolutionNote: trimmedNote } : {}),
      ...(action === 'lock_user' ? { lockReason: trimmedLockReason } : {}),
    })

    if (ok) {
      setResolutionNote('')
      setLockReason('')
      setLocalErrors({})
    }
  }

  return (
    <div
      aria-labelledby="admin-report-detail-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
      role="dialog"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-report-detail-title"
            >
              {t('admin.reports.modal.title')}
            </h3>
            {report && (
              <p className="mt-0.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                {report.targetType === 'group_message'
                  ? t('admin.reports.modal.groupMsg')
                  : t('admin.reports.modal.directMsg')}{' '}
                · {t('admin.reports.modal.reportCount', { count: report.reportCount })}
              </p>
            )}
          </div>
          <button
            aria-label={t('admin.reports.modal.close')}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
          >
            <Icon className="size-5" name="close" />
          </button>
        </div>

        {isLoading && !report ? (
          <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            {t('admin.reports.modal.loading')}
          </div>
        ) : (
          report && (
            <div className="mt-4 space-y-5">
              {/* Thông tin người bị báo cáo */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-palette-950/5 p-4 text-xs dark:bg-white/5 sm:grid-cols-3">
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.reports.modal.reportedSender')}
                  </p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {report.reportedUser.fullName}
                  </p>
                  <p className="text-palette-950/70 dark:text-palette-100/70">
                    @{report.reportedUser.username}
                  </p>
                </div>
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.reports.modal.accountStatus')}
                  </p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {report.reportedUser.status ?? t('admin.reports.modal.unknownStatus')} ·{' '}
                    {report.reportedUser.role === 'admin'
                      ? t('admin.users.role.admin')
                      : t('admin.users.role.user')}
                  </p>
                </div>
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.reports.modal.priorViolationsLabel')}
                  </p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {t('admin.reports.modal.priorViolationsCount', {
                      count: report.priorViolationsCount,
                    })}
                  </p>
                </div>
              </div>

              {/* Bản gốc nội dung bị báo cáo */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-palette-950/65 dark:text-palette-100/65">
                  {t('admin.reports.modal.recordedContent')}
                </p>
                <blockquote className="mt-1.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-palette-950 dark:text-white">
                  {report.contentSnapshot}
                </blockquote>
              </div>

              {/* Ngữ cảnh hội thoại */}
              {report.contextMessages.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.reports.modal.conversationContext', {
                      count: report.contextMessages.length,
                    })}
                  </p>
                  <div className="mt-1.5 space-y-2 rounded-2xl border border-palette-950/10 bg-palette-950/[0.03] p-3 dark:border-white/10 dark:bg-white/[0.03]">
                    {report.contextMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl px-3 py-2 text-xs ${
                          msg.isTarget
                            ? 'border border-rose-500/40 bg-rose-500/10'
                            : 'bg-white/70 dark:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-palette-950 dark:text-white">
                            {msg.senderName} (@{msg.senderUsername})
                            {msg.isTarget && (
                              <span className="ml-2 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] text-white">
                                {t('admin.reports.modal.targetMessageBadge')}
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] text-palette-950/60 dark:text-palette-100/60">
                            {new Date(msg.createdAt).toLocaleTimeString(locale)}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-palette-950/85 dark:text-palette-100/85">
                          {msg.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Danh sách người báo cáo */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-palette-950/65 dark:text-palette-100/65">
                  {t('admin.reports.modal.reportersDetail', { count: report.reporters.length })}
                </p>
                <ul className="mt-1.5 space-y-2">
                  {report.reporters.map((entry, idx) => (
                    <li
                      key={`${entry.user.id}-${idx}`}
                      className="rounded-2xl border border-palette-950/10 px-3.5 py-2.5 text-xs dark:border-white/10"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-palette-950 dark:text-white">
                          {entry.user.fullName} (@{entry.user.username})
                        </span>
                        <span className="rounded-full bg-palette-950/10 px-2.5 py-0.5 font-semibold dark:bg-white/10">
                          {t(`admin.reports.reason.${entry.reasonCategory}`)}
                        </span>
                      </div>
                      {entry.description && (
                        <p className="mt-1 text-palette-950/75 dark:text-palette-100/75">
                          {entry.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Form xử lý hoặc kết quả đã xử lý */}
              {report.status !== 'pending' ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-900 dark:text-emerald-200">
                  <p className="font-bold">
                    {t('admin.reports.modal.alreadyResolved', {
                      status:
                        report.status === 'dismissed'
                          ? t('admin.reports.status.dismissed')
                          : t('admin.reports.status.resolved'),
                    })}
                  </p>
                  <p className="mt-1">
                    {t('admin.reports.modal.actionTakenLabel')}{' '}
                    <span className="font-semibold">
                      {report.actionTaken === 'none'
                        ? t('admin.reports.modal.actionNone')
                        : t(`admin.reports.modal.action.${report.actionTaken}`)}
                    </span>
                    {report.contentDeleted ? t('admin.reports.modal.contentDeletedTag') : ''}
                  </p>
                  {report.resolutionNote && (
                    <p className="mt-1">
                      {t('admin.reports.modal.resolutionNotePrefix', {
                        note: report.resolutionNote,
                      })}
                    </p>
                  )}
                  {report.resolvedBy && report.resolvedAt && (
                    <p className="mt-1 opacity-80">
                      {t('admin.reports.modal.resolvedByAt', {
                        name: report.resolvedBy.fullName,
                        time: new Date(report.resolvedAt).toLocaleString(locale),
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <form className="space-y-4 border-t border-palette-950/10 pt-4 dark:border-white/10" noValidate onSubmit={(e) => void handleSubmit(e)}>
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-bold text-palette-950 dark:text-white">
                      {t('admin.reports.modal.chooseAction')}
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(['dismiss', 'delete_content', 'warn_user', 'lock_user'] as const).map((item) => {
                        const isLockDisabled = item === 'lock_user' && !canLockReportedUser
                        return (
                          <label
                            key={item}
                            className={`flex min-h-10 items-center gap-2 rounded-xl border border-palette-950/10 px-3 py-2 text-xs font-semibold text-palette-950 dark:border-white/10 dark:text-white ${
                              isLockDisabled
                                ? 'cursor-not-allowed opacity-50'
                                : 'cursor-pointer hover:bg-palette-950/5 dark:hover:bg-white/5'
                            }`}
                          >
                            <input
                              checked={action === item}
                              className="size-4 accent-palette-900 dark:accent-palette-400"
                              disabled={isLockDisabled}
                              name="resolutionAction"
                              onChange={() => {
                                setAction(item)
                                setLocalErrors({})
                                onClearFieldError('resolutionNote')
                                onClearFieldError('lockReason')
                              }}
                              type="radio"
                              value={item}
                            />
                            <span>{t(`admin.reports.modal.action.${item}`)}</span>
                          </label>
                        )
                      })}
                    </div>
                    {!canLockReportedUser && (
                      <p className="text-xs text-palette-950/65 dark:text-palette-100/70">
                        {t('admin.reports.modal.lockDisabledNote')}
                      </p>
                    )}
                  </fieldset>

                  {(action === 'warn_user' || action === 'lock_user') && !report.contentDeleted && (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-palette-950 dark:text-white">
                      <input
                        checked={deleteContent}
                        className="size-4 rounded accent-palette-900 dark:accent-palette-400"
                        onChange={(event) => setDeleteContent(event.target.checked)}
                        type="checkbox"
                      />
                      <span>{t('admin.reports.modal.alsoDeleteContent')}</span>
                    </label>
                  )}

                  {action === 'lock_user' && (
                    <div className="space-y-1.5">
                      <label
                        className="block text-sm font-semibold text-palette-950 dark:text-white"
                        htmlFor="report-lock-reason"
                      >
                        {t('admin.reports.modal.lockReasonLabel')}{' '}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        aria-describedby={mergedErrors.lockReason ? 'report-lock-reason-error' : undefined}
                        aria-invalid={Boolean(mergedErrors.lockReason)}
                        className={`min-h-10 w-full rounded-xl border bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
                          mergedErrors.lockReason
                            ? 'border-rose-500 focus:border-rose-500'
                            : 'border-palette-950/15 focus:border-palette-600 dark:border-white/15'
                        }`}
                        id="report-lock-reason"
                        maxLength={500}
                        onChange={(event) => {
                          setLockReason(event.target.value)
                          setLocalErrors((prev) => ({ ...prev, lockReason: '' }))
                          onClearFieldError('lockReason')
                        }}
                        placeholder={t('admin.reports.modal.lockReasonPlaceholder')}
                        type="text"
                        value={lockReason}
                      />
                      {mergedErrors.lockReason && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="report-lock-reason-error">
                          {mergedErrors.lockReason}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      className="block text-sm font-semibold text-palette-950 dark:text-white"
                      htmlFor="report-resolution-note"
                    >
                      {action === 'warn_user' ? (
                        <>
                          {t('admin.reports.modal.warnNoteLabel')}{' '}
                          <span className="text-rose-500">*</span>
                        </>
                      ) : (
                        t('admin.reports.modal.optionalNoteLabel')
                      )}
                    </label>
                    <textarea
                      aria-describedby={
                        mergedErrors.resolutionNote ? 'report-resolution-note-error' : undefined
                      }
                      aria-invalid={Boolean(mergedErrors.resolutionNote)}
                      className={`min-h-20 w-full rounded-2xl border bg-white/80 px-3.5 py-2 text-sm text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
                        mergedErrors.resolutionNote
                          ? 'border-rose-500 focus:border-rose-500'
                          : 'border-palette-950/15 focus:border-palette-600 dark:border-white/15'
                      }`}
                      id="report-resolution-note"
                      maxLength={500}
                      onChange={(event) => {
                        setResolutionNote(event.target.value)
                        setLocalErrors((prev) => ({ ...prev, resolutionNote: '' }))
                        onClearFieldError('resolutionNote')
                      }}
                      placeholder={
                        action === 'warn_user'
                          ? t('admin.reports.modal.warnNotePlaceholder')
                          : t('admin.reports.modal.optionalNotePlaceholder')
                      }
                      value={resolutionNote}
                    />
                    {mergedErrors.resolutionNote && (
                      <p
                        className="text-xs font-medium text-rose-600 dark:text-rose-400"
                        id="report-resolution-note-error"
                      >
                        {mergedErrors.resolutionNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                      disabled={isSubmitting}
                      onClick={onClose}
                      type="button"
                    >
                      {t('admin.reports.modal.closeBtn')}
                    </button>
                    <button
                      className="min-h-10 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                      disabled={isSubmitting}
                      type="submit"
                    >
                      {isSubmitting ? t('admin.common.processing') : t('admin.reports.modal.confirmResolve')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )
        )}
      </div>
    </div>
  )
}
