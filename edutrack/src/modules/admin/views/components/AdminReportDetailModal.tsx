import { type FormEvent, useState } from 'react'

import type {
  AdminReportDetail,
  ReportReasonCategory,
  ResolveReportPayload,
  ViolationResolutionAction,
} from '@/modules/admin/models/admin.types'
import { Icon } from '@/shared/components/Icon'

interface AdminReportDetailModalProps {
  report: AdminReportDetail | null
  isLoading: boolean
  isSubmitting: boolean
  fieldErrors: Readonly<Record<string, string>>
  onClearFieldError: (field: string) => void
  onClose: () => void
  onResolve: (reportId: string, payload: ResolveReportPayload) => Promise<boolean>
}

const reasonLabelMap: Readonly<Record<ReportReasonCategory, string>> = {
  spam: 'Spam / Quảng cáo',
  harassment: 'Quấy rối / Xúc phạm',
  inappropriate: 'Nội dung không phù hợp',
  other: 'Lý do khác',
}

const actionLabelMap: Readonly<Record<ViolationResolutionAction, string>> = {
  dismiss: 'Không vi phạm (Bỏ qua)',
  delete_content: 'Xóa tin nhắn vi phạm',
  warn_user: 'Gửi cảnh báo tới người dùng',
  lock_user: 'Khóa tài khoản người vi phạm',
}

