type Ortam = Readonly<Record<string, string | undefined>>

// "Şimdi" yalnızca buradan alınır (docs/02). SITE_NOW tanımlıysa her ortamda o an geçerlidir;
// üretimde tanımlı olması açılışı durdurur (src/lib/acilis-denetimi.ts).
export function now(env: Ortam = process.env): Date {
  const sabit = env.SITE_NOW?.trim()
  if (!sabit) return new Date()
  const an = new Date(sabit)
  if (Number.isNaN(an.getTime())) {
    throw new Error(`SITE_NOW geçerli bir tarih değil: "${sabit}"`)
  }
  return an
}
