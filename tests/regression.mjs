import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
const artifacts = process.env.REVIEW_ARTIFACTS || path.join(os.tmpdir(), 'my-game-regression');
await fs.mkdir(artifacts,{recursive:true});
const server = http.createServer(async(req,res)=>{
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const target = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!target.startsWith(root + path.sep)) throw new Error('Invalid path');
    const type = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[path.extname(target)] || 'application/octet-stream';
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
    res.end(await fs.readFile(target));
  } catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined),args:['--enable-unsafe-swiftshader']});
const cases=[];
async function check(name,fn) {try{await fn();cases.push({name,passed:true});}catch(e){cases.push({name,passed:false,error:e.message});}console.log(JSON.stringify(cases.at(-1)));}
async function game(save={},options={}) {
  const context=await browser.newContext({viewport:options.viewport||{width:390,height:844},ignoreHTTPSErrors:true});
  await context.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
  if(!options.realMap) await context.route('**/island-scene-3d.js*',route=>route.fulfill({contentType:'text/javascript',body:'window.ISLAND_MAP={stepDuration:80,render(c,{position}){c.dataset.ready="1";c.dataset.position=position},toggleRotate(){return false},resetCamera(){}};'}));
  if(options.fallback) await context.route('**/island-scene-3d.js*',route=>route.abort());
  await context.addInitScript(({save,random})=>{
    if(!localStorage.getItem('拆拆奇遇存档-v1'))localStorage.setItem('拆拆奇遇存档-v1',JSON.stringify({stars:10,...save}));
    if(random){let first=true,seed=12345;Math.random=()=>{if(first){first=false;return 0;}seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};}
  },{save,random:!options.realMap});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  if(options.realMap){
    page.on('console',msg=>{if(msg.type()==='error')console.log('MAP ERROR:',msg.text());});
    page.on('requestfailed',req=>console.log('MAP REQUEST:',req.url(),req.failure()?.errorText));
  }
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>document.getElementById('roll-button').onclick!==null,null,{timeout:60000});
  return {page,context,errors};
}
async function roll(page){await page.click('#roll-button');await page.waitForSelector('#event-card:not([hidden])');}
const stars=page=>page.locator('#star-count').textContent().then(Number);

