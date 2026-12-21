import { getTranslations } from 'next-intl/server'
import { HizmetKarti } from '@/components/icerik/HizmetKarti'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { BOLUM, type VakfimizCtx } from './baglam'

// Vakfımız · Neler yapıyoruz? (#neler, açık zemin): hizmet kartları üçlü satırlarda (reference.css .sgrid).
export async function VakfimizHizmetler({ dil, sayfa }: VakfimizCtx) {
  const [t, tEylem] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'about' }),
    getTranslations({ locale: dil, namespace: 'actions' }),
  ])

  return (
    <section id="neler" aria-labelledby="neler-baslik" className={cn(BOLUM, 'bg-mist text-ink')}>
      <SisZemin />
      <div className="wrap">
        <SectionHeader eyebrow={t('servicesEyebrow')} title={t('servicesTitle')} intro={t('servicesLead')} tone="light" titleId="neler-baslik" />
        {sayfa.services.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {sayfa.services.map((h, sira) => (
              <HizmetKarti key={sira} hizmet={h} dil={dil} varsayilanEtiket={tEylem('detailedInfo')} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
