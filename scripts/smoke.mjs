import assert from 'node:assert/strict';
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const root=new URL('../',import.meta.url);
const base='http://127.0.0.1:'+String(process.env.PORT||4173);
const checks=[];
async function check(name,fn){try{await fn();checks.push({name,pass:true});}catch(error){checks.push({name,pass:false,error:error.message});}}
const context={window:{}};
runInNewContext(await readFile(new URL('content.js',root),'utf8'),context);
const data=context.window.PORTFOLIO;
await check('Seven projects and unique shareable IDs',()=>{assert.equal(data.projects.length,7);assert.equal(new Set(data.projects.map(p=>p.id)).size,7);assert.ok(data.projects.every(p=>/^[a-z]+$/.test(p.id)));});
await check('Updated contact details and all projects have artwork', async () => {
 assert.equal(data.email, '1096750646@qq.com');
 assert.ok(data.projects.every(project => project.image && !project.missing));
 const html = await readFile(new URL('index.html', root), 'utf8');
 assert.ok(html.includes('mailto:' + data.email));
 assert.match(html, /微信:13310603515/);
 assert.match(html, /电话:13310603515/);
});
for(const name of ['index.html','styles.css','content.js','app.js','assets/favicon.svg']){
 await check('HTTP '+name,async()=>{const res=await fetch(base+'/'+name);assert.equal(res.status,200);assert.ok(Number(res.headers.get('content-length'))>0);});
}
const pngs={'yujian-cover.png':[2046,1302],'7b95f.png':[2480,3508],'d07ed.jpg':[2480,3508]};
for(const [name,size]of Object.entries(pngs)){
 await check('Exact local design asset '+name,async()=>{const file=new URL('assets/'+name,root);const bytes=await readFile(file);
let dimensions;
if(bytes.subarray(1,4).toString()==='PNG'){
 dimensions=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
}else{
 assert.equal(bytes.readUInt16BE(0),0xffd8);
 let offset=2;
 while(offset<bytes.length){
  while(bytes[offset]===0xff)offset++;
  const marker=bytes[offset++];
  if(marker===0xd9||marker===0xda)break;
  if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;
  const length=bytes.readUInt16BE(offset);
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
   dimensions=[bytes.readUInt16BE(offset+5),bytes.readUInt16BE(offset+3)];break;
  }
  offset+=length;
 }
}
assert.deepEqual(dimensions,size);assert.ok((await stat(file)).size>0);const response=await fetch(base+'/assets/'+name,{method:'HEAD'});assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),name.endsWith('.jpg')?'image/jpeg':'image/png');assert.equal(Number(response.headers.get('content-length')),bytes.length);});
}
await check('Updated INKOO vector cover is served', async () => {
 const response = await fetch(base + '/assets/inkoo-cover.svg');
 assert.equal(response.status, 200);
 assert.match(response.headers.get('content-type'), /^image\/svg\+xml/);
 assert.match(await response.text(), /viewBox="64 8804 1156 720"/);
 assert.equal(data.projects.find(project => project.id === 'inkoo').image, './assets/inkoo-cover.svg');
});
const designFrames = {
 axon: '64 2898 1152 586',
 homi: '64 3941 1152 1011',
 memoir: '64 5354 1152 537.378',
};
for (const [projectId, frame] of Object.entries(designFrames)) {
 await check('Updated artwork for ' + projectId, async () => {
  const project = data.projects.find(item => item.id === projectId);
  assert.equal(project.image, './assets/' + projectId + '-cover.svg');
  const response = await fetch(new URL(project.image, base + '/'));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^image\/svg\+xml/);
  assert.ok((await response.text()).includes('viewBox="' + frame + '"'));
 });
}
for(const project of data.projects)await check('Direct detail URL '+project.id,async()=>{const response=await fetch(base+'/?project='+project.id);assert.equal(response.status,200);assert.match(await response.text(),/id="detail-view"/);});
await check('Seven projects point to the requested destinations', () => {
 const expected = [
  "https://pualweal-tech.github.io/-/",
  "https://axon-rho-smoky.vercel.app/",
  "https://homi-smart-home.vercel.app/",
  "https://memory-sigma-nine.vercel.app/",
  "https://charles-portfolio-pied.vercel.app/#poster",
  "https://charles-portfolio-pied.vercel.app/#poster",
  "https://charles-portfolio-pied.vercel.app/#poster"
];
 assert.deepEqual(Array.from(data.projects, project => project.externalUrl), expected);
});
await check('Missing resources return 404',async()=>assert.equal((await fetch(base+'/nonexistent.png')).status,404));
await check('Parent directory request is blocked',async()=>assert.equal((await fetch(base+'/%2e%2e%5Coutside.txt')).status,403));
await check('No expiring asset URLs in runtime files',async()=>{for(const name of ['index.html','content.js','app.js','styles.css'])assert.doesNotMatch(await readFile(new URL(name,root),'utf8'),/figma\.com\/api\/mcp\/asset/);});
const report={time:new Date().toISOString(),base,passed:checks.filter(c=>c.pass).length,total:checks.length,checks};
await mkdir(new URL('reports/',root),{recursive:true});
await writeFile(new URL('reports/smoke-test.json',root),JSON.stringify(report,null,2));
console.log(report.passed+'/'+report.total+' checks passed');
for(const failed of checks.filter(c=>!c.pass))console.error(failed.name+': '+failed.error);
if(report.passed!==report.total)process.exitCode=1;
