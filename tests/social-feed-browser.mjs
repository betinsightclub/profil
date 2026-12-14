import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:8765/";
const ts=(n)=>new Date(Date.UTC(2026,0,10,12,0,n)).toISOString();
const posts=Array.from({length:45},(_,i)=>({id:"p"+i,distribution_scope:"GLOBAL",published_at:ts(40-i),created_at:ts(40-i),author:"Test-Trainer",body:"Öffentlicher Beitrag "+i,comments:[],reactions:[],is_official:i===0}));
posts.push({id:"private",distribution_scope:"PROFILE",published_at:ts(45),body:"PRIVATE CONTENT"});
const tip={tipp_id:"BI-TESTFIXTURE-001",veroeffentlicht_am:ts(42),spiel:"Team A – Team B",sportart:"Fußball",liga:"Test-Liga",tippgeber:"Test-Tippgeber",preis_units:"3",expired:false,markt:"PRIVATE_MARKET",tipp:"PRIVATE_SELECTION",analyse:"PRIVATE_ANALYSIS",quote:99};
tip.tipp_id="BI-SMOKE-001";
const result={...tip,tipp_id:"BI-SMOKE-002",bestaetigt_am:ts(41),ergebnis_status:"HALB GEWONNEN"};
const browser=await chromium.launch({headless:true,channel:"chrome"});
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
 const context=await browser.newContext({viewport});
 const page=await context.newPage();
 await page.addLocatorHandler(page.locator("#biTipPopupOverlay"),async()=>{await page.locator("#biTipPopupOverlay .bi-tip-popup-later").click();});
 const pageErrors=[];page.on("pageerror",err=>pageErrors.push(err.message));page.setDefaultTimeout(12000);
 await page.route("https://**/*",async route=>{
  const url=new URL(route.request().url());
  const action=url.searchParams.get("action");
  let data={ok:true};
  if(url.pathname.endsWith("/community-api")&&action==="feed"){
   data=url.searchParams.has("before")?{ok:true,posts:posts.slice(40,45),next_cursor:null}:{ok:true,posts:posts.slice(0,40).concat(posts[45]),next_cursor:{before:ts(1),before_id:"p39"}};
  }else if(url.pathname.endsWith("/betinsight-tips-api")&&action==="list")data=[tip];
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
 assert.equal(await page.locator("#dashboardFeedList > article").first().getAttribute("class"),"bi-social-tip");
 assert.match(await page.locator("#dashboardFeedList > article").nth(1).innerText(),/Halb gewonnen/);
 assert.equal(await page.locator("#dashboardFeedList").innerText().then(s=>/PRIVATE_/.test(s)),false);
 assert.equal(await page.locator("#dashboardFeedList").innerText().then(s=>s.includes("PRIVATE CONTENT")),false);
 await page.locator(".bi-social-tip img").first().scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>{const e=document.querySelector(".bi-social-tip img");return e?.complete&&e.naturalWidth>0});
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
 await page.locator("#biSocialDashboard").waitFor();
 assert.equal(await page.locator("#headerUnitsBox").isVisible(),true);
 await page.waitForFunction(()=>document.getElementById("units")?.textContent.includes("24,75"));
 await page.locator("#biSocialDashboard").click();
 assert.equal(await page.locator("#profileBox").isVisible(),true);
 assert.equal(await page.locator("#dashboardCommunityFeed").isVisible(),false);
 await page.locator("#biSocialFloat").click();
 assert.equal(await page.locator("#profileBox").isVisible(),false);
 assert.equal(await page.locator("#dashboardCommunityFeed").isVisible(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),true,"Horizontal overflow");
 assert.deepEqual(pageErrors.filter(s=>/biSocial|biLogin|dashboardFeed/.test(s)),[]);
 console.log("PASS browser",viewport.width,viewport.height);
 await context.close();
 }
}finally{await browser.close()}
