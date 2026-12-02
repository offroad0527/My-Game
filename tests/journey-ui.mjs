import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import {chromium} from 'playwright';
const root=path.resolve(import.meta.dirname,'..'),output=path.join(os.tmpdir(),'my-game-journey');
await fs.mkdir(output,{recursive:true});
const server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname,target=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!target.startsWith(root+path.sep))throw Error('path');const content=await fs.readFile(target);res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'}[path.extname(target)]||'application/octet-stream')+'; charset=utf-8'});res.end(content)}catch{res.writeHead(404);res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}/`,browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
const results=[];
async function check(name,action){try{await action();results.push({name,passed:true})}catch(error){results.push({name,passed:false,error:error.message})}console.log(JSON.stringify(results.at(-1)))}
async function start(save={},real=false){
 const context=await browser.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true});
 await context.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
 if(!real)await context.route('**/island-scene-3d.js*',route=>route.fulfill({contentType:'text/javascript',body:'window.ISLAND_MAP={stepDuration:20,render(c,s){c.dataset.ready="1";c.dataset.position=s.position;c.dataset.nodeCount=s.kinds.length;c.dataset.homeLevel=s.homeLevel},toggleRotate(){return false},resetCamera(){}}'}));
 await context.addInitScript(save=>{if(!localStorage.getItem('拆拆奇遇存档-v1'))localStorage.setItem('拆拆奇遇存档-v1',JSON.stringify({stars:30,...save,journey:{routeVersion:2,...save.journey}}));if(!save.real){let seed=42;Math.random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646}}}, {...save,real});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>!!document.getElementById('roll-button').onclick,null,{timeout:60000});
 return {page,context,errors};
}
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('拆拆奇遇存档-v1')));
const enter=async page=>{await page.click('#roll-button');await page.waitForSelector('#event-card:not([hidden])');};
try{
await check('stamina exchange and task reward persist and cannot be claimed twice',async()=>{
 const now=Date.now(),date=new Date(now),day=`${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`;
 const {page,context,errors}=await start({journey:{energy:{day,value:0,updatedAt:now,rolls:5,claimed:[]}}});
 assert.equal(await page.locator('#roll-button').isDisabled(),true);await page.click('#energy-button');await page.click('#buy-energy');
 assert.equal((await saved(page)).journey.energy.value,5);assert.equal((await saved(page)).stars,25);
 await page.click('[data-energy-task="walk-5"]');assert.equal((await saved(page)).journey.energy.value,8);
 assert.ok(await page.locator('[data-energy-task="walk-5"]').isDisabled());await page.click('#close-energy');await page.reload();
 await page.waitForFunction(()=>document.getElementById('energy-count').textContent==='8');assert.deepEqual(errors,[]);await context.close();
});
await check('rest survives refresh and expires after two minutes without a second charge',async()=>{
 const {page,context,errors}=await start({pos:10});await enter(page);assert.equal(await page.locator('#event-type').textContent(),'悠闲格');
 const before=await saved(page);assert.equal(before.journey.energy.value,29);assert.ok(await page.locator('#finish-event').isDisabled());
 await page.screenshot({path:path.join(output,'rest-mobile.png')});await page.reload();await page.waitForSelector('#rest-countdown');
 assert.equal((await saved(page)).journey.restUntil,before.journey.restUntil);assert.equal((await saved(page)).journey.energy.value,29);
 await page.evaluate(()=>{const current=Date.now;Date.now=()=>current()+121000});await page.waitForFunction(()=>!document.getElementById('finish-event').disabled);
 await page.click('#finish-event');assert.ok(await page.locator('#event-card').isHidden());assert.deepEqual(errors,[]);await context.close();
});
await check('rewind resumes an interrupted roll and preserves pre-roll inventory',async()=>{
 const {page,context,errors}=await start({pos:11,stars:17,lap:3,materials:{木料:7,导线:4,齿轮:2},bag:['radio-core']});
 await page.click('#roll-button');await page.reload();await page.waitForSelector('#event-card:not([hidden])');
 assert.equal(await page.locator('#event-type').textContent(),'回退格');const state=await saved(page);
 assert.equal(state.pos,11);assert.equal(state.lap,3);assert.equal(state.stars,17);assert.equal(state.materials.木料,7);assert.deepEqual(state.bag,['radio-core']);assert.equal(state.journey.energy.value,29);assert.equal(state.journey.pending,null);assert.deepEqual(errors,[]);await context.close();
});
await check('building upgrades deduct materials and survive refresh',async()=>{
 const {page,context,errors}=await start({pos:12,materials:{木料:20,导线:20,齿轮:20}});await enter(page);assert.equal(await page.locator('#event-type').textContent(),'建筑格');
 for(let level=1;level<=3;level++){await page.click('#build-home');assert.equal((await saved(page)).journey.homeLevel,level)}
 assert.equal((await saved(page)).materials.木料,9);assert.equal((await saved(page)).stars,14);
 await page.screenshot({path:path.join(output,'home-mobile.png')});await page.reload();await page.waitForFunction(()=>!!document.getElementById('home-button').onclick);
 await page.click('#home-button');assert.match(await page.locator('#event-content').textContent(),/观星阁/);assert.deepEqual(errors,[]);await context.close();
});
await check('physical dice fixes its face to the actual movement and consumes one stamina',async()=>{
 const {page,context,errors}=await start({pos:0});await page.click('#roll-button');assert.ok(await page.locator('#dice-cube').evaluate(element=>element.classList.contains('is-rolling')));
 await page.waitForSelector('#event-card:not([hidden])');assert.equal(await page.locator('#dice-cube').getAttribute('data-face'),'1');assert.match(await page.locator('#dice-result').textContent(),/前进 1 格/);assert.equal((await saved(page)).journey.energy.value,29);assert.deepEqual(errors,[]);await context.close();
});
if(!process.argv.includes('--logic-only'))await check('real 15-node map shows the home, stamina and physical die on mobile',async()=>{
 const {page,context,errors}=await start({journey:{homeLevel:1}},true);await page.waitForSelector('canvas.island-webgl',{timeout:60000});assert.equal(await page.locator('#board').getAttribute('data-node-count'),'15');assert.equal(await page.locator('#board').getAttribute('data-home-level'),'1');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:path.join(output,'journey-mobile.png')});assert.deepEqual(errors,[]);await context.close();
});
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));process.exitCode=results.some(result=>!result.passed)?1:0;