try {
await check('walking cannot open ship event early',async()=>{
 const {page,context}=await game({pos:0});
 const hidden=await page.evaluate(()=>{document.getElementById('roll-button').click();document.getElementById('ship-button').click();return document.getElementById('event-card').hidden;});
 assert.equal(hidden,true);
 await page.waitForSelector('#event-card:not([hidden])');
 assert.equal(await page.locator('#event-type').textContent(),'奇遇格');await context.close();
});
await check('collapsed mobile sidebars stay compact and can open',async()=>{
 const {page,context}=await game();
 for(const selector of ['.hud-inventory','.hud-profile'])assert.ok((await page.locator(selector).boundingBox()).height<=50);
 await page.click('.hud-inventory > summary');assert.ok(await page.locator('#inventory').isVisible());await context.close();
});
await check('match grid rejects row-edge wrap',async()=>{
 const {page,context}=await game({pos:2,challengeCount:2});await roll(page);
 const before=await page.locator('.goal-card').textContent();
 await page.click('[data-match="4"]');await page.click('[data-match="5"]');
 assert.equal(await page.locator('.goal-card').textContent(),before);await context.close();
});
await check('find-difference stops at attempt limit and supports retry',async()=>{
 const {page,context}=await game({pos:2,challengeCount:0});await roll(page);
 const left=await page.locator('.diff-row').first().locator('span').allTextContents();
 const right=await page.locator('[data-diff]').allTextContents();
 const same=right.findIndex((v,i)=>v===left[i]);const target=right.findIndex((v,i)=>v!==left[i]);
 for(let i=0;i<6;i++) await page.locator(`[data-diff="${same}"]`).evaluate(el=>el.click());
 const before=await stars(page);await page.locator(`[data-diff="${target}"]`).evaluate(el=>el.click());
 assert.equal(await stars(page),before);assert.ok(await page.locator('[data-level="1"]').count());await context.close();
});
await check('match grid stops after the last move and can restart',async()=>{
 const {page,context}=await game({pos:2,challengeCount:2});await roll(page);
 const icons=await page.locator('[data-match]').allTextContents();
 const a=icons.findIndex((v,i)=>i%5<4&&v===icons[i+1]);assert.ok(a>=0);
 for(let n=0;n<7;n++){await page.click(`[data-match="${a}"]`);await page.click(`[data-match="${a+1}"]`);}
 assert.match(await page.locator('#match-status').textContent(),/步数用完/);
 assert.equal(await page.locator('[data-match]:enabled').count(),0);
 await page.click('[data-level="1"]');assert.equal(await page.locator('.replay-levels').count(),1);
 assert.equal(await page.locator('[data-match]:enabled').count(),25);await context.close();
});
await check('item assembly requires complete dismantling and records its discovery',async()=>{
 const {page,context}=await game({pos:4});await roll(page);
 await page.click('[data-dis="radio"]');for(let n=0;n<3;n++)await page.click('#take-part');
 await page.click('[data-dis="lamp"]');for(let n=0;n<4;n++)await page.click('#take-part');
 for(const [slot,part] of Object.entries({base:'lamp-base',body:'lamp-body',top:'lamp-shade',core:'radio-core'})){
  await page.click(`[data-p="${part}"]`);await page.click(`[data-s="${slot}"]`);
 }
 const before=await stars(page);await page.click('#check-goal');assert.equal(await stars(page),before);
 assert.match(await page.locator('#feedback').textContent(),/拆解完成/);
 await page.click('[data-dis="radio"]');await page.click('#take-part');await page.click('#check-goal');
 assert.equal(await stars(page),before+1);await page.click('#check-goal');assert.equal(await stars(page),before+1);
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('拆拆奇遇存档-v1')).discoveries.includes('radio-lamp')));await context.close();
});
await check('packing rewards only after every piece is placed',async()=>{
 const {page,context}=await game({pos:2,challengeCount:1,lap:2});await roll(page);const before=await stars(page);
 for(const index of [1,4,6,8,10]){await page.click('[data-piece="0"]');await page.click(`[data-cell="${index}"]`);}
 assert.equal(await stars(page),before);await page.click('[data-piece="0"]');await page.click('[data-cell="13"]');
 assert.equal(await stars(page),before+3);assert.equal(await page.locator('[data-cell]:enabled').count(),0);await context.close();
});
await check('skipping quiz cannot subsequently earn answer rewards',async()=>{
 const {page,context}=await game({pos:6});await roll(page);await page.click('.challenge-skip');
 const before=await stars(page);
 await page.locator('.quiz-answer').evaluateAll(els=>els.forEach(el=>el.click()));
 assert.equal(await stars(page),before);await context.close();
});
await check('exit during battle cancels pending turn',async()=>{
 const {page,context,errors}=await game();await page.click('#ship-button');await page.click('#start-battle');
 await page.click('[data-action="basic"]');await page.click('#combat-exit');await page.waitForTimeout(850);
 assert.equal(await page.locator('#start-battle').count(),1);assert.deepEqual(errors,[]);await context.close();
});
await check('battle victory rewards once and persists',async()=>{
 const {page,context,errors}=await game();await page.click('#ship-button');await page.click('#start-battle');const before=await stars(page);
 for(const action of ['basic','bio','basic','bio','basic']){
  await page.click(`[data-action="${action}"]`);
  await page.waitForFunction(()=>document.querySelector('#combat-finish')||document.querySelector('[data-action="basic"]:enabled'));
 }
 assert.equal(await stars(page),before+2);const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('拆拆奇遇存档-v1')));
 assert.equal(save.battleCount,1);assert.equal(save.materials.齿轮,1);assert.deepEqual(errors,[]);await context.close();
});
await check('refresh preserves materials and stars',async()=>{
 const {page,context}=await game({pos:0,stars:7,materials:{木料:3,导线:2,齿轮:1}});
 await roll(page);const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('拆拆奇遇存档-v1')));
 await page.reload();await page.waitForFunction(()=>document.getElementById('roll-button').onclick!==null);
 assert.equal(await stars(page),before.stars);assert.match(await page.locator('#inventory').textContent(),/木料 × 4/);await context.close();
});
await check('WebGL unavailable keeps game controls usable',async()=>{
 const {page,context,errors}=await game({}, {fallback:true});
 assert.match(await page.locator('#board').textContent(),/无法加载/);await page.click('.hud-settings > summary');await page.click('#rotate-toggle');await page.click('#camera-reset');
 await page.click('#ship-button');assert.equal(await page.locator('#start-battle').count(),1);assert.deepEqual(errors,[]);await context.close();
});
if(!process.argv.includes('--logic-only')) {
 for(const viewport of [{width:390,height:844},{width:1366,height:900}]) await check(`real 3D map ${viewport.width}px`,async()=>{
  const {page,context,errors}=await game({}, {viewport,realMap:true});
  await page.waitForSelector('canvas.island-webgl',{timeout:30000});
  assert.equal(await page.locator('#board').getAttribute('data-ready'),'1');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const visibleFraction=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
   const canvas=document.querySelector('canvas.island-webgl'),gl=canvas.getContext('webgl2');
   const pixels=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const corner=(canvas.height-1)*canvas.width*4;let changed=0,samples=0;
   for(let i=0;i<pixels.length;i+=64){samples++;if(Math.abs(pixels[i]-pixels[corner])+Math.abs(pixels[i+1]-pixels[corner+1])+Math.abs(pixels[i+2]-pixels[corner+2])>30)changed++;}
   resolve(changed/samples);
  })));
  assert.ok(visibleFraction>0.03,`3D scene is blank or obscured (${visibleFraction})`);
  await page.screenshot({path:path.join(artifacts,`game-${viewport.width}.png`)});
  if(viewport.width<761)await page.click('.hud-settings > summary');
  await page.click('#rotate-toggle');await page.click('#camera-reset');await roll(page);assert.deepEqual(errors,[]);await context.close();
 });
}
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
await fs.writeFile(path.join(artifacts,'test-results.json'),JSON.stringify(cases,null,2));
process.exitCode=cases.some(x=>!x.passed)?1:0;
