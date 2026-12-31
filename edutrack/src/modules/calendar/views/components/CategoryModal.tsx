import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '../../../../shared/components/Icon'
import { ThemeSelect } from '../../../../shared/components/ThemeSelect'
import type { CalendarCategory, ReminderMethod, ReminderUnit } from '../../models/calendar.types'
import { COMMON_TIMEZONES, EXTENDED_CALENDAR_COLORS } from '../../models/calendarConstants'
import { useCategoryModalViewModel } from '../../viewmodels/useCategoryModalViewModel'
import { CalendarConfirmDialog } from './CalendarConfirmDialog'
import { ColorPickerButton } from '@/shared/components/ColorPickerButton'

const QUICK_DURATIONS = [15, 30, 45, 60, 90, 120]

interface CategoryModalProps {
  isOpen: boolean
  initialCategory?: CalendarCategory | null
  onClose: () => void
  onSaved: () => void | Promise<void>
}

export function CategoryModal({
  isOpen,
  initialCategory,
  onClose,
  onSaved,
}: CategoryModalProps) {
  const { t } = useTranslation()
  const vm = useCategoryModalViewModel({ isOpen, initialCategory, onClose, onSaved })

  if (!isOpen) return null

  const {
    isEditing,
    myRole,
    canEditCategory,
    canDeleteCategory,
    name,
    handleNameChange,
    color,
    setColor,
    description,
    setDescription,
    timeZone,
    setTimeZone,
    defaultDurationMinutes,
    setDefaultDurationMinutes,
    reminderRows,
    handleAddReminder,
    handleRemoveReminder,
    handleUpdateReminder,
    privacy,
    setPrivacy,
    publicToken,
    isRegeneratingPublicToken,
    publicLinkCopied,
    handleCopyPublicLink,
    handleRegeneratePublicToken,
    archived,
    setArchived,
    sharedWith,
    newGuestEmail,
    handleGuestInputChange,
    newGuestRole,
    setNewGuestRole,
    guestEmailError,
    isResolvingGuest,
    handleAddGuest,
    handleUpdateGuestRole,
    memberToRemove,
    setMemberToRemove,
    handleConfirmRemoveMember,
    errors,
    isSubmitting,
    generalError,
    showDeleteConfirm,
    setShowDeleteConfirm,
    handleConfirmDeleteCalendar,
    showLeaveConfirm,
    setShowLeaveConfirm,
    handleConfirmLeaveCategory,
    handleSubmit,
  } = vm

  const handleDeleteCalendar = () => {
    if (!initialCategory) return
    setShowDeleteConfirm(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">

      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />


      <div
        aria-modal="true"
        className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#021024]"
        role="dialog"
      >

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span
              className="grid size-9 place-items-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: color }}
            >
              <Icon className="size-5" name="calendar" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isEditing
                  ? t('calendar.category.titleEdit', { name: initialCategory?.name ?? '' })
                  : t('calendar.category.titleCreate')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('calendar.category.subtitle')}
              </p>
            </div>
          </div>

          <button
            aria-label={t('calendar.common.close')}
            className="grid size-8 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4.5" name="close" />
          </button>
        </div>


        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
          <div className="flex-1 space-y-7 overflow-y-auto px-6 py-5">
            {(generalError || errors.color || errors.description) && (
              <div
                className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300"
                data-form-error
                role="alert"
              >
                {generalError || errors.color || errors.description}
              </div>
            )}


            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-white/10">
                <span className="grid size-5.5 place-items-center rounded-md bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  1
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {t('calendar.category.sectionGeneral')}
                </h3>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="category-name">
                  {t('calendar.category.nameLabel')} <span className="text-rose-500">*</span>
                </label>
                <input
                  aria-describedby={errors.name ? 'category-name-error' : undefined}
                  aria-invalid={Boolean(errors.name)}
                  className={`mt-1.5 w-full rounded-xl border bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 outline-hidden transition-all focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 disabled:cursor-default dark:bg-white/5 dark:text-white ${errors.name ? 'border-rose-500 dark:border-rose-500' : 'border-slate-200 dark:border-white/10'
                    }`}
                  disabled={!canEditCategory}
                  id="category-name"
                  maxLength={100}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={t('calendar.category.namePlaceholder')}
                  type="text"
                  value={name}
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-semibold text-rose-500" id="category-name-error">
                    {errors.name}
                  </p>
                )}
              </div>


              <div>
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('calendar.category.colorLabel')}
                  </span>
                  <ColorPickerButton
                    ariaLabel={t('calendar.category.customColorAria')}
                    className="flex min-h-8 items-center gap-1.5 rounded-lg px-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:cursor-default disabled:text-slate-400 disabled:opacity-50 dark:text-blue-400"
                    disabled={!canEditCategory}
                    onChange={setColor}
                    value={color}
                  >
                    <Icon className="size-3.5" name="palette" />
                    <span>{t('calendar.category.customColor')}</span>
                  </ColorPickerButton>
                </div>

                <div className="mt-2 grid grid-cols-6 gap-2 sm:grid-cols-9">
                  {EXTENDED_CALENDAR_COLORS.map((c) => {
                    const isSelected = (color || '').toLowerCase() === c.toLowerCase()
                    return (
                      <button
                        aria-label={t('calendar.category.colorAria', { color: c })}
                        className={`size-8 rounded-full transition-transform flex items-center justify-center disabled:opacity-60 disabled:cursor-default ${canEditCategory ? 'hover:scale-110' : ''
                          } ${isSelected ? 'ring-2 ring-blue-600 ring-offset-2 scale-110' : ''
                          }`}
                        disabled={!canEditCategory}
                        key={c}
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        type="button"
                      >
                        {isSelected && <Icon className="size-4 text-white" name="check" />}
                      </button>
                    )
                  })}
                </div>


                <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-white/5 dark:bg-white/5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t('calendar.category.previewLabel')}</span>
                  <span
                    className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white shadow-2xs"
                    style={{ backgroundColor: color }}
                  >
                    <span className="size-2 rounded-full bg-white/80" />
                    <span>{name.trim() || t('calendar.category.previewPlaceholder')}</span>
                  </span>
                </div>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="category-desc">
                  {t('calendar.category.descLabel')}
                </label>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-900 outline-hidden transition-all focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 disabled:cursor-default dark:border-white/10 dark:bg-white/5 dark:text-white"
                  disabled={!canEditCategory}
                  id="category-desc"
                  maxLength={500}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('calendar.category.descPlaceholder')}
                  rows={2}
                  value={description}
                />
              </div>
            </section>


            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-white/10">
                <span className="grid size-5.5 place-items-center rounded-md bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  2
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {t('calendar.category.sectionTimezone')}
                </h3>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="time-zone">
                  {t('calendar.category.timezoneLabel')}
                </label>
                <ThemeSelect
                  align="left"
                  ariaLabel={t('calendar.category.timezoneLabel')}
                  className="mt-1.5 w-full px-3 py-2 font-semibold"
                  disabled={!canEditCategory}
                  id="time-zone"
                  onChange={(value) => setTimeZone(value)}
                  options={[
                    ...COMMON_TIMEZONES.map((tz) => ({
                      value: tz.value,
                      label: tz.labelKey ? t(tz.labelKey) : tz.label,
                    })),
                    ...(!COMMON_TIMEZONES.some((tz) => tz.value === timeZone) && timeZone
                      ? [{ value: timeZone, label: timeZone }]
                      : []),
                  ]}
                  size="compact"
                  value={timeZone}
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  {t('calendar.category.timezoneHint')}
                </p>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="default-duration">
                  {t('calendar.category.defaultDurationLabel')}
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {QUICK_DURATIONS.map((mins) => {
                    const isSelected = defaultDurationMinutes === mins
                    return (
                      <button
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all disabled:opacity-60 disabled:cursor-default ${isSelected
                          ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                          : 'border border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                          }`}
                        disabled={!canEditCategory}
                        key={mins}
                        onClick={() => setDefaultDurationMinutes(mins)}
                        type="button"
                      >
                        {mins} {t('calendar.category.durationUnit')}{' '}
                        {mins === 45
                          ? t('calendar.category.durationPeriod')
                          : mins === 90
                            ? t('calendar.category.durationSession')
                            : ''}
                      </button>
                    )
                  })}
                  <div className="flex items-center gap-1.5">
                    <input
                      aria-label={t('calendar.category.durationCustomAria')}
                      className="w-18 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 outline-hidden focus:border-blue-600 disabled:opacity-60 disabled:cursor-default dark:border-white/10 dark:bg-white/5 dark:text-white"
                      disabled={!canEditCategory}
                      id="default-duration"
                      max={1440}
                      min={5}
                      onChange={(e) => setDefaultDurationMinutes(Number(e.target.value) || 60)}
                      type="number"
                      value={defaultDurationMinutes}
                    />
                    <span className="text-xs text-slate-500">{t('calendar.category.durationUnit')}</span>
                  </div>
                </div>
              </div>
            </section>


            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="grid size-5.5 place-items-center rounded-md bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    3
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    {t('calendar.category.sectionReminders', { count: reminderRows.length })}
                  </h3>
                </div>
                {canEditCategory && reminderRows.length < 10 && (
                  <button
                    className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                    onClick={handleAddReminder}
                    type="button"
                  >
                    <Icon className="size-3.5" name="plus" />
                    <span>{t('calendar.category.addReminder')}</span>
                  </button>
                )}
              </div>

              {reminderRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-white/10">
                  {t('calendar.category.emptyReminders')}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {reminderRows.map((row, idx) => (
                    <div
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-white/10 dark:bg-white/5"
                      key={row.id}
                    >
                      <span className="text-xs font-bold text-slate-400 w-5 text-center">{idx + 1}</span>


                      <ThemeSelect
                        align="left"
                        ariaLabel={t('calendar.category.reminderMethodAria')}
                        className="rounded-lg font-semibold"
                        disabled={!canEditCategory}
                        onChange={(value) => handleUpdateReminder(row.id, 'method', value as ReminderMethod)}
                        options={[
                          { value: 'in-app', label: t('calendar.category.reminderInApp') },
                          { value: 'email', label: t('calendar.category.reminderEmail') },
                        ]}
                        size="compact"
                        value={row.method}
                      />

                      <span className="text-xs text-slate-500">{t('calendar.category.reminderBefore')}</span>


                      <input
                        aria-label={t('calendar.category.reminderQtyAria')}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-800 outline-hidden focus:border-blue-600 disabled:opacity-60 disabled:cursor-default dark:border-white/10 dark:bg-white/10 dark:text-white"
                        disabled={!canEditCategory}
                        max={999}
                        min={1}
                        onChange={(e) => handleUpdateReminder(row.id, 'quantity', Number(e.target.value) || 1)}
                        type="number"
                        value={row.quantity}
                      />


                      <ThemeSelect
                        align="left"
                        ariaLabel={t('calendar.category.reminderUnitAria')}
                        className="rounded-lg font-semibold"
                        disabled={!canEditCategory}
                        onChange={(value) => handleUpdateReminder(row.id, 'unit', value as ReminderUnit)}
                        options={[
                          { value: 'minutes', label: t('calendar.category.unitMinutes') },
                          { value: 'hours', label: t('calendar.category.unitHours') },
                          { value: 'days', label: t('calendar.category.unitDays') },
                          { value: 'weeks', label: t('calendar.category.unitWeeks') },
                        ]}
                        size="compact"
                        value={row.unit}
                      />

                      {canEditCategory && (
                        <button
                          aria-label={t('calendar.category.removeReminderAria')}
                          className="ml-auto grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          onClick={() => handleRemoveReminder(row.id)}
                          type="button"
                        >
                          <Icon className="size-4" name="close" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {errors.settings && (
                <p className="text-xs font-semibold text-rose-500" data-form-error>{errors.settings}</p>
              )}
            </section>


            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-white/10">
                <span className="grid size-5.5 place-items-center rounded-md bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  4
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {t('calendar.category.sectionPrivacy')}
                </h3>
              </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="category-privacy">
                  {t('calendar.category.visibilityLabel')}
                </label>
                <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all disabled:opacity-60 disabled:cursor-default ${privacy === 'private'
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/30 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5'
                      }`}
                    disabled={!canEditCategory}
                    onClick={() => setPrivacy('private')}
                    type="button"
                  >
                    <Icon className="size-4 text-slate-500 shrink-0" name="lock" />
                    <span className="block text-xs font-bold text-slate-900 dark:text-white">
                      {t('calendar.category.privateOption')}
                    </span>
                  </button>

                  <button
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all disabled:opacity-60 disabled:cursor-default ${privacy === 'public'
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/30 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5'
                      }`}
                    disabled={!canEditCategory}
                    onClick={() => setPrivacy('public')}
                    type="button"
                  >
                    <Icon className="size-4 text-blue-600 shrink-0" name="globe" />
                    <span className="block text-xs font-bold text-slate-900 dark:text-white">
                      {t('calendar.category.publicOption')}
                    </span>
                  </button>
                </div>

                {privacy === 'public' && canEditCategory && (
                  <div className="mt-2.5 rounded-xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/40 dark:bg-blue-950/20 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-white">
                        {t('calendar.category.publicLinkTitle')}
                      </span>
                      {isEditing && publicToken && (
                        <button
                          className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          disabled={isRegeneratingPublicToken}
                          onClick={() => void handleRegeneratePublicToken()}
                          type="button"
                        >
                          {isRegeneratingPublicToken
                            ? t('calendar.category.regeneratingLink')
                            : t('calendar.category.regenerateLink')}
                        </button>
                      )}
                    </div>

                    {isEditing && publicToken ? (
                      <div className="flex items-center gap-2">
                        <input
                          aria-label={t('calendar.category.publicLinkAria')}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-hidden dark:border-white/10 dark:bg-white/10 dark:text-slate-200"
                          readOnly
                          type="text"
                          value={`${window.location.origin}/calendar/public/${publicToken}`}
                        />
                        <button
                          className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                          onClick={() => void handleCopyPublicLink()}
                          type="button"
                        >
                          {publicLinkCopied ? t('calendar.common.copied') : t('calendar.common.copy')}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {t('calendar.category.publicLinkPendingPrefix')}{' '}
                        <strong>
                          {isEditing ? t('calendar.common.saveChanges') : t('calendar.category.createButton')}
                        </strong>{' '}
                        {t('calendar.category.publicLinkPendingSuffix')}
                      </p>
                    )}
                  </div>
                )}
              </div>


              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-white/10 dark:bg-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                      {t('calendar.category.shareTitle')}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('calendar.category.shareSubtitle')}
                    </p>
                  </div>
                </div>

                {!canEditCategory && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
                    {t('calendar.category.sharedReadOnlyNotice', {
                      role:
                        myRole === 'editor'
                          ? t('calendar.category.roleEditor')
                          : t('calendar.category.roleViewer'),
                    })}
                  </p>
                )}


                <div className="flex flex-wrap items-center gap-2">
                  <input
                    aria-describedby={guestEmailError ? 'category-guest-error' : undefined}
                    aria-invalid={Boolean(guestEmailError)}
                    aria-label={t('calendar.category.guestInputAria')}
                    className={`flex-1 min-w-[200px] rounded-lg border bg-white px-3 py-1.5 text-xs text-slate-900 outline-hidden transition-all disabled:opacity-60 disabled:cursor-default dark:bg-white/10 dark:text-white ${guestEmailError
                      ? 'border-rose-500 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                      }`}
                    disabled={!canEditCategory || isResolvingGuest}
                    onChange={(e) => handleGuestInputChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void handleAddGuest()
                      }
                    }}
                    placeholder={t('calendar.category.guestInputPlaceholder')}
                    type="text"
                    value={newGuestEmail}
                  />

                  <ThemeSelect
                    align="right"
                    ariaLabel={t('calendar.category.guestRoleAria')}
                    className="rounded-lg font-semibold"
                    disabled={!canEditCategory || isResolvingGuest}
                    onChange={(value) => setNewGuestRole(value as 'viewer' | 'editor' | 'admin')}
                    options={[
                      { value: 'viewer', label: t('calendar.category.roleViewer') },
                      { value: 'editor', label: t('calendar.category.roleEditor') },
                      { value: 'admin', label: t('calendar.category.roleAdmin') },
                    ]}
                    size="compact"
                    value={newGuestRole}
                  />

                  <button
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-default"
                    disabled={!canEditCategory || isResolvingGuest}
                    onClick={() => void handleAddGuest()}
                    type="button"
                  >
                    {isResolvingGuest ? t('calendar.category.checkingGuest') : t('calendar.category.addGuest')}
                  </button>
                </div>
                {guestEmailError && (
                  <p className="text-xs font-semibold text-rose-500" id="category-guest-error">
                    {guestEmailError}
                  </p>
                )}


                {sharedWith.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-white/5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {t('calendar.category.invitedGuests', { count: sharedWith.length })}
                    </span>
                    <div className="space-y-1.5">
                      {sharedWith.map((guest) => (
                        <div
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-white/10 dark:bg-white/5"
                          key={guest.email}
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate mr-2">
                            {guest.email}
                          </span>

                          <div className="flex items-center gap-2 shrink-0">
                            <ThemeSelect
                              align="right"
                              ariaLabel={t('calendar.category.changeGuestRoleAria', { email: guest.email })}
                              className="rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                              disabled={!canEditCategory}
                              onChange={(value) =>
                                handleUpdateGuestRole(guest.email, value as 'viewer' | 'editor' | 'admin')
                              }
                              options={[
                                { value: 'viewer', label: t('calendar.category.roleViewer') },
                                { value: 'editor', label: t('calendar.category.roleEditorShort') },
                                { value: 'admin', label: t('calendar.category.roleAdminShort') },
                              ]}
                              size="compact"
                              value={guest.role}
                            />

                            {canEditCategory && (
                              <button
                                aria-label={t('calendar.category.removeGuestAria', { email: guest.email })}
                                className="grid size-6 place-items-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                onClick={() => setMemberToRemove(guest.email)}
                                type="button"
                              >
                                <Icon className="size-3.5" name="close" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>


              {isEditing && initialCategory?.isShared && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/70 bg-rose-50/40 p-3.5 dark:border-rose-900/30 dark:bg-rose-950/20">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-white">
                      {initialCategory.isSubscribed
                        ? t('calendar.category.unsubscribeTitle')
                        : t('calendar.category.leaveTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('calendar.category.leaveDesc')}
                    </p>
                  </div>
                  <button
                    className="shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-white/5 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    disabled={isSubmitting}
                    onClick={() => setShowLeaveConfirm(true)}
                    type="button"
                  >
                    {initialCategory.isSubscribed
                      ? t('calendar.category.unsubscribeButton')
                      : t('calendar.category.leaveButton')}
                  </button>
                </div>
              )}

              {isEditing && canEditCategory && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 dark:border-white/10 dark:bg-white/2">
                  <div className="flex items-center gap-2">
                    <button
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${archived
                        ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                        }`}
                      onClick={() => setArchived(!archived)}
                      type="button"
                    >
                      {archived ? t('calendar.category.unarchiveButton') : t('calendar.category.archiveButton')}
                    </button>
                  </div>

                  {canDeleteCategory && (
                    <button
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-white/5 dark:hover:bg-rose-950/30"
                      onClick={handleDeleteCalendar}
                      type="button"
                    >
                      {t('calendar.category.deleteButton')}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>


          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-6 py-3.5 dark:border-white/10 dark:bg-white/5">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={onClose}
              type="button"
            >
              {canEditCategory ? t('calendar.common.cancel') : t('calendar.common.close')}
            </button>
            {canEditCategory && (
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting
                  ? t('calendar.common.saving')
                  : isEditing
                    ? t('calendar.common.saveChanges')
                    : t('calendar.category.createButton')}
              </button>
            )}
          </div>
        </form>

        <CalendarConfirmDialog
          cancelLabel={t('calendar.common.cancel')}
          confirmLabel={isSubmitting ? t('calendar.category.deleting') : t('calendar.category.deletePermanent')}
          description={t('calendar.category.deleteConfirmDesc')}
          iconName="trash"
          isOpen={Boolean(showDeleteConfirm && initialCategory)}
          isSubmitting={isSubmitting}
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={handleConfirmDeleteCalendar}
          title={t('calendar.category.deleteConfirmTitle', { name: initialCategory?.name ?? '' })}
          zIndexClass="z-80"
        />

        <CalendarConfirmDialog
          cancelLabel={t('calendar.common.cancel')}
          confirmLabel={t('calendar.category.removeMemberButton')}
          description={
            <>
              {t('calendar.category.removeMemberPrefix')}{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">{memberToRemove}</span>{' '}
              {t('calendar.category.removeMemberSuffix')}
            </>
          }
          iconName="trash"
          isOpen={Boolean(memberToRemove)}
          onCancel={() => setMemberToRemove(null)}
          onConfirm={handleConfirmRemoveMember}
          title={t('calendar.category.removeMemberTitle')}
          zIndexClass="z-80"
        />

        <CalendarConfirmDialog
          cancelLabel={t('calendar.common.cancel')}
          confirmLabel={isSubmitting ? t('calendar.common.processing') : t('calendar.category.leaveButton')}
          description={t('calendar.category.leaveConfirmDesc')}
          iconName="close"
          isOpen={Boolean(showLeaveConfirm && initialCategory)}
          isSubmitting={isSubmitting}
          onCancel={() => setShowLeaveConfirm(false)}
          onConfirm={() => void handleConfirmLeaveCategory()}
          title={t('calendar.category.leaveConfirmTitle', { name: initialCategory?.name ?? '' })}
          zIndexClass="z-80"
        />
      </div>
    </div>
  )
}
