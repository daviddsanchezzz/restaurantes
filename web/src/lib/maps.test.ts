import { describe, expect, it } from 'vitest'
import { isMapsLink, parseMapsUrl } from './maps'

describe('maps', () => {
  it('reconoce enlaces de Google Maps y rechaza el resto', () => {
    expect(isMapsLink('https://maps.app.goo.gl/abc')).toBe(true)
    expect(isMapsLink('https://www.google.com/maps/place/Casa+Mar%C3%ADn/@40.41,-3.70,17z')).toBe(true)
    expect(isMapsLink('https://example.com/maps/place/x')).toBe(false)
    expect(isMapsLink('hola')).toBe(false)
  })

  it('saca nombre y coordenadas exactas del lugar', () => {
    const r = parseMapsUrl('https://www.google.com/maps/place/Casa+Mar%C3%ADn/@40.4168,-3.7038,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d40.4200!4d-3.7000')
    expect(r.name).toBe('Casa Marín')
    expect(r.lat).toBe(40.42)
    expect(r.lng).toBe(-3.7)
  })

  it('usa q=lat,lng cuando no hay @', () => {
    const r = parseMapsUrl('https://maps.google.com/?q=41.38,2.17')
    expect([r.lat, r.lng]).toEqual([41.38, 2.17])
  })
})
