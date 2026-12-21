// Koddaki öntanımlı arayüz metinleri (`src/messages/<dil>.json`): panel doğrulaması (yer tutucu, etiket, uzunluk), Arayüz metinleri ekranının "öntanımlı metin" gösterimi
// ve gezgin bunları kullanır. Beş dil dosyası STATİK içe aktarılır: denetim kutusu tarayıcıda da çalıştığından dinamik `import()` yolu yoktur (yalnızca panel paketine girer).
import ar from '@/messages/ar.json'
import en from '@/messages/en.json'
import ku from '@/messages/ku.json'
import tr from '@/messages/tr.json'
import zza from '@/messages/zza.json'
import { ARAYUZ_ANAHTARLARI } from './arayuz-anahtarlari'
import type { Dil } from './dil-kodlari'
import { mesajBul, type MesajAgaci } from './mesajlar'

const DOSYALAR: Record<Dil, MesajAgaci> = { tr, en, ar, ku, zza } as Record<Dil, MesajAgaci>

/** Bir dildeki öntanımlı metin; o dilde yoksa Türkçesi (arayüzde de eksik çeviri Türkçeye düşer). Anahtar yoksa undefined. */
export function varsayilanMetin(anahtar: string, dil: string): string | undefined {
  const dilDosyasi = (DOSYALAR as Record<string, MesajAgaci | undefined>)[dil]
  return (dilDosyasi ? mesajBul(dilDosyasi, anahtar) : undefined) ?? mesajBul(DOSYALAR.tr, anahtar)
}

/** Anahtarın ad alanı (`home.hero.lead` → `home`): gezgin gruplaması. */
export function adAlani(anahtar: string): string {
  return anahtar.split('.')[0] ?? anahtar
}

/** Bütün anahtarlar, ad alanına ve ada göre sıralı. */
export function tumAnahtarlar(): string[] {
  return [...ARAYUZ_ANAHTARLARI].sort((a, b) => a.localeCompare(b, 'tr'))
}
