import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { LandingWorkspacePreview } from '@/modules/landing/components/LandingWorkspacePreview'
import {
  LANDING_FEATURE_PILLARS,
  LANDING_FLOW_STEPS,
} from '@/modules/landing/models/landingContent'
import { Icon } from '@/shared/components/Icon'
import { Logo } from '@/shared/components/layout/Logo'

export function LandingPage() {
  const { t } = useTranslation()

  return (
    <div className="overflow-x-hidden px-4 pb-8 sm:px-6">
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-8 pt-4 pb-12 sm:pt-8 sm:pb-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full border border-palette-700/25 bg-white px-3.5 py-1.5 text-[11px] font-extrabold tracking-widest text-palette-900 uppercase shadow-2xs dark:border-palette-200/20 dark:bg-white/8 dark:text-palette-200">
            {t('landing.badge')}
          </span>

          <h1 className="mt-5 max-w-2xl text-3xl leading-[1.14] font-black tracking-[-0.03em] text-palette-950 sm:text-5xl xl:text-[3.25rem] dark:text-white">
            {t('landing.heroTitleLine1')}
            <br />
            <span className="text-palette-700 dark:text-palette-200">
              {t('landing.heroTitleLine2')}
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 dark:text-slate-300">
            {t('landing.heroSubtitle')}
          </p>
        </div>

        <LandingWorkspacePreview />
      </section>

      {/* 4 Core Modules */}
      <section className="mx-auto max-w-7xl scroll-mt-24 py-10 sm:py-14" id="features">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-[0.18em] text-palette-700 uppercase dark:text-palette-200">
            {t('landing.sectionKicker')}
          </p>
          <h2 className="mt-2.5 text-2xl font-black tracking-tight text-palette-950 sm:text-3xl dark:text-white">
            {t('landing.sectionTitle')}
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
            {t('landing.sectionSubtitle')}
          </p>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:gap-5">
          {LANDING_FEATURE_PILLARS.map((pillar) => (
            <article
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-palette-500/60 hover:shadow-md sm:p-6 dark:border-white/10 dark:bg-gradient-to-b dark:from-[#0c1628] dark:to-[#08101e] dark:hover:border-palette-200/30"
              key={pillar.id}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200">
                  <Icon className="size-5" name={pillar.icon} />
                </span>
                <h3 className="text-lg font-black text-palette-950 dark:text-white">
                  {t(pillar.titleKey)}
                </h3>
              </div>
              <p className="mt-3.5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {t(pillar.descriptionKey)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Connected Flow */}
      <section className="mx-auto max-w-7xl scroll-mt-24 py-10 sm:py-14" id="workflow">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-[0.18em] text-palette-700 uppercase dark:text-palette-200">
            {t('landing.flowKicker')}
          </p>
          <h2 className="mt-2.5 text-2xl font-black tracking-tight text-palette-950 sm:text-3xl dark:text-white">
            {t('landing.flowTitle')}
          </h2>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {LANDING_FLOW_STEPS.map((step, index) => (
            <article
              className="relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-gradient-to-b dark:from-[#0c1628] dark:to-[#08101e] sm:p-6"
              key={step.titleKey}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="grid size-10 place-items-center rounded-xl bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950">
                  <Icon className="size-5" name={step.icon} />
                </span>
                {index < LANDING_FLOW_STEPS.length - 1 && (
                  <Icon
                    className="hidden size-4 text-slate-400 md:block dark:text-white/30"
                    name="arrowRight"
                  />
                )}
              </div>
              <h3 className="mt-4 text-base font-black text-palette-950 sm:text-lg dark:text-white">
                {t(step.titleKey)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {t(step.descriptionKey)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl py-6 sm:py-8">
        <div className="rounded-3xl bg-palette-900 px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10 dark:border dark:border-palette-200/12 dark:bg-gradient-to-br dark:from-[#0d1a30] dark:to-[#070f1d]">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                {t('landing.ctaBannerTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-palette-100/90 sm:text-base">
                {t('landing.ctaBannerSubtitle')}
              </p>
            </div>
            <Link
              className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-extrabold text-palette-950 transition hover:bg-palette-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
              to="/register"
            >
              <span>{t('landing.ctaBannerButton')}</span>
              <Icon className="size-4.5" name="arrowRight" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto mt-6 max-w-7xl border-t border-slate-200/80 pt-6 dark:border-white/10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md space-y-2">
            <Logo />
            <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
              {t('landing.footerTagline')}
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-3" aria-label={t('landing.footerNavAria')}>
            <a
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-200/60 hover:text-palette-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              href="#features"
            >
              {t('landing.footerFeatures')}
            </a>
            <a
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-200/60 hover:text-palette-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              href="#workflow"
            >
              {t('landing.footerWorkflow')}
            </a>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-200/60 hover:text-palette-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              to="/login"
            >
              {t('landing.footerLogin')}
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-bold text-palette-900 transition hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10"
              to="/register"
            >
              {t('landing.footerRegister')}
            </Link>
          </nav>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <p>{t('landing.footerCopyright')}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/privacy-policy">{t('common.footer.privacy')}</Link>
            <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/terms">{t('common.footer.terms')}</Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
