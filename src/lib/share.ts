export type PaylasimSonucu = 'paylasildi' | 'kopyalandi' | 'basarisiz'

type PaylasimVerisi = { url: string; title?: string }

type Ortam = {
  share?: (veri: PaylasimVerisi) => Promise<void>
  yaz?: (metin: string) => Promise<void>
}

function tarayiciOrtami(): Ortam {
  if (typeof navigator === 'undefined') return {}
  return {
    share: typeof navigator.share === 'function' ? (v) => navigator.share(v) : undefined,
    yaz: navigator.clipboard ? (m) => navigator.clipboard.writeText(m) : undefined,
  }
}

// docs/04-sayfalar/00 → "Paylaş": `navigator.share` varsa onu kullanır; yoksa bağlantıyı panoya kopyalar.
// Kullanıcı paylaşım penceresini kapatırsa (AbortError) kopyalamaya düşülmez ve 'basarisiz' döner; çağıran bildirim göstermez.
export async function paylas(veri: PaylasimVerisi, ortam: Ortam = tarayiciOrtami()): Promise<PaylasimSonucu> {
  if (ortam.share) {
    try {
      await ortam.share(veri)
      return 'paylasildi'
    } catch (hata) {
      if (hata instanceof DOMException && hata.name === 'AbortError') return 'basarisiz'
      // Paylaşım başka nedenle başarısızsa kopyalamaya düşülür.
    }
  }
  if (ortam.yaz) {
    try {
      await ortam.yaz(veri.url)
      return 'kopyalandi'
    } catch {
      return 'basarisiz'
    }
  }
  return 'basarisiz'
}
