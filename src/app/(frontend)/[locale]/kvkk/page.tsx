import type { Metadata } from 'next'
import { YasalSayfa, yasalMetadata } from '@/sections/yasal/YasalSayfa'

export const revalidate = 3600

type Parametreler = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Parametreler): Promise<Metadata> {
  return yasalMetadata((await params).locale, 'kvkk')
}

export default async function KvkkSayfasi({ params }: Parametreler) {
  return <YasalSayfa locale={(await params).locale} anahtar="kvkk" />
}
