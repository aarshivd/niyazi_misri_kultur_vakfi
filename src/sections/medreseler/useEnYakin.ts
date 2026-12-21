'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  EnYakinHata,
  enYakinGetir,
  hatayiOku,
  sonucuOku,
  sonucuSakla,
  sonucuTemizle,
  type EnYakinHatasi,
  type EnYakinSonuc,
} from '@/lib/en-yakin-istemci'

type Okunan = { sonuc: EnYakinSonuc[] | null; hata: EnYakinHatasi | null }

// Medreseler sayfasındaki "Bana en yakın" durumu (docs/04 → "Bana en yakın"). `sessionStorage` yalnızca bağlandıktan sonra (useEffect)
// okunur: ilk çizim sunucuyla aynıdır (sıralama yok, hata yok), hidrasyon uyuşmazlığı olmaz. Konum yalnızca `getir()` ile, yani
// kullanıcı dokunuşuyla istenir; `?yakin=1` ile gelindiğinde taze sonuç yoksa kendiliğinden istenmez.
export function useEnYakin(yakinIstendi: boolean): {
  km: ReadonlyMap<string, number> | null
  yukleniyor: boolean
  hata: EnYakinHatasi | null
  getir: () => Promise<boolean>
  temizle: () => void
} {
  // Depodan okunan durum (yalnızca `yakinIstendi` iken geçerli) ve bu sayfada düğmeyle yapılan denemenin hatası ayrı tutulur.
  const [okunan, setOkunan] = useState<Okunan | null>(null)
  const [getirHatasi, setGetirHatasi] = useState<EnYakinHatasi | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)
  const suruyor = useRef(false)
  // `hatayiOku()` siler; Strict Mode'daki ikinci effect çalışmasında bilgi kaybolmasın diye burada tutulur.
  const saklananHata = useRef<EnYakinHatasi | null>(null)

  useEffect(() => {
    if (!yakinIstendi) {
      saklananHata.current = null
      return
    }
    const hata = hatayiOku()
    if (hata) saklananHata.current = hata
    // Ana sayfada izin reddedilmişti: sıralama yok, açıklama var. Aksi hâlde taze sonuç varsa uygulanır.
    const durum: Okunan = saklananHata.current ? { sonuc: null, hata: saklananHata.current } : { sonuc: sonucuOku(), hata: null }
    // Harici sistemden (sessionStorage) bağlandıktan sonra okuma: hidrasyon uyuşmazlığı olmasın diye ilk çizimde okunamaz.
    // Depo okunamıyorsa (site verisi engelli) bu sayfada `getir()` ile alınmış sonuç korunur; depo boş diye silinmez.
    setOkunan((onceki) => (durum.sonuc === null && durum.hata === null && onceki?.sonuc ? onceki : durum))
  }, [yakinIstendi])

  const getir = useCallback(async (): Promise<boolean> => {
    if (suruyor.current) return false
    suruyor.current = true
    setYukleniyor(true)
    setGetirHatasi(null)
    try {
      const yeni = await enYakinGetir()
      sonucuSakla(yeni)
      saklananHata.current = null
      setOkunan({ sonuc: yeni, hata: null })
      return true
    } catch (e) {
      setGetirHatasi(e instanceof EnYakinHata ? e.kod : 'hata')
      return false
    } finally {
      suruyor.current = false
      setYukleniyor(false)
    }
  }, [])

  const temizle = useCallback(() => {
    sonucuTemizle()
    saklananHata.current = null
    setOkunan(null)
    setGetirHatasi(null)
  }, [])

  const sonuc = yakinIstendi ? (okunan?.sonuc ?? null) : null
  const km = useMemo(() => (sonuc ? new Map(sonuc.map((s) => [s.slug, s.km] as const)) : null), [sonuc])
  const hata = getirHatasi ?? (yakinIstendi ? (okunan?.hata ?? null) : null)

  return { km, yukleniyor, hata, getir, temizle }
}
