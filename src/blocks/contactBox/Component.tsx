import { SectionHeader } from '@/components/ui/SectionHeader'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { IletisimYollari, iletisimYoluVarMi } from '@/sections/kayit/IletisimYollari'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// İletişim kutusu: Kayıt ve İletişim "Genel iletişim" bölümünün dört iletişim yolu (telefon, WhatsApp, e-posta, konum; reference.css .cways),
// değerleri Site ayarları'ndan. Konum yalnızca ilçe ve mahalle + "Haritada aç" (`/api/harita/<kısa-ad>`). Başlık ve yol yoksa bölüm çizilmez.
export function ContactBoxBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'contactBox'>) {
  const yolVar = iletisimYoluVarMi(ctx.ayarlar)
  if (!blok.title && !yolVar) return null
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="koyu" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      {blok.title && (
        <SectionHeader
          title={blok.title.text}
          tone="dark"
          titleId={kimlik}
          titleOznitelik={dilOznitelikleri(blok.title, ctx.dil)}
        />
      )}
      <IletisimYollari dil={ctx.dil} ayarlar={ctx.ayarlar} />
    </Bolum>
  )
}
