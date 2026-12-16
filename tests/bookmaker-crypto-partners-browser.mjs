import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.BI_TEST_CHROMIUM?{executablePath:process.env.BI_TEST_CHROMIUM}:{channel:"chrome"})});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:800}});
  await page.route('**/*',async route=>{
   if(route.request().url()==='https://fixture.invalid/')return route.fulfill({body:'<main id="root"></main>',contentType:'text/html'});
   return route.abort();
  });
  await page.goto('https://fixture.invalid/');
  await page.addScriptTag({path:'assets/bookmaker-display-v1.js'});
  await page.addStyleTag({path:'assets/bookmaker-display-v1.css'});
  const r=await page.evaluate(()=>{
   const local=code=>localStorage.setItem('betinsight_country_code',code);
   let auth=true, lang='de';
   window.BetInsightSession={getDashboardUuid:()=>auth?'test-fixture':null};
   window.BetInsightI18n={getLanguage:()=>lang};
   const expiry=new Date(Date.now()+3600000).toISOString();
   const provider={id:'stake',country_code:'XY',country_allowed:true,affiliate_link_allowed:true,
    verified_until:expiry,affiliate_url:'https://stake.com/?c=synthetic-only'};
   const render=(country,meta)=>{
    const mount=document.createElement('article');document.querySelector('#root').appendChild(mount);
    window.BetInsightBookmakers.append(mount,{bookmaker_country:country,bookmaker_access:meta});
    const grid=mount.querySelector('.bi-bookmaker-columns');
    const links=[...mount.querySelectorAll('.bi-crypto-partners a')];
    return {text:mount.textContent,links:links.map(x=>[x.textContent,x.rel]),columns:grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:0,
      display:grid?getComputedStyle(grid).display:null};
   };
   const meta=(options={},partner=provider)=>({crypto_promotion_region_verified:true,crypto_partners:[partner,partner],...options});
   local('XY');
   const positive=render('XY',meta());
   const denied=render('XY',meta({crypto_promotion_region_verified:false}));
   const expired=render('XY',meta({}, {...provider,verified_until:'2000-01-01T00:00:00Z'}));
   const offsite=render('XY',meta({}, {...provider,affiliate_url:'https://stake.com.evil.invalid/?c=synthetic-only'}));
   const oldTrustDice=render('XY',meta({}, {...provider,id:'trustdice',affiliate_url:'https://trustdice.win/faucet?ref=synthetic-only'}));
   const notEntitled=render('XY',meta({}, {...provider,affiliate_link_allowed:false}));
   const mismatch=render('XZ',meta());
   auth=false;const guest=render('XY',meta());auth=true;
   local('CH');const switzerland=render('CH',meta({}, {...provider,country_code:'CH'}));
   local('AT');const austria=render('AT',meta({}, {...provider,country_code:'AT'}));
   local('XY');lang='zh-tw'; const translated=render('XY',meta());
   return {positive,denied,expired,offsite,oldTrustDice,notEntitled,mismatch,guest,switzerland,austria,translated};
  });
  assert.deepEqual(r.positive.links,[['Stake','sponsored noopener noreferrer']]);
  assert.match(r.positive.text,/Krypto-Partner/);
  assert.match(r.positive.text,/Partnerlinks/);
  assert.doesNotMatch(r.positive.text,/Krypto-Partner · Werbung/);
  assert.match(r.positive.text,/Wettmarkt nicht geprüft/);
  assert.equal(r.positive.display,'grid');
  assert.equal(r.positive.columns,width===390?1:2);
  assert.match(r.translated.text,/加密貨幣合作夥伴/);
  for(const k of ['denied','expired','offsite','oldTrustDice','notEntitled','mismatch','guest','switzerland','austria'])assert.equal(r[k].links.length,0,k);
  await page.close();
  console.log('PASS browser at '+width+'px; all endorsements synthetic; region and link gates verified.');
 }
}finally{await browser.close()}
