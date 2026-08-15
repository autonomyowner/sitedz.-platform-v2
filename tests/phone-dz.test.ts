import { describe, it, expect } from 'vitest'
import { normalizeDzPhone, isValidDzMobile, toWhatsAppNumber } from '../lib/phone-dz'

describe('normalizeDzPhone', () => {
  it('accepts plain valid mobiles (05/06/07)', () => {
    expect(normalizeDzPhone('0551234567')).toBe('0551234567')
    expect(normalizeDzPhone('0661234567')).toBe('0661234567')
    expect(normalizeDzPhone('0771234567')).toBe('0771234567')
  })
  it('strips spaces, dashes, dots, parentheses', () => {
    expect(normalizeDzPhone('05 51 23 45 67')).toBe('0551234567')
    expect(normalizeDzPhone('05-51-23-45-67')).toBe('0551234567')
    expect(normalizeDzPhone('(055) 123.45.67')).toBe('0551234567')
  })
  it('normalizes +213 / 00213 / bare 213 prefixes', () => {
    expect(normalizeDzPhone('+213551234567')).toBe('0551234567')
    expect(normalizeDzPhone('00213551234567')).toBe('0551234567')
    expect(normalizeDzPhone('213551234567')).toBe('0551234567')
  })
  it('rejects landlines, short numbers, letters, empty', () => {
    expect(normalizeDzPhone('021123456')).toBeNull()   // landline
    expect(normalizeDzPhone('055123456')).toBeNull()   // 9 digits
    expect(normalizeDzPhone('05512345678')).toBeNull() // 11 digits
    expect(normalizeDzPhone('abc')).toBeNull()
    expect(normalizeDzPhone('')).toBeNull()
    expect(normalizeDzPhone(undefined as unknown as string)).toBeNull()
  })
})

describe('isValidDzMobile', () => {
  it('mirrors normalizeDzPhone', () => {
    expect(isValidDzMobile('+213 551 23 45 67')).toBe(true)
    expect(isValidDzMobile('0123456789')).toBe(false)
  })
})

describe('toWhatsAppNumber', () => {
  it('converts normalized 0X… to 213X…', () => {
    expect(toWhatsAppNumber('0551234567')).toBe('213551234567')
  })
})
