import { describe, it, expect } from 'vitest'
import { DEFAULT_CONFIRMATION_TEMPLATE, fillTemplate, buildWhatsAppUrl } from '../lib/confirmation-template'

describe('fillTemplate', () => {
  it('replaces all known placeholders', () => {
    const out = fillTemplate('سلام {name}، {product} بـ {amount} دج لـ {wilaya} من {boutique}', {
      name: 'كريم', boutique: 'بوتيك أمل', product: 'سروال', amount: '2500', wilaya: 'الجزائر',
    })
    expect(out).toBe('سلام كريم، سروال بـ 2500 دج لـ الجزائر من بوتيك أمل')
  })
  it('preserves unknown placeholders as literal text', () => {
    expect(fillTemplate('{name}{unknown}', { name: 'a', boutique: '', product: '', amount: '', wilaya: '' })).toBe('a{unknown}')
  })
  it('default template contains all placeholders', () => {
    for (const k of ['{name}', '{boutique}', '{product}', '{amount}', '{wilaya}']) {
      expect(DEFAULT_CONFIRMATION_TEMPLATE).toContain(k)
    }
  })
})

describe('buildWhatsAppUrl', () => {
  it('builds wa.me URL with encoded text', () => {
    const url = buildWhatsAppUrl('0551234567', 'سلام ✅')
    expect(url).toBe(`https://wa.me/213551234567?text=${encodeURIComponent('سلام ✅')}`)
  })
  it('throws on non-normalized phone', () => {
    expect(() => buildWhatsAppUrl('+213551234567', 'x')).toThrow()
  })
})
