import { normalize } from './format'

export type ParsedItem = { name: string; city: string | null; maps_url: string | null }

// Ciudades frecuentes: sirven para reconocer un título de ciudad dentro de una nota pegada
// (al copiar de Apple Notes se pierde el formato de los títulos).
const KNOWN_CITIES = [
  'madrid', 'barcelona', 'valencia', 'sevilla', 'zaragoza', 'malaga', 'murcia', 'palma', 'palma de mallorca',
  'bilbao', 'alicante', 'cordoba', 'valladolid', 'vigo', 'gijon', 'granada', 'a coruna', 'la coruna', 'vitoria',
  'san sebastian', 'donostia', 'pamplona', 'santander', 'toledo', 'salamanca', 'segovia', 'cadiz', 'jerez',
  'tarragona', 'girona', 'lleida', 'sitges', 'ibiza', 'menorca', 'mallorca', 'tenerife', 'las palmas',
  'gran canaria', 'santiago de compostela', 'oviedo', 'leon', 'burgos', 'logrono', 'caceres', 'merida', 'badajoz',
  'almeria', 'huelva', 'jaen', 'ronda', 'marbella', 'benidorm', 'cartagena', 'albacete', 'cuenca', 'avila',
  'lisboa', 'oporto', 'porto', 'faro', 'sintra', 'paris', 'londres', 'london', 'roma', 'rome', 'milan', 'napoles',
  'napoli', 'florencia', 'venecia', 'turin', 'bolonia', 'berlin', 'munich', 'hamburgo', 'viena', 'praga', 'budapest',
  'varsovia', 'cracovia', 'amsterdam', 'bruselas', 'brujas', 'copenhague', 'estocolmo', 'oslo', 'helsinki',
  'dublin', 'edimburgo', 'atenas', 'estambul', 'marrakech', 'tanger', 'tokio', 'tokyo', 'kioto', 'osaka', 'seul',
  'bangkok', 'singapur', 'hong kong', 'nueva york', 'new york', 'los angeles', 'miami', 'san francisco', 'chicago',
  'mexico', 'ciudad de mexico', 'cdmx', 'buenos aires', 'lima', 'bogota', 'santiago', 'rio de janeiro', 'sao paulo',
]
const CITY_SET = new Set(KNOWN_CITIES)

const URL_RE = /https?:\/\/\S+/i
const BULLET_RE = /^\s*(?:[-*•·▪◦✓✔☐☑□■]|\[[ xX]?\]|\d{1,3}[.)])\s+/

export const isKnownCity = (s: string) => CITY_SET.has(normalize(s))

function cleanLine(line: string): string {
  let s = line
  while (BULLET_RE.test(s)) s = s.replace(BULLET_RE, '')
  return s.replace(/^#+\s*/, '').trim()
}

/**
 * Convierte el texto pegado de una nota en restaurantes.
 * - Un título de ciudad (conocida, con `:` final o con `#`) agrupa las líneas que siguen.
 * - "Nombre - Ciudad", "Nombre, Ciudad" o "Nombre (Ciudad)" asignan la ciudad a esa línea.
 * - Un enlace de Google Maps en la línea se guarda como `maps_url`.
 */
export function parseNotes(text: string): ParsedItem[] {
  const items: ParsedItem[] = []
  let current: string | null = null

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue

    const urlMatch = line.match(URL_RE)
    const maps_url = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : null
    let body = cleanLine(urlMatch ? line.replace(URL_RE, ' ') : line).replace(/\s{2,}/g, ' ').trim()

    // ¿Título de ciudad?
    if (!maps_url) {
      const headerSyntax = /^#+\s*\S/.test(line) || /:\s*$/.test(body)
      const plain = body.replace(/:\s*$/, '')
      if (plain && (isKnownCity(plain) || (headerSyntax && plain.split(/\s+/).length <= 3))) {
        current = plain
        continue
      }
    }

    let city = current
    // "Nombre - Ciudad" / "Nombre, Ciudad" / "Nombre (Ciudad)"
    const tail = body.match(/^(.*?)(?:\s+[-–—]\s+|,\s*|\s*\()([^-–—,()]+?)\)?$/)
    if (tail && isKnownCity(tail[2])) {
      body = tail[1].trim()
      city = tail[2].trim()
    }
    body = body.replace(/^[-–—:\s]+|[-–—:\s]+$/g, '')

    if (!body && maps_url) body = 'Restaurante (enlace de Maps)'
    if (!body) continue
    items.push({ name: body, city, maps_url })
  }
  return items
}
