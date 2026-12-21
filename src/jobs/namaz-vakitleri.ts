import type { TaskConfig } from 'payload'
import { isKaydet } from '@/lib/sistem-durumu'
import { eksikleriTamamla } from '@/lib/vakitler/tamamla'

// Namaz vakitleri (docs/08 → "İş planı"): Diyanet'ten gelecek ay (ayın 20/21/22'sinde 4'er yer) ve her gün bugün/yarın eksik kontrolü (Aladhan yedeği).
// 00.05'te (İstanbul) kuyruğa girer; `jobs.autoRun` çalıştırır. Yedek tetikleyici `/api/cron/namaz-vakitleri` (Coolify, 00.20) aynı işi yapar.
// Yazmalar `{ disableRevalidate, fromJob }` taşır: vakitler sayfa HTML'inde değil `/api/vakitler`'de olduğundan sayfa yenilemesi gerekmez.
export const namazVakitleri: TaskConfig<{ input: Record<string, never>; output: Record<string, never> }> = {
  slug: 'namazVakitleri',
  label: 'Namaz vakitlerini al',
  schedule: [{ cron: '5 21 * * *', queue: 'default' }],
  handler: async ({ req }) => {
    const ozet = await eksikleriTamamla(req.payload)
    req.payload.logger.info(
      `[namaz-vakitleri] Diyanet: ${ozet.diyanet.length} yer, Aladhan: ${ozet.aladhan.length} yer, eksik: ${ozet.eksik.length} yer` +
        (ozet.eksik.length > 0 ? ` (${ozet.eksik.join(', ')})` : ''),
    )
    await isKaydet(req.payload, 'prayerTimes', {
      ok: ozet.eksik.length === 0,
      mesaj: `Diyanet: ${ozet.diyanet.length} yer, Aladhan: ${ozet.aladhan.length} yer, eksik: ${ozet.eksik.length} yer`,
    })
    return { output: {} }
  },
}
