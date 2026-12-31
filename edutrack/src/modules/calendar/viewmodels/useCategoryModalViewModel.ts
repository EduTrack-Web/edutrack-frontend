import { useEffect, useState } from 'react'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { validateEmailWhileTyping } from '@/shared/models/emailValidation'
import type {
  CalendarCategory,
  CalendarSettings,
  CategoryMember,
  CreateCategoryInput,
  ReminderFormItem,
  ReminderItem,
  ReminderMethod,
  ReminderUnit,
} from '../models/calendar.types'
import { DEFAULT_CALENDAR_COLOR, EXTENDED_CALENDAR_COLORS } from '../models/calendarConstants'
import { minutesToReminderFormItem, reminderFormToMinutes } from '../models/calendarHelpers'
import {
  validateCategoryForm,
  validateGuestInput,
  validateGuestInputWhileTyping,
} from '../models/calendarValidation'
import { calendarApi } from '../services/calendarApi'

const DEFAULT_SETTINGS: CalendarSettings = {
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh',
  weekStartsOn: 0,
  workingHoursStart: '08:00',
  workingHoursEnd: '17:00',
  defaultDurationMinutes: 60,
  reminders: [{ method: 'in-app', minutesBefore: 15 }],
  privacy: 'private',
  archived: false,
  sharedWith: [],
}

interface UseCategoryModalViewModelParams {
  isOpen: boolean
  initialCategory?: CalendarCategory | null
  onClose: () => void
  onSaved: () => void | Promise<void>
}

