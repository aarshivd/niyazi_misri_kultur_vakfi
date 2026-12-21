// İstek gövdesini en çok `enFazla` bayt olarak okur; aşarsa akışı keser ve null döner (herkese açık POST/DELETE uç noktaları).
export async function govdeOku(istek: Request, enFazla: number): Promise<string | null> {
  const bildirilen = Number(istek.headers.get('content-length'))
  if (Number.isFinite(bildirilen) && bildirilen > enFazla) return null
  const okuyucu = istek.body?.getReader()
  if (!okuyucu) return ''
  const parcalar: Uint8Array[] = []
  let toplam = 0
  for (;;) {
    const { done, value } = await okuyucu.read()
    if (done) break
    toplam += value.byteLength
    if (toplam > enFazla) {
      await okuyucu.cancel()
      return null
    }
    parcalar.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(parcalar))
}
