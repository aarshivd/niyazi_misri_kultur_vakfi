// Site durumu kontrollerinin tam listesi (docs/12 → "Kontroller" tablosunun her satırı; `tests/unit/site-durumu.test.ts` eşitliği denetler).
import { BAGLANTI_KONTROLLERI } from './baglanti'
import { DIL_KONTROLLERI } from './dil'
import { GORSEL_KONTROLLERI } from './gorsel'
import { ICERIK_KONTROLLERI } from './icerik'
import { KAYIT_KONTROLLERI } from './kayit'
import { SISTEM_KONTROLLERI } from './sistem'
import type { Kontrol } from '../tipler'

export const KONTROLLER: Kontrol[] = [
  ...KAYIT_KONTROLLERI,
  ...ICERIK_KONTROLLERI,
  ...GORSEL_KONTROLLERI,
  ...BAGLANTI_KONTROLLERI,
  ...DIL_KONTROLLERI,
  ...SISTEM_KONTROLLERI,
]
