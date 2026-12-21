// YouTube adresinden video kimliği (tanıtım filmi). Saf modül; yalnızca bilinen YouTube alan adları ve 11 karakterlik geçerli kimlik kabul edilir.
// Panelden gelen adres iframe'e doğrudan verilmez: kimlik çıkarılır ve gömme adresi (youtube-nocookie) buradan kurulur.
const KIMLIK = /^[A-Za-z0-9_-]{11}$/

const ALAN_ADLARI = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
])

function gecerli(aday: string | null | undefined): string | null {
  return aday && KIMLIK.test(aday) ? aday : null
}

export function youtubeKimligi(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null
  const metin = url.trim()
  if (!metin) return null
  let adres: URL
  try {
    adres = new URL(metin)
  } catch {
    return null
  }
  if (adres.protocol !== 'https:' && adres.protocol !== 'http:') return null
  const alan = adres.hostname.toLowerCase()
  if (!ALAN_ADLARI.has(alan)) return null
  const parcalar = adres.pathname.split('/').filter(Boolean)
  if (alan === 'youtu.be' || alan === 'www.youtu.be') return gecerli(parcalar[0])
  if (parcalar[0] === 'watch') return gecerli(adres.searchParams.get('v'))
  if (
    parcalar[0] === 'embed' ||
    parcalar[0] === 'shorts' ||
    parcalar[0] === 'live' ||
    parcalar[0] === 'v'
  )
    return gecerli(parcalar[1])
  return null
}

/** Gömme adresi; `autoplay` pencere açılınca oynatmak içindir. Kimlik geçersizse null. */
export function youtubeGommeAdresi(url: string | null | undefined): string | null {
  const kimlik = youtubeKimligi(url)
  return kimlik ? `https://www.youtube-nocookie.com/embed/${kimlik}?autoplay=1&rel=0` : null
}
