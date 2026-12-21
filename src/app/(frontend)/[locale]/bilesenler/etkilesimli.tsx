'use client'

import { useId, useState } from 'react'
import { DetailPanel } from '@/components/panel/DetailPanel'
import { useQueryPanel } from '@/components/panel/useQueryPanel'
import { Button } from '@/components/ui/Button'
import { DistrictChip, FilterChip } from '@/components/ui/FilterChip'
import { Segmented } from '@/components/ui/Segmented'
import { Tabs } from '@/components/ui/Tabs'

// Örnek sayfanın etkileşimli bölümleri (test fikstürü; yayına çıkan metin değildir).

export function KoyuSecimler() {
  const [filtre, setFiltre] = useState('hepsi')
  const [ilce, setIlce] = useState('tumu')
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Dönem filtresi">
        {[
          ['hepsi', 'Tümü'],
          ['haftalik', 'Haftalık'],
          ['aylik', 'Aylık'],
        ].map(([v, e]) => (
          <FilterChip key={v} on={filtre === v} onClick={() => setFiltre(v!)}>
            {e}
          </FilterChip>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto" role="group" aria-label="İlçe filtresi">
        {[
          ['tumu', 'Tümü'],
          ['battalgazi', 'Battalgazi'],
          ['darende', 'Darende'],
        ].map(([v, e]) => (
          <DistrictChip key={v} on={ilce === v} onClick={() => setIlce(v!)}>
            {e}
          </DistrictChip>
        ))}
      </div>
      <Segmented
        ariaLabel="Görünüm (koyu)"
        secenekler={[
          { value: 'takvim', label: 'Takvim' },
          { value: 'liste', label: 'Liste' },
        ]}
      />
    </div>
  )
}

export function AcikSecimler() {
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        tone="light"
        ariaLabel="Görünüm (açık)"
        secenekler={[
          { value: 'takvim', label: 'Takvim' },
          { value: 'liste', label: 'Liste' },
        ]}
      />
      <Tabs
        ariaLabel="Program"
        sekmeler={[
          { value: 'kuran', label: "Kur'an-ı Kerim" },
          { value: 'universite', label: 'Üniversite' },
          { value: 'lise', label: 'Lise' },
        ]}
      >
        {(aktif) => <p data-testid="sekme-icerik">İçerik: {aktif}</p>}
      </Tabs>
    </div>
  )
}

// `?ornek=a|b` paneli: DetailPanel + useQueryPanel'in e2e fikstürü (ders ve medrese panelleri görev 09/10'da aynı iskeleti kullanır).
export function OrnekPanel() {
  const { deger, ac, kapat } = useQueryPanel('ornek', ['a', 'b'])
  const baslikKimligi = useId()
  return (
    <div className="flex gap-3">
      <Button variant="ink" size="sm" onClick={() => ac('a')}>
        Paneli aç (a)
      </Button>
      <Button variant="ink" size="sm" onClick={() => ac('b')}>
        Geniş paneli aç (b)
      </Button>
      <DetailPanel acik={deger !== null} onKapat={kapat} baslikKimligi={baslikKimligi} genis={deger === 'b'} gorsel={{ src: null, alt: '' }}>
        <h2 id={baslikKimligi} className="font-serif text-[26px] font-semibold leading-[1.15] md:text-[32px]">
          Örnek panel {deger}
        </h2>
        <a href="#ornek-baglanti" className="underline">
          İlk bağlantı
        </a>
        <button type="button" className="self-start underline">
          Son düğme
        </button>
      </DetailPanel>
    </div>
  )
}
