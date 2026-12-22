/* BetInsight Christmas Basic 2026 — presentation only; purchase and eligibility verified in Supabase. */
(() => {
"use strict";
const start=Date.parse("2026-12-21T23:00:00Z"),end=Date.parse("2026-12-26T23:00:00Z");
const active=()=>Date.now()>=start&&Date.now()<end;
const copy={
de:["Weihnachtsangebot","22 zusätzliche Geschenk-Units beim 99-€-Basic-Paket · 132 Units insgesamt.","Nur für bis 26.12.2026, 23:59 Uhr MEZ bezahlte Bestellungen. Automatische Gutschrift nach bestätigter Zahlung."],
en:["Christmas offer","22 extra gift Units with the €99 Basic package · 132 Units total.","Only for orders paid by 26 December 2026, 23:59 CET. Automatically credited after payment is confirmed."],
es:["Oferta de Navidad","22 Units de regalo adicionales en el paquete Basic de 99 € · 132 Units en total.","Solo para pedidos pagados hasta el 26/12/2026, 23:59 CET. Abono automático tras confirmar el pago."],
pt:["Oferta de Natal","22 Units de presente adicionais no pacote Basic de 99 € · 132 Units no total.","Apenas para pedidos pagos até 26/12/2026 às 23:59 CET. Crédito automático após a confirmação do pagamento."],
it:["Offerta di Natale","22 Units in omaggio aggiuntive con il pacchetto Basic da 99 € · 132 Units totali.","Solo per ordini pagati entro il 26/12/2026, ore 23:59 CET. Accredito automatico dopo la conferma del pagamento."],
fr:["Offre de Noël","22 Units cadeaux supplémentaires avec le forfait Basic à 99 € · 132 Units au total.","Uniquement pour les commandes payées avant le 26/12/2026 à 23 h 59 CET. Crédit automatique après confirmation du paiement."],
nl:["Kerstaanbieding","22 extra cadeau-Units bij het Basic-pakket van € 99 · 132 Units in totaal.","Alleen voor bestellingen betaald uiterlijk 26-12-2026, 23:59 CET. Automatische bijschrijving na betalingsbevestiging."],
"zh-tw":["聖誕優惠","99 歐元 Basic 方案額外贈送 22 Units，共 132 Units。","限於 2026 年 12 月 26 日 23:59（中歐時間）前付款的訂單。確認付款後自動入帳。"]
};
function words(){let l=(document.documentElement.lang||"en").toLowerCase();if(l.startsWith("zh"))l="zh-tw";else l=l.split("-")[0];return copy[l]||copy.en;}
function watch(fn){const ms=end-Date.now();if(ms>0)setTimeout(fn,Math.min(ms+50,2147483647));document.addEventListener("visibilitychange",()=>{if(!document.hidden)fn();});}
window.BIChristmasBasic2026=Object.freeze({active,words,watch});
})();