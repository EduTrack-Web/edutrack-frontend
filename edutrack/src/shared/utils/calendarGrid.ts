export interface CalendarPickerDay {
  date: string
  dayNumber: number
  inCurrentMonth: boolean
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

export const toLocalIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`

export const buildCalendarMonthGrid = (year: number, month: number): CalendarPickerDay[] => {
  const firstOfMonth = new Date(year, month - 1, 1)
  const firstDow = firstOfMonth.getDay()
  const leading = firstDow === 0 ? 6 : firstDow - 1
  const daysInMonth = new Date(year, month, 0).getDate()
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7
  const cells: CalendarPickerDay[] = []

  for (let idx = 0; idx < totalCells; idx += 1) {
    const cellDate = new Date(year, month - 1, 1 - leading + idx)
    cells.push({
      date: toLocalIsoDate(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month - 1 && cellDate.getFullYear() === year,
    })
  }
  return cells
}

const TYPING_TIME = /^(\d{1,2}):(\d{2})$|^(\d{2})(\d{2})$/
const FINISHED_TIME = /^(\d{1,2})(?:[:h](\d{1,2})?)?$|^(\d{1,2})(\d{2})$/

export const parseTimeInput = (raw: string, isFinished = false): string | null => {
  const match = (isFinished ? FINISHED_TIME : TYPING_TIME).exec(raw.trim())
  if (!match) return null
  const hour = Number(match[1] ?? match[3])
  const minute = Number(match[2] ?? match[4] ?? 0)
  return hour < 24 && minute < 60 ? `${pad2(hour)}:${pad2(minute)}` : null
}
