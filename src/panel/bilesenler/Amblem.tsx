/* eslint-disable @next/next/no-img-element -- Payload paneli kendi kabuğunda çalışır; next/image burada gerekmez */

// Panel markası (docs/12 → "Panel düzeni"): giriş ekranındaki logo ve menüdeki simge. Paketle gelen amblem (public/varsayilan).
export function Logo() {
  return <img src="/varsayilan/amblem.svg" alt="Niyazi Mısri Kültür Vakfı" width={120} height={120} style={{ maxWidth: '100%', height: 'auto' }} />
}

export function Icon() {
  return <img src="/varsayilan/amblem.svg" alt="" width={32} height={32} />
}
