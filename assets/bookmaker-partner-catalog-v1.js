/* Existing BetInsight partner destinations. Presence is NOT evidence of country approval or tip compatibility. */
(function(){
"use strict";
const links=Object.freeze({"betfury":"https://betfury.ai/?r=BETINSIGHT","trustdice":"https://trustdice.win/faucet?ref=betinsight0410","stake":"https://stake.com/?c=betinsightclub"});
window.BetInsightPartnerCatalog=Object.freeze({destination(id){return Object.prototype.hasOwnProperty.call(links,id)?links[id]:null}});
})();
