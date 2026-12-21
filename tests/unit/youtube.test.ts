import { describe, expect, it } from 'vitest'
import { youtubeGommeAdresi, youtubeKimligi } from '@/lib/youtube'

const ID = 'dQw4w9WgXcQ'

describe('youtubeKimligi', () => {
  it('watch, youtu.be, embed, shorts ve nocookie adreslerinden kimliği çıkarır', () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com/watch?v=${ID}&t=10s`,
      `https://m.youtube.com/watch?feature=share&v=${ID}`,
      `https://youtu.be/${ID}`,
      `https://youtu.be/${ID}?si=abc`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube-nocookie.com/embed/${ID}?rel=0`,
      `  https://youtu.be/${ID}  `,
    ]) {
      expect(youtubeKimligi(url), url).toBe(ID)
    }
  })

  it('boş, geçersiz, başka alan adlı ve bozuk kimlikli adreslere null verir', () => {
    for (const url of [
      '',
      '   ',
      null,
      undefined,
      'dQw4w9WgXcQ',
      'not a url',
      `https://vimeo.com/watch?v=${ID}`,
      `https://evil.example/embed/${ID}`,
      `https://youtube.com.evil.example/watch?v=${ID}`,
      `javascript:alert(1)//youtube.com/watch?v=${ID}`,
      'https://www.youtube.com/watch?v=kisa',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQXX',
      'https://www.youtube.com/watch',
      'https://www.youtube.com/channel/UC1234567890',
      'https://youtu.be/',
    ]) {
      expect(youtubeKimligi(url as string), String(url)).toBeNull()
    }
  })
})

describe('youtubeGommeAdresi', () => {
  it('nocookie gömme adresi kurar; geçersizse null', () => {
    expect(youtubeGommeAdresi(`https://youtu.be/${ID}`)).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`,
    )
    expect(youtubeGommeAdresi('https://example.com')).toBeNull()
  })
})
