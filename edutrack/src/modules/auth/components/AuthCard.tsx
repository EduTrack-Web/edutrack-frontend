import type { PropsWithChildren, ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon, type IconName } from '@/shared/components/Icon'
import { Logo } from '@/shared/components/layout/Logo'

interface AuthCardProps extends PropsWithChildren {
  title: string
  description: string
  footer?: ReactNode
}

export const AUTH_SUBMIT_BUTTON_CLASS =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-palette-900 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-palette-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'

const EDU_PILLARS: ReadonlyArray<{
  icon: IconName
  labelKey: 'auth.card.pillar1' | 'auth.card.pillar2' | 'auth.card.pillar3'
}> = [
  { icon: 'calendar', labelKey: 'auth.card.pillar1' },
  { icon: 'book', labelKey: 'auth.card.pillar2' },
  { icon: 'chat', labelKey: 'auth.card.pillar3' },
]

export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  const { t } = useTranslation()

  return (
    <section className="mx-auto flex min-h-[calc(100vh-9rem)] w-full max-w-7xl items-center justify-center px-4 py-6 sm:px-6">
      <div className="auth-card grid w-full max-w-5xl overflow-hidden rounded-[28px] lg:grid-cols-[0.92fr_1.08fr]">
        {/* Left EDU Showcase Column */}
        <div className="auth-visual relative hidden min-h-[34rem] flex-col justify-between overflow-hidden p-7 text-white lg:flex xl:p-8">
          <div className="relative z-10 flex items-center justify-between">
            <Logo inverse />
          </div>

          {/* Matching deep-blue EDU line-art accents */}
          {/* Top-right: Graduation cap */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-5 size-28 -rotate-12 text-[#2d66ba]/45 dark:text-[#2a5496]/35"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            viewBox="0 0 120 120"
          >
            <path d="M16 48 60 28l44 20-44 20-44-20Z" fill="#0d3a7d" fillOpacity="0.32" />
            <path d="M32 56v22c0 8 12.5 14 28 14s28-6 28-14V56" />
            <path d="M98 51v23" />
            <circle cx="98" cy="78" r="3" />
          </svg>

          {/* Mid-right: Pencil & ruler study motif */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 size-24 -translate-y-1/2 rotate-12 text-[#2b62b3]/38 dark:text-[#2a5496]/30"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            viewBox="0 0 120 120"
          >
            <rect fill="#0d3a7d" fillOpacity="0.24" height="72" rx="4" width="22" x="28" y="24" />
            <path d="M28 38h7m-7 12h5m-5 12h7m-7 12h5m-5 12h7" />
            <path d="m70 86 24-52 10 5-24 52-12 4 2-12Z" fill="#0d3a7d" fillOpacity="0.3" />
            <path d="m88 44 10 5" />
          </svg>

          {/* Bottom-center: Bookmark / diploma scroll detail */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 left-28 size-20 -rotate-6 text-[#2a60b0]/38 dark:text-[#2a5496]/30"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            viewBox="0 0 120 120"
          >
            <circle cx="60" cy="46" fill="#0d3a7d" fillOpacity="0.3" r="20" />
            <path d="m52 46 6 6 12-12" />
            <path d="M48 63v30l12-8 12 8V63" />
          </svg>

          {/* Bottom-right: Open book */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -right-5 -bottom-5 size-52 text-[#2d66ba]/45 dark:text-[#2a5496]/35"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            viewBox="0 0 120 120"
          >
            <path
              d="M18 32c14-5 28-4 42 4 14-8 28-9 42-4v56c-14-5-28-4-42 4-14-8-28-9-42-4V32Z"
              fill="#0d3a7d"
              fillOpacity="0.3"
            />
            <path d="M60 36v56" />
            <path d="M30 48h18m-18 11h16m-16 11h14" />
            <path d="M72 48h18m-18 11h16m-16 11h14" />
          </svg>

          <div className="relative z-10 space-y-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-palette-200/20 bg-white/[0.07] px-3 py-1 text-[11px] font-bold tracking-wide text-palette-100">
                <Icon className="size-3.5 text-palette-200" name="book" />
                <span>{t('auth.card.tagline')}</span>
              </span>
              <h2 className="mt-4 max-w-sm text-[1.75rem] leading-snug font-extrabold tracking-tight text-white">
                {t('auth.card.headline')}
              </h2>
              <p className="mt-2.5 max-w-sm text-sm leading-6 text-palette-100/85">
                {t('auth.card.subtext')}
              </p>
            </div>

            <ul className="space-y-2.5">
              {EDU_PILLARS.map((item) => (
                <li
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-palette-50"
                  key={item.labelKey}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-palette-200/15 text-palette-200">
                    <Icon className="size-4" name={item.icon} />
                  </span>
                  <span>{t(item.labelKey)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 text-xs text-palette-200/75">
            © {new Date().getFullYear()} EduTrack
          </div>
        </div>

        {/* Right Form Column */}
        <div className="flex flex-col justify-center bg-white p-5 sm:p-8 lg:border-l lg:border-slate-200/75 lg:p-10 dark:bg-[#081120] dark:lg:border-white/10">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-palette-950 sm:text-3xl dark:text-white">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {description}
          </p>
          <div className="mt-6">{children}</div>
          {footer && (
            <div className="mt-6 border-t border-slate-200/80 pt-5 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-300">
              {footer}
            </div>
          )}
          <Link className="sr-only" to="/">
            {t('auth.card.backHome')}
          </Link>
        </div>
      </div>
    </section>
  )
}
