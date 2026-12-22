import { useRef } from 'react'
import { Link } from 'react-router-dom'

import { formatAvatarUrl } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useAccountViewModel } from '@/modules/account/viewmodels/useAccountViewModel'
import { AccountSessionsSection } from '@/modules/account/views/AccountSessionsSection'
import { ChangePasswordModal } from '@/modules/account/views/ChangePasswordModal'
import { ConfirmUnlinkGoogleModal } from '@/modules/account/views/ConfirmUnlinkGoogleModal'
import { DeleteAccountModal } from '@/modules/account/views/DeleteAccountModal'
import { DisableTwoFactorModal } from '@/modules/account/views/DisableTwoFactorModal'
import { InfoTooltip } from '@/modules/account/views/InfoTooltip'
import { TwoFactorModal } from '@/modules/account/views/TwoFactorModal'

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const getUserTypeKey = (type?: string) => {
  switch (type) {
    case 'pupil':
      return 'account.userType.pupil' as const
    case 'worker':
      return 'account.userType.worker' as const
    case 'teacher':
      return 'account.userType.teacher' as const
    case 'other':
      return 'account.userType.other' as const
    case 'student':
    default:
      return 'account.userType.student' as const
  }
}

const getGenderKey = (gender?: string) => {
  switch (gender) {
    case 'male':
      return 'account.gender.male' as const
    case 'female':
      return 'account.gender.female' as const
    case 'other':
      return 'account.gender.other' as const
    default:
      return 'account.gender.unset' as const
  }
}

