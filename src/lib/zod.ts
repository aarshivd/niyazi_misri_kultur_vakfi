// Projede zod YALNIZCA buradan içe aktarılır (`import { z } from '@/lib/zod'`; tests/unit/kaynak-taramasi.test.ts zorlar).
// Zod 4 ilk nesne ayrıştırmasında `new Function('')` ile eval desteğini yoklar; site CSP'si (`lib/csp.ts`) `unsafe-eval` içermediğinden
// tarayıcıda her yoklama bir CSP ihlali olarak raporlanır (yakalanan bir hata olsa da konsolu ve denetimleri kirletir). `jitless` yoklamayı ve eval'li hızlı
// yolu kapatır; şemalar küçük olduğundan hız farkı önemsizdir. Yapılandırma, bu modülü içe aktaran her şemadan ÖNCE çalışır (ES modül sırası).
import { z } from 'zod'

z.config({ jitless: true })

export { z }
