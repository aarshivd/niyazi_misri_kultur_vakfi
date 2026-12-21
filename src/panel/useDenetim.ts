'use client'

// Denetim kutusu ve yayın onayı penceresinin ortak girdisi: açık kaydın alan yapılandırması, formun anlık değeri, açık dil, rol ve yayındaki sürüm.
// Motor çağrısı (`yerelDenetle`) aynıdır; yalnızca ne zaman çalıştığı farklıdır (kutu: gecikmeli, onay penceresi: tıklama anında).
import { useAllFormFields, useAuth, useConfig, useDocumentInfo, useLocale } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { bosDizileriTamamla } from '@/lib/denetim/form-verisi'
import { denetle } from '@/lib/denetim/motor'
import type { Belge, Bulgu } from '@/lib/denetim/tipler'
import { tarayiciCozucusu } from './denetim-cozucu'

export type DenetimGirdisi = {
  kayit: string | undefined
  koleksiyon: string | undefined
  tekil: string | undefined
  id: string | number | undefined
  yapilandirma: GezginAlan[]
  dil: string
  cevirmen: boolean
  yayindaki: Belge | null
  // Formun ANLIK değeri (boş diziler tamamlanmış).
  veri: Belge
}

export function useDenetimGirdisi(): DenetimGirdisi {
  const [alanlar] = useAllFormFields()
  const { collectionSlug, globalSlug, id } = useDocumentInfo()
  const { code: dil } = useLocale()
  const { getEntityConfig } = useConfig()
  const { user } = useAuth()
  const cevirmen = (user as { role?: string } | null)?.role === 'translator'
  const kayit = collectionSlug ?? globalSlug

  const yapilandirma = useMemo(() => {
    const e = collectionSlug ? getEntityConfig({ collectionSlug }) : globalSlug ? getEntityConfig({ globalSlug }) : undefined
    return (e?.fields ?? []) as unknown as GezginAlan[]
  }, [collectionSlug, globalSlug, getEntityConfig])

  const veri = useMemo(() => bosDizileriTamamla(yapilandirma, reduceFieldsToValues(alanlar, true) as Belge), [alanlar, yapilandirma])

  // Yayındaki sürüm ("alan değişti mi?" karşılaştırmaları): kayıt değişince bir kez okunur; çevirmen okumaz.
  const [yayindaki, setYayindaki] = useState<Belge | null>(null)
  useEffect(() => {
    if (cevirmen || !kayit) return
    const adres = collectionSlug
      ? id
        ? `/api/${collectionSlug}/${id}?draft=false&locale=all&fallback-locale=false&depth=0&trash=true`
        : null
      : `/api/globals/${globalSlug}?draft=false&locale=all&fallback-locale=false&depth=0`
    if (!adres) return
    let iptal = false
    void fetch(adres, { credentials: 'include' })
      .then((y) => (y.ok ? y.json() : null))
      .then((belge: Belge | null) => {
        if (!iptal) setYayindaki(belge && belge._status === 'published' ? belge : null)
      })
      .catch(() => undefined)
    return () => {
      iptal = true
    }
  }, [cevirmen, kayit, collectionSlug, globalSlug, id])

  return { kayit, koleksiyon: collectionSlug, tekil: globalSlug, id, yapilandirma, dil, cevirmen, yayindaki, veri }
}

// Açık dilin (ve yerelleştirilmemiş alanların) bulguları, tarayıcıda. Çevirmen yalnızca saf kuralları görür: sunucuya bağlı denetimler ve yayındaki sürüm okunmaz.
export async function yerelDenetle(g: DenetimGirdisi, veri: Belge = g.veri): Promise<Bulgu[]> {
  if (!g.kayit || g.yapilandirma.length === 0) return []
  return denetle({
    alanlar: g.yapilandirma,
    veri,
    kayit: g.kayit,
    baglam: { dil: g.dil, simdi: new Date().toISOString(), yayindaki: g.cevirmen ? null : g.yayindaki, ...(g.cevirmen ? {} : { cozucu: tarayiciCozucusu() }) },
  })
}

// Her render'da güncel kalan değer; olay işleyicileri eski değeri yakalamasın.
export function useGuncel<T>(deger: T): { current: T } {
  const ref = useRef(deger)
  useEffect(() => {
    ref.current = deger
  })
  return ref
}

// Gecikmeli (yazı yazılırken her tuşta çalışmayan) bulgular: denetim kutusu ve yayın düğmesinin pasif görünümü aynı sonucu kullanır. Hesaplanana kadar null.
export function useGecikmeliBulgular(g: DenetimGirdisi, ms = 500): Bulgu[] | null {
  const [gecikmeliVeri, setGecikmeliVeri] = useState(g.veri)
  useEffect(() => {
    const zamanlayici = setTimeout(() => setGecikmeliVeri(g.veri), ms)
    return () => clearTimeout(zamanlayici)
  }, [g.veri, ms])

  const [bulgular, setBulgular] = useState<Bulgu[] | null>(null)
  useEffect(() => {
    let iptal = false
    void yerelDenetle(g, gecikmeliVeri)
      .then((sonuc) => {
        if (!iptal) setBulgular(sonuc)
      })
      .catch(() => {
        if (!iptal) setBulgular([])
      })
    return () => {
      iptal = true
    }
    // `g` her render'da yeni nesnedir; bağımlılıklar yalnızca denetimi değiştirenlerdir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gecikmeliVeri, g.kayit, g.dil, g.cevirmen, g.yayindaki, g.yapilandirma])
  return bulgular
}
