import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PwaBanner } from '@/components/kabuk/PwaBanner'
import { SubscribeBox } from '@/components/kabuk/SubscribeBox'
import { hizliEylemler } from '@/components/kabuk/eylemler'
import { etkinMi } from '@/components/kabuk/ogeler'
import { sosyalOgeleri } from '@/components/kabuk/sosyal'
import tr from '../../../src/messages/tr.json'

// docs/04-sayfalar/00: boş alan gizlenir; VISUAL_TEST kapalıyken tarayıcı desteği yoksa PWA ve bildirim kutuları çizilmez.
const html = (oge: ReactElement) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="tr" messages={tr}>
      {oge}
    </NextIntlClientProvider>,
  )

describe('SubscribeBox', () => {
  it('VISUAL_TEST kapalı ve tarayıcı desteği bilinmiyorken Bildirimleri Aç çizilmez; kanal boşsa WhatsApp düğmesi de yok', () => {
    const m = html(<SubscribeBox kanalUrl="" visualTest={false} />)
    expect(m).toContain(tr.subscribe.title)
    expect(m).toContain(tr.subscribe.note)
    expect(m).not.toContain(tr.subscribe.enable)
    expect(m).not.toContain(tr.subscribe.channel)
  })

  it('kanal doluysa yeni sekmede açılan düğme çizilir', () => {
    const m = html(<SubscribeBox kanalUrl="https://whatsapp.com/channel/ornek" visualTest={false} />)
    expect(m).toContain(tr.subscribe.channel)
    expect(m).toMatch(/href="https:\/\/whatsapp\.com\/channel\/ornek"[^>]*target="_blank"/)
  })

  it('VISUAL_TEST açıkken tasarımdaki iki düğme de görünür', () => {
    const m = html(<SubscribeBox kanalUrl="https://whatsapp.com/channel/ornek" visualTest />)
    expect(m).toContain(tr.subscribe.enable)
    expect(m).toContain(tr.subscribe.channel)
  })
})

describe('PwaBanner', () => {
  it('VISUAL_TEST kapalıyken (yüklenebilir olay gelmeden) çizilmez', () => {
    expect(html(<PwaBanner visualTest={false} />)).toBe('')
  })

  it('VISUAL_TEST açıkken tasarımdaki kutu görünür', () => {
    const m = html(<PwaBanner visualTest />)
    expect(m).toContain(tr.pwa.title)
    expect(m).toContain(tr.pwa.add)
  })
})

describe('sosyalOgeleri', () => {
  const adlar = { youtube: 'YouTube', instagram: 'Instagram', x: 'X', facebook: 'Facebook', whatsappKanali: 'WhatsApp kanalı' }

  it('tamamen boşsa hiçbir bağlantı çizilmez', () => {
    expect(sosyalOgeleri({ youtube: '', instagram: '', x: '', facebook: '' }, '', adlar)).toEqual([])
  })

  it('yalnızca dolu olanlar, kanal en sonda', () => {
    const o = sosyalOgeleri({ youtube: 'https://yt.test', instagram: '', x: 'https://x.test', facebook: '' }, 'https://wa.test', adlar)
    expect(o.map((x) => x.anahtar)).toEqual(['youtube', 'x', 'whatsapp'])
    expect(o.at(-1)).toMatchObject({ simge: 'wa', ad: 'WhatsApp kanalı', href: 'https://wa.test' })
  })
})

describe('hizliEylemler', () => {
  const etiket = { call: 'Ara', whatsapp: 'WhatsApp', map: 'Haritada aç', genelMesaj: 'Merhaba, bilgi almak istiyorum.' }
  const merkez = { slug: 'vakif-merkezi', name: { text: 'Vakıf Merkezi', lang: 'tr' as const }, district: 'battalgazi', districtName: 'Battalgazi', neighborhood: 'Örnek', photo: null, hasLocation: true }

  it('numara geçerliyse bağlantılı; yer tutucuysa bağlantısız ama görünür; boşsa hiç yok', () => {
    const e = hizliEylemler({ contact: { phone: '[Telefon]', whatsapp: '+905551234567', email: '' }, headquarters: merkez }, etiket)
    expect(e.map((x) => [x.anahtar, x.href])).toEqual([
      ['call', null],
      ['whatsapp', 'https://wa.me/905551234567?text=' + encodeURIComponent(etiket.genelMesaj)],
      ['map', '/api/harita/vakif-merkezi'],
    ])
    const bos = hizliEylemler({ contact: { phone: '', whatsapp: '', email: '' }, headquarters: null }, etiket)
    expect(bos).toEqual([])
  })

  it('konumu olmayan merkez için Haritada aç çıkmaz ve çıktıda koordinat bulunmaz', () => {
    const e = hizliEylemler({ contact: { phone: '+905551234567', whatsapp: '', email: '' }, headquarters: { ...merkez, hasLocation: false } }, etiket)
    expect(e.map((x) => x.anahtar)).toEqual(['call'])
    expect(JSON.stringify(e)).not.toMatch(/lat|lng|location/)
  })
})

describe('etkinMi', () => {
  it('ana sayfa yalnızca kendisi; alt adresler üst sayfayı etkin yapar', () => {
    expect(etkinMi('/', '/')).toBe(true)
    expect(etkinMi('/vakfimiz', '/')).toBe(false)
    expect(etkinMi('/duyurular/kisa-ad', '/duyurular')).toBe(true)
    expect(etkinMi('/duyurular-eski', '/duyurular')).toBe(false)
  })
})
