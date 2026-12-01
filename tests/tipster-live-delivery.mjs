const base='https://app.betinsight.club';
for(const path of ['/admin/','/admin-tipps/laliga2.html?v=20261201-i18n4','/admin-tipps/laliga2.html?v=20261201-special1','/admin-tipps/special-markets-v1.js','/assets/tipster-i18n-v5.js']){
 try{const r=await fetch(base+path,{headers:{'cache-control':'no-cache'},signal:AbortSignal.timeout(15000)});const s=await r.text();console.log(JSON.stringify({path,status:r.status,url:r.url,cache:r.headers.get('cf-cache-status'),age:r.headers.get('age'),etag:r.headers.get('etag'),specialLink:s.includes('v=20261201-special1'),specialScript:s.includes('special-markets-v1.js'),v5:s.includes('tipster-i18n-v5.js'),helper:s.includes('bi-props-category'),size:s.length}));}
 catch(e){console.log(JSON.stringify({path,error:e.message,cause:e.cause?.code}));}
}