export function AdminReportDetailModal({
  report,
  isLoading,
  isSubmitting,
  fieldErrors,
  onClearFieldError,
  onClose,
  onResolve,
}: AdminReportDetailModalProps) {
  const [action, setAction] = useState<ViolationResolutionAction>('dismiss')
  const [deleteContent, setDeleteContent] = useState(true)
  const [resolutionNote, setResolutionNote] = useState('')
  const [lockReason, setLockReason] = useState('')
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})

  if (!report && !isLoading) return null

  const mergedErrors = { ...localErrors, ...fieldErrors }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!report || isSubmitting) return

    const nextErrors: Record<string, string> = {}
    const trimmedNote = resolutionNote.trim()
    const trimmedLockReason = lockReason.trim()

    if (trimmedNote.length > 500) {
      nextErrors.resolutionNote = 'Ghi chú xử lý không được vượt quá 500 ký tự.'
    }
    if (action === 'warn_user' && trimmedNote.length < 5) {
      nextErrors.resolutionNote = 'Vui lòng nhập nội dung cảnh báo (từ 5 đến 500 ký tự).'
    }
    if (action === 'lock_user' && (trimmedLockReason.length < 5 || trimmedLockReason.length > 500)) {
      nextErrors.lockReason = 'Lý do khóa tài khoản phải từ 5 đến 500 ký tự.'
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
      <div className="glass-panel max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-report-detail-title"
            >
              Chi tiết báo cáo vi phạm
            </h3>
            {report && (
              <p className="mt-0.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                {report.targetType === 'group_message' ? 'Tin nhắn nhóm' : 'Tin nhắn trực tiếp'} ·{' '}
                {report.reportCount} lượt báo cáo
              </p>
            )}
          </div>
          <button
            aria-label="Đóng chi tiết báo cáo"
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
          >
            <Icon className="size-5" name="close" />
          </button>
        </div>

        {isLoading && !report ? (
          <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            Đang tải chi tiết báo cáo và ngữ cảnh hội thoại...
          </div>
        ) : (
          report && (
            <div className="mt-4 space-y-5">
              {/* Thông tin người bị báo cáo */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-palette-950/5 p-4 text-xs dark:bg-white/5 sm:grid-cols-3">
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">Người gửi bị báo cáo</p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {report.reportedUser.fullName}
                  </p>
                  <p className="text-palette-950/70 dark:text-palette-100/70">
                    @{report.reportedUser.username}
                  </p>
                </div>
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">Trạng thái tài khoản</p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {report.reportedUser.status ?? 'Không rõ'} ·{' '}
                    {report.reportedUser.role === 'admin' ? 'Admin' : 'User'}
                  </p>
                </div>
                <div>
                  <p className="text-palette-950/65 dark:text-palette-100/65">Tiền sử vi phạm</p>
                  <p className="mt-0.5 font-bold text-palette-950 dark:text-white">
                    {report.priorViolationsCount} lần đã xử lý
                  </p>
                </div>
              </div>

              {/* Bản gốc nội dung bị báo cáo */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-palette-950/65 dark:text-palette-100/65">
                  Nội dung được ghi nhận lúc báo cáo
                </p>
                <blockquote className="mt-1.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-palette-950 dark:text-white">
                  {report.contentSnapshot}
                </blockquote>
              </div>

              {/* Ngữ cảnh hội thoại */}
              {report.contextMessages.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-palette-950/65 dark:text-palette-100/65">
                    Ngữ cảnh hội thoại ({report.contextMessages.length} tin nhắn)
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
                                Tin nhắn bị báo cáo
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] text-palette-950/60 dark:text-palette-100/60">
                            {new Date(msg.createdAt).toLocaleTimeString('vi-VN')}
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
                  Chi tiết từ người báo cáo ({report.reporters.length})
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
                          {reasonLabelMap[entry.reasonCategory]}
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
                    Báo cáo đã xử lý ({report.status === 'dismissed' ? 'Không vi phạm' : 'Đã xử lý'})
                  </p>
                  <p className="mt-1">
                    Hành động:{' '}
                    <span className="font-semibold">
                      {report.actionTaken === 'none' ? 'Không có' : actionLabelMap[report.actionTaken]}
                    </span>
                    {report.contentDeleted ? ' · Đã gỡ tin nhắn' : ''}
                  </p>
                  {report.resolutionNote && <p className="mt-1">Ghi chú: {report.resolutionNote}</p>}
                  {report.resolvedBy && report.resolvedAt && (
                    <p className="mt-1 opacity-80">
                      Xử lý bởi {report.resolvedBy.fullName} lúc{' '}
                      {new Date(report.resolvedAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              ) : (
                <form className="space-y-4 border-t border-palette-950/10 pt-4 dark:border-white/10" noValidate onSubmit={(e) => void handleSubmit(e)}>
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-bold text-palette-950 dark:text-white">
                      Chọn hướng xử lý
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(Object.keys(actionLabelMap) as ViolationResolutionAction[]).map((item) => (
                        <label
                          key={item}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-palette-950/10 px-3 py-2 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
                        >
                          <input
                            checked={action === item}
                            className="size-4 accent-palette-900 dark:accent-palette-400"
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
                          <span>{actionLabelMap[item]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {(action === 'warn_user' || action === 'lock_user') && !report.contentDeleted && (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-palette-950 dark:text-white">
                      <input
                        checked={deleteContent}
                        className="size-4 rounded accent-palette-900 dark:accent-palette-400"
                        onChange={(event) => setDeleteContent(event.target.checked)}
                        type="checkbox"
                      />
                      <span>Đồng thời gỡ bỏ tin nhắn vi phạm này khỏi cuộc trò chuyện</span>
                    </label>
                  )}

                  {action === 'lock_user' && (
                    <div className="space-y-1.5">
                      <label
                        className="block text-sm font-semibold text-palette-950 dark:text-white"
                        htmlFor="report-lock-reason"
                      >
                        Lý do khóa tài khoản <span className="text-rose-500">*</span>
                      </label>
                      <input
                        aria-describedby={mergedErrors.lockReason ? 'report-lock-reason-error' : undefined}
                        aria-invalid={Boolean(mergedErrors.lockReason)}
                        className={`min-h-11 w-full rounded-2xl border bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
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
                        placeholder="Nhập lý do khóa tài khoản (5-500 ký tự)..."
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
                          Nội dung cảnh báo gửi người dùng <span className="text-rose-500">*</span>
                        </>
                      ) : (
                        'Ghi chú xử lý (tùy chọn)'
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
                          ? 'Nhập thông điệp cảnh báo sẽ gửi qua thông báo...'
                          : 'Ghi chú nội bộ về quyết định xử lý...'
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
                      className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                      disabled={isSubmitting}
                      onClick={onClose}
                      type="button"
                    >
                      Đóng
                    </button>
                    <button
                      className="min-h-11 rounded-2xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100"
                      disabled={isSubmitting}
                      type="submit"
                    >
                      {isSubmitting ? 'Đang xử lý...' : 'Xác nhận xử lý'}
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
