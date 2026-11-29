import type { ServiceHealthStatus, SystemHealthReport } from '@/modules/admin/models/admin.types'
import { Icon, type IconName } from '@/shared/components/Icon'

interface SystemHealthPanelProps {
  report: SystemHealthReport | null
  isLoading: boolean
  error: string | null
  onRefresh: () => void
}

const statusMeta: Readonly<
  Record<ServiceHealthStatus, { label: string; badgeClass: string; dotClass: string }>
> = {
  healthy: {
    label: 'Hoạt động tốt',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  degraded: {
    label: 'Cảnh báo',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
  unconfigured: {
    label: 'Chưa cấu hình',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
    dotClass: 'bg-slate-400',
  },
  down: {
    label: 'Ngừng hoạt động',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    dotClass: 'bg-rose-500',
  },
}

const overallMeta: Readonly<
  Record<SystemHealthReport['overallStatus'], { label: string; badgeClass: string }>
> = {
  healthy: {
    label: 'Hệ thống ổn định',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  degraded: {
    label: 'Có dịch vụ cần chú ý',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  down: {
    label: 'Sự cố dịch vụ lõi',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
}

const iconByService: Readonly<Record<string, IconName>> = {
  mongodb: 'dashboard',
  email: 'bell',
  googleOAuth: 'globe',
  socketIo: 'activity',
}

const serviceTitleMap: Readonly<Record<string, string>> = {
  mongodb: 'Cơ sở dữ liệu',
  email: 'Dịch vụ gửi Email',
  googleOAuth: 'Đăng nhập Google',
  socketIo: 'Nhắn tin thời gian thực',
}

const detailLabelMap: Readonly<Record<string, string>> = {
  readyState: 'Trạng thái',
  connected: 'Đã kết nối',
  databaseName: 'Kho dữ liệu',
  provider: 'Dịch vụ',
  configured: 'Đã thiết lập',
  sender: 'Email gửi',
  hasApiKey: 'Khóa kết nối',
  hasFromEmail: 'Địa chỉ gửi',
  hasClientId: 'Mã ứng dụng',
  hasClientSecret: 'Khóa bí mật',
  hasCallbackUrl: 'Đường dẫn chuyển hướng',
  running: 'Đang chạy',
  connectedSockets: 'Kết nối đang mở',
  onlineUsers: 'Người dùng trực tuyến',
}

const formatUptime = (seconds: number): string => {
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)
  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m ${seconds % 60}s`
}

const formatDetailValue = (value: string | number | boolean): string => {
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  return String(value)
}

export function SystemHealthPanel({
  report,
  isLoading,
  error,
  onRefresh,
}: SystemHealthPanelProps) {
  return (
    <section aria-label="Giám sát sức khỏe hệ thống" className="space-y-4 sm:space-y-6">
      <div className="glass-panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-palette-950 dark:text-white">
              Tình trạng vận hành
            </h2>
            {report && (
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${overallMeta[report.overallStatus].badgeClass}`}
              >
                {overallMeta[report.overallStatus].label}
              </span>
            )}
          </div>
          {report ? (
            <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
              Môi trường: <span className="font-semibold">{report.environment}</span> · Thời gian chạy:{' '}
              <span className="font-semibold">{formatUptime(report.uptimeSeconds)}</span> · Kiểm tra lúc:{' '}
              {new Date(report.checkedAt).toLocaleTimeString('vi-VN')}
            </p>
          ) : (
            <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
              Theo dõi kết nối MongoDB, dịch vụ Email OTP, Google OAuth và máy chủ Socket.io.
            </p>
          )}
        </div>

        <button
          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100"
          disabled={isLoading}
          onClick={onRefresh}
          type="button"
        >
          <Icon className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          <span>{isLoading ? 'Đang kiểm tra...' : 'Kiểm tra lại'}</span>
        </button>
      </div>

      {error && (
        <div className="glass-panel flex flex-col gap-3 rounded-3xl border border-rose-500/30 p-4 text-sm text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-2.5">
            <Icon className="size-5 shrink-0" name="error" />
            <span>{error}</span>
          </div>
          <button
            className="min-h-11 rounded-xl bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-500/25 dark:text-rose-200"
            onClick={onRefresh}
            type="button"
          >
            Thử lại
          </button>
        </div>
      )}

      {isLoading && !report ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="glass-panel h-44 animate-pulse rounded-3xl p-5"
            />
          ))}
        </div>
      ) : (
        report && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {report.services.map((service) => {
              const meta = statusMeta[service.status]
              return (
                <article
                  key={service.key}
                  className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-palette-900/10 text-palette-900 dark:bg-palette-400/20 dark:text-palette-100">
                        <Icon className="size-5" name={iconByService[service.key] ?? 'activity'} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-palette-950 dark:text-white">
                          {serviceTitleMap[service.key] ?? service.name}
                          <span
                            aria-label={service.summary}
                            className="ml-1.5 inline-flex size-4 cursor-help items-center justify-center rounded-full bg-palette-950/10 text-[10px] font-bold text-palette-950/70 dark:bg-white/15 dark:text-palette-100"
                            title={service.summary}
                          >
                            *
                          </span>
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      <span className={`size-2 rounded-full ${meta.dotClass}`} />
                      {meta.label}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-palette-950/5 p-3 text-xs dark:bg-white/5">
                    {typeof service.latencyMs === 'number' && (
                      <>
                        <dt className="text-palette-950/65 dark:text-palette-100/65">Độ trễ ping</dt>
                        <dd className="text-right font-semibold text-palette-950 dark:text-white">
                          {service.latencyMs} ms
                        </dd>
                      </>
                    )}
                    {Object.entries(service.details).map(([key, value]) => (
                      <div key={key} className="contents">
                        <dt className="truncate text-palette-950/65 dark:text-palette-100/65">
                          {detailLabelMap[key] ?? key}
                        </dt>
                        <dd className="truncate text-right font-semibold text-palette-950 dark:text-white">
                          {formatDetailValue(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </article>
              )
            })}
          </div>
        )
      )}
    </section>
  )
}
