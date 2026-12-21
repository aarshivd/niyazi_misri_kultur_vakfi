// Sonraki görevlerde dolacak betiklerin yer tutucusu: `node scripts/henuz-yok.mjs <görev no>`
const gorev = process.argv[2] ?? '??'
console.log(`Bu betik henüz yok; görev ${gorev}'da eklenir.`)
