import type { TaskConfig } from 'payload'
import { isKaydet } from '@/lib/sistem-durumu'
import { duyuruBildirimiGonder } from '@/lib/bildirim/duyuru-gonder'

// Duyuru bildirimi (Web Push, docs/08). Kancadan kuyruğa girer (`hooks/bildirim-kuyrugu.ts`); gönderim ve "yalnızca bir kez" kuralı
// `lib/bildirim/duyuru-gonder.ts`'te. Çıktı günlük içindir: abonelik adresi veya metin taşımaz, yalnızca sayılar.
export const bildirimGonder: TaskConfig<{ input: { duyuruId: string }; output: Record<string, never> }> = {
  slug: 'bildirimGonder',
  label: 'Duyuru bildirimi gönder',
  inputSchema: [{ name: 'duyuruId', type: 'text', required: true }],
  handler: async ({ input, req }) => {
    const ozet = await duyuruBildirimiGonder(req.payload, input.duyuruId)
    req.payload.logger.info(`Duyuru bildirimi: ${JSON.stringify(ozet)}`)
    await isKaydet(req.payload, 'notifications', { ok: true, mesaj: 'Duyuru bildirimi işlendi' })
    return { output: {} }
  },
}
