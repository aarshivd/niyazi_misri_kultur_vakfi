// `pnpm denetle:canli --url https://<alan>` (docs/10 → "Denetim betikleri"; docs/12 → "Elle canlı denetim"): geliştiricinin bilgisayarından, Playwright ile YAYINDAKİ siteye karşı dayanıklılık
// denetimlerini (yatay taşma, taşan öğe, kırık görsel, işlenmemiş değer, konsol hatası, dokunma hedefi) ve axe erişilebilirlik denetimini çalıştırır. Rapor: `test-results/canli/rapor.md`.
// Zamanlanmış değildir; GitHub Actions'tan çalıştırılmaz (Cloudflare bot koruması takılır). Teslimde ve büyük içerik değişikliklerinden sonra elle kullanılır.
// Adresler sitenin `sitemap.xml` dosyasından gelir (yayındaki her sayfa); `--dil tr,ar` ve `--genislik 1440,390` ile daraltılır. En az bir hata varsa çıkış kodu 1.
// Node'un yerel TypeScript desteğiyle çalışır: yalnızca silinebilir tür sözdizimi, içe aktarmalarda `.ts` uzantısı.
import AxeBuilder from '@axe-core/playwright'
import { chromium } from '@playwright/test'
import { mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { konsolDinle, rapora, sayfayiDenetle, sayfayiHazirla, type DayanikBulgu } from '../../tests/dayaniklilik/denetimler.ts'

const KLASOR = path.join('test-results', 'canli')

function bayrak(ad: string): string | undefined {
  const i = process.argv.indexOf(`--${ad}`)
  return i >= 0 ? process.argv[i + 1] : process.argv.find((a) => a.startsWith(`--${ad}=`))?.split('=')[1]
}

const adres = bayrak('url')?.trim().replace(/\/+$/, '')
if (!adres || !/^https?:\/\//.test(adres)) {
  console.error('Kullanım: pnpm denetle:canli --url https://<alan> [--dil tr,ar] [--genislik 1440,390] [--sayfa-sayisi 40]')
  process.exit(2)
}
const diller = (bayrak('dil') ?? 'tr,ar').split(',').map((d) => d.trim()).filter(Boolean)
const genislikler = (bayrak('genislik') ?? '1440,390').split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0)
const enFazla = Number(bayrak('sayfa-sayisi') ?? 40)
if (diller.length === 0 || genislikler.length === 0 || !Number.isFinite(enFazla) || enFazla < 1) {
  console.error('Geçersiz --dil, --genislik veya --sayfa-sayisi değeri (ör. --dil tr,ar --genislik 1440,390 --sayfa-sayisi 40).')
  process.exit(2)
}

async function siteHaritasiYollari(): Promise<string[]> {
  const yanit = await fetch(`${adres}/sitemap.xml`)
  if (!yanit.ok) throw new Error(`sitemap.xml okunamadı (HTTP ${yanit.status}).`)
  const xml = await yanit.text()
  const yollar = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((e) => {
    try {
      return new URL(e[1] ?? '').pathname
    } catch {
      return ''
    }
  })
  const secilen = yollar.filter((y) => diller.some((d) => y === `/${d}` || y.startsWith(`/${d}/`)))
  return [...new Set(secilen)].slice(0, enFazla)
}

rmSync(KLASOR, { recursive: true, force: true })
mkdirSync(KLASOR, { recursive: true })

const yollar = await siteHaritasiYollari()
if (yollar.length === 0) {
  console.error('Site haritasında denetlenecek adres bulunamadı.')
  process.exit(2)
}
console.log(`${adres}: ${yollar.length} sayfa × ${genislikler.length} genişlik denetlenecek.`)

const tarayici = await chromium.launch()
let hataSayisi = 0
try {
  for (const genislik of genislikler) {
    const baglam = await tarayici.newContext({
      viewport: { width: genislik, height: genislik <= 480 ? 844 : 900 },
      ...(genislik <= 480 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
      locale: 'tr-TR',
      timezoneId: 'Europe/Istanbul',
    })
    for (const yol of yollar) {
      const page = await baglam.newPage()
      const dil = /^\/([a-z]{2,3})(\/|$)/.exec(yol)?.[1] ?? 'tr'
      const konsol = konsolDinle(page)
      const bulgular: DayanikBulgu[] = []
      try {
        const yanit = await page.goto(`${adres}${yol}`, { waitUntil: 'load', timeout: 60_000 })
        if (yanit && yanit.status() !== 200) bulgular.push({ seviye: 'error', kod: 'durum', ileti: `Sayfa ${yanit.status()} döndürdü.` })
        await sayfayiHazirla(page)
        bulgular.push(...(await sayfayiDenetle(page)))
        const axe = await new AxeBuilder({ page }).analyze()
        for (const ihlal of axe.violations) {
          const agir = ihlal.impact === 'serious' || ihlal.impact === 'critical'
          bulgular.push({ seviye: agir ? 'error' : 'warning', kod: `axe-${ihlal.id}`, ileti: `${ihlal.help} (${ihlal.nodes.length} öğe; ör. ${ihlal.nodes[0]?.target.join(' ') ?? ''})` })
        }
      } catch (hata) {
        bulgular.push({ seviye: 'error', kod: 'istek', ileti: `Sayfa açılamadı: ${hata instanceof Error ? hata.message.slice(0, 160) : 'bilinmeyen hata'}` })
      }
      for (const h of konsol.hatalar) bulgular.push({ seviye: 'error', kod: 'konsol-hatasi', ileti: h })
      konsol.kapat()
      const goruntu = path.join(KLASOR, String(genislik), `${yol.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ana'}.jpg`)
      await page.screenshot({ path: goruntu, fullPage: true, type: 'jpeg', quality: 55 }).catch(() => undefined)
      rapora({ sayfa: yol, genislik, dil, bulgular, goruntu }, KLASOR)
      const hatalar = bulgular.filter((b) => b.seviye === 'error')
      hataSayisi += hatalar.length
      console.log(`${hatalar.length === 0 ? 'ok   ' : 'HATA '} ${genislik}px ${yol}${hatalar.length ? ` (${hatalar.length} hata)` : ''}`)
      await page.close()
    }
    await baglam.close()
  }
} finally {
  await tarayici.close()
}
console.log(`Rapor: ${path.join(KLASOR, 'rapor.md')} · toplam ${hataSayisi} hata`)
process.exit(hataSayisi > 0 ? 1 : 0)
