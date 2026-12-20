import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:8765/";
const ts=(n)=>new Date(Date.UTC(2026,0,10,12,0,n)).toISOString();
const posts=Array.from({length:45},(_,i)=>({id:"p"+i,distribution_scope:"GLOBAL",published_at:ts(40-i),created_at:ts(40-i),author:"Test-Trainer",body:"Öffentlicher Beitrag "+i,comments:[],reactions:[],is_official:i===0}));
posts.push({id:"private",distribution_scope:"PROFILE",published_at:ts(45),body:"PRIVATE CONTENT"});
const tip={tipp_id:"BI-TESTFIXTURE-001",veroeffentlicht_am:ts(42),spiel:"Team A – Team B",sportart:"Fussball",liga:"Test-Liga",tippgeber:"Martin",preis_units:"3",expired:true,markt:"PRIVATE_MARKET",tipp:"PRIVATE_SELECTION",analyse:"PRIVATE_ANALYSIS",quote:99};
tip.tipp_id="BI-SMOKE-001";
const result={...tip,tipp_id:"BI-SMOKE-002",bestaetigt_am:ts(41),ergebnis_status:"HALB GEWONNEN"};
const browser=await chromium.launch({headless:true,channel:"chrome"});
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
 const context=await browser.newContext({viewport});
 const page=await context.newPage();
 const sentPosts=[],confirmed=[],uploadSteps=[],savedPreferences=[];page.on("dialog",async dialog=>{confirmed.push(dialog.message());await dialog.accept();});
 await page.addLocatorHandler(page.locator("#biTipPopupOverlay"),async()=>{await page.locator("#biTipPopupOverlay .bi-tip-popup-later").click();});
 const pageErrors=[];page.on("pageerror",err=>pageErrors.push(err.message));page.setDefaultTimeout(12000);
 await page.route("https://**/*",async route=>{
  const url=new URL(route.request().url());
  const action=url.searchParams.get("action");
  let data={ok:true};
  if(url.pathname.endsWith("/community-api")&&action==="feed"){
   data=url.searchParams.has("before")?{ok:true,posts:posts.slice(40,45),next_cursor:null}:{ok:true,posts:posts.slice(0,40).concat(posts[45]),next_cursor:{before:ts(1),before_id:"p39"}};
  }else if(url.pathname.endsWith("/community-api")&&action==="my_profile"){
   data={ok:true,profile:{club_id:"smoke-club",display_name:"Smoke Coach",team_name:"Smoke Team",public_slug:"smoke",country:"Germany",created_at:"2026-01-01T00:00:00Z",stats:{},media:{},recent_matches:[]}};
  }else if(url.pathname.endsWith("/community-api")&&action==="pricing"){
   data={ok:true,pricing:{unit_cost:0.5,monthly_limit:null},membership:{unitsAvailable:24.75,effectiveTier:"BASIS",effectiveStatus:"ACTIVE"}};
  }else if(url.pathname.endsWith("/community-api")&&action==="screen"){
   data={ok:true,decision:"PUBLISHED",flags:[]};
  }else if(url.pathname.endsWith("/community-api")&&action==="create_post_upload"){
   uploadSteps.push("ticket");data={ok:true,upload:{signed_url:"https://lszlaglwlixejzytrurg.supabase.co/storage/v1/object/upload/sign/community-media-pending/smoke.png?token=mock",path:"smoke.png"}};
  }else if(url.pathname.includes("/storage/v1/object/upload/sign/community-media-pending/")){
   uploadSteps.push("original");data={ok:true};
  }else if(url.pathname.endsWith("/community-api")&&action==="finish_post_upload"){
   uploadSteps.push("scan");data={ok:true,media:{id:"mock-image"}};
  }else if(url.pathname.endsWith("/community-api")&&action==="create_post"){
   const payload=route.request().postDataJSON();sentPosts.push(payload);
   data={ok:true,moderation:{status:"PUBLISHED"},billing:{scope:payload.distribution_scope,unit_cost:payload.distribution_scope==="GLOBAL"?0.5:0}};
  }else if(url.pathname.endsWith("/time-clash-club")&&action==="balance")data={ok:true,clash_tokens:42,clash_points:73};
  else if(url.pathname.endsWith("/betinsight-tips-api")&&action==="profile-preferences"){
   const req=route.request().postDataJSON();
   if(req.operation==="save")savedPreferences.push({country:req.country,language:req.language});
   data={ok:true,country:"",language:"",suggested_country:"DE",...savedPreferences.at(-1)};
  }
  else if(url.pathname.endsWith("/betinsight-tips-api")&&action==="list")data=[tip];
  else if(url.pathname.endsWith("/betinsight-tip-performance"))data={ok:true,results:[result],records:[]};
  else if(url.pathname.endsWith("/betinsight-profile-read-shadow"))data={found:true,email:"smoke@example.invalid",einsetzbare_units:24.75,ref_code:"SMOKE",dashboard_token:"11111111-1111-4111-8111-111111111111"};
  else if(!url.hostname.endsWith("supabase.co"))return route.abort();
  await route.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*"},body:JSON.stringify(data)});
 });
 await page.goto(base,{waitUntil:"domcontentloaded"});
 await page.locator("#dashboardFeedList > article").first().waitFor();
 assert.equal(await page.locator("#biSocialLogin").isVisible(),true);
 assert.equal(await page.locator("#headerUnitsBox").isVisible(),false);
 assert.equal(await page.locator("#biLoginDialog").isVisible(),false);
 assert.match(await page.locator("#dashboardFeedList > article").first().getAttribute("class"),/bi-social-tip.*bi-full-tip/);
 assert.match(await page.locator("#dashboardFeedList > article").nth(1).innerText(),/Halb gewonnen/);
 assert.equal(await page.locator("#dashboardFeedList").innerText().then(s=>/PRIVATE_/.test(s)),false);
 assert.equal(await page.locator("#dashboardFeedList").innerText().then(s=>s.includes("PRIVATE CONTENT")),false);
 await page.locator(".bi-social-tip img").first().scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>{const e=document.querySelector(".bi-social-tip img");return e?.complete&&e.naturalWidth>0});
 assert.match(await page.locator(".bi-social-tip img").first().getAttribute("src"),/banners\/martin-football\.webp$/);
 const checks=await page.evaluate(()=>[["Martin","Tennis","","martin-tennis.webp"],["Martin","Fussball","","martin-football.webp"],["Oltre il Mercato","Fußball","Serie A","oltre-men.webp"],["Oltre il Mercato","Fußball","Women's Super League","oltre-women.webp"],["VOLLTREFFER","Fussball","","volltreffer-football.webp"],["Money of the Line","Fußball","","money-football.webp"],["Lineker","Fussball","","lineker-football.webp"],[" LINEKER ","Football","","lineker-football.webp"],["Santo Pezzella","Trabrennen Italien","","santo-harness-italy.png"],["LeoBhai","Basketball","NBA","leobhai.png"],["LeoBhai","Tennis","","leobhai.png"],["LeoBhai","Football","","leobhai.png"]].map(([author,sport,league,file])=>({src:biSocialBannerPath({author,sport,league}),file})));
 for(const {src,file} of checks){assert.ok(src.split("?")[0].endsWith(file));const response=await context.request.get(base+src);assert.equal(response.status(),200);assert.ok((await response.body()).length>1000)}
 assert.equal(await page.locator(".bi-compact-result img").count(),0);
 await page.locator("#biSocialLogin").click();
 assert.equal(await page.locator("#biLoginDialog").isVisible(),true);
 await page.locator("#biLoginClose").click();
 assert.equal(await page.locator("#biLoginDialog").isVisible(),false);
 for(let i=0;i<8;i++){if(!await page.locator("#biSocialMore").isVisible())break;await page.locator("#biSocialMore").click();await page.waitForTimeout(100);}
 await page.waitForFunction(()=>document.querySelectorAll("#dashboardFeedList > article").length>=47);
 assert.equal(await page.locator("#dashboardFeedList > article").count(),47);
 const direct=await page.locator("#dashboardFeedList > article").first().locator("a").getAttribute("href");assert.match(direct,/feed_tip=BI-SMOKE-001/);
 await page.evaluate(()=>localStorage.setItem("betinsight_dashboard_token","11111111-1111-4111-8111-111111111111"));
 await page.reload({waitUntil:"domcontentloaded"});
 const preferences=page.locator("#biPreferencesDialog");
 await preferences.locator("#biPrefLanguage").selectOption("de");
 await preferences.locator("button[type=submit]").click();
 await preferences.locator("#biPrefCountry").selectOption("DE");
 await preferences.locator("button[type=submit]").click();
 await preferences.waitFor({state:"hidden"});
 assert.deepEqual(savedPreferences,[{country:"DE",language:"de"}],"first login saves country and language before dashboard navigation");
 await page.locator("#biSocialDashboard").waitFor();
 assert.equal(await page.locator("#headerUnitsBox").isVisible(),true);
 await page.waitForFunction(()=>document.getElementById("units")?.textContent.includes("24,75"));
 await page.waitForFunction(()=>document.getElementById("headerClashTokens")?.textContent==="42"&&document.getElementById("headerClashPoints")?.textContent==="73");
 assert.equal(await page.locator("#headerClashTokens").isVisible(),true);
 assert.equal(await page.locator("#headerClashPoints").isVisible(),true);
 const walletBoxes=await page.locator(".bi-wallet-units,.clash-mini").evaluateAll(els=>els.map(e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,w:e.getBoundingClientRect().width})));
 assert.equal(walletBoxes.length,3);
 assert.ok(walletBoxes.every(x=>x.w>65),"all wallet cards have usable width");
 assert.ok(walletBoxes[0].x<walletBoxes[1].x&&walletBoxes[1].x<walletBoxes[2].x,"three wallet cards are side by side");
 assert.ok((await page.locator("#biSocialFloat").boundingBox()).width<200,"floating dashboard must not be full width");
 assert.ok((await page.locator("#biSocialDashboard").boundingBox()).width<200,"dashboard navigation must not be full width");
 await page.locator("#biSocialDashboard").click();
 assert.equal(await page.locator("#profileBox").isVisible(),true);
 assert.equal(await page.locator("#dashboardCommunityFeed").isVisible(),false);
 await page.locator("#biSocialFloat").click();
 assert.equal(await page.locator("#profileBox").isVisible(),false);
 assert.equal(await page.locator("#dashboardCommunityFeed").isVisible(),true);
 assert.equal(await page.locator("#headerClashTokens").isVisible(),true);
 assert.equal(await page.locator("#headerClashPoints").isVisible(),true);
 assert.equal(await page.locator("#biQuickComposer").isVisible(),true);
 await page.locator("#biQuickStart").click();
 const editor=page.frameLocator("#biQuickFrame");
 await editor.locator("#composerCard").waitFor();
 assert.equal(await editor.locator("#scopeProfileBtn").getAttribute("data-scope"),"PROFILE");
 await editor.locator("#postText").fill("Synthetic private profile post.");
 await editor.locator("#publishPostBtn").click();
 await page.waitForFunction(()=>document.getElementById("biQuickStatus")?.textContent.includes("kostenlos"));
 assert.equal(sentPosts.length,1);assert.equal(sentPosts[0].distribution_scope,"PROFILE");assert.equal(sentPosts[0].media_id,null);assert.equal(confirmed.length,0);
 await editor.locator("#scopeGlobalBtn").click();
 await editor.locator("#postText").fill("Synthetic global post with image.");
 const image=await page.screenshot();
 await editor.locator("#postImageInput").setInputFiles({name:"smoke.png",mimeType:"image/png",buffer:image});
 await editor.locator("#composerPreview").waitFor();
 await editor.locator("#publishPostBtn").click();
 await page.waitForFunction(()=>document.getElementById("biQuickStatus")?.textContent==="Beitrag veröffentlicht.");
 assert.equal(sentPosts.length,2);assert.equal(sentPosts[1].distribution_scope,"GLOBAL");assert.equal(sentPosts[1].media_id,"mock-image");assert.deepEqual(uploadSteps,["ticket","original","scan"]);assert.equal(confirmed.length,1);assert.match(confirmed[0],/0,5/);
 await page.waitForFunction(()=>typeof window.BetInsightI18n?.setLanguage==="function"&&window.BetInsightI18n.getSupportedLanguages().length>=8);
 for(const lang of ["en","es","pt","it","fr","nl","zh-tw","de"]){
  const expected=await page.evaluate(lang=>window.BiSocialWords[lang]["Was bewegt dich heute?"],lang);
  await page.evaluate(lang=>window.BetInsightI18n.setLanguage(lang),lang);
  await page.waitForFunction(expected=>document.getElementById("biQuickStart").textContent===expected,expected);
  assert.equal(await page.locator("#headerClashPoints").isVisible(),true);
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),true,"Horizontal overflow");
 assert.deepEqual(pageErrors.filter(s=>/biSocial|biLogin|dashboardFeed|BiSocialWords|composePosting|embeddedComposer/.test(s)),[]);
 console.log("PASS browser",viewport.width,viewport.height);
 await context.close();
 }
}finally{await browser.close()}