export function useCategoryModalViewModel({
  isOpen,
  initialCategory,
  onClose,
  onSaved,
}: UseCategoryModalViewModelParams) {
  const { language, t } = useTranslation()
  const { user } = useAuth()

  const [name, setName] = useState('')
  const [color, setColor] = useState(EXTENDED_CALENDAR_COLORS[0] ?? DEFAULT_CALENDAR_COLOR)
  const [description, setDescription] = useState('')

  const [timeZone, setTimeZone] = useState(DEFAULT_SETTINGS.timeZone)
  const [defaultDurationMinutes, setDefaultDurationMinutes] = useState(
    DEFAULT_SETTINGS.defaultDurationMinutes,
  )

  const [reminderRows, setReminderRows] = useState<ReminderFormItem[]>([])

  const [privacy, setPrivacy] = useState<'private' | 'public'>('private')
  const [publicToken, setPublicToken] = useState<string | null>(null)
  const [isRegeneratingPublicToken, setIsRegeneratingPublicToken] = useState(false)
  const [publicLinkCopied, setPublicLinkCopied] = useState(false)
  const [archived, setArchived] = useState(false)
  const [sharedWith, setSharedWith] = useState<CategoryMember[]>([])
  const [newGuestEmail, setNewGuestEmail] = useState('')
  const [newGuestRole, setNewGuestRole] = useState<'viewer' | 'editor' | 'admin'>('viewer')
  const [guestEmailError, setGuestEmailError] = useState<string | null>(null)
  const [isResolvingGuest, setIsResolvingGuest] = useState(false)

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active || !isOpen) return

      setErrors({})
      setGeneralError(null)
      setShowDeleteConfirm(false)
      setShowLeaveConfirm(false)
      setMemberToRemove(null)
      setNewGuestEmail('')
      setGuestEmailError(null)

      if (initialCategory) {
        setName(initialCategory.name)
        setColor(initialCategory.color || EXTENDED_CALENDAR_COLORS[0] || DEFAULT_CALENDAR_COLOR)
        setDescription(initialCategory.description ?? '')

        const s = initialCategory.settings ?? DEFAULT_SETTINGS
        setTimeZone(s.timeZone || DEFAULT_SETTINGS.timeZone)
        setDefaultDurationMinutes(
          s.defaultDurationMinutes || DEFAULT_SETTINGS.defaultDurationMinutes,
        )
        setPrivacy(s.privacy || 'private')
        setPublicToken(initialCategory.publicToken ?? null)
        setPublicLinkCopied(false)
        setArchived(Boolean(s.archived))
        setSharedWith(initialCategory.sharedWith ?? s.sharedWith ?? [])

        if (Array.isArray(s.reminders) && s.reminders.length > 0) {
          setReminderRows(
            s.reminders.map((r, i) =>
              minutesToReminderFormItem(r.minutesBefore, r.method, `rem-${i}-${Date.now()}`),
            ),
          )
        } else {
          setReminderRows([{ id: 'rem-default', method: 'in-app', quantity: 15, unit: 'minutes' }])
        }
      } else {
        setName('')
        setColor(EXTENDED_CALENDAR_COLORS[0] || DEFAULT_CALENDAR_COLOR)
        setDescription('')
        setTimeZone(DEFAULT_SETTINGS.timeZone)
        setDefaultDurationMinutes(DEFAULT_SETTINGS.defaultDurationMinutes)
        setPrivacy('private')
        setPublicToken(null)
        setPublicLinkCopied(false)
        setArchived(false)
        setSharedWith([])
        setReminderRows([{ id: 'rem-default', method: 'in-app', quantity: 15, unit: 'minutes' }])
      }
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isOpen, initialCategory])

  const isEditing = Boolean(initialCategory)
  const myRole = initialCategory?.myRole ?? (initialCategory?.isShared ? 'viewer' : 'owner')
  const canEditCategory = !initialCategory || myRole === 'owner' || myRole === 'admin'
  const canDeleteCategory = Boolean(initialCategory && myRole === 'owner')

  const clearError = (field: string) => {
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleNameChange = (value: string) => {
    setName(value)
    clearError('name')
  }

  const handleAddReminder = () => {
    if (reminderRows.length >= 10) return
    const newRow: ReminderFormItem = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      method: 'in-app',
      quantity: 15,
      unit: 'minutes',
    }
    setReminderRows((prev) => [...prev, newRow])
  }

  const handleRemoveReminder = (id: string) => {
    setReminderRows((prev) => prev.filter((r) => r.id !== id))
    clearError('settings')
  }

  const handleUpdateReminder = (
    id: string,
    field: 'method' | 'quantity' | 'unit',
    val: ReminderMethod | number | ReminderUnit,
  ) => {
    setReminderRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)),
    )
    clearError('settings')
  }

  const resolveSharedMember = async (rawInput: string): Promise<CategoryMember | null> => {
    const liveEmailError = validateEmailWhileTyping(
      rawInput,
      t('calendar.category.errEmailFormat'),
      t('calendar.category.errEmailOrUsername'),
    )
    if (liveEmailError) {
      setGuestEmailError(liveEmailError)
      return null
    }

    const error = validateGuestInput(
      rawInput,
      sharedWith.map((g) => ({ email: g.email })),
      user?.email,
      undefined,
      true,
      language,
    )
    if (error) {
      setGuestEmailError(error)
      return null
    }

    try {
      setIsResolvingGuest(true)
      const res = await calendarApi.resolveGuest(rawInput.trim())
      const resolvedEmail = res.data?.email?.trim().toLowerCase()
      if (!resolvedEmail) {
        setGuestEmailError(t('calendar.category.errUserNotFound'))
        return null
      }
      if (sharedWith.some((g) => g.email.trim().toLowerCase() === resolvedEmail)) {
        setGuestEmailError(t('calendar.category.errAlreadyShared'))
        return null
      }
      return { email: resolvedEmail, role: newGuestRole }
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setGuestEmailError(maybeErr.message || t('calendar.category.errUserNotFound'))
      return null
    } finally {
      setIsResolvingGuest(false)
    }
  }

  const handleGuestInputChange = (nextValue: string) => {
    setNewGuestEmail(nextValue)
    setGuestEmailError(
      validateGuestInputWhileTyping(
        nextValue,
        sharedWith.map((g) => ({ email: g.email })),
        user?.email,
        undefined,
        language,
      ),
    )
  }

  const handleAddGuest = async () => {
    if (!canEditCategory || isResolvingGuest) return
    const resolved = await resolveSharedMember(newGuestEmail)
    if (!resolved) return
    setSharedWith((prev) => [...prev, resolved])
    setNewGuestEmail('')
    setGuestEmailError(null)
  }

  const handleConfirmRemoveMember = () => {
    if (memberToRemove) {
      setSharedWith((prev) => prev.filter((g) => g.email !== memberToRemove))
      setMemberToRemove(null)
    }
  }

  const handleUpdateGuestRole = (email: string, role: 'viewer' | 'editor' | 'admin') => {
    setSharedWith((prev) => prev.map((g) => (g.email === email ? { ...g, role } : g)))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canEditCategory) return
    setGeneralError(null)

    let finalSharedWith = [...sharedWith]
    if (newGuestEmail.trim()) {
      const resolved = await resolveSharedMember(newGuestEmail)
      if (!resolved) return
      finalSharedWith = [...finalSharedWith, resolved]
      setSharedWith(finalSharedWith)
      setNewGuestEmail('')
      setGuestEmailError(null)
    }

    const convertedReminders: ReminderItem[] = reminderRows.map((r) => ({
      method: r.method,
      minutesBefore: reminderFormToMinutes(r.quantity, r.unit),
    }))

    const settingsPayload: CalendarSettings = {
      timeZone,
      weekStartsOn: 0,
      workingHoursStart: '08:00',
      workingHoursEnd: '17:00',
      defaultDurationMinutes: Math.max(5, Math.min(1440, Number(defaultDurationMinutes) || 60)),
      reminders: convertedReminders,
      privacy,
      archived,
      sharedWith: finalSharedWith,
    }

    const payload: CreateCategoryInput = {
      name,
      color,
      description,
      settings: settingsPayload,
      sharedWith: finalSharedWith,
    }

    const valErrors = validateCategoryForm(payload, language)
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors)
      return
    }

    try {
      setIsSubmitting(true)
      if (initialCategory) {
        await calendarApi.updateCategory(initialCategory.id, payload)
      } else {
        await calendarApi.createCategory(payload)
      }
      onSaved()
      onClose()
    } catch (err: unknown) {
      const maybeErr = err as { fieldErrors?: Record<string, string>; message?: string }
      if (maybeErr.fieldErrors) {
        setErrors(maybeErr.fieldErrors)
      } else {
        setGeneralError(maybeErr.message || t('calendar.category.errSave'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDeleteCalendar = async () => {
    if (!initialCategory) return
    try {
      setIsSubmitting(true)
      await calendarApi.deleteCategory(initialCategory.id)
      await onSaved()
      setShowDeleteConfirm(false)
      onClose()
    } catch {
      setGeneralError(t('calendar.category.errDelete'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmLeaveCategory = async () => {
    if (!initialCategory) return
    try {
      setIsSubmitting(true)
      if (initialCategory.isSubscribed) {
        await calendarApi.unsubscribePublicCalendar(initialCategory.id)
      } else {
        await calendarApi.leaveCategory(initialCategory.id)
      }
      await onSaved()
      setShowLeaveConfirm(false)
      onClose()
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setGeneralError(maybeErr.message || t('calendar.category.errLeave'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyPublicLink = async () => {
    if (!publicToken) return
    const url = `${window.location.origin}/calendar/public/${publicToken}`
    try {
      await navigator.clipboard.writeText(url)
      setPublicLinkCopied(true)
      window.setTimeout(() => setPublicLinkCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleRegeneratePublicToken = async () => {
    if (!initialCategory) return
    try {
      setIsRegeneratingPublicToken(true)
      const res = await calendarApi.regeneratePublicToken(initialCategory.id)
      if (res.data?.publicToken) {
        setPublicToken(res.data.publicToken)
        onSaved()
      }
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setGeneralError(maybeErr.message || t('calendar.category.errPublicLink'))
    } finally {
      setIsRegeneratingPublicToken(false)
    }
  }

  return {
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
  }
}
