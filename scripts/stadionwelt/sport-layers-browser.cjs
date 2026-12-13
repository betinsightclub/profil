const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const football={id:101,name:'Football fixture',city:'Roma',country:'Italy',latitude:42,longitude:12,capacity:70000};
const tennis={id:201,name:'Tennis fixture',city:'Roma',country:'Italy',latitude:41.9,longitude:12.5,sport:'tennis'};
const basketball={...tennis,id:202,name:'Basketball fixture',sport:'basketball'};
const harness={...tennis,id:203,name:'Harness fixture',sport:'harness_racing'};
const fixtures={tennis:[tennis],basketball:[basketball],harness_racing:[harness]};
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(!u.pathname.startsWith('/stadionwelt/')){res.writeHead(404).end();return}
  let file=path.resolve(root,'.'+u.pathname);
  if(u.pathname.endsWith('/'))file=path.join(file,'index.html');
  if(!file.startsWith(path.join(root,'stadionwelt')+path.sep)){res.writeHead(404).end();return}
  try{const body=await fs.readFile(file),type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(file)];
    res.writeHead(200,{'Content-Type':(type||'application/octet-stream')+'; charset=utf-8'}).end(body);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1366,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport}),calls=[],errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/functions/v1/stadium-world-preview',async route=>{
    const req=route.request(),body=req.method()==='POST'?req.postDataJSON():null;
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
    if(!body){await route.fulfill({status:204,headers});return}
    calls.push(body);
    await route.fulfill({headers,json:body.action==='public_catalog'?{ok:true,public:true,stadiums:[football]}:
     body.action==='public_venues'?{ok:true,venues:fixtures[body.sport],truncated:false}:{ok:true,visits:[]}});
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/stadionwelt/',{waitUntil:'domcontentloaded'});
   const button=s=>page.locator('button[data-sport="'+s+'"]');
   const rows=()=>page.locator('#stadiumList .sname').allTextContents();
   const waitRow=name=>page.getByRole('button',{name:new RegExp(name)}).first().waitFor();
   await waitRow('Football fixture');
   assert.equal(await button('football').getAttribute('aria-pressed'),'true');
   assert.deepEqual(calls.filter(x=>x.action==='public_venues'),[]);
   await button('tennis').click();await waitRow('Tennis fixture');
   const request=calls.find(x=>x.action==='public_venues');
   assert.equal(request.sport,'tennis');
   assert.ok(request.south<request.north && request.north-request.south<180);
   assert.equal(Object.hasOwn(request,'member_token'),false);
   await button('basketball').click();await waitRow('Basketball fixture');
   assert.deepEqual(new Set(await rows()),new Set(['Football fixture','Tennis fixture','Basketball fixture']));
   await button('football').click();assert.ok(!(await rows()).includes('Football fixture'));
   await button('tennis').click();assert.ok(!(await rows()).includes('Tennis fixture'));
   await button('harness_racing').click();await waitRow('Harness fixture');
   await page.locator('#stadiumList button').filter({hasText:'Harness fixture'}).click();
   await page.locator('#rightBody h3').filter({hasText:'Harness fixture'}).waitFor();
   await page.locator('#language').selectOption('it');
   assert.equal(await button('harness_racing').textContent(),'Corse al trotto');
   await button('harness_racing').click();
   await page.waitForFunction(()=>!document.querySelector('#rightBody h3')?.textContent.includes('Harness fixture'));
   await page.reload({waitUntil:'domcontentloaded'});await waitRow('Football fixture');
   assert.equal(await button('tennis').getAttribute('aria-pressed'),'false');
   assert.deepEqual(errors,[]);
   console.log('Browser passed: '+viewport.width+'px; football default, lazy bounded requests, all categories, combine/remove, details, translation, reload.');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
