import { useEffect, useRef, useState } from 'react'
import type { CalendarEvent } from '../models/calendar.types'
import { isRecurringCalendarEvent } from '../models/calendarHelpers'
import type { RecurrenceScopeMode } from '../views/components/RecurrenceScopeModal'

export interface PendingRecurringMoveAction {
  event: CalendarEvent
  newStartDate: string
  newEndDate: string
  isAllDay?: boolean
  isSameDay: boolean
  isResize: boolean
  targetDate: string
}

export interface DragPreviewState {
  columnKey: string
  startMin: number
  endMin: number
  label: string
}

export interface ResizingEventState {
  event: CalendarEvent
  segmentId: string
  initialY: number
  initialHeight: number
  currentHeight: number
  previewEndDate: string
}

interface UseCalendarDragAndResizeParams {
  hourHeight: number
  formatMinutesToHHMM: (minutes: number) => string
  onMoveEvent: (
    eventId: string,
    newStartDate: string,
    newEndDate: string,
    isAllDay?: boolean,
    mode?: RecurrenceScopeMode,
    targetDate?: string,
  ) => Promise<void>
}

export function useCalendarDragAndResize({
  hourHeight,
  formatMinutesToHHMM,
  onMoveEvent,
}: UseCalendarDragAndResizeParams) {
  const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null)
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null)
  const [dragPreview, setDragPreview] = useState<DragPreviewState | null>(null)
  const [pendingRecurringAction, setPendingRecurringAction] =
    useState<PendingRecurringMoveAction | null>(null)
  const [resizingEvent, setResizingEvent] = useState<ResizingEventState | null>(null)

  const dragGrabOffsetYRef = useRef(0)
  const isSuppressClickRef = useRef(false)

  useEffect(() => {
    if (!resizingEvent) return

    const handlePointerMove = (e: PointerEvent) => {
      isSuppressClickRef.current = true
      const deltaY = e.clientY - resizingEvent.initialY
      const snappedDelta = Math.round(deltaY / 12) * 12
      const newHeight = Math.max(12, resizingEvent.initialHeight + snappedDelta)
      const addedMinutes = Math.round(snappedDelta / 12) * 15
      const origStart = new Date(resizingEvent.event.startDate)
      const origEnd = new Date(resizingEvent.event.endDate)
      const origDurationMs = Math.max(15 * 60000, origEnd.getTime() - origStart.getTime())
      const newDurationMs = Math.max(15 * 60000, origDurationMs + addedMinutes * 60000)
      const previewEnd = new Date(origStart.getTime() + newDurationMs).toISOString()
      setResizingEvent((prev) =>
        prev ? { ...prev, currentHeight: newHeight, previewEndDate: previewEnd } : null,
      )
    }

    const handlePointerUp = async (e: PointerEvent) => {
      isSuppressClickRef.current = true
      window.setTimeout(() => {
        isSuppressClickRef.current = false
      }, 350)

      const deltaY = e.clientY - resizingEvent.initialY
      const snappedDelta = Math.round(deltaY / 12) * 12
      const addedMinutes = Math.round(snappedDelta / 12) * 15

      const event = resizingEvent.event
      setResizingEvent(null)

      if (addedMinutes === 0) return

      const origStart = new Date(event.startDate)
      const origEnd = new Date(event.endDate)
      const origDurationMs = Math.max(15 * 60000, origEnd.getTime() - origStart.getTime())
      const newDurationMs = Math.max(15 * 60000, origDurationMs + addedMinutes * 60000)
      const newEnd = new Date(origStart.getTime() + newDurationMs)

      if (isRecurringCalendarEvent(event)) {
        setPendingRecurringAction({
          event,
          newStartDate: event.startDate,
          newEndDate: newEnd.toISOString(),
          isAllDay: false,
          isSameDay: true,
          isResize: true,
          targetDate: event.startDate,
        })
      } else {
        await onMoveEvent(event.id, event.startDate, newEnd.toISOString(), false)
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [resizingEvent, onMoveEvent])

  const handleResizeStart = (
    e: React.PointerEvent,
    event: CalendarEvent,
    segmentId: string,
    segmentHeight?: number,
  ) => {
    if (event.isGoogleReadOnly) return
    e.stopPropagation()
    e.preventDefault()
    isSuppressClickRef.current = true
    const startD = new Date(event.startDate)
    const endD = new Date(event.endDate)
    const rawDuration = (endD.getTime() - startD.getTime()) / 60000
    const durationMin = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 30
    const initialH = segmentHeight ?? Math.max(20, (durationMin / 60) * hourHeight)

    setResizingEvent({
      event,
      segmentId,
      initialY: e.clientY,
      initialHeight: initialH,
      currentHeight: initialH,
      previewEndDate: event.endDate,
    })
  }

  const handleConfirmRecurringMove = async (mode: RecurrenceScopeMode) => {
    if (!pendingRecurringAction) return
    const action = pendingRecurringAction
    setPendingRecurringAction(null)
    await onMoveEvent(
      action.event.id,
      action.newStartDate,
      action.newEndDate,
      action.isAllDay,
      mode,
      action.targetDate,
    )
  }

  const handleDragStart = (e: React.DragEvent, event: CalendarEvent) => {
    if (event.isGoogleReadOnly) {
      e.preventDefault()
      return
    }
    e.stopPropagation()
    isSuppressClickRef.current = true
    const rect = e.currentTarget.getBoundingClientRect()
    dragGrabOffsetYRef.current = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
    setDraggedEvent(event)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', event.id)
  }

  const handleDragEnd = () => {
    setDraggedEvent(null)
    setDragOverTarget(null)
    setDragPreview(null)
    dragGrabOffsetYRef.current = 0
    window.setTimeout(() => {
      isSuppressClickRef.current = false
    }, 350)
  }

  const getSnappedMinutesFromColumn = (columnEl: HTMLElement, clientY: number): number => {
    const rect = columnEl.getBoundingClientRect()
    const rawTopPx = Math.max(
      0,
      Math.min(24 * hourHeight - 12, clientY - rect.top - dragGrabOffsetYRef.current),
    )
    const quarterIndex = Math.round(rawTopPx / (hourHeight / 4))
    return Math.max(0, Math.min(24 * 60 - 15, quarterIndex * 15))
  }

  const handleTimedColumnDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    columnKey: string,
  ) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'

    if (!draggedEvent) return
    const startMin = getSnappedMinutesFromColumn(e.currentTarget, e.clientY)
    const rawDurationMin = Math.round(
      (new Date(draggedEvent.endDate).getTime() - new Date(draggedEvent.startDate).getTime()) /
        60000,
    )
    const durationMin = draggedEvent.isAllDay
      ? 60
      : Math.max(15, Number.isFinite(rawDurationMin) ? rawDurationMin : 30)
    const endMin = startMin + durationMin
    const label = `${formatMinutesToHHMM(startMin)} – ${formatMinutesToHHMM(endMin)}`

    setDragPreview((prev) => {
      if (
        prev &&
        prev.columnKey === columnKey &&
        prev.startMin === startMin &&
        prev.endMin === endMin &&
        prev.label === label
      ) {
        return prev
      }
      return { columnKey, startMin, endMin, label }
    })
  }

  const suppressClickBriefly = () => {
    isSuppressClickRef.current = true
    window.setTimeout(() => {
      isSuppressClickRef.current = false
    }, 350)
  }

  const handleDropOnMonthDay = async (e: React.DragEvent, targetDate: Date) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverTarget(null)
    setDragPreview(null)
    if (!draggedEvent) return

    suppressClickBriefly()

    const origStart = new Date(draggedEvent.startDate)
    const origEnd = new Date(draggedEvent.endDate)
    const durationMs = Math.max(0, origEnd.getTime() - origStart.getTime())

    const newStart = draggedEvent.isAllDay
      ? new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0)
      : new Date(
          targetDate.getFullYear(),
          targetDate.getMonth(),
          targetDate.getDate(),
          origStart.getHours(),
          origStart.getMinutes(),
          0,
        )
    const newEnd = new Date(newStart.getTime() + durationMs)

    const isSameDay =
      origStart.getFullYear() === newStart.getFullYear() &&
      origStart.getMonth() === newStart.getMonth() &&
      origStart.getDate() === newStart.getDate()

    if (newStart.getTime() === origStart.getTime() && newEnd.getTime() === origEnd.getTime()) {
      setDraggedEvent(null)
      return
    }

    if (isRecurringCalendarEvent(draggedEvent)) {
      setPendingRecurringAction({
        event: draggedEvent,
        newStartDate: newStart.toISOString(),
        newEndDate: newEnd.toISOString(),
        isAllDay: draggedEvent.isAllDay,
        isSameDay,
        isResize: false,
        targetDate: draggedEvent.startDate,
      })
      setDraggedEvent(null)
    } else {
      const targetId = draggedEvent.id
      setDraggedEvent(null)
      await onMoveEvent(targetId, newStart.toISOString(), newEnd.toISOString(), draggedEvent.isAllDay)
    }
  }

  const handleDropOnTimedColumn = async (
    e: React.DragEvent<HTMLDivElement>,
    targetDate: Date,
  ) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverTarget(null)
    setDragPreview(null)
    if (!draggedEvent) return

    suppressClickBriefly()

    const origStart = new Date(draggedEvent.startDate)
    const origEnd = new Date(draggedEvent.endDate)
    const durationMs = draggedEvent.isAllDay
      ? 60 * 60000
      : Math.max(0, origEnd.getTime() - origStart.getTime())

    const snappedStartMin = getSnappedMinutesFromColumn(e.currentTarget, e.clientY)
    const hour = Math.floor(snappedStartMin / 60)
    const targetMinute = snappedStartMin % 60
    dragGrabOffsetYRef.current = 0

    const newStart = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      hour,
      targetMinute,
      0,
    )
    const newEnd = new Date(newStart.getTime() + durationMs)

    const isSameDay =
      origStart.getFullYear() === newStart.getFullYear() &&
      origStart.getMonth() === newStart.getMonth() &&
      origStart.getDate() === newStart.getDate()

    if (newStart.getTime() === origStart.getTime() && newEnd.getTime() === origEnd.getTime()) {
      setDraggedEvent(null)
      return
    }

    if (isRecurringCalendarEvent(draggedEvent)) {
      setPendingRecurringAction({
        event: draggedEvent,
        newStartDate: newStart.toISOString(),
        newEndDate: newEnd.toISOString(),
        isAllDay: false,
        isSameDay,
        isResize: false,
        targetDate: draggedEvent.startDate,
      })
      setDraggedEvent(null)
    } else {
      const targetId = draggedEvent.id
      setDraggedEvent(null)
      await onMoveEvent(targetId, newStart.toISOString(), newEnd.toISOString(), false)
    }
  }

  const handleDropOnAllDaySlot = async (e: React.DragEvent, targetDate: Date) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverTarget(null)
    setDragPreview(null)
    if (!draggedEvent) return

    suppressClickBriefly()

    const origStart = new Date(draggedEvent.startDate)
    const origEnd = new Date(draggedEvent.endDate)
    const durationMs = Math.max(0, origEnd.getTime() - origStart.getTime())

    const newStart = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      0,
      0,
      0,
    )
    const newEnd = new Date(newStart.getTime() + durationMs)

    if (
      draggedEvent.isAllDay &&
      origStart.getFullYear() === newStart.getFullYear() &&
      origStart.getMonth() === newStart.getMonth() &&
      origStart.getDate() === newStart.getDate()
    ) {
      setDraggedEvent(null)
      return
    }

    const isSameDay =
      origStart.getFullYear() === newStart.getFullYear() &&
      origStart.getMonth() === newStart.getMonth() &&
      origStart.getDate() === newStart.getDate()

    if (newStart.getTime() === origStart.getTime() && newEnd.getTime() === origEnd.getTime()) {
      setDraggedEvent(null)
      return
    }

    if (isRecurringCalendarEvent(draggedEvent)) {
      setPendingRecurringAction({
        event: draggedEvent,
        newStartDate: newStart.toISOString(),
        newEndDate: newEnd.toISOString(),
        isAllDay: true,
        isSameDay,
        isResize: false,
        targetDate: draggedEvent.startDate,
      })
      setDraggedEvent(null)
    } else {
      const targetId = draggedEvent.id
      setDraggedEvent(null)
      await onMoveEvent(targetId, newStart.toISOString(), newEnd.toISOString(), true)
    }
  }

  return {
    draggedEvent,
    dragOverTarget,
    setDragOverTarget,
    dragPreview,
    setDragPreview,
    resizingEvent,
    pendingRecurringAction,
    setPendingRecurringAction,
    isSuppressClickRef,
    handleResizeStart,
    handleConfirmRecurringMove,
    handleDragStart,
    handleDragEnd,
    handleTimedColumnDragOver,
    handleDropOnMonthDay,
    handleDropOnTimedColumn,
    handleDropOnAllDaySlot,
  }
}
