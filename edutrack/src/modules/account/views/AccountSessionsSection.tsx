import { useMemo, useState } from 'react'

import type { SessionItem } from '@/modules/account/models/account.types'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

const DEFAULT_VISIBLE_DEVICES = 3

const formatDeviceLabel = (userAgent: string | undefined, webBrowserLabel: string): string => {
  if (!userAgent) return webBrowserLabel
  const ua = userAgent.toLowerCase()

  let browser = webBrowserLabel
  if (ua.includes('edg/')) browser = 'Microsoft Edge'
  else if (ua.includes('opr/') || ua.includes('opera')) browser = 'Opera'
  else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Google Chrome'
  else if (ua.includes('firefox/')) browser = 'Firefox'
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari'

  let os = ''
  if (ua.includes('windows')) os = 'Windows'
  else if (ua.includes('iphone')) os = 'iPhone'
  else if (ua.includes('ipad')) os = 'iPad'
  else if (ua.includes('android')) os = 'Android'
  else if (ua.includes('mac os x') || ua.includes('macintosh')) os = 'macOS'
  else if (ua.includes('linux')) os = 'Linux'

  return os ? `${browser} • ${os}` : browser
}

const formatDateTime = (value: string, locale: string): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const day = date.toLocaleDateString(locale)
  return `${time} • ${day}`
}

interface DeviceGroup {
  key: string
  label: string
  hasCurrent: boolean
  latestIp: string
  latestUsedAt: string
  sessions: SessionItem[]
}

const groupSessionsByDevice = (
  sessions: SessionItem[],
  webBrowserLabel: string,
  unknownIpLabel: string,
): DeviceGroup[] => {
  const map = new Map<string, SessionItem[]>()

  for (const session of sessions) {
    const label = formatDeviceLabel(session.userAgent, webBrowserLabel)
    const list = map.get(label)
    if (list) {
      list.push(session)
    } else {
      map.set(label, [session])
    }
  }

  const groups: DeviceGroup[] = []
  for (const [label, list] of map.entries()) {
    const sorted = [...list].sort((a, b) => {
      if (a.isCurrent !== b.isCurrent) return Number(b.isCurrent) - Number(a.isCurrent)
      return new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
    })
    const primary = sorted[0]
    groups.push({
      key: label,
      label,
      hasCurrent: sorted.some((item) => item.isCurrent),
      latestIp: primary?.ipAddress || unknownIpLabel,
      latestUsedAt: primary?.lastUsedAt || '',
      sessions: sorted,
    })
  }

  return groups.sort((a, b) => {
    if (a.hasCurrent !== b.hasCurrent) return Number(b.hasCurrent) - Number(a.hasCurrent)
    return new Date(b.latestUsedAt).getTime() - new Date(a.latestUsedAt).getTime()
  })
}

interface AccountSessionsSectionProps {
  sessions: SessionItem[]
  isLoading: boolean
  isRevokingAll: boolean
  onRevokeAllOther: () => void
}

export function AccountSessionsSection({
  sessions,
  isLoading,
  isRevokingAll,
  onRevokeAllOther,
}: AccountSessionsSectionProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const webBrowserLabel = t('account.sessions.webBrowser')
  const unknownIpLabel = t('account.sessions.unknownIp')

  const [expandedDevices, setExpandedDevices] = useState<Record<string, boolean>>({})
  const [showAllDevices, setShowAllDevices] = useState(false)

  const deviceGroups = useMemo(
    () => groupSessionsByDevice(sessions, webBrowserLabel, unknownIpLabel),
    [sessions, unknownIpLabel, webBrowserLabel],
  )
  const hasMoreDevices = deviceGroups.length > DEFAULT_VISIBLE_DEVICES
  const visibleDevices = showAllDevices
    ? deviceGroups
    : deviceGroups.slice(0, DEFAULT_VISIBLE_DEVICES)

  const toggleDevice = (key: string) => {
    setExpandedDevices((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="space-y-3 rounded-xl border border-palette-200/50 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-palette-900 dark:text-white">
          {t('account.sessions.title')}
        </p>
        {sessions.length > 1 && (
          <button
            className="text-xs font-bold text-rose-600 hover:underline disabled:opacity-50 dark:text-rose-400"
            disabled={isRevokingAll}
            onClick={onRevokeAllOther}
            type="button"
          >
            {isRevokingAll ? t('account.security.processing') : t('account.sessions.logoutOthers')}
          </button>
        )}
      </div>

      <div className="space-y-2 border-t border-palette-200/40 pt-2 dark:border-white/5">
        {isLoading ? (
          <p className="text-xs text-slate-400">{t('account.sessions.loading')}</p>
        ) : visibleDevices.length > 0 ? (
          visibleDevices.map((group) => {
            const isExpanded = Boolean(expandedDevices[group.key])
            const latestLabel = formatDateTime(group.latestUsedAt, locale)

            return (
              <div
                className="overflow-hidden rounded-xl bg-white/60 text-xs dark:bg-white/5"
                key={group.key}
              >
                <button
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-2 p-2.5 text-left transition hover:bg-white/80 dark:hover:bg-white/10"
                  onClick={() => toggleDevice(group.key)}
                  type="button"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200">
                      <Icon className="size-4" name="globe" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-semibold text-slate-700 dark:text-slate-200">
                          {group.label}
                        </p>
                        {group.sessions.length > 1 && (
                          <span className="shrink-0 rounded-md bg-palette-100 px-1.5 py-0.5 text-[10px] font-bold text-palette-700 dark:bg-white/10 dark:text-palette-200">
                            {t('account.sessions.count', { count: group.sessions.length })}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-slate-400">
                        {group.latestIp}
                        {latestLabel ? ` • ${latestLabel}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {group.hasCurrent && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {t('account.sessions.thisDevice')}
                      </span>
                    )}
                    <Icon
                      className={`size-4 text-slate-400 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      name="chevronDown"
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-palette-200/40 bg-white/40 px-3 py-2 dark:border-white/5 dark:bg-black/10">
                    {group.sessions.map((session) => {
                      const lastUsed = formatDateTime(session.lastUsedAt, locale)
                      return (
                        <div
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11px] text-slate-600 dark:text-slate-300"
                          key={session.id}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${
                                session.isCurrent ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            <span className="truncate font-medium">{session.ipAddress}</span>
                          </div>
                          {session.isCurrent ? (
                            <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">
                              {t('account.sessions.currentSession')}
                            </span>
                          ) : (
                            <span className="shrink-0 text-slate-400">{lastUsed}</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })
        ) : (
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t('account.sessions.encrypted')}</span>
            <span className="rounded-full bg-palette-100 px-2 py-0.5 text-[10px] font-bold text-palette-700 dark:bg-white/10 dark:text-palette-200">
              Lax • HttpOnly
            </span>
          </div>
        )}
      </div>

      {hasMoreDevices && !isLoading && (
        <div className="flex justify-center pt-1">
          <button
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-palette-700 transition hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10"
            onClick={() => setShowAllDevices((prev) => !prev)}
            type="button"
          >
            <span>
              {showAllDevices
                ? t('account.sessions.collapse')
                : t('account.sessions.viewAll', { count: deviceGroups.length })}
            </span>
            <Icon
              className={`size-3.5 transition-transform ${showAllDevices ? 'rotate-180' : ''}`}
              name="chevronDown"
            />
          </button>
        </div>
      )}
    </div>
  )
}
