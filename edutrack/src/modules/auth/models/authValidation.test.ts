import { describe, expect, it } from 'vitest'

import {
  validateEmail,
  validateLogin,
  validateOtp,
  validatePasswordReset,
  validateRegistration,
} from '@/modules/auth/models/authValidation'

describe('authValidation helpers', () => {
  it('validates login identifier and password simultaneously in VI and EN', () => {
    expect(validateLogin('alice_2026', 'StrongPass@1')).toEqual({})

    const viErrors = validateLogin('   ', '')
    expect(viErrors.identifier).toBeTruthy()
    expect(viErrors.password).toBeTruthy()

    const enErrors = validateLogin('', '', 'EN')
    expect(enErrors.identifier).toContain('username or email')
    expect(enErrors.password).toContain('password')
  })

  it('validates registration fields simultaneously and rejects mismatched or weak passwords', () => {
    expect(
      validateRegistration({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'ValidPass@1',
        confirmPassword: 'ValidPass@1',
      }),
    ).toEqual({})

    const allMissing = validateRegistration({
      fullName: '   ',
      email: '',
      password: '',
      confirmPassword: '',
    })
    expect(Object.keys(allMissing).sort()).toEqual(['confirmPassword', 'email', 'fullName', 'password'])

    const invalidDetails = validateRegistration(
      {
        fullName: 'A',
        email: 'bad-email',
        password: 'weak',
        confirmPassword: 'other',
      },
      'EN',
    )
    expect(invalidDetails.fullName).toContain('2 and 50')
    expect(invalidDetails.email).toContain('email')
    expect(invalidDetails.password).toBeTruthy()
    expect(invalidDetails.confirmPassword).toContain('match')
  })

  it('enforces fullName 2..50 boundary and standalone email validation', () => {
    expect(
      validateRegistration({
        fullName: 'An',
        email: 'an@example.com',
        password: 'ValidPass@1',
        confirmPassword: 'ValidPass@1',
      }),
    ).toEqual({})
    expect(
      validateRegistration({
        fullName: 'x'.repeat(51),
        email: 'an@example.com',
        password: 'ValidPass@1',
        confirmPassword: 'ValidPass@1',
      }).fullName,
    ).toBeTruthy()

    expect(validateEmail(' student@example.com ')).toEqual({})
    expect(validateEmail('   ').email).toBeTruthy()
    expect(validateEmail('not-an-email').email).toBeTruthy()
  })

  it('accepts strictly 6-digit OTP codes and rejects shorter, longer, or alphabetic codes', () => {
    expect(validateOtp('012345')).toEqual({})
    expect(validateOtp('12345').otp).toBeTruthy()
    expect(validateOtp('1234567').otp).toBeTruthy()
    expect(validateOtp('12ab56', 'EN').otp).toContain('6 digits')
  })

  it('validates password reset OTP, new password policy, and confirmation together', () => {
    expect(validatePasswordReset('654321', 'StrongPass@2', 'StrongPass@2')).toEqual({})

    const errors = validatePasswordReset('12', 'short', 'different')
    expect(errors.otp).toBeTruthy()
    expect(errors.newPassword).toBeTruthy()
    expect(errors.confirmPassword).toBeTruthy()

    const empty = validatePasswordReset('654321', '', '')
    expect(empty.newPassword).toBeTruthy()
    expect(empty.confirmPassword).toBeTruthy()
  })
})
