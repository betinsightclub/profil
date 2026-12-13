const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const football={id:101,name:'Football fixture',city:'Roma',country:'Italy',latitude:42,longitude:12,capacity:70000};
const pilot=require('./pilot-italy.json');
const expansion=require('./expansion/italy-import-reviewed.json').venues.filter(venue=>venue.sport!=='football');
assert.equal(expansion.length,14);
const france={"name":"CARREAU DU TEMPLE","city":"Paris 3e Arrondissement","country":"France","source_key":"dataes-fr:I751030001:tennis","sport":"tennis","latitude":48.86397,"longitude":2.36208,"layouts":["indoor"],"source_version":"2026-12-13"};
const fixtures=[...pilot,...expansion,france].map((venue,i)=>({...venue,id:201+i}));
const inArea=(v,b)=>v.latitude>=b.south&&v.latitude<=b.north&&(b.west<b.east?(v.longitude>=b.west&&v.longitude<=b.east):(v.longitude>=b.west||v.longitude<=b.east));
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(!u.pathname.startsWith('/stadionwelt/')){res.writeHead(404).end();return}
  let file=path.resolve(root,'.'+u.pathname);
  if(u.pathname.endsWith('/'))file=path.join(file,'index.html');
  if(!file.startsWith(path.join(root,'stadionwelt')+path.sep)){res.writeHead(404).end();return}
  try{const body=await fs.readFile(file),type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp'}[path.extname(file)];
    res.writeHead(200,{'Content-Type':(type||'application/octet-stream')+'; charset=utf-8'}).end(body);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1366,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport}),calls=[],errors=[],photos=[];
   page.on('request',r=>{if(r.url().includes('/venue-photos/'))photos.push(r.url())});
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/functions/v1/stadium-world-preview',async route=>{
    const req=route.request(),body=req.method()==='POST'?req.postDataJSON():null;
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
    if(!body){await route.fulfill({status:204,headers});return}
    calls.push(body);
    await route.fulfill({headers,json:body.action==='public_catalog'?{ok:true,public:true,stadiums:[football]}:
     body.action==='public_venues'?{ok:true,venues:fixtures.filter(v=>v.sport===body.sport&&inArea(v,body)),truncated:false}:{ok:true,visits:[]}});
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/stadionwelt/',{waitUntil:'domcontentloaded'});
   const button=s=>page.locator('button[data-sport="'+s+'"]');
   const rows=()=>page.locator('#stadiumList .sname').allTextContents();
   const waitRow=name=>page.getByRole('button',{name:new RegExp(name)}).first().waitFor();
   await waitRow('Football fixture');
   assert.equal(await button('football').getAttribute('aria-pressed'),'true');
   assert.deepEqual(calls.filter(x=>x.action==='public_venues'),[]);
   await button('tennis').click();await waitRow('Stadio Centrale del Tennis');
   assert.equal(photos.length,0);
   await page.locator('#stadiumList button').filter({hasText:france.name}).click();
   assert.equal(await page.locator('#rightBody .venue-layout').innerText(),'Indoor');
   assert.match(await page.locator('#rightBody .venue-source').innerText(),/Data ES.*Etalab 2\.0.*2026-12-13/);
   await page.locator('#language').selectOption('de');
   assert.equal(await page.locator('#rightBody .venue-layout').innerText(),'Halle');
   await page.locator('#language').selectOption('en');
   const request=calls.find(x=>x.action==='public_venues');
   assert.equal(request.sport,'tennis');
   assert.ok(request.south<request.north && request.north-request.south<180);
   assert.equal(Object.hasOwn(request,'member_token'),false);
   await button('basketball').click();await waitRow('PalaDozza');
   for(const name of ['Football fixture','Stadio Centrale del Tennis','PalaDozza'])assert.ok((await rows()).includes(name));
   const bologna=expansion.find(v=>v.sport==='basketball');
   await page.locator('#stadiumList button[data-id="'+fixtures.find(v=>v.source_key===bologna.source_key&&v.sport===bologna.sport).id+'"]').click();
   const credit=page.locator('#rightBody .venue-source');
   assert.match(await credit.innerText(),/Comune di Bologna.*CC BY 4\.0/);
   assert.equal(await credit.getByText('CC BY 4.0').getAttribute('href'),'https://creativecommons.org/licenses/by/4.0/');
   await page.locator('#language').selectOption('it');
   assert.match(await credit.innerText(),/Adattati da BetInsight/);
   await button('football').click();assert.ok(!(await rows()).includes('Football fixture'));
   await button('tennis').click();assert.ok(!(await rows()).includes('Stadio Centrale del Tennis'));
   await button('harness_racing').click();await waitRow('Ippodromo di Agnano');
   await page.locator('#stadiumList button').filter({hasText:'Ippodromo di Agnano'}).click();
   await page.locator('#rightBody h3').filter({hasText:'Ippodromo di Agnano'}).waitFor();
   for(const [name,file,license] of [['Ippodromo di Agnano','q11355193.webp','CC BY-SA 3.0'],['PalaDozza','q367126.webp','CC BY-SA 4.0'],['Stadio Centrale del Tennis','q3967935.webp','CC BY 3.0']]){
    if(name==='Stadio Centrale del Tennis'){await button('tennis').click();await waitRow(name)}
    await page.locator('#stadiumList button').filter({hasText:name}).click();
    await page.waitForFunction(s=>{const img=document.querySelector('#rightBody .venue-photo img');return img?.src.endsWith(s)&&img.complete&&img.naturalWidth>0},file);
    assert.ok((await page.locator('#rightBody .venue-photo figcaption').textContent()).includes(license));
   }
   await page.locator('#stadiumList button').filter({hasText:'Ippodromo di Agnano'}).click();
   await page.locator('#language').selectOption('it');
   assert.equal(await button('harness_racing').textContent(),'Corse al trotto');
   assert.equal(await page.locator('#rightBody .venue-source').count(),0);
   await button('harness_racing').click();
   await page.waitForFunction(()=>!document.querySelector('#rightBody h3')?.textContent.includes('Ippodromo di Agnano'));
   await page.reload({waitUntil:'domcontentloaded'});await waitRow('Football fixture');
   assert.equal(await button('tennis').getAttribute('aria-pressed'),'false');
   assert.deepEqual(errors,[]);
   console.log('Browser passed: '+viewport.width+'px; football default, lazy bounded requests, all categories, combine/remove, details, translation, reload.');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
