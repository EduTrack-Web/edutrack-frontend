import { useEffect, useState } from 'react'

import { ApiError } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'
import type { DeleteAccountPayload } from '@/modules/account/models/account.types'
import { accountApi } from '@/modules/account/services/accountApi'

interface DeleteAccountModalProps {
  isOpen: boolean
  initialOtpId?: string | null
  hasPassword?: boolean
  userEmail: string
  username: string
  onClose: () => void
  onSuccess: (message?: string) => void
}

export function DeleteAccountModal({
  isOpen,
  initialOtpId,
  hasPassword = true,
  userEmail,
  username,
  onClose,
  onSuccess,
}: DeleteAccountModalProps) {
  const { showToast } = useToast()

  // Xác thực mật khẩu
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Xác thực OTP (khi tài khoản Google chưa có mật khẩu)
  const [otp, setOtp] = useState('')
  const [resendOtpId, setResendOtpId] = useState<string | null>(null)
  const otpId = resendOtpId ?? initialOtpId ?? null
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(10)

  // Xác nhận bằng chuỗi ký tự chống click nhầm
  const [confirmPhrase, setConfirmPhrase] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Đếm ngược gửi lại OTP
  useEffect(() => {
    if (hasPassword || resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => prev - 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [hasPassword, resendCooldown])

  // Phím Escape để đóng
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isSendingOtp) return
    setIsSendingOtp(true)
    setError(null)
    try {
      const response = await accountApi.sendDeleteAccountOtp()
      setResendOtpId(response.data.otpId)
      setResendCooldown(10)
      showToast('Mã OTP mới xác nhận xóa tài khoản đã được gửi đến email.', 'info')
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể gửi lại mã OTP.'
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setIsSendingOtp(false)
    }
  }

  const normalizedInput = confirmPhrase.trim().toLowerCase()
  const validTargets = [
    username.trim().toLowerCase(),
    'delete',
    'xoa',
    'xóa',
    'xoa tai khoan',
    'xóa tài khoản',
  ].filter(Boolean)

  const isConfirmed = validTargets.includes(normalizedInput)
  const isAuthReady = hasPassword ? password.length > 0 : (otpId && otp.trim().length === 6)
  const canSubmit = isConfirmed && isAuthReady && !isSubmitting

  // Submit xóa tài khoản
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isConfirmed) {
      setError(`Vui lòng nhập chính xác tên tài khoản "${username}" hoặc chữ "DELETE" để xác nhận.`)
      return
    }

    const cleanOtp = otp.trim()

    if (hasPassword) {
      if (!password) {
        setError('Vui lòng nhập mật khẩu hiện tại để xác nhận xóa tài khoản.')
        return
      }
    } else {
      if (!otpId || cleanOtp.length !== 6) {
        setError('Vui lòng nhập đủ 6 chữ số của mã xác nhận OTP.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload: DeleteAccountPayload = hasPassword
        ? { password }
        : { otp: cleanOtp, code: cleanOtp, otpId: otpId ?? '' }
      const response = await accountApi.deleteAccount(payload)
      onSuccess(response.message)
      onClose()
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Không thể xóa tài khoản lúc này. Vui lòng thử lại sau.'
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      aria-labelledby="delete-account-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-palette-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => {
          if (!isSubmitting) onClose()
        }}
      />

      {/* Modal card */}
      <div className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-rose-300/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-rose-900/60 dark:bg-palette-900/95 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Nút đóng */}
        <button
          aria-label="Đóng cửa sổ xóa tài khoản"
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          disabled={isSubmitting}
          onClick={onClose}
          type="button"
        >
          <Icon className="size-5" name="close" />
        </button>

        {/* Tiêu đề & Icon cảnh báo nguy hiểm */}
        <div className="flex items-center gap-3.5">
          <span className="grid size-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-600 dark:bg-rose-400/20 dark:text-rose-300">
            <Icon className="size-6" name="warning" />
          </span>
          <div>
            <h2
              className="text-lg font-black tracking-tight text-rose-600 dark:text-rose-400"
              id="delete-account-title"
            >
              Xác nhận xóa tài khoản vĩnh viễn
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vùng nguy hiểm — Thao tác này không thể hoàn tác
            </p>
          </div>
        </div>

        {/* Nội dung cảnh báo dữ liệu bị xóa */}
        <div className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-50/70 p-4 text-xs font-medium leading-relaxed text-rose-950 dark:border-rose-400/20 dark:bg-rose-950/40 dark:text-rose-200">
          <p className="font-bold">Khi bạn tiến hành xóa tài khoản:</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] text-rose-900/90 dark:text-rose-300/90">
            <li>Toàn bộ thông tin cá nhân, hồ sơ và ảnh đại diện sẽ bị xóa sạch khỏi hệ thống.</li>
            <li>Dữ liệu thời khóa biểu, sự kiện lịch trình, sổ tay ghi chú và kênh chat sẽ bị hủy bỏ.</li>
            <li>Tất cả các phiên đăng nhập trên mọi thiết bị sẽ bị thu hồi ngay lập tức.</li>
            <li>Bạn sẽ không thể khôi phục lại tài khoản này sau khi đã xác nhận.</li>
          </ul>
        </div>

        <form className="mt-5 space-y-4" noValidate onSubmit={handleSubmit}>
          {/* Bước 1: Xác thực danh tính bằng Mật khẩu hoặc OTP */}
          {hasPassword ? (
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                htmlFor="deletePassword"
              >
                Mật khẩu hiện tại <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-2">
                <input
                  aria-describedby={error ? 'delete-account-error' : undefined}
                  aria-invalid={Boolean(error)}
                  autoComplete="current-password"
                  autoFocus
                  className={`block min-h-10 w-full rounded-xl border bg-white/80 py-2 pr-11 pl-3.5 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:ring-2 dark:bg-white/5 dark:text-white ${
                    error
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-white/10 dark:focus:border-rose-400'
                  }`}
                  disabled={isSubmitting}
                  id="deletePassword"
                  name="deletePassword"
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError(null)
                  }}
                  placeholder="Nhập mật khẩu hiện tại của bạn"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                />
                <button
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={-1}
                  type="button"
                >
                  <Icon className="size-4" name={showPassword ? 'eyeOff' : 'eye'} />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between">
                <label
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  htmlFor="deleteOtp"
                >
                  Mã xác nhận OTP <span className="text-rose-500">*</span>
                </label>
                <button
                  className="text-xs font-bold text-rose-600 transition hover:underline disabled:opacity-50 dark:text-rose-400"
                  disabled={resendCooldown > 0 || isSendingOtp || isSubmitting}
                  onClick={() => void handleResendOtp()}
                  type="button"
                >
                  {isSendingOtp
                    ? 'Đang gửi…'
                    : resendCooldown > 0
                    ? `Gửi lại sau ${resendCooldown}s`
                    : 'Gửi lại mã'}
                </button>
              </div>

              <input
                aria-describedby={error ? 'delete-account-error' : undefined}
                aria-invalid={Boolean(error)}
                autoComplete="one-time-code"
                autoFocus
                className={`mt-2 block w-full rounded-2xl border bg-white/70 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] transition outline-none placeholder:font-sans placeholder:text-sm placeholder:tracking-normal focus:ring-4 dark:bg-white/5 dark:text-white ${
                  error
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-white/10 dark:focus:border-rose-400'
                }`}
                disabled={isSubmitting}
                id="deleteOtp"
                inputMode="numeric"
                maxLength={6}
                name="deleteOtp"
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6)
                  setOtp(cleaned)
                  if (error) setError(null)
                }}
                placeholder="• • • • • •"
                type="text"
                value={otp}
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Mã gồm 6 chữ số đã được gửi tới <span className="font-semibold text-slate-700 dark:text-slate-300">{userEmail}</span>
              </p>
            </div>
          )}

          {/* Bước 2: Nhập cụm từ xác nhận chống click nhầm */}
          <div>
            <label
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
              htmlFor="confirmPhrase"
            >
              Để xác nhận, vui lòng nhập tên tài khoản{' '}
              <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                {username}
              </span>{' '}
              hoặc chữ{' '}
              <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                DELETE
              </span>{' '}
              <span className="text-rose-500">*</span>
            </label>
            <input
              aria-describedby={error ? 'delete-account-error' : undefined}
              className="mt-2 block min-h-10 w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm font-semibold text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-rose-400"
              disabled={isSubmitting}
              id="confirmPhrase"
              name="confirmPhrase"
              onChange={(e) => {
                setConfirmPhrase(e.target.value)
                if (error) setError(null)
              }}
              placeholder={`Nhập "${username}" hoặc "DELETE"`}
              type="text"
              value={confirmPhrase}
            />
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Không phân biệt chữ hoa hay chữ thường.
            </p>
          </div>

          {/* Hiển thị lỗi nếu có */}
          {error && (
            <div
              className="flex items-center gap-2 rounded-xl bg-rose-50 p-2.5 text-xs font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 animate-in fade-in duration-150"
              id="delete-account-error"
            >
              <Icon className="size-4 shrink-0" name="error" />
              <span>{error}</span>
            </div>
          )}

          {/* Các nút hành động */}
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
              disabled={isSubmitting}
              onClick={onClose}
              type="button"
            >
              Giữ tài khoản
            </button>

            <button
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-40 sm:w-auto"
              disabled={!canSubmit}
              type="submit"
            >
              {isSubmitting ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Đang xóa vĩnh viễn…</span>
                </>
              ) : (
                <span>Xác nhận xóa tài khoản vĩnh viễn</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

