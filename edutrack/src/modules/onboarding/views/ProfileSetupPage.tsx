import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import {
  USER_ROLE_DEFINITIONS,
  useProfileSetupViewModel,
} from '@/modules/onboarding/viewmodels/useProfileSetupViewModel'
import { Footer } from '@/shared/components/layout/Footer'

const STEP_LABEL_KEYS = [
  'onboarding.stepLabel.1',
  'onboarding.stepLabel.2',
  'onboarding.stepLabel.3',
  'onboarding.stepLabel.4',
] as const

const STATIC_QUICK_ORGS_BY_ROLE_VI: Record<string, string[]> = {
  pupil: [
    'THPT Chuyên Lê Hồng Phong (TP.HCM)',
    'THPT Chuyên Lê Hồng Phong (Nam Định)',
    'THPT Lê Hồng Phong (Đà Nẵng)',
    'THPT Gia Định (TP.HCM)',
    'THPT Chuyên Hà Nội - Amsterdam',
  ],
  student: [
    'Trường ĐH Công nghệ Kỹ thuật TP.HCM (HCMUTE)',
    'ĐH Bách Khoa - ĐHQG-HCM',
    'ĐH Kinh tế TP.HCM (UEH)',
    'ĐH Bách Khoa Hà Nội (HUST)',
    'ĐH Khoa học Tự nhiên - ĐHQG-HCM',
  ],
  teacher: [
    'Trường ĐH Công nghệ Kỹ thuật TP.HCM (HCMUTE)',
    'ĐH Bách Khoa - ĐHQG-HCM',
    'ĐH Sư phạm TP.HCM',
    'ĐH Quốc gia Hà Nội (VNU)',
  ],
  worker: [
    'FPT Software',
    'Tập đoàn Viettel',
    'VNG Corporation',
    'VNPT',
  ],
}

const STATIC_QUICK_ORGS_BY_ROLE_EN: Record<string, string[]> = {
  pupil: [
    'Le Hong Phong High School for the Gifted (HCMC)',
    'Le Hong Phong High School for the Gifted (Nam Dinh)',
    'Le Hong Phong High School (Da Nang)',
    'Gia Dinh High School (HCMC)',
    'Hanoi - Amsterdam High School for the Gifted',
  ],
  student: [
    'HCM University of Technology and Education (HCMUTE)',
    'HCMUT - VNU-HCM',
    'University of Economics Ho Chi Minh City (UEH)',
    'Hanoi University of Science and Technology (HUST)',
    'VNUHCM - University of Science',
  ],
  teacher: [
    'HCM University of Technology and Education (HCMUTE)',
    'HCMUT - VNU-HCM',
    'Ho Chi Minh City University of Education (HCMUE)',
    'Vietnam National University, Hanoi (VNU)',
  ],
  worker: [
    'FPT Software',
    'Viettel Group',
    'VNG Corporation',
    'VNPT',
  ],
}

