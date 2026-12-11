import type { ServiceHealthStatus, SystemHealthReport } from '@/modules/admin/models/admin.types'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminInfoHint } from '@/modules/admin/views/components/AdminInfoHint'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon, type IconName } from '@/shared/components/Icon'

interface SystemHealthPanelProps {
  report: SystemHealthReport | null
  isLoading: boolean
  error: string | null
  onRefresh: () => void
}

const statusMeta: Readonly<
  Record<
    ServiceHealthStatus,
    {
      labelKey:
        | 'admin.health.status.healthy'
        | 'admin.health.status.degraded'
        | 'admin.health.status.unconfigured'
        | 'admin.health.status.down'
      badgeClass: string
      dotClass: string
    }
  >
> = {
  healthy: {
    labelKey: 'admin.health.status.healthy',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  degraded: {
    labelKey: 'admin.health.status.degraded',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
  unconfigured: {
    labelKey: 'admin.health.status.unconfigured',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
    dotClass: 'bg-slate-400',
  },
  down: {
    labelKey: 'admin.health.status.down',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    dotClass: 'bg-rose-500',
  },
}

const overallMeta: Readonly<
  Record<
    SystemHealthReport['overallStatus'],
    {
      labelKey:
        | 'admin.health.overall.healthy'
        | 'admin.health.overall.degraded'
        | 'admin.health.overall.down'
      badgeClass: string
    }
  >
> = {
  healthy: {
    labelKey: 'admin.health.overall.healthy',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  degraded: {
    labelKey: 'admin.health.overall.degraded',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  down: {
    labelKey: 'admin.health.overall.down',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
}

const iconByService: Readonly<Record<string, IconName>> = {
  mongodb: 'dashboard',
  email: 'bell',
  googleOAuth: 'globe',
  socketIo: 'activity',
}

const serviceTitleKeyMap = {
  mongodb: 'admin.health.service.mongodb',
  email: 'admin.health.service.email',
  googleOAuth: 'admin.health.service.googleOAuth',
  socketIo: 'admin.health.service.socketIo',
} as const

const detailLabelKeyMap = {
  readyState: 'admin.health.detail.readyState',
  connected: 'admin.health.detail.connected',
  databaseName: 'admin.health.detail.databaseName',
  provider: 'admin.health.detail.provider',
  configured: 'admin.health.detail.configured',
  sender: 'admin.health.detail.sender',
  hasApiKey: 'admin.health.detail.hasApiKey',
  hasFromEmail: 'admin.health.detail.hasFromEmail',
  hasClientId: 'admin.health.detail.hasClientId',
  hasClientSecret: 'admin.health.detail.hasClientSecret',
  hasCallbackUrl: 'admin.health.detail.hasCallbackUrl',
  running: 'admin.health.detail.running',
  connectedSockets: 'admin.health.detail.connectedSockets',
  onlineUsers: 'admin.health.detail.onlineUsers',
} as const

const getServiceTitleKey = (
  key: string,
): (typeof serviceTitleKeyMap)[keyof typeof serviceTitleKeyMap] | undefined =>
  key in serviceTitleKeyMap
    ? serviceTitleKeyMap[key as keyof typeof serviceTitleKeyMap]
    : undefined

const getDetailLabelKey = (
  key: string,
): (typeof detailLabelKeyMap)[keyof typeof detailLabelKeyMap] | undefined =>
  key in detailLabelKeyMap
    ? detailLabelKeyMap[key as keyof typeof detailLabelKeyMap]
    : undefined

const formatUptime = (seconds: number): string => {
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)
  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m ${seconds % 60}s`
}

const formatDetailValue = (
  value: string | number | boolean,
  yesLabel: string,
  noLabel: string,
): string => {
  if (typeof value === 'boolean') return value ? yesLabel : noLabel
  return String(value)
}

export function SystemHealthPanel({
  report,
  isLoading,
  error,
  onRefresh,
}: SystemHealthPanelProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)

  return (
    <section aria-label={t('admin.health.title')} className="space-y-4 sm:space-y-6">
      <div className="glass-panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-palette-950 dark:text-white">
              {t('admin.health.title')}
            </h2>
            {report && (
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${overallMeta[report.overallStatus].badgeClass}`}
              >
                {t(overallMeta[report.overallStatus].labelKey)}
              </span>
            )}
          </div>
          {report ? (
            <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
              {t('admin.health.meta', {
                env: report.environment,
                uptime: formatUptime(report.uptimeSeconds),
                time: new Date(report.checkedAt).toLocaleTimeString(locale),
              })}
            </p>
          ) : (
            <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
              {t('admin.health.subtitle')}
            </p>
          )}
        </div>

        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-palette-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100"
          disabled={isLoading}
          onClick={onRefresh}
          type="button"
        >
          <Icon className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          <span>{isLoading ? t('admin.health.rechecking') : t('admin.health.recheck')}</span>
        </button>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={onRefresh} retryLabel={t('admin.common.retry')} />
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
      ) : report && report.services.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
          {t('admin.health.empty')}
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
                          {(() => {
                            const titleKey = getServiceTitleKey(service.key)
                            return titleKey ? t(titleKey) : service.name
                          })()}
                          <AdminInfoHint text={service.summary} />
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      <span className={`size-2 rounded-full ${meta.dotClass}`} />
                      {t(meta.labelKey)}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-palette-950/5 p-3 text-xs dark:bg-white/5">
                    {typeof service.latencyMs === 'number' && (
                      <>
                        <dt className="text-palette-950/65 dark:text-palette-100/65">
                          {t('admin.health.pingLatency')}
                        </dt>
                        <dd className="text-right font-semibold text-palette-950 dark:text-white">
                          {service.latencyMs} ms
                        </dd>
                      </>
                    )}
                    {Object.entries(service.details).map(([key, value]) => {
                      const detailKey = getDetailLabelKey(key)
                      return (
                        <div key={key} className="contents">
                          <dt className="truncate text-palette-950/65 dark:text-palette-100/65">
                            {detailKey ? t(detailKey) : key}
                          </dt>
                          <dd className="truncate text-right font-semibold text-palette-950 dark:text-white">
                            {formatDetailValue(value, t('admin.health.yes'), t('admin.health.no'))}
                          </dd>
                        </div>
                      )
                    })}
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
