// "Alana git" (denetim kutusu): bulgunun alan yolundan (`layout.2.items.1.text`) formdaki alanı bulur, görünür yapar ve odaklar. Payload alan kimliği
// `field-<yol, noktalar __>` biçimindedir. Alan bulunamazsa (kapalı satır, başka sekme) yolun üst parçalarına çıkılır.
export function alanaGit(yol: string): boolean {
  const parcalar = yol.split('.').filter(Boolean)
  for (let n = parcalar.length; n > 0; n--) {
    const kimlik = `field-${parcalar.slice(0, n).join('__')}`
    const oge = document.getElementById(kimlik)
    if (!oge) continue
    oge.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const odak = oge.matches('input, textarea, select, [contenteditable="true"]') ? oge : oge.querySelector<HTMLElement>('input, textarea, select, [contenteditable="true"]')
    odak?.focus({ preventScroll: true })
    return true
  }
  return false
}
