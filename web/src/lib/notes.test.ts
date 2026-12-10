import { describe, expect, it } from 'vitest'
import { parseNotes } from './notes'

describe('parseNotes', () => {
  it('agrupa por títulos de ciudad conocidos', () => {
    const r = parseNotes('Madrid\nCasa Marín\nTrattoria Ostia\nSevilla\nEl Rinconcillo\nLisboa\nTaberna do Mar')
    expect(r).toEqual([
      { name: 'Casa Marín', city: 'Madrid', maps_url: null, notes: null },
      { name: 'Trattoria Ostia', city: 'Madrid', maps_url: null, notes: null },
      { name: 'El Rinconcillo', city: 'Sevilla', maps_url: null, notes: null },
      { name: 'Taberna do Mar', city: 'Lisboa', maps_url: null, notes: null },
    ])
  })

  it('quita viñetas y reconoce títulos con dos puntos', () => {
    const r = parseNotes('Valencia:\n- Casa Montaña\n• [ ] La Pepica')
    expect(r.map((x) => [x.name, x.city])).toEqual([['Casa Montaña', 'Valencia'], ['La Pepica', 'Valencia']])
  })

  it('lee la ciudad al final de la línea', () => {
    const r = parseNotes('Bodega Mínima - Granada\nDiverXO, Madrid\nTasca Belmonte (Sevilla)')
    expect(r.map((x) => [x.name, x.city])).toEqual([['Bodega Mínima', 'Granada'], ['DiverXO', 'Madrid'], ['Tasca Belmonte', 'Sevilla']])
  })

  it('guarda enlaces de Maps y deja la ciudad vacía si no se sabe', () => {
    const r = parseNotes('Casa Lola https://maps.app.goo.gl/abc123\nhttps://maps.app.goo.gl/zzz')
    expect(r[0]).toEqual({ name: 'Casa Lola', city: null, maps_url: 'https://maps.app.goo.gl/abc123', notes: null })
    expect(r[1].name).toBe('Restaurante (enlace de Maps)')
  })

  it('ignora líneas vacías', () => {
    expect(parseNotes('\n\n  \n')).toEqual([])
  })

  it('ignora los ✅ y manda lo de los paréntesis a notas', () => {
    const r = parseNotes([
      'A Coruña',
      'Taberna cunqueiro✅',
      'Olabar ( raxo de la casa )',
      'Jack’s ( hamburguesa delivery )✅',
      'O barullo (caña y pincho tortilla cuatro caminos) ✅',
      'el corcho (cerca de casa) tapitas y vino',
      'Taberna arreiro ( barato, delicias del bosque )',
      'Astoria club',
    ].join('\n'))
    expect(r.map((x) => [x.name, x.city, x.notes])).toEqual([
      ['Taberna cunqueiro', 'A Coruña', null],
      ['Olabar', 'A Coruña', 'raxo de la casa'],
      ['Jack’s', 'A Coruña', 'hamburguesa delivery'],
      ['O barullo', 'A Coruña', 'caña y pincho tortilla cuatro caminos'],
      ['el corcho', 'A Coruña', 'cerca de casa · tapitas y vino'],
      ['Taberna arreiro', 'A Coruña', 'barato, delicias del bosque'],
      ['Astoria club', 'A Coruña', null],
    ])
  })
})
