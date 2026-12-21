// Panelin önizleme çerçevesi içinde taslak kipi başka bir sekmede kapatılırsa (örn. "Çık") çerçeve yayındaki hâli gösterirdi (docs/12 → "Canlı önizleme").
// Bu satır içi betik yalnızca taslak kipi KAPALI çizilen sayfalarda bulunur ve yalnızca site bir çerçeve içindeyken (`window.top !== window.self`) bir şey yapar:
// çerçeve, aynı adresi `/api/onizleme` ile yeniden açar. Ziyaretçide hiçbir şey yapmaz (site yalnızca kendi alanımızdan çerçevelenebilir).
// Döngü koruması: oturum açık değilse `/api/onizleme` 401 verir; son denemeden 15 saniye geçmeden yeniden denenmez (`sessionStorage`, tarayıcı sekmesine bağlı).
export const ONIZLEME_YENIDEN_AC_BETIGI = `(function(){try{if(window.top===window.self)return;var k='onizleme-yeniden-ac';var s=Number(sessionStorage.getItem(k)||0);var n=Date.now();if(n-s<15000)return;sessionStorage.setItem(k,String(n));location.replace('/api/onizleme?yol='+encodeURIComponent(location.pathname+location.search+location.hash))}catch(e){}})()`
