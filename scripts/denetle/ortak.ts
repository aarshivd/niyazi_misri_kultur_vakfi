// Denetim betikleri için ortak altyapı (docs/10 → "Denetim betikleri"). Betikler çalışan uygulamanın yanıtlarını denetler:
// `DENETLE_URL` verilmemişse kendi sunucusunu açar (`pnpm start:test`, 3100; önce `pnpm build`), `/api/saglik` 200 olunca tarar, bitince kapatır.
// Node'un yerel TypeScript desteğiyle çalışır: yalnızca silinebilir tür sözdizimi, içe aktarmalarda `.ts` uzantısı.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

export const KOK = process.cwd()
const PORT = 3100
export const VARSAYILAN_ADRES = `http://127.0.0.1:${PORT}`

export type Sunucu = { url: string; kapat: () => Promise<void> }

async function saglikBekle(url: string, sureMs: number): Promise<void> {
  const bitis = Date.now() + sureMs
  let sonHata = ''
  while (Date.now() < bitis) {
    try {
      const yanit = await fetch(`${url}/api/saglik`)
      if (yanit.status === 200) return
      sonHata = `HTTP ${yanit.status}`
    } catch (hata) {
      sonHata = hata instanceof Error ? hata.message : String(hata)
    }
    await new Promise((coz) => setTimeout(coz, 1000))
  }
  throw new Error(`Sunucu ${Math.round(sureMs / 1000)} sn içinde hazır olmadı (${sonHata}).`)
}

export async function sunucuAc(): Promise<Sunucu> {
  const verilen = process.env.DENETLE_URL?.trim().replace(/\/+$/, '')
  if (verilen) {
    await saglikBekle(verilen, 30_000)
    return { url: verilen, kapat: async () => {} }
  }
  if (!existsSync(path.join(KOK, '.next', 'BUILD_ID'))) {
    throw new Error('Üretim derlemesi yok: önce `pnpm build` çalıştırın (veya çalışan bir sunucu için DENETLE_URL verin).')
  }
  const sunucu = spawn('pnpm', ['start:test'], { cwd: KOK, shell: true, stdio: 'ignore' })
  const kapat = async () => {
    if (sunucu.pid === undefined) return
    if (process.platform === 'win32') {
      // Windows'ta kabuk altındaki süreç ağacı birlikte kapatılır.
      await new Promise<void>((coz) => spawn('taskkill', ['/pid', String(sunucu.pid), '/T', '/F'], { stdio: 'ignore' }).on('exit', () => coz()))
    } else {
      sunucu.kill('SIGTERM')
    }
  }
  try {
    await saglikBekle(VARSAYILAN_ADRES, 180_000)
  } catch (hata) {
    await kapat()
    throw hata
  }
  return { url: VARSAYILAN_ADRES, kapat }
}

export type Yanit = { durum: number; metin: string; baslik: Headers }

export async function getir(url: string, basliklar: Record<string, string> = {}): Promise<Yanit> {
  const yanit = await fetch(url, { headers: basliklar, redirect: 'manual' })
  return { durum: yanit.status, metin: await yanit.text(), baslik: yanit.headers }
}

// JSON gövdeli POST (yönlendirmeler izlenmez); gövde ve yanıt başlıkları döner.
export async function gonder(url: string, govde: unknown, basliklar: Record<string, string> = {}): Promise<Yanit> {
  const yanit = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...basliklar },
    body: JSON.stringify(govde),
    redirect: 'manual',
  })
  return { durum: yanit.status, metin: await yanit.text(), baslik: yanit.headers }
}

export function bayrakVarMi(ad: string): boolean {
  return process.argv.slice(2).includes(ad)
}
