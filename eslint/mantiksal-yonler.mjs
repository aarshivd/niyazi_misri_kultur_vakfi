// Fiziksel yön sınıflarını yasaklar (docs/07): Arapça sayfalar aynalandığı için yalnızca mantıksal yönler kullanılır.
//   ml- mr- pl- pr- left- right- text-left text-right border-l/r rounded-l/r/tl/tr/bl/br scroll-m/p l/r
// Her metin parçasındaki (düz metin ve şablon parçası) sınıf adlarına bakılır; `cn(...)`, `className` ve sabit tablolar dahil.

const DEGER = String.raw`(?:\d|\[|\(|auto$|full$|px$|screen$|\d+\/\d+)`
const FIZIKSEL = [
  [new RegExp(`^-?(ml|mr)-${DEGER}`), (m) => `${m[1] === 'ml' ? 'ms' : 'me'}-…`],
  [new RegExp(`^(pl|pr)-${DEGER}`), (m) => `${m[1] === 'pl' ? 'ps' : 'pe'}-…`],
  [new RegExp(`^-?(left|right)-${DEGER}`), (m) => `${m[1] === 'left' ? 'start' : 'end'}-…`],
  [/^text-(left|right)$/, (m) => `text-${m[1] === 'left' ? 'start' : 'end'}`],
  [/^border-(l|r)(?:-|$)/, (m) => `border-${m[1] === 'l' ? 's' : 'e'}`],
  [
    /^rounded-(l|r|tl|tr|bl|br)(?:-|$)/,
    (m) => `rounded-${{ l: 's', r: 'e', tl: 'ss', tr: 'se', bl: 'es', br: 'ee' }[m[1]]}`,
  ],
  [/^scroll-(m|p)(l|r)-/, (m) => `scroll-${m[1]}${m[2] === 'l' ? 's' : 'e'}-…`],
]

/** Varyant önekini (`md:`, `rtl:`, `[&>a]:`, `!`) atar. */
function tabanSinif(parca) {
  return parca.replace(/^(?:[^\s:[]+:|\[[^\]]*\]:)+/, '').replace(/^!/, '')
}

/** Metindeki fiziksel yön sınıflarını döner: [{ sinif, oneri }] */
export function fizikselYonSiniflari(metin) {
  const bulunan = []
  for (const parca of metin.split(/\s+/)) {
    if (!parca) continue
    const taban = tabanSinif(parca)
    for (const [desen, oneri] of FIZIKSEL) {
      const m = taban.match(desen)
      if (m) {
        bulunan.push({ sinif: parca, oneri: oneri(m) })
        break
      }
    }
  }
  return bulunan
}

const kural = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      fiziksel:
        '"{{sinif}}" fiziksel yön sınıfıdır; sağdan sola (Arapça) sayfalarda bozulur. Mantıksal karşılığını kullanın: {{oneri}}.',
    },
  },
  create(context) {
    function denetle(dugum, metin) {
      for (const { sinif, oneri } of fizikselYonSiniflari(metin)) {
        context.report({ node: dugum, messageId: 'fiziksel', data: { sinif, oneri } })
      }
    }
    return {
      Literal(dugum) {
        if (typeof dugum.value === 'string') denetle(dugum, dugum.value)
      },
      TemplateElement(dugum) {
        denetle(dugum, dugum.value.cooked ?? dugum.value.raw)
      },
    }
  },
}

const eklenti = { rules: { 'mantiksal-yonler': kural } }
export default eklenti
