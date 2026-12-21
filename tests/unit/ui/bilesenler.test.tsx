import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button } from '@/components/ui/Button'
import { CategoryLabel, DUYURU_KATEGORILERI } from '@/components/ui/CategoryLabel'
import { DateBadge } from '@/components/ui/DateBadge'
import { DistrictChip, FilterChip } from '@/components/ui/FilterChip'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Glass, GlassDark } from '@/components/ui/Glass'
import { IconButton } from '@/components/ui/IconButton'
import { Optional, bosMu } from '@/components/ui/Optional'
import { Photo } from '@/components/ui/Photo'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Segmented } from '@/components/ui/Segmented'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tabs } from '@/components/ui/Tabs'
import { Tag } from '@/components/ui/Tag'

// Sayfa içi bağlantı next-intl `Link`'idir (dil öneki için sağlayıcı gerekir).
const html = (oge: ReactElement, locale: 'tr' | 'ar' = 'tr') =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={{}}>
      {oge}
    </NextIntlClientProvider>,
  )

describe('Button', () => {
  it('href yoksa type=button olan bir düğme çizer', () => {
    const m = html(<Button>Detaylar</Button>)
    expect(m).toMatch(/^<button type="button"/)
    expect(m).toContain('Detaylar')
  })

  it('sayfa içi adres bağlantı, tel: ve https: düz bağlantı olur', () => {
    // Adres öneksiz yazılır; dil öneki Link ekler ve ikinci kez eklenmez.
    expect(html(<Button href="/programlar">Programlar</Button>)).toMatch(/^<a [^>]*href="\/tr\/programlar"/)
    expect(html(<Button href="/programlar">Programlar</Button>, 'ar')).toMatch(/^<a [^>]*href="\/ar\/programlar"/)
    expect(html(<Button href="/programlar">Programlar</Button>)).not.toContain('/tr/tr/')
    // `/api/…` uç noktaları dil öneki almaz (Haritada Aç → /api/harita/<kısa-ad>)
    expect(html(<Button href="/api/harita/merkez">Haritada Aç</Button>)).toMatch(/^<a [^>]*href="\/api\/harita\/merkez"/)
    expect(html(<Button href="/api/harita/merkez">Haritada Aç</Button>, 'ar')).not.toContain('/ar/api')
    expect(html(<Button href="tel:+900000000000">Ara</Button>)).toContain(
      'href="tel:+900000000000"',
    )
  })

  it('varyant ve boyut tasarımdaki sınıfları verir; simgeler süstür', () => {
    const m = html(
      <Button variant="gold" size="sm" iconEnd="arrow">
        Devam
      </Button>,
    )
    expect(m).toContain('bg-gold')
    expect(m).toContain('h-12')
    expect(m).toContain('href="/icons.svg#i-arrow"')
    expect(m).toContain('rtl:-scale-x-100')
  })
})

describe('IconButton', () => {
  it('erişilebilir adı aria-label olarak taşır', () => {
    expect(html(<IconButton icon="search" label="Ara" />)).toContain('aria-label="Ara"')
  })
})

describe('çipler', () => {
  it('FilterChip ve DistrictChip aria-pressed ile durumu bildirir', () => {
    expect(html(<FilterChip on>Haftalık</FilterChip>)).toContain('aria-pressed="true"')
    expect(html(<FilterChip>Aylık</FilterChip>)).toContain('aria-pressed="false"')
    expect(html(<DistrictChip on>Darende</DistrictChip>)).toContain('bg-gold')
  })
})

describe('Segmented ve Tabs', () => {
  it('Segmented radiogroup, ilk seçenek seçili ve tek tabindex=0', () => {
    const m = html(
      <Segmented
        ariaLabel="Görünüm"
        secenekler={[
          { value: 'a', label: 'Takvim' },
          { value: 'b', label: 'Liste' },
        ]}
      />,
    )
    expect(m).toContain('role="radiogroup"')
    expect(m).toContain('aria-label="Görünüm"')
    expect(m.match(/aria-checked="true"/g)).toHaveLength(1)
    expect(m.match(/tabindex="0"/g)).toHaveLength(1)
  })

  it('Tabs tablist/tab/tabpanel ilişkisini kurar', () => {
    const m = html(
      <Tabs
        ariaLabel="Program"
        defaultValue="lise"
        sekmeler={[
          { value: 'kuran', label: 'Kur’an-ı Kerim' },
          { value: 'lise', label: 'Lise' },
        ]}
      >
        {(aktif) => <span>{aktif}</span>}
      </Tabs>,
    )
    expect(m).toContain('role="tablist"')
    expect(m).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*aria-controls="[^"]+"/)
    expect(m).toContain('role="tabpanel"')
    expect(m).toContain('<span>lise</span>')
  })
})

