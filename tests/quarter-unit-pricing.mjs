import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
const raw=gunzipSync(Buffer.from([0,1,2,3].map(i=>fs.readFileSync('admin-tipps/livev11.part'+i,'utf8')).join('').replace(/\s/g,''),'base64')).toString('utf8');
const expected=[...Array.from({length:20},(_,i)=>(i+1)/4),...Array.from({length:5},(_,i)=>i+6)];
for (const name of ['index.html','laliga2.html']){
  const wrapper=fs.readFileSync('admin-tipps/'+name,'utf8');
  const patch=wrapper.split('// BI_QUARTER_UNIT_PRICING_START')[1].split('// BI_QUARTER_UNIT_PRICING_END')[0];
  const ctx={html:raw};vm.runInNewContext(patch,ctx);
  const html=ctx.html;
  const select=html.match(/<select id="preisUnits">([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...select.matchAll(/<option value="([^"]+)"/g)].map(m=>Number(m[1])),expected);
  assert.match(select,/<option value="3" selected>/);
  assert.ok(!html.includes('Number.isInteger(price)&&price>=1'));
  const rule=html.match(/const price=Number\(clean\(\$\('preisUnits'\)\.value\)\)[\s\S]*?&&\(Number.isFinite\(price\)[\s\S]*?Number.isInteger\(price\)\)\)/)[0];
  const expr=rule.slice(rule.lastIndexOf('&&(Number.isFinite(price)')+2);
  for(const price of expected)assert.equal(vm.runInNewContext(expr,{price}),true);
  for(const price of [0,-1,0.1,0.3,1.33,5.25,10.25,11,99.5,100,101,NaN,Infinity])assert.equal(vm.runInNewContext(expr,{price}),false);
  assert.equal(html.split("Number(p.preis_units)>=0.25").length-1,2);
  assert.equal(html.split("Number.isFinite(price)&&price>=0.25").length-1,2);
  console.log(name+': 25 options, valid/invalid price cases, default, both save and publish paths passed');
}
const frank=fs.readFileSync('admin-tipps/frank-one-unit-v1.js','utf8');
const callbacks={};
const mock={
  id:'preisUnits',tagName:'SELECT',isConnected:true,options:expected.map(v=>({value:String(v)})),value:'3',dataset:{},
  replaceChildren(...opts){this.options=opts;this.value=opts[0].value;},setAttribute(){},
  insertAdjacentElement(){},matches(){return true;}
};
const context={sessionStorage:{getItem:()=>JSON.stringify({adminId:'ADM-003'})},document:{querySelectorAll:sel=>sel==='input,select'?[mock]:[],getElementById:()=>null,createElement:()=>({style:{}}),addEventListener:(k,fn)=>callbacks[k]=fn,readyState:'complete',documentElement:{}},MutationObserver:class{observe(){}},Option:class{constructor(text,value){this.text=text;this.value=value;}},requestAnimationFrame:fn=>fn()};
vm.runInNewContext(frank,context);
assert.deepEqual(Array.from(mock.options,o=>o.value),['0.25','0.5','0.75','1']);
assert.equal(mock.value,'1');mock.value='0.5';callbacks.change({target:mock});assert.equal(mock.value,'0.5');
mock.value='1.25';callbacks.change({target:mock});assert.equal(mock.value,'1');
console.log('Frank: maximum 1 Unit, selected valid fraction retained, invalid value reset');
