// Kayıt ve iletişim kontrolleri (docs/12 → "Kontroller"): `kayit-tarihi-gecti`, `acik-kayit-yok`, `kayit-iletisimsiz`, `sorumlu-eksik`, `yayin-onayi`, `genel-hat-yok`.
import { gunGecmisMi } from '../../denetim/kurallar/ortak'
import { bulgu } from '../meta'
import type { Kontrol, SiteBulgusu } from '../tipler'
import { dizi, kayitAdresi, kimlik, listeAdresi, metin, nesne, tekilAdresi, turkce } from '../yardimci'

const BOLGE_ADLARI: Record<string, string> = {
  merkez: 'Merkez · Battalgazi-Yeşilyurt',
  darende: 'Darende',
  akcadag: 'Akçadağ',
  dogansehir: 'Doğanşehir',
  hekimhan: 'Hekimhan',
  diger: 'Diğer ilçeler',
}

const programAdi = (p: Record<string, unknown>): string => turkce(p.title) ?? turkce(p.tabLabel) ?? String(p.key ?? `#${String(p.id)}`)

export const kayitTarihiGecti: Kontrol = {
  kimlik: 'kayit-tarihi-gecti',
  calistir: (v) =>
    v.programlar
      .filter((p) => p.status === 'open' && gunGecmisMi(p.deadline, v.simdi))
      .map((p) =>
        bulgu('kayit-tarihi-gecti', {
          mesaj: `"${programAdi(p)}" programı açık görünüyor ama son kayıt tarihi geçti.`,
          duzelt: kayitAdresi('registration-programs', p.id as string | number, 'deadline'),
        }),
      ),
}

export const acikKayitYok: Kontrol = {
  kimlik: 'acik-kayit-yok',
  calistir: (v) =>
    v.programlar.some((p) => p.status === 'open')
      ? []
      : [bulgu('acik-kayit-yok', { mesaj: 'Hiçbir kayıt programı açık değil.', duzelt: listeAdresi('registration-programs') })],
}

export const kayitIletisimsiz: Kontrol = {
  kimlik: 'kayit-iletisimsiz',
  calistir: (v) => {
    const noktalar = new Map(v.noktalar.map((n) => [String(n.id), n]))
    const sonuc: SiteBulgusu[] = []
    for (const p of v.programlar.filter((x) => x.status === 'open')) {
      const secili = kimlik(p.defaultContact)
      const adres = kayitAdresi('registration-programs', p.id as string | number, 'defaultContact')
      const nokta = secili ? noktalar.get(secili) : undefined
      let sorun: string | null = null
      if (!secili) sorun = 'varsayılan iletişim noktası seçilmemiş'
      else if (!nokta) sorun = 'seçili iletişim noktası yayında değil'
      else if (!metin(nokta.phone) && !metin(nokta.whatsapp)) sorun = 'seçili iletişim noktasının telefon ve WhatsApp numarası yok'
      if (sorun) sonuc.push(bulgu('kayit-iletisimsiz', { mesaj: `"${programAdi(p)}" açık ama ${sorun}.`, duzelt: adres }))
    }
    return sonuc
  },
}

export const sorumluEksik: Kontrol = {
  kimlik: 'sorumlu-eksik',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    for (const p of v.programlar) {
      const eksik = Object.keys(BOLGE_ADLARI).filter(
        (bolge) => !v.noktalar.some((n) => dizi(n.programs).map(kimlik).includes(String(p.id)) && dizi(n.regions).includes(bolge)),
      )
      if (eksik.length > 0) {
        sonuc.push(
          bulgu('sorumlu-eksik', {
            mesaj: `"${programAdi(p)}" için şu bölgelerde kayıt sorumlusu yok: ${eksik.map((b) => BOLGE_ADLARI[b]).join(', ')}.`,
            duzelt: listeAdresi('contact-points'),
          }),
        )
      }
    }
    return sonuc
  },
}

export const yayinOnayi: Kontrol = {
  kimlik: 'yayin-onayi',
  calistir: (v) => {
    const sonuc: SiteBulgusu[] = []
    const noktaSayisi = v.noktalar.filter((n) => n.publishConsent !== true).length
    if (noktaSayisi > 0) {
      sonuc.push(bulgu('yayin-onayi', { mesaj: `${noktaSayisi} iletişim noktasında yayın onayı yok; ad ve kişisel numara sitede gizli.`, duzelt: listeAdresi('contact-points'), yalnizYonetici: true }))
    }
    const medreseSayisi = v.medreseler.filter((m) => m.contactConsent !== true).length
    if (medreseSayisi > 0) {
      sonuc.push(bulgu('yayin-onayi', { mesaj: `${medreseSayisi} medresede yayın onayı yok; sorumlu adı ve kişisel numara sitede gizli.`, duzelt: listeAdresi('madrasas'), yalnizYonetici: true }))
    }
    return sonuc
  },
}

export const genelHatYok: Kontrol = {
  kimlik: 'genel-hat-yok',
  calistir: (v) => {
    if (!v.siteAyarlari) return []
    const iletisim = nesne(v.siteAyarlari.contact)
    const eksik = [
      ...(metin(iletisim.phone) ? [] : [{ ad: 'telefon', alan: 'contact.phone' }]),
      ...(metin(iletisim.whatsapp) ? [] : [{ ad: 'WhatsApp numarası', alan: 'contact.whatsapp' }]),
    ]
    return eksik.map((e) => bulgu('genel-hat-yok', { mesaj: `Site ayarları'nda genel ${e.ad} boş.`, duzelt: tekilAdresi('site-settings', e.alan) }))
  },
}

export const KAYIT_KONTROLLERI: Kontrol[] = [kayitTarihiGecti, acikKayitYok, kayitIletisimsiz, sorumluEksik, yayinOnayi, genelHatYok]
