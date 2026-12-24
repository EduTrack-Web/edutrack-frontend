import { describe, expect, it } from 'vitest'

import {
  validateChangePasswordForm,
  validateProfileForm,
  validateUsernameFormat,
} from '@/modules/account/models/accountValidation'

describe('accountValidation helpers', () => {
  it('accepts valid usernames at boundaries and detects spaces, accents, length, and invalid chars', () => {
    expect(validateUsernameFormat('a_1')).toBeNull()
    expect(validateUsernameFormat('a'.repeat(30))).toBeNull()
    expect(validateUsernameFormat('   ')).toBeTruthy()
    expect(validateUsernameFormat('an nguyễn')).toContain('khoảng trắng')
    expect(validateUsernameFormat('an nguyen', 'EN')).toContain('spaces')
    expect(validateUsernameFormat('nguyễn')).toContain('dấu')
    expect(validateUsernameFormat('ab')).toContain('3 đến 30')
    expect(validateUsernameFormat('a'.repeat(31))).toContain('3 đến 30')
    expect(validateUsernameFormat('alice.2026', 'EN')).toBeTruthy()
  })

  it('validates all profile fields simultaneously including VN phone, lengths, and valid DOB', () => {
    expect(
      validateProfileForm({
        fullName: 'Nguyễn Minh',
        username: 'minh_2026',
        phone: '0912345678',
        dateOfBirth: '2003-05-15',
        organization: 'Đại học Huế',
        fieldOfStudy: 'CNTT',
      }),
    ).toEqual({})

    const invalid = validateProfileForm({
      fullName: ' ',
      username: 'x',
      phone: '0123456789',
      dateOfBirth: '2026-02-30',
      organization: 'o'.repeat(101),
      fieldOfStudy: 'f'.repeat(101),
    })
    expect(Object.keys(invalid).sort()).toEqual([
      'dateOfBirth',
      'fieldOfStudy',
      'fullName',
      'organization',
      'phone',
      'username',
    ])
  })

  it('rejects out-of-range, malformed, or future dates of birth in profile form', () => {
    expect(
      validateProfileForm({
        fullName: 'Nguyễn Minh',
        username: 'minh_2026',
        dateOfBirth: '15/05/2003',
      }).dateOfBirth,
    ).toBeTruthy()

    expect(
      validateProfileForm({
        fullName: 'Nguyễn Minh',
        username: 'minh_2026',
        dateOfBirth: '1899-12-31',
      }).dateOfBirth,
    ).toBeTruthy()

    expect(
      validateProfileForm(
        {
          fullName: 'Nguyễn Minh',
          username: 'minh_2026',
          dateOfBirth: '2999-01-01',
        },
        'EN',
      ).dateOfBirth,
    ).toBeTruthy()
  })

  it('validates change-password for password accounts and Google-only accounts without current password', () => {
    expect(
      validateChangePasswordForm({
        currentPassword: 'OldPass@1',
        newPassword: 'NewPass@2',
        confirmPassword: 'NewPass@2',
      }),
    ).toEqual({})

    const passwordAccountErrors = validateChangePasswordForm({
      currentPassword: '',
      newPassword: 'weak',
      confirmPassword: 'other',
    })
    expect(passwordAccountErrors.currentPassword).toBeTruthy()
    expect(passwordAccountErrors.newPassword).toBeTruthy()
    expect(passwordAccountErrors.confirmPassword).toBeTruthy()

    const reused = validateChangePasswordForm(
      {
        currentPassword: 'SamePass@1',
        newPassword: 'SamePass@1',
        confirmPassword: 'SamePass@1',
      },
      true,
      'EN',
    )
    expect(reused.newPassword).toContain('same as')

    expect(
      validateChangePasswordForm(
        {
          newPassword: 'InitialPass@1',
          confirmPassword: 'InitialPass@1',
        },
        false,
      ),
    ).toEqual({})
  })

  it('accepts an unchanged auto-generated username up to 35 chars but still validates edited ones (DEV-01)', () => {
    const generated = `${'a'.repeat(30)}-1234`
    const form = { fullName: 'Nguyễn Minh', username: generated, currentUsername: generated }
    expect(validateProfileForm(form)).toEqual({})
    expect(validateProfileForm({ ...form, username: `${'a'.repeat(30)}-9999` }).username).toBeTruthy()
    expect(validateProfileForm({ fullName: 'Nguyễn Minh', username: generated }).username).toBeTruthy()
  })

  it('rejects phone numbers that contain the pipe character (DEV-03)', () => {
    const base = { fullName: 'Nguyễn Minh', username: 'minh_2026' }
    expect(validateProfileForm({ ...base, phone: '0|12345678' }).phone).toBeTruthy()
    expect(validateProfileForm({ ...base, phone: '0912345678' }).phone).toBeUndefined()
    for (const prefix of ['01', '02', '04', '06']) {
      expect(validateProfileForm({ ...base, phone: `${prefix}12345678` }).phone, prefix).toBeTruthy()
    }
  })
})
