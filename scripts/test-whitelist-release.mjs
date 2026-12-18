import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const read = path => fs.readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const base = json('assets/provider-whitelist.json');
const manifest = json('assets/provider-whitelist-batches.json');
assert.equal(manifest.files.length, 93, 'expected 92 immutable historical batches + one overlay');
assert.equal(manifest.files.at(-1), 'provider-whitelist-web-batch-93.json');
const overlay = json('assets/provider-whitelist-web-batch-93.json');
assert.equal(overlay.country_rules.DE.providers.length, 31);
assert.equal(new Set(overlay.country_rules.DE.providers.map(p=>p.name)).size,31);
assert.ok(overlay.country_rules.DE.providers.some(p=>p.name==='Tipico'&&p.domains.includes('tipico.de')));
assert.ok(overlay.country_rules.DE.providers.every(p=>p.domains.length&&p.license_holder&&p.license_scope==='online_sports_betting'&&p.bonus_status==='UNGEPRUEFT'));
assert.deepEqual(overlay.country_rules.CH.providers.map(p=>p.name), ['Swisslos Sporttip','Loterie Romande · Jouez Sport']);
assert.equal(overlay.country_rules.BR.status, 'excluded');
assert.deepEqual(overlay.country_rules.BR.providers, []);
assert.ok(!Object.hasOwn(overlay.country_rules,'AT'), 'restore unchanged AT regional list from batch 88');

const deepMerge = (target, source) => {
 for (const [k,v] of Object.entries(source)) {
   if (Array.isArray(v)) target[k]=v.slice();
   else if (v && typeof v==='object') {
     if (!target[k] || typeof target[k]!=='object' || Array.isArray(target[k])) target[k]={};
     deepMerge(target[k],v);
   } else target[k]=v;
 }
 return target;
};
for(const file of manifest.files) deepMerge(base,json('assets/'+file));
assert.equal(base.country_rules.DE.providers.length,31, 'final merged DE rule');
assert.equal(base.country_rules.CH.providers.length,2, 'final merged CH rule');
assert.equal(base.country_rules.BR.status,'excluded','final merged Brazil rule');
assert.equal(base.country_rules.AT.status,'regional', 'Austria is still a regional market');
assert.equal(Object.keys(base.country_rules.AT.regions).length,9);
assert.ok(Object.values(base.country_rules.AT.regions).every(r=>r.status==='verified'&&r.providers.length===7),'all nine Austria regions retain seven historical candidates');
assert.equal(base.country_rules.FR.status,'verified','France retains its published country list');
assert.equal(base.country_rules.FR.providers.length,17,'France historical ANJ list restored');
assert.equal(base.country_rules.BR.providers.length,0);