export function ProfileSetupPage() {
  const { language, t } = useTranslation()
  const {
    step,
    userType,
    username,
    usernameError,
    isCheckingUsername,
    usernameAvailable,
    organization,
    returnToReview,
    isAdvancingStep,
    isSubmitting,
    generalError,
    user,
    setUserType,
    setUsername,
    setOrganization,
    handleEditStep,
    handleCheckUsername,
    handleNext,
    handleBack,
    handleSkip,
    handleSkipAll,
    handleCancelAndLogout,
  } = useProfileSetupViewModel()

  const roles = USER_ROLE_DEFINITIONS.map((role) => ({
    ...role,
    title: t(role.titleKey),
    subtitle: t(role.subtitleKey),
  }))
  const defaultRole = roles[0]!
  const selectedRole = roles.find((r) => r.type === userType) ?? defaultRole
  const quickOrgsMap = language === 'EN' ? STATIC_QUICK_ORGS_BY_ROLE_EN : STATIC_QUICK_ORGS_BY_ROLE_VI
  const quickOrgs =
    userType === 'other'
      ? [
          t('onboarding.step3.quickOrg.other1'),
          t('onboarding.step3.quickOrg.other2'),
          t('onboarding.step3.quickOrg.other3'),
        ]
      : (quickOrgsMap[userType] ?? quickOrgsMap.student ?? [])

  return (
    <div className="min-h-screen w-full overflow-x-hidden px-4 py-4 transition-colors duration-300 sm:px-6 sm:py-6">
      {/* Main container */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 sm:gap-6">
        {/* Header bar: Logo + Actions */}
        <header className="glass-header flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="logo-mark grid size-10 shrink-0 place-items-center rounded-[15px] bg-palette-900 text-base font-black text-palette-100 dark:bg-palette-200 dark:text-palette-950">
              E
            </span>
            <div className="min-w-0">
              <span className="block truncate text-base font-extrabold tracking-[-0.04em] text-palette-950 dark:text-white">
                EduTrack
              </span>
              <span className="block truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('onboarding.headerSubtitle')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-rose-400/30 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              disabled={isSubmitting}
              onClick={() => void handleCancelAndLogout()}
              title={t('onboarding.logoutTitle')}
              type="button"
            >
              <Icon className="size-3.5 shrink-0" name="login" />
              <span>{t('onboarding.logout')}</span>
            </button>
            <button
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-palette-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-palette-900 shadow-xs transition hover:bg-palette-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/20"
              disabled={isSubmitting}
              onClick={() => void handleSkipAll()}
              type="button"
            >
              <span>{t('onboarding.skipAll')}</span>
              <Icon className="size-3.5 shrink-0" name="arrowRight" />
            </button>
          </div>
        </header>

        {/* Wizard Card */}
        <div className="content-card relative overflow-hidden p-4 sm:p-6">
          {/* Progress bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-palette-700 dark:text-palette-200">
                {t('onboarding.stepProgress', { step })}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t(STEP_LABEL_KEYS[step - 1] ?? 'onboarding.stepLabel.1')}
              </span>
            </div>

            {/* Stepper bar */}
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={`h-2 rounded-full transition-all duration-300 ${s < step
                    ? 'bg-palette-700 dark:bg-palette-500'
                    : s === step
                      ? 'bg-palette-900 dark:bg-palette-200'
                      : 'bg-slate-200 dark:bg-white/10'
                    }`}
                />
              ))}
            </div>
          </div>

          {/* STEP 1: Vai trò sử dụng */}
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-palette-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-palette-700 dark:bg-white/10 dark:text-palette-200">
                  <Icon className="size-3.5" name="account" />
                  {t('onboarding.step1.badge')}
                </span>
                <h1 className="mt-2.5 text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
                  {t('onboarding.step1.title')}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {t('onboarding.step1.desc')}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roles.map((role) => {
                  const isSelected = userType === role.type
                  return (
                    <button
                      key={role.type}
                      className={`group relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${isSelected
                        ? 'border-palette-900 bg-palette-50/80 shadow-xs ring-2 ring-palette-900/15 dark:border-palette-200 dark:bg-white/10 dark:ring-palette-200/20'
                        : 'border-palette-200/80 bg-white/75 hover:border-palette-500/60 hover:bg-palette-50/40 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10'
                        }`}
                      onClick={() => setUserType(role.type)}
                      type="button"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-2xl">{role.icon}</span>
                        <span
                          className={`grid size-6 place-items-center rounded-full border transition ${isSelected
                            ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950'
                            : 'border-slate-300 dark:border-white/20'
                            }`}
                        >
                          {isSelected && <Icon className="size-3.5" name="check" />}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-palette-900 dark:text-white">
                        {role.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {role.subtitle}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Username */}
          {step === 2 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-palette-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-palette-700 dark:bg-white/10 dark:text-palette-200">
                  <Icon className="size-3.5" name="edit" />
                  {t('onboarding.step2.badge')}
                </span>
                <h1 className="mt-2.5 text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
                  {t('onboarding.step2.title')}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {t('onboarding.step2.desc')}
                </p>
              </div>

              <div className="rounded-xl border border-palette-200/80 bg-palette-50/60 p-3.5 dark:border-white/10 dark:bg-white/5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('onboarding.step2.generatedLabel')}
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-palette-900 dark:text-palette-200">
                  @{user?.username}
                </p>
              </div>

              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  htmlFor="onboarding-username"
                >
                  {t('onboarding.step2.inputLabel')}
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-sm text-slate-400">
                    @
                  </span>
                  <input
                    aria-describedby={usernameError ? 'onboarding-username-error' : undefined}
                    aria-invalid={Boolean(usernameError)}
                    className={`block min-h-10 w-full rounded-xl border bg-white/80 py-2 pr-24 pl-8 font-mono text-sm font-semibold text-slate-800 transition outline-none placeholder:text-slate-400 focus:ring-2 dark:bg-white/5 dark:text-white ${usernameError
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                      : usernameAvailable
                        ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                        : 'border-palette-200/80 focus:border-palette-700 focus:ring-palette-200/40 dark:border-white/10 dark:focus:border-palette-200'
                      }`}
                    id="onboarding-username"
                    name="username"
                    onBlur={() => {
                      if (username.trim() && user && username.trim().toLowerCase() !== user.username.toLowerCase()) {
                        void handleCheckUsername(username)
                      }
                    }}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t('onboarding.step2.placeholder')}
                    type="text"
                    value={username}
                  />

                  {/* Trạng thái kiểm tra */}
                  <div className="absolute inset-y-0 right-3 flex items-center gap-1.5">
                    {isCheckingUsername && (
                      <span className="size-4 animate-spin rounded-full border-2 border-palette-700 border-t-transparent dark:border-palette-200" />
                    )}
                    {!isCheckingUsername && usernameAvailable === true && (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <Icon className="size-4" name="checkCircle" />
                        {t('onboarding.step2.available')}
                      </span>
                    )}
                  </div>
                </div>

                {usernameError ? (
                  <p
                    className="mt-1.5 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400"
                    id="onboarding-username-error"
                  >
                    <Icon className="size-3.5 shrink-0" name="error" />
                    <span>{usernameError}</span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {t('onboarding.step2.hint')}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: Trường học / Đơn vị công tác */}
          {step === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-palette-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-palette-700 dark:bg-white/10 dark:text-palette-200">
                  <Icon className="size-3.5" name="notes" />
                  {t('onboarding.step3.badge')}
                </span>
                <h1 className="mt-2.5 text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
                  {t('onboarding.step3.title')}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {t(
                    userType === 'pupil'
                      ? 'onboarding.step3.desc.pupil'
                      : userType === 'teacher'
                        ? 'onboarding.step3.desc.teacher'
                        : userType === 'worker'
                          ? 'onboarding.step3.desc.worker'
                          : userType === 'other'
                            ? 'onboarding.step3.desc.other'
                            : 'onboarding.step3.desc.student',
                  )}
                </p>
              </div>

              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  htmlFor="onboarding-org"
                >
                  {t('onboarding.step3.inputLabel')}
                </label>
                <input
                  className="mt-1.5 block min-h-10 w-full rounded-xl border border-palette-200/80 bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-palette-700 focus:ring-2 focus:ring-palette-200/40 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-palette-200"
                  id="onboarding-org"
                  maxLength={100}
                  name="organization"
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder={t(
                    userType === 'pupil'
                      ? 'onboarding.step3.placeholder.pupil'
                      : userType === 'worker'
                        ? 'onboarding.step3.placeholder.worker'
                        : userType === 'other'
                          ? 'onboarding.step3.placeholder.other'
                          : 'onboarding.step3.placeholder.default',
                  )}
                  type="text"
                  value={organization}
                />
              </div>

              {/* Gợi ý nhanh */}
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t('onboarding.step3.quickSuggestions')}
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {quickOrgs.map((org) => {
                    const isPicked = organization.trim() === org
                    return (
                      <button
                        key={org}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${isPicked
                          ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950'
                          : 'border-palette-200/80 bg-white/80 text-palette-900 hover:border-palette-700 hover:bg-palette-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                          }`}
                        onClick={() => setOrganization(org)}
                        type="button"
                      >
                        {org}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Xác nhận thông tin và hoàn tất */}
          {step === 4 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Icon className="size-3.5" name="checkCircle" />
                  {t('onboarding.step4.badge')}
                </span>
                <h1 className="mt-2.5 text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
                  {t('onboarding.step4.title')}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {t('onboarding.step4.desc')}
                </p>
              </div>

              {/* Bảng tổng kết thông tin */}
              <div className="divide-y divide-palette-200/60 rounded-2xl border border-palette-200/80 bg-white/75 dark:divide-white/10 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{selectedRole.icon}</span>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('onboarding.step4.roleLabel')}
                      </span>
                      <p className="text-sm font-bold text-palette-900 dark:text-white">
                        {selectedRole.title}
                      </p>
                    </div>
                  </div>
                  <button
                    className="shrink-0 text-xs font-semibold text-palette-700 hover:underline disabled:opacity-50 dark:text-palette-200"
                    disabled={isSubmitting}
                    onClick={() => handleEditStep(1)}
                    type="button"
                  >
                    {t('onboarding.step4.edit')}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200">
                      <Icon className="size-4" name="account" />
                    </span>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('onboarding.step4.usernameLabel')}
                      </span>
                      <p className="font-mono text-sm font-bold text-palette-900 dark:text-palette-200">
                        @{username || user?.username}
                      </p>
                    </div>
                  </div>
                  <button
                    className="shrink-0 text-xs font-semibold text-palette-700 hover:underline disabled:opacity-50 dark:text-palette-200"
                    disabled={isSubmitting}
                    onClick={() => handleEditStep(2)}
                    type="button"
                  >
                    {t('onboarding.step4.edit')}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200">
                      <Icon className="size-4" name="notes" />
                    </span>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('onboarding.step4.orgLabel')}
                      </span>
                      <p className="text-sm font-semibold text-palette-900 dark:text-white">
                        {organization.trim() || t('onboarding.step4.orgEmpty')}
                      </p>
                    </div>
                  </div>
                  <button
                    className="shrink-0 text-xs font-semibold text-palette-700 hover:underline disabled:opacity-50 dark:text-palette-200"
                    disabled={isSubmitting}
                    onClick={() => handleEditStep(3)}
                    type="button"
                  >
                    {t('onboarding.step4.edit')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lỗi chung nếu có */}
          {generalError && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 animate-in fade-in duration-150">
              <Icon className="size-4 shrink-0" name="error" />
              <span>{generalError}</span>
            </div>
          )}

          {/* Bottom Action Controls */}
          <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 border-t border-palette-200/70 pt-4 sm:flex-row dark:border-white/10">
            {step > 1 || returnToReview ? (
              <button
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
                disabled={isSubmitting}
                onClick={handleBack}
                type="button"
              >
                <Icon className="size-4 shrink-0" name="arrowLeft" />
                <span>{t('onboarding.actions.back')}</span>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row sm:items-center">
              {step < 4 && !returnToReview && (
                <button
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
                  disabled={isSubmitting}
                  onClick={handleSkip}
                  type="button"
                >
                  {t('onboarding.actions.skipStep')}
                </button>
              )}

              <button
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto"
                disabled={isSubmitting || isAdvancingStep}
                onClick={() => void handleNext()}
                type="button"
              >
                {isSubmitting ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    <span>{t('onboarding.actions.saving')}</span>
                  </>
                ) : step === 4 ? (
                  <>
                    <Icon className="size-4 shrink-0" name="check" />
                    <span>{t('onboarding.actions.finish')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('onboarding.actions.next')}</span>
                    <Icon className="size-4 shrink-0" name="arrowRight" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    </div>
  )
}