export function AccountPage() {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const {
    user,
    isEditing,
    profileDetails,
    fetchProfileDetails,
    isSaving,
    isUploadingAvatar,
    hasChanges,
    formData,
    avatarPreview,
    fieldErrors,
    // Sessions
    sessions,
    isLoadingSessions,
    isRevokingSessions,
    handleRevokeOtherSessions,
    fetchSessions,
    // Modals
    isChangePasswordOpen,
    openChangePasswordModal,
    closeChangePasswordModal,
    // 2FA
    is2faModalOpen,
    isStarting2fa,
    active2faOtpId,
    open2faModal,
    close2faModal,
    handle2faSuccess,
    isDisable2faModalOpen,
    isStartingDisable2fa,
    disableOtpId,
    openDisable2faModal,
    closeDisable2faModal,
    handleDisable2faSuccess,
    // Google Linking
    isConfirmUnlinkGoogleOpen,
    isUnlinkingGoogle,
    openConfirmUnlinkGoogleModal,
    closeConfirmUnlinkGoogleModal,
    handleStartGoogleLink,
    handleConfirmUnlinkGoogle,
    // Delete Account
    isDeleteAccountOpen,
    isStartingDeleteAccount,
    deleteAccountOtpId,
    openDeleteAccountModal,
    closeDeleteAccountModal,
    handleDeleteAccountSuccess,
    // Form actions
    handleStartEdit,
    handleCancelEdit,
    handleResetAvatar,
    handleFieldChange,
    handleAvatarSelect,
    handleSubmit,
  } = useAccountViewModel()

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  if (!user) return null

  const currentAvatarSrc = formatAvatarUrl(avatarPreview || user.avatarUrl)
  const canChangeUsername = profileDetails?.canChangeUsername ?? true
  const daysLeft = profileDetails?.daysUntilNextUsernameChange ?? 0

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-6">
      {/* 2. THẺ PROFILE / FORM CHỈNH SỬA */}
      {isEditing ? (
        <form className="space-y-4 sm:space-y-6" noValidate onSubmit={handleSubmit}>
          <section className="content-card p-4 sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-7">
              {/* Vùng chọn Avatar */}
              <div className="flex shrink-0 flex-col items-center lg:w-36 lg:items-start">
                <div className="group relative size-24 overflow-hidden rounded-2xl border border-palette-200 bg-palette-900 shadow-sm dark:border-white/15 sm:size-28">
                  {currentAvatarSrc ? (
                    <img
                      alt={t('account.avatar.alt', { name: formData.fullName || user.fullName })}
                      className="size-full object-cover transition duration-300 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      src={currentAvatarSrc}
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-2xl font-black text-palette-100 sm:text-3xl">
                      {initials(formData.fullName || user.fullName)}
                    </div>
                  )}

                  {/* Nút bấm phủ lớp mờ để đổi ảnh */}
                  <button
                    aria-label={t('account.avatar.uploadAria')}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-palette-900/65 text-white opacity-90 transition backdrop-blur-xs hover:bg-palette-900/80 sm:opacity-0 sm:group-hover:opacity-100"
                    disabled={isSaving || isUploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    type="button"
                  >
                    <Icon className="size-5 text-palette-200" name="camera" />
                    <span className="px-1 text-center text-[11px] font-bold">{t('account.avatar.change')}</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  accept=".jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.avif,.tif,.tiff,.bmp,.psd,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2,image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/avif,image/tiff,image/bmp,image/vnd.adobe.photoshop"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleAvatarSelect(file)
                  }}
                  type="file"
                />

                <div className="mt-2 flex items-center gap-1.5">
                  <InfoTooltip
                    label={t('account.avatar.tooltipLabel')}
                    text={t('account.avatar.tooltipText')}
                  />
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('account.avatar.label')}
                  </span>
                </div>

                {avatarPreview && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <Icon className="size-3.5" name="checkCircle" /> {t('account.avatar.selected')}
                    </span>
                    <button
                      className="text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-400"
                      onClick={handleResetAvatar}
                      type="button"
                    >
                      {t('account.avatar.cancelSelection')}
                    </button>
                  </div>
                )}
              </div>

              {/* Các trường nhập liệu form - lưới 2 cột gọn gàng */}
              <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
                {/* Họ và tên */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="fullName"
                  >
                    {t('account.form.fullName')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    className={`mt-1.5 block min-h-10 w-full rounded-xl border bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:ring-2 dark:bg-white/5 dark:text-white ${fieldErrors.fullName
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-palette-200/80 focus:border-palette-700 focus:ring-palette-200/40 dark:border-white/10 dark:focus:border-palette-200'
                      }`}
                    disabled={isSaving}
                    id="fullName"
                    name="fullName"
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    placeholder={t('account.form.fullNamePlaceholder')}
                    type="text"
                    value={formData.fullName}
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400" id="fullName-error">
                      <Icon className="size-3.5 shrink-0" name="error" />
                      <span>{fieldErrors.fullName}</span>
                    </p>
                  )}
                </div>

                {/* Tên đăng nhập */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <InfoTooltip
                        label={t('account.form.usernameTooltipLabel')}
                        text={
                          canChangeUsername
                            ? t('account.form.usernameTooltipEditable')
                            : t('account.form.usernameTooltipCooldown', { days: daysLeft })
                        }
                      />
                      <label
                        className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                        htmlFor="username"
                      >
                        {t('account.form.username')} <span className="text-rose-500">*</span>
                      </label>
                    </div>
                    {!canChangeUsername && (
                      <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        {t('account.form.usernameWaitDays', { days: daysLeft })}
                      </span>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-sm text-slate-400">
                      @
                    </span>
                    <input
                      aria-describedby={fieldErrors.username ? 'username-error' : undefined}
                      aria-invalid={Boolean(fieldErrors.username)}
                      className={`block min-h-10 w-full rounded-xl border py-2 pr-3.5 pl-8 font-mono text-sm font-semibold transition outline-none placeholder:text-slate-400 focus:ring-2 ${!canChangeUsername
                          ? 'cursor-default bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'
                          : 'bg-white/80 text-slate-800 dark:bg-white/5 dark:text-white'
                        } ${fieldErrors.username
                          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-palette-200/80 focus:border-palette-700 focus:ring-palette-200/40 dark:border-white/10 dark:focus:border-palette-200'
                        }`}
                      disabled={isSaving || !canChangeUsername}
                      id="username"
                      name="username"
                      onChange={(e) => handleFieldChange('username', e.target.value)}
                      placeholder={t('account.form.usernamePlaceholder')}
                      type="text"
                      value={formData.username}
                    />
                  </div>
                  {fieldErrors.username && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400" id="username-error">
                      <Icon className="size-3.5 shrink-0" name="error" />
                      <span>{fieldErrors.username}</span>
                    </p>
                  )}
                </div>

                {/* Số điện thoại */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="phone"
                  >
                    {t('account.form.phone')}
                  </label>
                  <input
                    aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className={`mt-1.5 block min-h-10 w-full rounded-xl border bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:ring-2 dark:bg-white/5 dark:text-white ${fieldErrors.phone
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-palette-200/80 focus:border-palette-700 focus:ring-palette-200/40 dark:border-white/10 dark:focus:border-palette-200'
                      }`}
                    disabled={isSaving}
                    id="phone"
                    name="phone"
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    placeholder={t('account.form.phonePlaceholder')}
                    type="tel"
                    value={formData.phone}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400" id="phone-error">
                      <Icon className="size-3.5 shrink-0" name="error" />
                      <span>{fieldErrors.phone}</span>
                    </p>
                  )}
                </div>

                {/* Giới tính */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="gender"
                  >
                    {t('account.form.gender')}
                  </label>
                  <ThemeSelect
                    ariaLabel={t('account.form.gender')}
                    disabled={isSaving}
                    id="gender"
                    onChange={(nextValue) => handleFieldChange('gender', nextValue)}
                    options={[
                      { value: '', label: t('account.gender.unset') },
                      { value: 'male', label: t('account.gender.male') },
                      { value: 'female', label: t('account.gender.female') },
                      { value: 'other', label: t('account.gender.other') },
                    ]}
                    size="default"
                    value={formData.gender}
                  />
                </div>

                {/* Ngày sinh */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="dateOfBirth"
                  >
                    {t('account.form.dob')}
                  </label>
                  <input
                    aria-describedby={fieldErrors.dateOfBirth ? 'dateOfBirth-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                    className={`mt-1.5 block min-h-10 w-full rounded-xl border bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-800 transition outline-none focus:ring-2 dark:bg-white/5 dark:text-white ${fieldErrors.dateOfBirth
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-palette-200/80 focus:border-palette-700 focus:ring-palette-200/40 dark:border-white/10 dark:focus:border-palette-200'
                      }`}
                    disabled={isSaving}
                    id="dateOfBirth"
                    max={new Date().toISOString().slice(0, 10)}
                    min="1900-01-01"
                    name="dateOfBirth"
                    onChange={(e) => handleFieldChange('dateOfBirth', e.target.value)}
                    type="date"
                    value={formData.dateOfBirth}
                  />
                  {fieldErrors.dateOfBirth && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400" id="dateOfBirth-error">
                      <Icon className="size-3.5 shrink-0" name="error" />
                      <span>{fieldErrors.dateOfBirth}</span>
                    </p>
                  )}
                </div>

                {/* Vai trò sử dụng */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="userType"
                  >
                    {t('account.form.userType')}
                  </label>
                  <ThemeSelect
                    ariaLabel={t('account.form.userType')}
                    disabled={isSaving}
                    id="userType"
                    onChange={(nextValue) => handleFieldChange('userType', nextValue)}
                    options={[
                      { value: 'student', label: t('account.userType.studentOption') },
                      { value: 'pupil', label: t('account.userType.pupilOption') },
                      { value: 'worker', label: t('account.userType.workerOption') },
                      { value: 'teacher', label: t('account.userType.teacherOption') },
                      { value: 'other', label: t('account.userType.otherOption') },
                    ]}
                    size="default"
                    value={formData.userType}
                  />
                </div>

                {/* Trường học / Đơn vị công tác */}
                <div>
                  <label
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    htmlFor="organization"
                  >
                    {t('account.form.organization')}
                  </label>
                  <input
                    className="mt-1.5 block min-h-10 w-full rounded-xl border border-palette-200/80 bg-white/80 px-3.5 py-2 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-palette-700 focus:ring-2 focus:ring-palette-200/40 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-palette-200"
                    disabled={isSaving}
                    id="organization"
                    maxLength={100}
                    name="organization"
                    onChange={(e) => handleFieldChange('organization', e.target.value)}
                    placeholder={t('account.form.organizationPlaceholder')}
                    type="text"
                    value={formData.organization}
                  />
                </div>

                {/* Email (Read-only) */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                      htmlFor="email"
                    >
                      {t('account.form.email')}
                    </label>
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-400">
                      {t('account.form.emailLocked')}
                    </span>
                  </div>
                  <input
                    className="mt-1.5 block min-h-10 w-full cursor-default rounded-xl border border-palette-200/60 bg-slate-100/80 px-3.5 py-2 text-sm font-medium text-slate-500 outline-none dark:border-white/5 dark:bg-white/5 dark:text-slate-400"
                    disabled
                    id="email"
                    type="email"
                    value={user.email}
                  />
                </div>
              </div>
            </div>

            {/* Các nút hành động Lưu / Hủy */}
            <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 border-t border-palette-200/70 pt-4 sm:flex-row dark:border-white/10">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t(hasChanges ? 'account.form.hasChanges' : 'account.form.noChanges')}
              </span>

              <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row">
                <button
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
                  disabled={isSaving || isUploadingAvatar}
                  onClick={handleCancelEdit}
                  type="button"
                >
                  {t('account.form.cancel')}
                </button>

                <button
                  className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition sm:w-auto disabled:opacity-50 ${!hasChanges
                      ? 'bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                      : 'bg-palette-900 text-white shadow-sm hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'
                    }`}
                  disabled={isSaving || isUploadingAvatar || !hasChanges}
                  type="submit"
                >
                  {isSaving || isUploadingAvatar ? (
                    <>
                      <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      <span>{t(isUploadingAvatar ? 'account.form.uploadingAvatar' : 'account.form.saving')}</span>
                    </>
                  ) : (
                    <>
                      <Icon className="size-4" name="check" />
                      <span>{t('account.form.saveChanges')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        </form>
      ) : (
        /* 2. THẺ TỔNG QUAN PROFILE (VIEW MODE) */
        <section className="content-card p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
              {/* Avatar */}
              <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-palette-200 bg-palette-900 shadow-sm dark:border-white/15 sm:size-24">
                {user.avatarUrl ? (
                  <img
                    alt={t('account.avatar.alt', { name: user.fullName })}
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                    src={formatAvatarUrl(user.avatarUrl)}
                  />
                ) : (
                  <div className="grid size-full place-items-center text-2xl font-black text-palette-100">
                    {initials(user.fullName)}
                  </div>
                )}
              </div>

              {/* Thông tin cơ bản */}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
                    {user.fullName}
                  </h2>
                  <span className="rounded-lg bg-palette-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-palette-700 dark:bg-white/10 dark:text-palette-200">
                    {t(user.role === 'admin' ? 'account.role.admin' : getUserTypeKey(user.userType))}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  @{user.username}
                  {user.organization ? ` · ${user.organization}` : ''}
                </p>
              </div>
            </div>

            {/* Nút hành động: Chỉnh sửa hồ sơ ở góc trên phải */}
            <button
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
              onClick={handleStartEdit}
              type="button"
            >
              <Icon className="size-4" name="edit" />
              <span>{t('account.profile.editButton')}</span>
            </button>
          </div>
        </section>
      )}

      {/* 3. LƯỚI 2 CỘT CHI TIẾT THÔNG TIN VÀ BẢO MẬT */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Cột 1: Thông tin liên lạc & Định danh */}
        <section className="content-card p-4 sm:p-6">
          <div className="flex items-center gap-3 border-b border-palette-200/70 pb-3.5 dark:border-white/10">
            <span className="grid size-9 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200">
              <Icon className="size-5" name="account" />
            </span>
            <h3 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('account.profile.sectionTitle')}
            </h3>
          </div>

          <dl className="mt-2 divide-y divide-palette-200/60 dark:divide-white/10">
            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.fullName')}
              </dt>
              <dd className="text-sm font-bold text-palette-900 dark:text-white">
                {user.fullName}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.username')}
              </dt>
              <dd className="font-mono text-sm font-bold text-palette-900 dark:text-white">
                @{user.username}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.email')}
              </dt>
              <dd className="text-sm font-bold text-palette-900 dark:text-white">
                {user.email}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.phone')}
              </dt>
              <dd className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {user.phone || t('account.profile.unset')}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.gender')}
              </dt>
              <dd className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t(getGenderKey(user.gender))}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.dob')}
              </dt>
              <dd className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {user.dateOfBirth ? new Date(`${user.dateOfBirth}T00:00:00`).toLocaleDateString(locale) : t('account.profile.unset')}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.form.userType')}
              </dt>
              <dd className="text-sm font-bold text-palette-900 dark:text-white">
                {t(getUserTypeKey(user.userType))}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('account.profile.organizationShort')}
              </dt>
              <dd className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {user.organization || t('account.profile.unset')}
              </dd>
            </div>
          </dl>
        </section>

        {/* Cột 2: An toàn & Bảo mật phiên làm việc */}
        <section className="content-card p-4 sm:p-6">
          <div className="flex items-center gap-3 border-b border-palette-200/70 pb-3.5 dark:border-white/10">
            <span className="grid size-9 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200">
              <Icon className="size-5" name="lock" />
            </span>
            <h3 className="text-base font-extrabold text-palette-900 dark:text-white">
              {t('account.security.sectionTitle')}
            </h3>
          </div>

          <div className="mt-2 divide-y divide-palette-200/60 dark:divide-white/10">
            {/* Mật khẩu tài khoản*/}
            <div className="flex items-center justify-between gap-3 py-3.5">
              <p className="text-sm font-bold text-palette-900 dark:text-white">
                {t('account.security.passwordTitle')}
              </p>
              <button
                className="min-h-9 rounded-xl border border-palette-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-palette-900 shadow-xs transition hover:bg-palette-50 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/20"
                onClick={openChangePasswordModal}
                type="button"
              >
                {t(profileDetails?.hasPassword ? 'account.security.changePassword' : 'account.security.setupPassword')}
              </button>
            </div>

            {/* Xác thực 2 bước qua Email (2FA) */}
            <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-palette-900 dark:text-white">
                  {t('account.security.twoFactorTitle')}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${user.twoFactorEnabled
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                >
                  {t(user.twoFactorEnabled ? 'account.security.twoFactorOn' : 'account.security.twoFactorOff')}
                </span>
              </div>

              <div>
                {user.twoFactorEnabled ? (
                  <button
                    className="min-h-9 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-1.5 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-400/20 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
                    disabled={isStartingDisable2fa}
                    onClick={() => void openDisable2faModal()}
                    type="button"
                  >
                    {t(isStartingDisable2fa ? 'account.security.processing' : 'account.security.disable2fa')}
                  </button>
                ) : (
                  <button
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                    disabled={isStarting2fa}
                    onClick={() => void open2faModal()}
                    type="button"
                  >
                    {isStarting2fa ? (
                      <>
                        <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        <span>{t('account.security.sendingCode')}</span>
                      </>
                    ) : (
                      <span>{t('account.security.enable2fa')}</span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Liên kết tài khoản Google */}
            <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-palette-900 dark:text-white">
                  {t('account.security.googleTitle')}
                </p>
                {profileDetails?.isGoogleLinked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Icon className="size-3" name="checkCircle" />
                    {t('account.security.googleLinked')}
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {t('account.security.googleUnlinked')}
                  </span>
                )}
              </div>

              <div>
                {profileDetails?.isGoogleLinked ? (
                  <button
                    className="min-h-9 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-1.5 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-400/20 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
                    disabled={isUnlinkingGoogle}
                    onClick={openConfirmUnlinkGoogleModal}
                    type="button"
                  >
                    {t('account.security.unlinkGoogle')}
                  </button>
                ) : (
                  <button
                    className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-palette-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-palette-50 dark:border-white/10 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/20"
                    onClick={handleStartGoogleLink}
                    type="button"
                  >
                    <img alt="" className="size-4" src="/google-g-logo.png" />
                    <span>{t('account.security.linkGoogle')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quản lý phiên làm việc & Thiết bị đăng nhập */}
            <div className="pt-3.5">
              <AccountSessionsSection
                isLoading={isLoadingSessions}
                isRevokingAll={isRevokingSessions}
                onRevokeAllOther={() => void handleRevokeOtherSessions()}
                sessions={sessions}
              />
            </div>
          </div>
        </section>
      </div>

      {/* 4. KHÔNG GIAN HỌC TẬP */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-palette-900 dark:text-white">
          {t('account.workspace.title')}
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            className="content-card group flex items-center justify-between p-4 sm:p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            to="/calendar"
          >
            <div className="flex items-center gap-3.5">
              <span className="grid size-11 place-items-center rounded-2xl border border-palette-200/80 bg-palette-100 text-palette-700 dark:border-white/10 dark:bg-white/10 dark:text-palette-200">
                <Icon className="size-5" name="calendar" />
              </span>
              <div>
                <p className="text-sm font-bold text-palette-900 dark:text-white">
                  {t('account.workspace.calendarTitle')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('account.workspace.calendarSubtitle')}
                </p>
              </div>
            </div>
            <Icon className="size-4 text-palette-500 transition group-hover:translate-x-1" name="arrowRight" />
          </Link>

          <Link
            className="content-card group flex items-center justify-between p-4 sm:p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            to="/notes"
          >
            <div className="flex items-center gap-3.5">
              <span className="grid size-11 place-items-center rounded-2xl border border-palette-200/80 bg-palette-100 text-palette-700 dark:border-white/10 dark:bg-white/10 dark:text-palette-200">
                <Icon className="size-5" name="notes" />
              </span>
              <div>
                <p className="text-sm font-bold text-palette-900 dark:text-white">
                  {t('account.workspace.notesTitle')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('account.workspace.notesSubtitle')}
                </p>
              </div>
            </div>
            <Icon className="size-4 text-palette-500 transition group-hover:translate-x-1" name="arrowRight" />
          </Link>

          <Link
            className="content-card group flex items-center justify-between p-4 sm:p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            to="/chat"
          >
            <div className="flex items-center gap-3.5">
              <span className="grid size-11 place-items-center rounded-2xl border border-palette-200/80 bg-palette-100 text-palette-700 dark:border-white/10 dark:bg-white/10 dark:text-palette-200">
                <Icon className="size-5" name="chat" />
              </span>
              <div>
                <p className="text-sm font-bold text-palette-900 dark:text-white">
                  {t('account.workspace.chatTitle')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('account.workspace.chatSubtitle')}
                </p>
              </div>
            </div>
            <Icon className="size-4 text-palette-500 transition group-hover:translate-x-1" name="arrowRight" />
          </Link>
        </div>
      </section>

      {/* 5. VÙNG NGUY HIỂM (XÓA TÀI KHOẢN) */}
      <section className="content-card border border-rose-200/80 p-4 sm:p-6 dark:border-rose-500/25">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">
              {t('account.danger.title')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('account.danger.description')}
            </p>
          </div>

          <button
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white hover:border-transparent disabled:opacity-50 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
            disabled={isStartingDeleteAccount}
            onClick={() => void openDeleteAccountModal()}
            type="button"
          >
            {isStartingDeleteAccount ? (
              <>
                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                <span>{t('account.security.sendingCode')}</span>
              </>
            ) : (
              <span>{t('account.danger.title')}</span>
            )}
          </button>
        </div>
      </section>

      {/* Modal Đổi mật khẩu (UC-06) */}
      <ChangePasswordModal
        hasPassword={profileDetails?.hasPassword}
        isOpen={isChangePasswordOpen}
        onClose={closeChangePasswordModal}
        onSuccess={() => {
          void fetchSessions()
          void fetchProfileDetails()
        }}
      />

      {/* Modal Bật 2FA */}
      {is2faModalOpen && (
        <TwoFactorModal
          initialOtpId={active2faOtpId}
          isOpen={is2faModalOpen}
          onClose={close2faModal}
          onSuccess={handle2faSuccess}
          userEmail={user.email}
        />
      )}

      {/* Modal Tắt 2FA */}
      {isDisable2faModalOpen && (
        <DisableTwoFactorModal
          hasPassword={profileDetails?.hasPassword}
          initialOtpId={disableOtpId}
          isOpen={isDisable2faModalOpen}
          onClose={closeDisable2faModal}
          onSuccess={handleDisable2faSuccess}
          userEmail={user.email}
        />
      )}

      {/* Modal Xác nhận hủy liên kết Google */}
      {isConfirmUnlinkGoogleOpen && (
        <ConfirmUnlinkGoogleModal
          hasPassword={profileDetails?.hasPassword}
          isLoading={isUnlinkingGoogle}
          isOpen={isConfirmUnlinkGoogleOpen}
          onClose={closeConfirmUnlinkGoogleModal}
          onConfirm={() => void handleConfirmUnlinkGoogle()}
          onOpenChangePassword={openChangePasswordModal}
        />
      )}

      {/* Modal Xóa tài khoản vĩnh viễn (Danger Zone) */}
      {isDeleteAccountOpen && (
        <DeleteAccountModal
          hasPassword={profileDetails?.hasPassword}
          initialOtpId={deleteAccountOtpId}
          isOpen={isDeleteAccountOpen}
          onClose={closeDeleteAccountModal}
          onSuccess={(message) => void handleDeleteAccountSuccess(message)}
          userEmail={user.email}
          username={user.username}
        />
      )}
    </div>
  )
}
