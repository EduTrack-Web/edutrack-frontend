import { useState } from 'react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { CalendarCategory } from '../models/calendar.types'
import { calendarApi } from '../services/calendarApi'

function parseIcsSummary(icsContent: string): { eventCount: number; recurringCount: number } {
  const blocks = icsContent.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/gi) ?? []
  const recurringCount = blocks.filter((block) => /^RRULE:/im.test(block)).length
  return {
    eventCount: blocks.length,
    recurringCount,
  }
}

interface UseCalendarIcsModalViewModelParams {
  category: CalendarCategory | null
  onClose: () => void
  onImported: () => void
}

export function useCalendarIcsModalViewModel({
  category,
  onClose,
  onImported,
}: UseCalendarIcsModalViewModelParams) {
  const { t } = useTranslation()
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [pendingFile, setPendingFile] = useState<{
    name: string
    content: string
    eventCount: number
    recurringCount: number
  } | null>(null)
  const [statusMessage, setStatusMessage] = useState<{
    text: string
    type: 'success' | 'error'
  } | null>(null)

  const myRole = category?.myRole ?? (category?.isShared ? 'viewer' : 'owner')
  const canImportIcs = myRole === 'owner' || myRole === 'admin' || myRole === 'editor'

  const handleExport = async () => {
    if (!category) return
    try {
      setIsExporting(true)
      setStatusMessage(null)
      await calendarApi.exportCategoryIcs(category.id)
      setStatusMessage({ text: t('calendar.ics.exportSuccess'), type: 'success' })
    } catch {
      setStatusMessage({ text: t('calendar.ics.exportError'), type: 'error' })
    } finally {
      setIsExporting(false)
    }
  }

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target
    const file = inputEl.files?.[0]
    if (!file) return
    try {
      setStatusMessage(null)
      if (file.size > 1_048_576) {
        setPendingFile(null)
        setStatusMessage({ text: t('calendar.ics.tooLargeError'), type: 'error' })
        return
      }
      const text = await file.text()
      const { eventCount, recurringCount } = parseIcsSummary(text)
      if (eventCount === 0) {
        setPendingFile(null)
        setStatusMessage({
          text: t('calendar.ics.noEventsError'),
          type: 'error',
        })
        return
      }
      setPendingFile({
        name: file.name,
        content: text,
        eventCount,
        recurringCount,
      })
    } catch {
      setPendingFile(null)
      setStatusMessage({ text: t('calendar.ics.readError'), type: 'error' })
    } finally {
      inputEl.value = ''
    }
  }

  const handleConfirmImport = async () => {
    if (!category || !pendingFile) return
    const recurringCount = pendingFile.recurringCount
    try {
      setIsImporting(true)
      setStatusMessage(null)
      const res = await calendarApi.importCategoryIcs(category.id, pendingFile.content)
      const count = res.data?.importedCount ?? 0
      setPendingFile(null)
      setStatusMessage({
        text:
          recurringCount > 0
            ? t('calendar.ics.importSuccessRecurring', {
                count,
                recurring: recurringCount,
                name: category.name,
              })
            : t('calendar.ics.importSuccess', { count, name: category.name }),
        type: 'success',
      })
      onImported()
    } catch {
      setStatusMessage({
        text: t('calendar.ics.importError'),
        type: 'error',
      })
    } finally {
      setIsImporting(false)
    }
  }

  const clearPendingFile = () => {
    setPendingFile(null)
    setStatusMessage(null)
  }

  const handleCancel = () => {
    setPendingFile(null)
    setStatusMessage(null)
    onClose()
  }

  return {
    canImportIcs,
    isExporting,
    isImporting,
    pendingFile,
    statusMessage,
    handleExport,
    handleSelectFile,
    handleConfirmImport,
    clearPendingFile,
    handleCancel,
  }
}