describe('etiketler ve rozetler', () => {
  it('CategoryLabel her kategori için tema belirteçlerini kullanır', () => {
    for (const k of DUYURU_KATEGORILERI) {
      const m = html(
        <CategoryLabel variant="ncat" kategori={k}>
          {k}
        </CategoryLabel>,
      )
      expect(m).toContain(`bg-cat-${k}-bg`)
      expect(m).toContain(`text-cat-${k}`)
    }
    expect(html(<CategoryLabel variant="cat">Duyuru</CategoryLabel>)).toContain('text-gold-ink')
    expect(html(<CategoryLabel variant="dtag">Etiket</CategoryLabel>)).toContain('text-gold')
  })

  it('StatusBadge iki ton, Tag uzun kelimeyi kırar', () => {
    expect(html(<StatusBadge>Kayıtlar açık</StatusBadge>)).toContain('bg-ok-bg')
    expect(html(<StatusBadge tone="warm">Veli onayıyla</StatusBadge>)).toContain('#F3E6CF')
    expect(html(<Tag>Etiket</Tag>)).toContain('wrap-anywhere')
  })

  it('DateBadge makine okunur tarih taşır', () => {
    const m = html(<DateBadge gun="27" ay="Eki" dateTime="2026-10-27" />)
    expect(m).toContain('<time dateTime="2026-10-27"')
    expect(m).toContain('bg-cream')
  })
})

describe('başlık ve yüzeyler', () => {
  it('SectionHeader boş eyebrow, giriş ve eylemi hiç çizmez', () => {
    const m = html(<SectionHeader title="Başlık" eyebrow="" intro={null} />)
    expect(m).toContain('<h2')
    expect(m).toContain('Başlık')
    expect(m).not.toContain('<p')
    expect(m).not.toContain('undefined')
  })

  it('SectionHeader doluyken eyebrow, giriş ve eylemi çizer', () => {
    const m = html(
      <SectionHeader
        eyebrow="Üst"
        title="Başlık"
        intro="Giriş"
        action={<button type="button">Tümü</button>}
        tone="dark"
      />,
    )
    expect(m).toContain('Üst')
    expect(m).toContain('Giriş')
    expect(m).toContain('text-white/80')
    expect(m).toContain('Tümü')
  })

  it('Eyebrow koyu zeminde altın, açık zeminde gold-ink', () => {
    expect(html(<Eyebrow>Üst</Eyebrow>)).toContain('text-gold')
    expect(html(<Eyebrow tone="light">Üst</Eyebrow>)).toContain('text-gold-ink')
  })

  it('Glass / GlassDark yardımcı sınıflarını ve etiketi uygular', () => {
    expect(html(<Glass as="section">x</Glass>)).toMatch(/^<section class="glass"/)
    expect(html(<GlassDark>x</GlassDark>)).toContain('glass-dark')
  })
})

describe('Optional', () => {
  it('boş değerlerde hiçbir şey çizmez', () => {
    for (const bos of [null, undefined, '', '   ', [], Number.NaN]) {
      expect(bosMu(bos)).toBe(true)
      expect(html(<Optional value={bos as string}>{(d) => <p>{String(d)}</p>}</Optional>)).toBe('')
    }
  })

  it('dolu değerde çocuğu değerle çizer; 0 ve false boş sayılmaz', () => {
    expect(html(<Optional value="Merhaba">{(d) => <p>{d}</p>}</Optional>)).toBe('<p>Merhaba</p>')
    expect(bosMu(0)).toBe(false)
    expect(bosMu(false)).toBe(false)
  })
})

describe('Photo', () => {
  it('adres yoksa yalnızca zemin rengiyle kutuyu çizer', () => {
    const m = html(<Photo alt="" className="h-10" />)
    expect(m).toContain('bg-night-3')
    expect(m).not.toContain('<img')
  })

  it('adres varsa alt metinli next/image çizer; odak noktası konuma dönüşür', () => {
    const m = html(<Photo src="/varsayilan/medrese.webp" alt="Medrese" focalX={62.4} focalY={40} />)
    expect(m).toContain('alt="Medrese"')
    expect(m).toContain('--konum-masaustu:62% 40%')
  })

  it('tasarım konumu odak noktasından önce gelir', () => {
    const m = html(
      <Photo
        src="/varsayilan/medrese.webp"
        alt=""
        focalX={10}
        focalY={10}
        tasarimKonumu={{ masaustu: 'right top', telefon: '64% 30%' }}
      />,
    )
    expect(m).toContain('--konum-masaustu:right top')
    expect(m).toContain('--konum-telefon:64% 30%')
  })
})
