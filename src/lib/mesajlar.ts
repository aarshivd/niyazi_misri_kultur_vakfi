// Arayüz mesajlarının birleştirilmesi (docs/07 → "Arayüz metinleri", docs/12 → "Arayüz metinleri").
// Sıra, sağdaki kazanır: trÖntanımlı ← trDeğişiklik ← LÖntanımlı ← LDeğişiklik.
export type MesajAgaci = { [anahtar: string]: string | MesajAgaci }

function nesneMi(deger: unknown): deger is MesajAgaci {
  return typeof deger === 'object' && deger !== null && !Array.isArray(deger)
}

// Yalnızca düz nesneler iç içe birleşir; metin ve dizi üzerine yazar. Boş metin "çevrilmemiş" sayılmaz, o da kazanır:
// eksik çeviri anahtarın olmamasıdır, boş değer panelde doğrulamada zaten engellenir.
export function derinBirlestir(taban: MesajAgaci, ust: MesajAgaci): MesajAgaci {
  const sonuc: MesajAgaci = { ...taban }
  for (const [anahtar, deger] of Object.entries(ust)) {
    const onceki = sonuc[anahtar]
    sonuc[anahtar] = nesneMi(onceki) && nesneMi(deger) ? derinBirlestir(onceki, deger) : deger
  }
  return sonuc
}

export function mesajlariBirlestir(katmanlar: {
  trVarsayilan: MesajAgaci
  trDegisiklik?: MesajAgaci
  dilVarsayilan?: MesajAgaci
  dilDegisiklik?: MesajAgaci
}): MesajAgaci {
  return [katmanlar.trDegisiklik, katmanlar.dilVarsayilan, katmanlar.dilDegisiklik].reduce<MesajAgaci>(
    (birlesik, katman) => (katman ? derinBirlestir(birlesik, katman) : birlesik),
    katmanlar.trVarsayilan,
  )
}

// 'a.b.c' yolundaki metni döndürür; yoksa veya metin değilse undefined.
export function mesajBul(mesajlar: MesajAgaci, yol: string): string | undefined {
  let simdiki: string | MesajAgaci | undefined = mesajlar
  for (const parca of yol.split('.')) {
    if (!nesneMi(simdiki)) return undefined
    simdiki = simdiki[parca]
  }
  return typeof simdiki === 'string' ? simdiki : undefined
}

// Ham anahtar adı hiçbir dilde görünmez (docs/07): bulunamayan veya biçimlenemeyen mesaj için önce Türkçe
// öntanımlı metin, o da yoksa boş metin. `trMesajlari` Türkçe birleşik mesajlardır.
export function mesajYedegi(trMesajlari: MesajAgaci, anahtar: string): string {
  return mesajBul(trMesajlari, anahtar) ?? ''
}
