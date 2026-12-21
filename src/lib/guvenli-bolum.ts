// Bölüm yalıtımı (docs/12 → "Dayanıklı gösterim" madde 6): bir bölümün veri yükleyicisi hata verirse bölüm çizilmez (null), hata günlüğe
// yazılır, sayfanın geri kalanı çizilir. Günlüğe yalnızca bölüm adı ve hata iletisi girer; konum ve kişisel veri yazılmaz.
export async function guvenliBolum<T>(ad: string, yukle: () => Promise<T>): Promise<T | null> {
  try {
    return await yukle()
  } catch (hata) {
    console.error(`[bölüm] ${ad} okunamadı`, hata instanceof Error ? hata.message : '')
    return null
  }
}

// Düzen gibi her zaman bir değer gereken okumalar için: hatada verilen yedek kullanılır.
export async function guvenliOku<T>(ad: string, yukle: () => Promise<T>, yedek: T): Promise<T> {
  return (await guvenliBolum(ad, yukle)) ?? yedek
}
