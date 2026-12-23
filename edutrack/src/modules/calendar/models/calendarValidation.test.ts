import { describe, expect, it } from 'vitest'

import {
  getDefaultEventTitle,
  validateCategoryForm,
  validateChecklistStep,
  validateCustomRecurrence,
  validateEventForm,
  validateEventTitle,
  validateGuestInput,
  validateGuestInputWhileTyping,
} from './calendarValidation'

describe('calendarValidation', () => {
  it('validates event titles, localized default titles, and length boundary', () => {
    expect(getDefaultEventTitle('VI')).toBeTruthy()
    expect(getDefaultEventTitle('EN')).toBeTruthy()
    expect(validateEventTitle('   ', 'VI')).toBeTruthy()
    expect(validateEventTitle('a'.repeat(151), 'EN')).toBeTruthy()
    expect(validateEventTitle('a'.repeat(150), 'VI')).toBeUndefined()
  })

  it('validates checklist steps for empty values, max 50 items, max 150 chars, and duplicates', () => {
    expect(validateChecklistStep('  ', [], 'VI')).toBeTruthy()
    expect(validateChecklistStep('x'.repeat(151), [], 'VI')).toBeTruthy()
    expect(
      validateChecklistStep('Ôn chương 1', [{ id: '1', title: ' ôn chương 1 ', isCompleted: false }], 'VI'),
    ).toBeTruthy()

    const fiftyItems = Array.from({ length: 50 }, (_, i) => ({
      id: String(i),
      title: `Item ${i}`,
      isCompleted: false,
    }))
    expect(validateChecklistStep('Item 51', fiftyItems, 'VI')).toBeTruthy()
    expect(validateChecklistStep('Bước mới', [], 'EN')).toBeUndefined()
  })

  it('validates guest and share inputs against format, self/creator, and duplicates', () => {
    expect(validateGuestInput('   ', [], undefined, undefined, false, 'VI')).toBeTruthy()
    expect(validateGuestInput('invalid user!', [], undefined, undefined, true, 'VI')).toBeTruthy()
    expect(validateGuestInput('username_only', [], undefined, undefined, false, 'EN')).toBeTruthy()
    expect(validateGuestInput('username_123', [], 'me@edu.vn', 'owner@edu.vn', true, 'VI')).toBeUndefined()
    expect(validateGuestInput('ME@edu.vn', [], 'me@edu.vn', 'owner@edu.vn', true, 'VI')).toBeTruthy()
    expect(validateGuestInput('owner@edu.vn', [], 'me@edu.vn', 'owner@edu.vn', true, 'VI')).toBeTruthy()
    expect(
      validateGuestInput('dup@edu.vn', [{ email: 'DUP@edu.vn' }], 'me@edu.vn', undefined, true, 'VI'),
    ).toBeTruthy()

    expect(validateGuestInputWhileTyping('', [], 'me@edu.vn')).toBeNull()
    expect(validateGuestInputWhileTyping('me@edu.vn', [], 'me@edu.vn')).toBeTruthy()
  })

  it('validates custom recurrence rules across interval, weekdays, count, and until boundaries', () => {
    expect(
      validateCustomRecurrence({
        interval: 0,
        unit: 'day',
        daysOfWeek: [],
        endCondition: 'never',
        untilDate: '',
        count: 1,
        startDate: '2026-12-20T09:00:00.000Z',
      }),
    ).toBeTruthy()
    expect(
      validateCustomRecurrence({
        interval: 1,
        unit: 'week',
        daysOfWeek: [],
        endCondition: 'never',
        untilDate: '',
        count: 1,
        startDate: '2026-12-20T09:00:00.000Z',
      }),
    ).toBeTruthy()
    expect(
      validateCustomRecurrence({
        interval: 1,
        unit: 'day',
        daysOfWeek: [],
        endCondition: 'until',
        untilDate: '2026-12-19T09:00:00.000Z',
        count: 1,
        startDate: '2026-12-20T09:00:00.000Z',
      }),
    ).toBeTruthy()
    expect(
      validateCustomRecurrence({
        interval: 2,
        unit: 'week',
        daysOfWeek: [1, 3],
        endCondition: 'count',
        untilDate: '',
        count: 10,
        startDate: '2026-12-20T09:00:00.000Z',
      }),
    ).toBeUndefined()
  })

  it('collects all event and category validation errors simultaneously', () => {
    const eventErrors = validateEventForm({
      title: '',
      startDate: '2026-12-22T10:00:00.000Z',
      endDate: '2026-12-22T09:00:00.000Z',
      deadline: '2026-12-22T11:00:00.000Z',
      recurrence: { frequency: 'custom', interval: 1, daysOfWeek: [] },
      reminders: [
        { method: 'in-app', minutesBefore: 10 },
        { method: 'in-app', minutesBefore: 10 },
      ],
      onlineMeetingUrl: 'ftp://invalid.example.com',
      color: 'blue',
    })
    expect(Object.keys(eventErrors)).toEqual(
      expect.arrayContaining([
        'title',
        'endDate',
        'deadline',
        'recurrence',
        'reminders',
        'onlineMeetingUrl',
        'color',
      ]),
    )

    expect(
      validateEventForm({
        title: 'Họp nhóm',
        startDate: '2026-12-22T09:00:00.000Z',
        endDate: '2026-12-22T10:00:00.000Z',
        onlineMeetingUrl: 'https://meet.example.com/room',
        color: '#2563EB',
      }),
    ).toEqual({})

    const catErrors = validateCategoryForm({
      name: ' ',
      color: '12345',
      description: 'x'.repeat(501),
      settings: {
        timeZone: 'Asia/Ho_Chi_Minh',
        workingHoursStart: '18:00',
        workingHoursEnd: '08:00',
        defaultDurationMinutes: 30,
        reminders: [],
        archived: false,
      },
    })
    expect(Object.keys(catErrors)).toEqual(
      expect.arrayContaining(['name', 'color', 'description', 'settings']),
    )
  })
})