const regional = read('assets/regional-restrictions.js');
assert.match(regional,/return code === "BR";/);
assert.doesNotMatch(regional,/return brazilBettingBlockActive && code === "BR";/);
const legacy=read('anbieter-auswahl/index.html');
assert.match(legacy,/class="back" href="\.\.\/anbieter\/\?return=anbieter-auswahl"/,'visible back button must return to the country selector');
assert.match(legacy,/data-bi-i18n="providersPage\.backToCountrySelection"/,'back button must use the provider-page locale key');
assert.match(legacy,/right:22px;left:auto/,'back button must not be hidden under the left app sidebar');
assert.match(legacy,/backUrl\.searchParams\.set\("country",country\)/,'back button must preserve selected country');
assert.match(legacy,/backUrl\.searchParams\.set\("region",region\)/,'back button must preserve selected region');
assert.match(legacy,/await window\.BetInsightI18n\?\.init\?\.\(\)/,'international overview must initialize the selected language');
for(const language of ['de','en','es','fr','it','nl','pt','zh-tw']) {
  const dictionary=json('assets/i18n/pages/providers/'+language+'.json');
  assert.ok(dictionary.providersPage?.backToCountrySelection,language+' missing localized back-button label');
}
assert.doesNotMatch(legacy,/<meta http-equiv="refresh" content="0;url=\.\.\/anbieter\//,'international provider overview must not redirect back to local list');
assert.match(legacy,/location\.replace\(verifiedDirectory\.toString\(\)\)/,'legacy international catalog must return to the verified directory');
assert.match(legacy,/href="https:\/\/stake\.com\/\?c=betinsightclub"/,'Stake partner link must be present');
assert.match(legacy,/country==="BR"/,'international provider overview must block Brazil');
assert.match(legacy,/BetInsight-Partnerlink/,'Stake partner disclosure must be present');
const selector=read('anbieter/index.html');
assert.match(selector,/function ruleHasPublishedList/);
assert.match(selector,/returnParams\.get\('return'\)==='anbieter-auswahl'/,'return route must be recognized');
assert.match(selector,/populateCountries\(returnCountry\)/,'country must be restored on return');
assert.match(selector,/populateRegions\(countrySelect\.value,returnRegion\)/,'region must be restored on return');
assert.match(selector,/await renderProviders\(mode\)/,'no-preference and other modes remain in verified regional directory');
assert.match(selector,/policy\.tips_restricted\|\|!\["standard","neutral"\]\.includes\(policy\.bookmaker_policy\)/,'directory uses centralized country policy');
assert.doesNotMatch(selector,/Date\.now\(\) - checked/);
assert.doesNotMatch(selector,/Für \\?\$\{locationText\} sind noch keine von BetInsight verifizierten Anbieter hinterlegt/);
assert.match(selector,/Bonusbedingungen: ungeprüft/);
assert.match(selector,/Amtlich registrierte Domain/);
assert.match(selector, /id="countryDropdownTrigger"/, 'custom country trigger must be present');
assert.match(selector, /id="countryDropdownList"/, 'scrollable country list must be present');
assert.match(selector, /id="countrySelect" class="hidden"/, 'legacy select must remain as source of truth');
assert.match(selector, /max-height:min\(360px,55vh\);overflow-y:auto/, 'list needs independently scrollable height');
assert.match(selector, /countryDropdownList\.addEventListener\('click'/, 'select country with simple click');
assert.match(selector, /countrySelect\.dispatchEvent\(new Event\('change'/, 'notify existing region handlers');
assert.match(selector, /document\.addEventListener\('pointerdown'/, 'close on outside click only');
assert.match(selector, /if \(!countryPicker\.contains\(event\.target\)\)/);
assert.doesNotMatch(selector, /countryDropdownList\.addEventListener\('pointerup'/, 'mouse release must not collapse country list');

const premium=read('premium-upgrade/index.html');
const guard=read('assets/premium-provider-details.js');
assert.match(premium,/premium-provider-details\.js\?v=20261021-1/);
assert.match(premium,/BetInsightPremiumEligibility\?\.isValid/);
assert.match(premium,/PREMIUM_CHECKOUT_URL='https:\/\/hook\.eu1\.make\.com\/oj6bq9eh2cprdkszwlbegh62nszod6v6'/);
assert.match(premium,/select\.providerType/);
assert.match(guard,/isFreshAllowedRule/);
assert.match(guard,/return type === "WHITELISTED" && approved\.includes\(value\)/);
assert.doesNotMatch(guard,/subtree:\s*true/);

for (const path of ['assets/regional-restrictions.js','assets/premium-provider-details.js','assets/tip-country-guard-v1.js']) {
 new vm.Script(read(path),{filename:path});
}
for(const path of ['anbieter/index.html','anbieter-auswahl/index.html','premium-upgrade/index.html']) {
 const html=read(path);let scripts=0;
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if (/\bsrc\s*=/.test(m[1]) || !m[2].trim())continue;
   new vm.Script(m[2],{filename:path+':inline-script-'+(++scripts)});
 }
 assert.ok(scripts>0,path+' must have inline JS');
}
console.log('PASS BetInsight production whitelist regression: DE 31; CH 2; AT 9x7 restored; FR 17 restored; BR denied; 93 merge files; regional-only no-preference; legacy catalog redirected; Premium unchanged; all inline scripts parse.');
