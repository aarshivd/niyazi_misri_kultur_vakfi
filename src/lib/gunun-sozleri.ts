// Günün ayeti, hadisi ve vecizesi (docs/06 → Günün sözleri seçim kuralı; docs/04-sayfalar/01-ana-sayfa.md bölüm 1 ve 8). Saf modül.
// Kural: tür başına `date = bugün` olan kayıt; yoksa o türün en son eklenen kaydı (`sozler` en yeniden eskiye sıralı gelir).
import type { Dil } from './dil-kodlari'
import type { PublicSoz } from './public-dto'
import { gunKismi } from './tarih'

function sec(sozler: readonly PublicSoz[], bugun: string): PublicSoz | null {
  return sozler.find((s) => s.date !== null && gunKismi(s.date) === bugun) ?? sozler[0] ?? null
}

export type GununSozleri = {
  /** Ana gösterim kartı: `showInHero` işaretli vecize; çevirisi seçili dilde yoksa günün ayeti (`tur: 'ayet'`). Hiçbiri yoksa null (kart gizli). */
  hero: { tur: 'vecize' | 'ayet'; soz: PublicSoz } | null
  ayet: PublicSoz | null
  hadis: PublicSoz | null
  /** "Risale-i Nur'dan" kartı: `showInHero` işaretli olmayan vecize. */
  risale: PublicSoz | null
}

export function gununSozleri(sozler: readonly PublicSoz[], bugun: string, dil: Dil): GununSozleri {
  const turu = (tur: PublicSoz['kind'], heroMu?: boolean) =>
    sozler.filter((s) => s.kind === tur && (heroMu === undefined || s.showInHero === heroMu))
  const ayet = sec(turu('ayet'), bugun)
  const vecize = sec(turu('vecize', true), bugun)

  let hero: GununSozleri['hero'] = null
  if (vecize && vecize.text.lang === dil) hero = { tur: 'vecize', soz: vecize }
  else if (vecize && ayet?.arabicText) hero = { tur: 'ayet', soz: ayet }
  else if (vecize) hero = { tur: 'vecize', soz: vecize } // çevirisi yok ama ayet de yok: Türkçe vecize (lang="tr" ile) yine de gösterilir
  // `showInHero` işaretli vecize hiç yoksa kart gizlenir (Site durumu: `vecize-yok`).

  return {
    hero,
    ayet,
    hadis: sec(turu('hadis'), bugun),
    risale: sec(turu('vecize', false), bugun),
  }
}
