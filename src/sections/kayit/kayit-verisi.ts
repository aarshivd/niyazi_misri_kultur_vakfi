// Kayıt ve İletişim sayfasının istemciye giden dar verisi (docs/04-sayfalar/07). Ham Payload belgesi gitmez; yalnızca çizimin gerektirdiği alanlar.
// Sorumlunun adı ve numarası DTO'da yayın onayına göre zaten boş gelir (`toPublicIletisim`); burada yalnızca olduğu gibi taşınır.
import type { PublicIletisim, PublicProgram } from '@/lib/public-dto'

export type DilliMetin = { text: string; lang: string }

export type KayitProgramiVerisi = {
  key: string
  title: DilliMetin
  status: 'open' | 'closed'
  statusText: DilliMetin | null
  statusTone: 'ok' | 'warm'
  deadline: string | null
  showHousingItem: boolean
  showParentItem: boolean
  registrationNote: DilliMetin | null
}

export type KayitSorumlusuVerisi = {
  programs: string[]
  regions: string[]
  role: DilliMetin
  personName: string
  areaText: DilliMetin | null
  hours: DilliMetin | null
  messageTemplate: DilliMetin | null
  phone: string
  whatsapp: string
}

export type GenelHatVerisi = { phone: string; whatsapp: string }

export function kayitProgramiVerisi(p: PublicProgram): KayitProgramiVerisi {
  return {
    key: p.key,
    title: p.title,
    status: p.status,
    statusText: p.statusText,
    statusTone: p.statusTone === 'warm' ? 'warm' : 'ok',
    deadline: p.deadline,
    showHousingItem: p.showHousingItem,
    showParentItem: p.showParentItem,
    registrationNote: p.registrationNote,
  }
}

export function kayitSorumlusuVerisi(i: PublicIletisim): KayitSorumlusuVerisi {
  return {
    programs: i.programs,
    regions: i.regions,
    role: i.role,
    personName: i.personName,
    areaText: i.areaText,
    hours: i.hours,
    messageTemplate: i.messageTemplate,
    phone: i.phone,
    whatsapp: i.whatsapp,
  }
}
