(() => {
const D=window.GAME_DATA,$=x=>document.getElementById(x);
const kinds=D.boardKinds;
const icons={"森林关":"🌲","物品关":"🧩","奇遇格":"🎁","工坊关":"🛠️","挑战关":"⏱️","解答关":"📚","故障格":"⚠️","悠闲格":"🐈","回退格":"↩️","建筑格":"🏡","终点":"🏁"};
let pos=0,stars=0,bag=[],selected=null,challengeCount=0,discoveries=new Set(),nextRollPenalty=0,lap=1,visitedZones=new Set(),codexTab="works";
const zoneNames=kinds.map((_,index)=>index<5?"森林":index<10?"海岸":"遗迹");
const materials={木料:0,导线:0,齿轮:0};
const tools={magnifier:0,repairKit:0};
const shipModules=[{id:"hull-basic",slot:"船体",name:"木甲船壳",emoji:"🛡️",hp:26,armor:2,cost:null},{id:"hull-reinforced",slot:"船体",name:"齿轮强化船壳",emoji:"🧱",hp:34,armor:4,cost:{木料:2,齿轮:1}},{id:"engine-basic",slot:"引擎",name:"旧式推进器",emoji:"🚀",speed:2,cost:null},{id:"engine-turbo",slot:"引擎",name:"导线涡轮引擎",emoji:"⚡",speed:4,cost:{导线:2,齿轮:1}},{id:"weapon-basic",slot:"武器",name:"脉冲发射器",emoji:"🔫",damage:10,type:"pulse",cost:null},{id:"weapon-arc",slot:"武器",name:"磁暴炮",emoji:"🧲",damage:14,type:"magnetic",cost:{导线:2,齿轮:1}}];
const recipeCatalog=[{id:"radio-lamp",name:"深夜电台灯",emoji:"📻💡",parts:["lamp-base","lamp-shade","radio-core"],desc:"能照明，也能播放电台"},{id:"signal-beacon",name:"信号灯塔",emoji:"🗼",parts:["lamp-base","lamp-core","radio-antenna"],desc:"把信号送得更远"},{id:"portable-radio",name:"便携收音机",emoji:"📻",parts:["radio-base","radio-body","radio-core"],desc:"轻巧的随身声音盒"}];
const shipUnlocked=new Set(["hull-basic","engine-basic","weapon-basic"]);let shipLoadout={船体:"hull-basic",引擎:"engine-basic",武器:"weapon-basic"},battleCount=0;
const previewMode=new URLSearchParams(location.search).get('preview')==='1';
const SAVE_KEY=previewMode?"拆拆奇遇试玩存档-v1":"拆拆奇遇存档-v1";let guideRegions=new Set(),guideCraftedTool=false,guideUsedTool=false,isMoving=false;
const J=window.JOURNEY_RULES;
let journey={routeVersion:2,energy:J.normalizeEnergy(null),restUntil:0,homeLevel:0,homeStyle:'teal',furniture:[],goalId:'home',avoidRareNext:false,lastDie:1,lastAdvance:0,pending:null,forestVisits:0,forestRun:null,garden:{saplings:0,flowers:0,fruits:0,planted:0}};
let restView=null,forestView=null;
function saveGame(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({...progressSnapshot(),journey}))}catch(e){}}
function loadGame(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(!s)return;if(Number.isInteger(s.pos)&&s.pos>=0&&s.pos<kinds.length)pos=s.pos;if(Number.isFinite(s.stars))stars=Math.max(0,s.stars);if(Array.isArray(s.bag)){const all=D.items.flatMap(x=>x.parts);bag=s.bag.map(id=>all.find(p=>p.id===id)).filter(Boolean)}if(Number.isInteger(s.challengeCount))challengeCount=Math.max(0,s.challengeCount);if(Array.isArray(s.discoveries))discoveries=new Set(s.discoveries.filter(x=>typeof x==="string"));if(Number.isInteger(s.nextRollPenalty))nextRollPenalty=Math.max(0,s.nextRollPenalty);if(Number.isInteger(s.lap))lap=Math.max(1,s.lap);if(Array.isArray(s.visitedZones))visitedZones=new Set(s.visitedZones.filter(x=>zoneNames.includes(x)));for(const n of Object.keys(materials))if(Number.isFinite(s.materials?.[n]))materials[n]=Math.max(0,s.materials[n]);for(const n of Object.keys(tools))if(Number.isFinite(s.tools?.[n]))tools[n]=Math.max(0,s.tools[n]);if(Array.isArray(s.shipUnlocked))s.shipUnlocked.filter(id=>shipModules.some(m=>m.id===id)).forEach(id=>shipUnlocked.add(id));if(s.shipLoadout)for(const slot of Object.keys(shipLoadout)){const id=s.shipLoadout[slot];if(shipModules.some(m=>m.id===id&&m.slot===slot))shipLoadout[slot]=id}if(Number.isInteger(s.battleCount))battleCount=Math.max(0,s.battleCount);if(Array.isArray(s.guide?.regions))guideRegions=new Set(s.guide.regions.filter(x=>zoneNames.includes(x)));guideCraftedTool=!!s.guide?.craftedTool;guideUsedTool=!!s.guide?.usedTool}catch(e){}}
function renderGuide(){const el=$("guide-progress");if(!el)return;const steps=[{done:guideRegions.size>=3,title:"探索森林、海岸和遗迹",detail:"落到森林关体验四季，冬季可得木料；海岸和遗迹可用右侧🌿采集。"}, {done:guideCraftedTool,title:"在工坊制作工具",detail:"放大镜用于找不同；维修包用于故障格。材料够时再制作。"}, {done:guideUsedTool,title:"遇到合适关卡时试用工具",detail:"使用是可选的；也可以把工具留到之后。"}, {done:battleCount>0,title:"配置飞船并迎战",detail:"船体、引擎、武器影响战斗；可以直接出击，也可先收集材料改装。"}];el.innerHTML=steps.map((x,i)=>'<div class="guide-step '+(x.done?"is-done":"")+'"><span>'+(x.done?"✓":(i+1))+'</span><div><b>'+x.title+'</b><small>'+x.detail+'</small></div></div>').join("")}
function renderCodex(){const tabs=$("codex-tabs"),body=$("codex-content"),count=$("codex-count");if(!tabs||!body)return;const parts=D.items.flatMap(x=>x.parts),partCount=parts.filter(p=>bag.some(q=>q.id===p.id)).length;const title={works:"作品配方",parts:"零件收藏",modules:"飞船模块"};const counts={works:discoveries.size+"/"+recipeCatalog.length,parts:partCount+"/"+parts.length,modules:shipUnlocked.size+"/"+shipModules.length};if(count)count.textContent=Object.values(counts).join(" · ");tabs.innerHTML=Object.keys(title).map(k=>'<button class="codex-tab '+(codexTab===k?"is-active":"")+'" data-codex-tab="'+k+'">'+title[k]+' <small>'+counts[k]+'</small></button>').join("");tabs.querySelectorAll("[data-codex-tab]").forEach(btn=>btn.onclick=()=>{codexTab=btn.dataset.codexTab;renderCodex()});if(codexTab==="works")body.innerHTML=recipeCatalog.map(x=>{const yes=discoveries.has(x.id);return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?x.emoji:"🔒")+'</span><div><b>'+x.name+'</b><small>'+(yes?x.desc:"尚未发现 · 到工坊尝试零件配方")+'</small></div><em>'+(yes?"已发现":"未发现")+'</em></article>'}).join("");else if(codexTab==="parts")body.innerHTML=parts.map(p=>{const yes=bag.some(q=>q.id===p.id),source=p.id.startsWith("radio")?"收音机物品关":"台灯物品关";return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?p.emoji:"🔒")+'</span><div><b>'+(yes?p.name:"未收集零件")+'</b><small>'+(yes?"已收入零件背包":"获取线索："+source+" · 拆解收集")+'</small></div><em>'+(yes?"已收集":"未收集")+'</em></article>'}).join("");else body.innerHTML=shipModules.map(m=>{const yes=shipUnlocked.has(m.id),stat=m.hp?"耐久 "+m.hp+" · 护甲 "+m.armor:m.speed?"机动 "+m.speed:"火力 "+m.damage,cost=m.cost?Object.entries(m.cost).map(([n,v])=>n+" ×"+v).join(" + "):"初始模块";return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?m.emoji:"🔒")+'</span><div><b>'+m.name+'</b><small>'+stat+' · '+(yes?"已解锁":cost+" · 飞船工坊制作")+'</small></div><em>'+(yes?"已解锁":"未解锁")+'</em></article>'}).join("")}
function progressSnapshot(){return {pos,stars,bag:bag.map(p=>p.id),challengeCount,discoveries:[...discoveries],nextRollPenalty,lap,visitedZones:[...visitedZones],materials:{...materials},tools:{...tools},shipUnlocked:[...shipUnlocked],shipLoadout:{...shipLoadout},battleCount,homeLevel:journey.homeLevel,homeStyle:journey.homeStyle,furniture:[...journey.furniture],garden:{...journey.garden},forestVisits:journey.forestVisits,guide:{regions:[...guideRegions],craftedTool:guideCraftedTool,usedTool:guideUsedTool}}}
function restoreDeparture(snapshot){
 pos=snapshot.pos;lap=snapshot.lap;stars=snapshot.stars;
 bag=snapshot.bag.map(id=>D.items.flatMap(item=>item.parts).find(part=>part.id===id)).filter(Boolean);
 discoveries=new Set(snapshot.discoveries);visitedZones=new Set(snapshot.visitedZones);
 Object.assign(materials,snapshot.materials);Object.assign(tools,snapshot.tools);
 shipUnlocked.clear();snapshot.shipUnlocked.forEach(id=>shipUnlocked.add(id));Object.assign(shipLoadout,snapshot.shipLoadout);
 challengeCount=snapshot.challengeCount;battleCount=snapshot.battleCount;nextRollPenalty=0;journey.homeLevel=snapshot.homeLevel;
 journey.homeStyle=snapshot.homeStyle||'teal';journey.furniture=Array.isArray(snapshot.furniture)?[...snapshot.furniture]:[];
 if(snapshot.garden)journey.garden={...snapshot.garden};if(Number.isInteger(snapshot.forestVisits))journey.forestVisits=snapshot.forestVisits;
 guideRegions=new Set(snapshot.guide.regions);guideCraftedTool=snapshot.guide.craftedTool;guideUsedTool=snapshot.guide.usedTool;
}
function loadJourney(){
 try{
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||"null"),data=saved?.journey||{};
  journey.energy=J.normalizeEnergy(data.energy);
  journey.restUntil=Number.isFinite(data.restUntil)?Math.min(data.restUntil,Date.now()+J.REST_MS):0;
  journey.homeLevel=Number.isInteger(data.homeLevel)?Math.max(0,Math.min(3,data.homeLevel)):0;
  journey.homeStyle=['teal','rose','violet'].includes(data.homeStyle)?data.homeStyle:'teal';
  journey.furniture=Array.isArray(data.furniture)?data.furniture.filter(id=>id==='cat-bed'||id==='reading-chair'):[];
  for(const key of Object.keys(journey.garden))if(Number.isInteger(data.garden?.[key]))journey.garden[key]=Math.max(0,data.garden[key]);
  journey.forestVisits=Number.isInteger(data.forestVisits)?Math.max(0,data.forestVisits):0;
  if(data.forestRun&&Number.isInteger(data.forestRun.season)&&data.forestRun.season>=0&&data.forestRun.season<4){const savedRun=data.forestRun;journey.forestRun={season:savedRun.season,phase:savedRun.phase==='active'?'active':'prepare',gear:Array.isArray(savedRun.gear)?[...new Set(savedRun.gear.filter(value=>value==='blanket'||value==='spray'))]:[],loot:Math.max(0,Math.min(5,Number(savedRun.loot)||0)),hits:Math.max(0,Math.min(2,Number(savedRun.hits)||0)),deadline:Number(savedRun.deadline)||0,nextBug:Number(savedRun.nextBug)||Date.now()+10000};}
  journey.goalId=typeof data.goalId==='string'?data.goalId:'home';
  journey.avoidRareNext=!!data.avoidRareNext;
  journey.lastDie=Number.isInteger(data.lastDie)&&data.lastDie>=1&&data.lastDie<=6?data.lastDie:1;
  journey.lastAdvance=Number.isInteger(data.lastAdvance)?Math.max(0,Math.min(6,data.lastAdvance)):0;
  if(data.pending&&Number.isInteger(data.pending.snapshot?.pos)&&data.pending.snapshot.pos>=0&&data.pending.snapshot.pos<kinds.length&&Number.isInteger(data.pending.face)&&data.pending.face>=1&&data.pending.face<=6&&Number.isInteger(data.pending.advance)&&data.pending.advance>=1&&data.pending.advance<=6)journey.pending=data.pending;
  if(!data.routeVersion&&saved?.pos===11)pos=14;
 }catch(e){}
}
const timeLabel=milliseconds=>{const seconds=Math.max(0,Math.ceil(milliseconds/1000));return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")};
function energyPanel(){
 journey.energy=J.normalizeEnergy(journey.energy);const energy=journey.energy,amount=Math.min(5,J.CAP-energy.value);
 $("energy-content").innerHTML='<div class="energy-total">⚡ <b>'+energy.value+'</b><span>/ '+J.CAP+'</span></div><p>每天首次进入补满30体力。未满时每5分钟恢复1点，离线也会恢复。</p><p id="recovery-clock"></p><section class="supply-option"><b>✦ 星币兑换</b><small>沿用背包中的星星余额，目前有 '+stars+'。每1星币兑换1体力。</small><button id="buy-energy" class="item-choice" '+(!amount||stars<amount?'disabled':'')+'>'+(amount?'用 '+amount+' 星币换 '+amount+' 体力':'体力已满')+'</button></section>'+[{id:"walk-5",goal:5,reward:3},{id:"walk-10",goal:10,reward:5}].map(task=>{const claimed=energy.claimed.includes(task.id),ready=energy.rolls>=task.goal,room=J.CAP-energy.value>=task.reward;return '<section class="supply-option"><b>每日探索 '+task.goal+' 次 <span>'+Math.min(energy.rolls,task.goal)+'/'+task.goal+'</span></b><small>奖励 '+task.reward+' 体力；每日限领一次。</small><button class="item-choice" data-energy-task="'+task.id+'" '+(claimed||!ready||!room?'disabled':'')+'>'+(claimed?'今日已领取':!ready?'继续探索':!room?'体力空位不足，稍后领取':'领取 '+task.reward+' 体力')+'</button></section>'}).join("");
 $("buy-energy").onclick=()=>{journey.energy=J.normalizeEnergy(journey.energy);const gain=Math.min(5,J.CAP-journey.energy.value);if(!gain||stars<gain)return;stars-=gain;journey.energy=J.addEnergy(journey.energy,gain);$("star-count").textContent=stars;saveGame();energyPanel();tickJourney()};
 document.querySelectorAll("[data-energy-task]").forEach(button=>button.onclick=()=>{journey.energy=J.normalizeEnergy(journey.energy);const task=button.dataset.energyTask==="walk-5"?{goal:5,reward:3}:{goal:10,reward:5},energy=journey.energy;if(energy.rolls<task.goal||energy.claimed.includes(button.dataset.energyTask)||J.CAP-energy.value<task.reward)return;energy.claimed.push(button.dataset.energyTask);journey.energy=J.addEnergy(energy,task.reward);saveGame();energyPanel();tickJourney()});
 tickJourney();
}
function setDie(face){const rotations={1:"rotateX(0deg) rotateY(0deg)",2:"rotateX(0deg) rotateY(-90deg)",3:"rotateX(0deg) rotateY(-180deg)",4:"rotateX(0deg) rotateY(90deg)",5:"rotateX(-90deg) rotateY(0deg)",6:"rotateX(90deg) rotateY(0deg)"};$("dice-cube").style.setProperty("--die-rotation",rotations[face]);$("dice-cube").dataset.face=face;$("dice-cube").parentElement.setAttribute("aria-label","骰子点数："+face)}
function showRest(){
 restView?.dispose();restView=null;
 $("event-card").hidden=false;$("event-card").dataset.kind="悠闲格";$("event-type").textContent="悠闲格";$("event-title").textContent="被猫咪扣留的两分钟";
 $("event-description").textContent="小修被安排休息一下。等待结束前不能继续掷骰，倒计时在关闭页面后仍会继续。";
 $("event-content").innerHTML='<div class="rest-observatory" id="rest-scene"><div class="rest-3d" aria-label="立体小猫和太阳系场景"></div><div class="rest-loading">正在准备休息场景…</div></div><div class="rest-tabs"><button class="item-choice is-active" id="watch-cat">看小猫打盹</button><button class="item-choice" id="watch-space">探索太阳系</button></div><div class="solar-controls" hidden><span>拖动旋转 · 双指缩放 · 点星球查看</span><button id="solar-zoom-in" class="item-choice" aria-label="放大">＋</button><button id="solar-zoom-out" class="item-choice" aria-label="缩小">－</button></div><div class="solar-planets" hidden></div><div class="solar-info" aria-live="polite"></div><p class="solar-caption" hidden>公转速度按 NASA 行星周期同比例加速；轨道距离和大小为示意。<a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener noreferrer">数据来源</a></p><p class="rest-countdown" id="rest-countdown"></p>';
 const host=$("rest-scene"),content=$("event-content");let view='cat',scene=null;
 const changeView=next=>{view=next;host.classList.toggle('space-only',next==='solar');$("watch-cat").classList.toggle('is-active',next==='cat');$("watch-space").classList.toggle('is-active',next==='solar');content.querySelector('.solar-controls').hidden=next!=='solar';content.querySelector('.solar-planets').hidden=next!=='solar';content.querySelector('.solar-caption').hidden=next!=='solar';scene?.show(next)};
 $("watch-cat").onclick=()=>changeView('cat');$("watch-space").onclick=()=>changeView('solar');
 import('./solar-system.js?v=explore-v3').then(module=>{if(!host.isConnected||$("event-card").hidden)return;scene=module.mount(host);restView=scene;host.querySelector('.rest-loading').hidden=true;scene.show(view)}).catch(()=>{if(host.isConnected)host.querySelector('.rest-loading').textContent='立体场景暂时无法加载，请检查网络后刷新。';});
 $("finish-event").hidden=false;$("finish-event").textContent="休息中…";tickJourney();saveGame();
}
const homes=[{name:"一块等着开工的空地",cost:null,stars:0},{name:"小修小屋",cost:{木料:2},stars:3},{name:"花园小屋",cost:{木料:4,导线:2},stars:5},{name:"观星阁",cost:{木料:5,导线:2,齿轮:3},stars:8}];
const furnitureCatalog=[{id:'cat-bed',name:'小猫软窝',icon:'🐈',cost:{木料:1},stars:1},{id:'reading-chair',name:'观星椅',icon:'🪑',cost:{木料:1,导线:1},stars:2}];
function renderGoal(){
 const choices=[...(journey.homeLevel<3?[{id:'home',name:'升级家园：'+homes[journey.homeLevel+1].name,cost:homes[journey.homeLevel+1].cost,stars:homes[journey.homeLevel+1].stars,where:'建筑格'}]:[]),...shipModules.filter(m=>m.cost&&!shipUnlocked.has(m.id)).map(m=>({id:m.id,name:'制作'+m.name,cost:m.cost,stars:0,where:'飞船工坊'}))];
 const box=$("goal-progress"),select=$("goal-select");if(!box||!select)return;
 if(!choices.some(x=>x.id===journey.goalId))journey.goalId=choices[0]?.id||'';
 const options=choices.map(x=>'<option value="'+x.id+'">'+x.name+'</option>').join('');if(select.innerHTML!==options){select.innerHTML=options;select.value=journey.goalId}
 if(select.value!==journey.goalId)select.value=journey.goalId;
 const goal=choices.find(x=>x.id===journey.goalId);
 const markup=goal?'<b>'+goal.name+'</b><small>到'+goal.where+'完成</small><div class="goal-needs">'+Object.entries(goal.cost).map(([name,count])=>'<span class="'+(materials[name]>=count?'enough':'missing')+'">'+name+' '+materials[name]+'/'+count+'</span>').join('')+(goal.stars?'<span class="'+(stars>=goal.stars?'enough':'missing')+'">星币 '+stars+'/'+goal.stars+'</span>':'')+'</div>':'<p>家园和飞船模块目标都已完成。</p>';
 if(box.innerHTML!==markup)box.innerHTML=markup;
 select.disabled=!choices.length;
}
function showHome(canBuild){
 const level=journey.homeLevel,current=homes[level],next=homes[level+1];
 $("event-title").textContent="小修的家";$("event-description").textContent=canBuild?"建筑格到了。用沿途收集的材料，给小修留一个自己的角落。":"家园进度会自动保存。下次走到建筑格，就能继续建造。";
 $("event-content").innerHTML='<div class="home-preview level-'+level+' style-'+journey.homeStyle+'"><div class="home-moon">☾</div><div class="home-art">'+['🌱','🏠','🏡','🏰'][level]+'</div><div class="home-furniture">'+furnitureCatalog.filter(item=>journey.furniture.includes(item.id)).map(item=>'<span title="'+item.name+'">'+item.icon+'</span>').join('')+'</div><div class="home-garden">'+(level>=2?'🌿 🌷 🌿':'')+'</div></div><div class="goal-card"><b>'+current.name+'</b><p>家园等级 '+level+'/3</p><small>建好的房屋也会出现在浮岛上。</small></div>'+(next?'<div class="recipe-card"><b>'+(level?'升级为':'建造')+next.name+'</b><p>'+Object.entries(next.cost).map(([name,count])=>name+' ×'+count).join(' + ')+' + 星币 ×'+next.stars+'</p><button id="build-home" class="item-choice" '+(!canBuild?'disabled':'')+'>'+(canBuild?'开始建造':'到建筑格后可建造')+'</button><p id="home-feedback"></p></div>':'<p class="home-complete">家园已建成，欢迎小修回家。</p>')+(level?'<div class="home-decor"><b>给家添点颜色</b><p>外观随时可换，家具建成后会留在家里。</p><div class="home-style-options">'+[['teal','湖蓝屋顶'],['rose','珊瑚屋顶'],['violet','星夜屋顶']].map(([id,name])=>'<button class="item-choice '+(journey.homeStyle===id?'is-active':'')+'" data-home-style="'+id+'">'+name+'</button>').join('')+'</div><div class="home-furniture-options">'+furnitureCatalog.map(item=>'<button class="item-choice" data-furniture="'+item.id+'" '+(journey.furniture.includes(item.id)?'disabled':'')+'>'+item.icon+' '+item.name+' · '+Object.entries(item.cost).map(([name,count])=>name+'×'+count).join(' + ')+' + 星币×'+item.stars+(journey.furniture.includes(item.id)?' · 已拥有':'')+'</button>').join('')+'</div><p id="decor-feedback"></p></div>':'');
 $("event-content").insertAdjacentHTML('beforeend','<div class="goal-card"><b>🌱 家园小树林</b><p>树苗 ×'+journey.garden.saplings+' · 已种植 '+journey.garden.planted+' 棵</p><p>花卉 ×'+journey.garden.flowers+' · 果实 ×'+journey.garden.fruits+'</p><button id="plant-tree" class="item-choice" '+(!journey.garden.saplings?'disabled':'')+'>种下一棵树苗</button></div>');
 $("plant-tree").onclick=()=>{if(!journey.garden.saplings)return;journey.garden.saplings--;journey.garden.planted++;board();saveGame();showHome(canBuild)};
 if(next)$("build-home").onclick=()=>{if(!canBuild||journey.homeLevel!==level)return;const missing=Object.entries(next.cost).filter(([name,count])=>materials[name]<count);if(missing.length||stars<next.stars){$("home-feedback").textContent="还缺："+missing.map(([name,count])=>name+' ×'+(count-materials[name])).concat(stars<next.stars?['星币 ×'+(next.stars-stars)]:[]).join('、');return}Object.entries(next.cost).forEach(([name,count])=>materials[name]-=count);stars-=next.stars;journey.homeLevel++;$("star-count").textContent=stars;renderInventory();board();showHome(canBuild);saveGame()};
 $("event-content").querySelectorAll('[data-home-style]').forEach(button=>button.onclick=()=>{journey.homeStyle=button.dataset.homeStyle;board();showHome(canBuild);saveGame()});
 $("event-content").querySelectorAll('[data-furniture]').forEach(button=>button.onclick=()=>{const item=furnitureCatalog.find(x=>x.id===button.dataset.furniture);if(!item||!journey.homeLevel||journey.furniture.includes(item.id))return;const missing=Object.entries(item.cost).filter(([name,count])=>materials[name]<count);if(missing.length||stars<item.stars){$("decor-feedback").textContent='还缺：'+missing.map(([name,count])=>name+' ×'+(count-materials[name])).concat(stars<item.stars?['星币 ×'+(item.stars-stars)]:[]).join('、');return}Object.entries(item.cost).forEach(([name,count])=>materials[name]-=count);stars-=item.stars;journey.furniture.push(item.id);$("star-count").textContent=stars;renderInventory();board();showHome(canBuild);saveGame()});
 finish();$("finish-event").textContent="返回浮岛";
}
function tickJourney(){
 const previous=journey.energy;journey.energy=J.normalizeEnergy(previous);if(previous.value!==journey.energy.value||previous.day!==journey.energy.day){saveGame();if($("energy-dialog").open)energyPanel()}
 $("energy-count").textContent=journey.energy.value;renderGoal();
 const rest=Math.max(0,journey.restUntil-Date.now());
 $("roll-button").disabled=isMoving||rest>0||journey.energy.value===0;
 $("roll-button").textContent=rest>0?'休息 '+timeLabel(rest):journey.energy.value===0?'体力不足':'掷骰 · ⚡1';
 if($("energy-dialog").open){const clock=$("recovery-clock");if(clock)clock.textContent=journey.energy.value>=J.CAP?'体力已满':'下一点体力：'+timeLabel(J.remaining(journey.energy));const number=document.querySelector('.energy-total b');if(number)number.textContent=journey.energy.value}
 if($("event-card").dataset.kind==="悠闲格"&&!$("event-card").hidden){$("rest-countdown").textContent=rest?'距离休息结束 '+timeLabel(rest):'休息结束，小修又精神起来了。';$("finish-event").disabled=rest>0;$("finish-event").textContent=rest?'休息中…':'休息好了，继续冒险'}
}
const pause=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
async function runJourney(pending){
 isMoving=true;$("ship-button").disabled=true;$("home-button").disabled=true;$("energy-button").disabled=true;tickJourney();
 try{
  restoreDeparture(pending.snapshot);journey.lastDie=pending.face;journey.lastAdvance=pending.advance;board();
  $("dice-cube").classList.add("is-rolling");$("dice-result").textContent="骰子翻滚中…";await pause(780);setDie(pending.face);$("dice-cube").classList.remove("is-rolling");
  $("dice-result").textContent='掷出 '+pending.face+' 点 · 前进 '+pending.advance+' 格';
  for(let count=0;count<pending.advance;count++){pos=(pos+1)%kinds.length;if(pos===0){lap++;visitedZones.clear()}board();await pause(window.ISLAND_MAP.stepDuration)}
  journey.avoidRareNext=kinds[pos]==="悠闲格"||kinds[pos]==="回退格";
  if(kinds[pos]==="回退格"){
   document.querySelectorAll(".replay-levels,.challenge-skip").forEach(element=>element.remove());
   $("board-message").textContent="时空回退，返回本次出发点…";
   for(let count=0;count<pending.advance;count++){pos=(pos-1+kinds.length)%kinds.length;board();await pause(window.ISLAND_MAP.stepDuration)}
   restoreDeparture(pending.snapshot);journey.pending=null;$("star-count").textContent=stars;renderInventory();board();renderGuide();
   $("event-card").hidden=false;$("event-card").dataset.kind="回退格";$("event-type").textContent="回退格";$("event-title").textContent="咦，又回到出发点了";$("event-description").textContent="本次移动产生的位置、圈数和物品进度已一起回退。出发前已有的物品保留，本次消耗的体力不返还。";$("event-content").innerHTML='<div class="rewind-art">↩️</div><p>小修回到第 '+(pos+1)+' 格，下次再试试运气。</p>';$("finish-event").disabled=false;$("finish-event").textContent="返回浮岛";finish();
  }else{journey.pending=null;$("board-message").textContent='掷出 '+pending.face+' 点，停在第 '+(pos+1)+' 格 · 第 '+lap+' 圈';open(kinds[pos])}
  saveGame();
 }finally{$("dice-cube").classList.remove("is-rolling");isMoving=false;$("ship-button").disabled=false;$("home-button").disabled=false;$("energy-button").disabled=false;tickJourney()}
}
function zoneAt(i){return zoneNames[i]}
function renderInventory(){const el=$("inventory");if(el)el.innerHTML=Object.entries(materials).map(([n,v])=>'<span class="material-chip">'+n+' × '+v+'</span>').join("")+'<div class="tool-inventory">🔍 放大镜 ×'+tools.magnifier+'　🧰 维修包 ×'+tools.repairKit+'</div><div class="inventory-parts">零件：'+(bag.map(p=>p.emoji+p.name).join("、")||"尚未收集")+'</div>';saveGame();renderCodex()}
function exploreRegion(){
 const zone=zoneAt(pos),map={森林:{item:'木料',icon:'🌲',label:'整理倒木',prompt:'选择三根长度之和为 10 的木料'},海岸:{item:'导线',icon:'🌊',label:'修复信号',prompt:'选择三段阻值之和为 10 的导线'},遗迹:{item:'齿轮',icon:'🏛️',label:'开启机关',prompt:'选择三个数字之和为 10 的齿轮'}};
 if(zone==='森林'){$("board-message").textContent='森林探索请掷骰停在第1格 🌲 森林关。';return}
 const puzzles=[{numbers:[1,2,4,7,9],solution:[1,2,7]},{numbers:[1,3,4,6,8],solution:[1,3,6]},{numbers:[2,3,4,5,8],solution:[2,3,5]}];
 const task={...map[zone],...puzzles[Math.floor(Math.random()*puzzles.length)]};$("event-card").hidden=false;$("event-card").dataset.kind='区域探索';$("event-type").textContent=zone+' · 区域探索';$("event-title").textContent=task.icon+' '+task.label;
 $("event-description").textContent='消耗 1 体力开始，完成小谜题获得 '+task.item+' ×2。可以在当前区域重复探索。';
 $("event-content").innerHTML='<div class="goal-card"><b>准备探索 '+zone+'</b><p>每圈首次落点仍额外获得 1 个区域材料。</p><button id="start-region" class="item-choice">开始探索 · ⚡1</button><p id="region-status"></p></div>';
 $("finish-event").hidden=false;$("finish-event").disabled=false;$("finish-event").textContent='返回浮岛';
 $("start-region").onclick=()=>{const spent=J.spendEnergy(journey.energy);journey.energy=spent.state;if(!spent.ok){$("region-status").textContent='体力不足，可在补给站恢复或兑换。';tickJourney();return}saveGame();tickJourney();let selected=[],resolved=false;
  $("finish-event").hidden=true;$("event-content").innerHTML='<div class="goal-card"><b>'+task.prompt+'</b><p>选三张卡片，每次探索有两次尝试机会；再点已选卡片可取消。</p><div class="region-puzzle">'+task.numbers.map(n=>'<button class="item-choice" data-region-number="'+n+'">'+n+'</button>').join('')+'</div><p id="region-status">选择三张卡片。</p></div>';let attempts=0;
  $("event-content").querySelectorAll('[data-region-number]').forEach(button=>button.onclick=()=>{if(resolved)return;if(selected.includes(button)){selected=selected.filter(b=>b!==button);button.classList.remove('is-active');return}selected.push(button);button.classList.add('is-active');if(selected.length<3){$("region-status").textContent='已选 '+selected.length+'/3 张。';return}attempts++;const values=selected.map(b=>Number(b.dataset.regionNumber)).sort((a,b)=>a-b);if(values.every((n,i)=>n===task.solution[i])){resolved=true;materials[task.item]+=2;$("region-status").textContent='探索成功！获得 '+task.item+' ×2。';$("event-content").querySelectorAll('button').forEach(b=>b.disabled=true);renderInventory();finish();$("finish-event").textContent='返回浮岛'}else if(attempts>=2){resolved=true;$("region-status").textContent='这次没找到合适的组合，可以回到浮岛再试。';$("event-content").querySelectorAll('button').forEach(b=>b.disabled=true);finish();$("finish-event").textContent='返回浮岛'}else{selected.forEach(b=>b.classList.remove('is-active'));selected=[];$("region-status").textContent='组合不对，还有一次机会。'}});
 };
}
// The map scene and its movement animation live in the dedicated island-map module.
function board(){
  const map=$("board");
  const animate=map.dataset.ready==="1";
  window.ISLAND_MAP.render(map,{kinds,icons,zoneAt,position:pos,animate,homeLevel:journey.homeLevel,homeStyle:journey.homeStyle,furniture:journey.furniture,gardenTrees:journey.garden.planted});
  $("explore-button").title=zoneAt(pos)==='森林'?'森林请前往第1格探索':'探索'+zoneAt(pos)+'，采集'+({海岸:'导线',遗迹:'齿轮'}[zoneAt(pos)]);
}
function finish(){ $("finish-event").hidden=false;saveGame(); }
function showForest(resume=false,selectedSeason=null){
 $("event-card").hidden=false;$("event-card").dataset.kind='森林关';$("event-type").textContent='森林探索';$("event-title").textContent='四季森林';$("event-description").textContent='小修来到森林。准备好装备，再进入季节探索。';$("finish-event").hidden=true;
 if(!resume||!journey.forestRun){const season=selectedSeason===null?journey.forestVisits%4:selectedSeason;journey.forestVisits++;journey.forestRun={season,phase:'prepare',gear:[],loot:0,hits:0,deadline:0,nextBug:0};saveGame()}
 forestView?.dispose();forestView=window.FOREST_EXPLORATION.mount({container:$("event-content"),run:journey.forestRun,save:saveGame,onEscape:()=>{journey.forestRun=null;saveGame();$("event-card").hidden=true;$("event-card").dataset.kind='';$("board-message").textContent='已离开森林';forestView=null},onResult:result=>{
  journey.forestRun=null;forestView=null;
  if(result.success&&result.loot){if(result.season===3)materials.木料+=result.loot;else journey.garden[['saplings','flowers','fruits'][result.season]]+=result.loot;}
  saveGame();renderInventory();board();
  if(result.timeout){$("event-card").hidden=true;$("event-card").dataset.kind='';$("board-message").textContent=result.reason;return}
  $("event-description").textContent=result.reason;$("event-content").innerHTML='<div class="goal-card"><b>'+(result.success?'探索结束':'已撤离')+'</b><p>'+(result.success?'带回 '+window.FOREST_EXPLORATION.seasons[result.season].item+' ×'+result.loot+'。':'冬季未完成目标，未带回材料。')+'</p></div>';finish();$("finish-event").textContent='返回浮岛';
 }});
}
function open(k){
 $("event-card").hidden=false;$("event-card").dataset.kind=k;$("event-type").textContent=k;$("event-title").textContent=k;$("finish-event").hidden=true;$("finish-event").disabled=false;$("finish-event").textContent="完成并返回棋盘";
 document.querySelectorAll(".replay-levels,.challenge-skip").forEach(x=>x.remove());
 const zone=zoneAt(pos);let zoneReward="";if(k!=="飞船工坊"&&k!=="家园"&&!visitedZones.has(zone)){visitedZones.add(zone);guideRegions.add(zone);if(zone!=='森林'){const item=zone==='海岸'?'导线':'齿轮';materials[item]++;zoneReward="本圈首次到达获得 "+item+" ×1";renderInventory()}else zoneReward='森林关冬季可采木料'}
 const c=$("event-content");
 if(k==="森林关"){showForest();renderGuide();return}
 if(k==="悠闲格"){journey.restUntil=Date.now()+J.REST_MS;showRest();return}
 if(k==="建筑格"||k==="家园"){showHome(k==="建筑格");return}
 if(k==="物品关"){
 $("event-description").textContent="目标作品：深夜电台灯。按步骤拆开旧物，逐件收集组件，再组装出支撑、连接、照明和播放声音四种功能。";
 const parts=D.items.flatMap(x=>x.parts), removed=new Set(), slots={}, goal={base:"lamp-base",body:"lamp-body",top:"lamp-shade",core:"radio-core"};
 const feature={"radio-base":"支撑底座","radio-body":"保护外壳","radio-antenna":"接收信号","radio-core":"播放声音","lamp-base":"支撑底座","lamp-body":"连接结构","lamp-shade":"聚拢照明","lamp-core":"提供暖光"};
 const dismantled={}, order={radio:["radio-body","radio-antenna","radio-core","radio-base"],lamp:["lamp-shade","lamp-body","lamp-core","lamp-base"]},bolts={radio:new Set(),lamp:new Set()};
 let moves=0,completed=false,activeItem=null;
 function draw(){
 const names={base:"支撑底座",body:"连接结构",top:"照明部件",core:"声音核心"};
 const objectButtons=D.items.map(x=>{const done=dismantled[x.id]||0,seq=order[x.id];return '<button class="item-choice" data-dis="'+x.id+'">'+x.emoji+' '+x.name+' · '+done+'/'+seq.length+'</button>'}).join("");
 const next=activeItem&&dismantled[activeItem]<order[activeItem].length?parts.find(p=>p.id===order[activeItem][dismantled[activeItem]]):null;
 c.innerHTML='<div class="goal-card"><b>本关目标：深夜电台灯</b><p>功能目标：支撑 + 连接 + 照明 + 播放声音</p><small>放错组件会提示检查哪个功能槽；点已装组件可取回替换。</small></div>'+
 '<p><b>① 选择并逐步拆解旧物</b></p><div class="item-picker">'+objectButtons+'</div>'+
 (activeItem?'<div class="dismantle-step"><b>拆开外壳：卸下4颗固定件</b><small>左上遮住左下；右下同时被右上和左下挡住。先拆开没有被挡住的固定件。</small><div class="bolt-grid">'+['左上','右上','左下','右下'].map((name,index)=>'<button class="bolt '+(bolts[activeItem].has(index)?'removed':'')+'" data-bolt="'+index+'" '+(bolts[activeItem].has(index)?'disabled':'')+'>'+(bolts[activeItem].has(index)?'✓':'🔩')+' '+name+'</button>').join('')+'</div><p id="bolt-status">已拆除 '+bolts[activeItem].size+'/4</p><span>下一步拆下：</span><b>'+(next?next.emoji+" "+next.name:"已拆完")+'</b><small>'+(next?"功能："+feature[next.id]:"该物品拆解完成")+'</small><button id="take-part" class="item-choice" '+(next&&bolts[activeItem].size===4?"":"disabled")+'>'+(next?(bolts[activeItem].size===4?"拆下这个组件":"先卸下固定件"):"已全部拆下")+'</button></div>':'<p class="progress-copy">先选择收音机或台灯开始拆解。</p>')+
 '<p><b>② 零件箱</b> · 点选零件，再点对应功能槽位（'+removed.size+' 件）</p><div class="part-tray">'+parts.filter(p=>removed.has(p.id)&&!Object.values(slots).includes(p.id)).map(p=>'<button class="tray-part '+(selected===p.id?"is-selected":"")+'" data-p="'+p.id+'">'+p.emoji+' '+p.name+'<small>功能：'+feature[p.id]+'</small></button>').join("")+'</div>'+
 '<p><b>③ 组装新作品</b></p><div class="assembly-stage">'+Object.keys(goal).map(k=>'<button class="assembly-slot '+(slots[k]?"has-part":"can-place")+'" data-s="'+k+'"><span class="slot-art">'+(slots[k]?parts.find(p=>p.id===slots[k]).emoji:"🔧")+'</span><span class="slot-label">'+names[k]+'</span><span class="slot-content">'+(slots[k]?parts.find(p=>p.id===slots[k]).name+" · 点此取回":"选择组件放入")+'</span></button>').join("")+'</div><p id="feedback">目标进度：'+Object.keys(goal).filter(k=>slots[k]===goal[k]).length+'/4 个功能 · 操作 '+moves+'</p>'+
 '<button id="check-goal" class="item-choice">检查作品功能</button> <button id="clear-build" class="item-choice">清空重组</button> <button id="item-skip" class="item-choice">用 3 颗星跳过本关</button>';
 c.querySelectorAll("[data-dis]").forEach(b=>b.onclick=()=>{activeItem=b.dataset.dis;if(dismantled[activeItem]===undefined)dismantled[activeItem]=0;selected=null;draw()});
 c.querySelectorAll('[data-bolt]').forEach(button=>button.onclick=()=>{const index=Number(button.dataset.bolt),done=bolts[activeItem];if((index===2&&!done.has(0))||(index===3&&(!done.has(1)||!done.has(2)))){$("bolt-status").textContent='这颗被其他固定件挡住了，先拆上层。';return}done.add(index);moves++;draw()});
 const take=$("take-part");if(take)take.onclick=()=>{const id=order[activeItem][dismantled[activeItem]];if(id){dismantled[activeItem]++;removed.add(id);const p=parts.find(x=>x.id===id);if(!bag.some(x=>x.id===id))bag.push(p);moves++;draw()}};
 c.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{selected=b.dataset.p;draw()});
 c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const key=b.dataset.s;if(slots[key]){const returned=slots[key];delete slots[key];selected=null;$("feedback").textContent="已取回「"+parts.find(p=>p.id===returned).name+"」，可重新选择组件";draw();return}if(!selected){$("feedback").textContent="先从零件箱选一个组件";return}const id=selected;slots[key]=id;selected=null;moves++;draw();if(id!==goal[key]){const target=parts.find(p=>p.id===goal[key]);$("feedback").textContent="功能还不匹配：「"+names[key]+"」需要"+feature[target.id]+"类型的组件"}});
 $("clear-build").onclick=()=>{Object.keys(slots).forEach(k=>delete slots[k]);selected=null;draw()};
 $("item-skip").onclick=()=>{if(completed)return;if(stars<3){$("feedback").textContent="星星不足：跳过物品关需要 3 颗星。";return}stars-=3;$("star-count").textContent=stars;completed=true;saveGame();$("feedback").textContent="已花费 3 颗星跳过本关，本关不领取通关奖励。";$("item-skip").disabled=true;finish()};
 $("check-goal").onclick=()=>{const notDismantled=Object.entries(order).some(([id,seq])=>(dismantled[id]||0)<seq.length);if(notDismantled){$("feedback").textContent="先把收音机和台灯都拆解完成，再检查作品";return}const missing=Object.keys(goal).filter(k=>slots[k]!==goal[k]);if(missing.length){const map={base:"支撑底座",body:"连接结构",top:"照明部件",core:"声音核心"};$("feedback").textContent="尚未达成「"+map[missing[0]]+"」功能，请调整对应槽位。";return}if(completed){$("feedback").textContent="本关奖励已领取。";return}completed=true;stars++;discoveries.add("radio-lamp");$("star-count").textContent=stars;renderCodex();saveGame();$("discovery-count").textContent="已发现 "+discoveries.size+" 种作品配方";$("feedback").textContent="功能达成！新作品「深夜电台灯」启动，奖励 +1 星。";finish()};
 }
 draw();
 } else if(k==="工坊关"){
 $("event-description").textContent="从旅途背包选择配方，检查材料是否齐全。缺少组件时会告诉你名称和获取方式；新作品每种只发一次发现奖励。";
 const recipes=recipeCatalog;
 const toolRecipes=[{id:"magnifier",name:"放大镜",emoji:"🔍",cost:{导线:1,齿轮:1},description:"找不同关中揭示一处差异"},{id:"repairKit",name:"维修包",emoji:"🧰",cost:{木料:1,齿轮:1},description:"故障格中快速修复并获得 +1 星"}];
 function toolBench(){return '<div class="goal-card"><b>🧰 制作实用工具</b><p>选好要制作的工具；制作时扣除材料，工具留在背包，遇到对应关卡再决定是否使用。</p><small>冬季森林关获取木料；海岸和遗迹可采集导线与齿轮。</small></div>'+toolRecipes.map(t=>'<div class="tool-recipe"><div><b>'+t.emoji+' '+t.name+'　库存 ×'+tools[t.id]+'</b><small>'+t.description+' · 配方：'+Object.entries(t.cost).map(([n,v])=>n+' ×'+v).join(' + ')+'</small></div><button class="item-choice" data-tool-craft="'+t.id+'">制作</button></div>').join('')+'<p id="tool-craft-status" class="tool-status">材料足够时即可制作；也可以保留材料。</p>'}
 function renderWorkshop(){
 $("event-content").innerHTML=toolBench()+'<div class="goal-card"><b>零件背包</b><p>'+ (bag.map(p=>p.emoji+" "+p.name).join("　")||"暂时没有零件，先去物品关收集。")+'</p><small>配方材料消耗规则：发现作品会记录配方；材料暂不消耗，可继续尝试其他组合。</small></div>'+
 recipes.map(r=>{const missing=r.parts.filter(id=>!bag.some(p=>p.id===id));const names=r.parts.map(id=>{const p=D.items.flatMap(x=>x.parts).find(q=>q.id===id);return p?p.emoji+p.name:id}).join(" + ");const done=discoveries.has(r.id);return '<div class="recipe-card"><b>'+r.emoji+' '+r.name+(done?" · 已发现":"")+'</b><p>'+r.desc+'</p><small>配方：'+names+'</small><p class="recipe-status">'+(done?"已收入图鉴":missing.length?"还缺：":"材料齐全，可以制作")+(missing.length?missing.map(id=>{const p=D.items.flatMap(x=>x.parts).find(q=>q.id===id);return p?p.name+"（到"+(p.id.startsWith("radio")?"收音机":"台灯")+"物品关拆解）":id}).join("、"):"")+'</p><button class="item-choice" data-craft="'+r.id+'" '+(missing.length||done?"disabled":"")+'>制作配方</button></div>'}).join("");
 $("event-content").querySelectorAll("[data-craft]").forEach(btn=>btn.onclick=()=>{const recipe=recipes.find(r=>r.id===btn.dataset.craft);if(discoveries.has(recipe.id))return;discoveries.add(recipe.id);stars+=3;$("star-count").textContent=stars;$("discovery-count").textContent="已发现 "+discoveries.size+" 种作品配方";renderCodex();$("event-content").querySelectorAll(".recipe-card").forEach(card=>{if(card.innerHTML.includes(recipe.name)){card.querySelector(".recipe-status").textContent="制作成功！作品已加入图鉴，奖励 +3 星。";card.querySelector("button").disabled=true;card.querySelector("button").textContent="已发现"}})});
 $("event-content").querySelectorAll("[data-tool-craft]").forEach(btn=>btn.onclick=()=>{const t=toolRecipes.find(x=>x.id===btn.dataset.toolCraft),missing=Object.entries(t.cost).filter(([n,v])=>materials[n]<v);if(missing.length){$("tool-craft-status").textContent="材料不足："+missing.map(([n,v])=>n+" 还差 "+(v-materials[n])).join("、")+"；请继续探索森林、海岸或遗迹。";return}Object.entries(t.cost).forEach(([n,v])=>materials[n]-=v);tools[t.id]++;guideCraftedTool=true;renderInventory();renderWorkshop();renderGuide();$("tool-craft-status").textContent=t.name+" 制作完成，已经放入库存。"});
 }
 renderWorkshop();c.insertAdjacentHTML("afterbegin",'<button id="scrap-search" class="item-choice">翻找废料：找一个尚未收集的零件</button>');
 $("scrap-search").onclick=()=>{const all=D.items.flatMap(x=>x.parts),missing=all.filter(p=>!bag.some(q=>q.id===p.id));if(!missing.length){$("scrap-search").textContent="基础零件已收集齐，可继续尝试配方";$("scrap-search").disabled=true;return}const p=missing[Math.floor(Math.random()*missing.length)];bag.push(p);$("scrap-search").textContent="找到："+p.emoji+" "+p.name+"！重新查看配方";$("scrap-search").disabled=true;renderWorkshop();finish()};
 finish();
 } else if(k==="解答关"){
 $("event-title").textContent="知识小挑战";
 $("event-description").textContent="题目涵盖古诗、成语、猜谜、科普、简单数学、世界历史和生活常识。历史题可点资料来源核对；题目已随游戏打包，可花 3 星跳过。";
 const bank=window.GAME_QUIZ_BANK||[];
 const total=Math.min(2+Math.floor((lap-1)/2),4);
 let qindex=0,score=0,finished=false;
 const categories=[...new Set(bank.map(item=>item.type))];
 const startCategory=(lap+pos+challengeCount)%categories.length;
 const order=Array.from({length:total},(_,offset)=>{
  const type=categories[(startCategory+offset)%categories.length];
  const pool=bank.filter(item=>item.type===type);
  return pool[(lap+challengeCount+offset)%pool.length];
 });
 function showQuestion(){
  if(qindex>=total){
   finished=true;
   const reward=score+1;
   stars+=reward;
   $("star-count").textContent=stars;
   $("event-content").innerHTML='<div class="goal-card"><b>问答完成</b><p>答对 '+score+'/'+total+' 题，获得 '+reward+' 星。</p></div>';
   finish();
   return;
  }
  const item=order[qindex];
  const source=item.sourceUrl?'<a class="quiz-source" href="'+item.sourceUrl+'" target="_blank" rel="noopener">📎 资料来源：'+item.source+' ↗</a>':"";
  $("event-content").innerHTML='<div class="goal-card"><small>'+item.type+' · 第 '+(qindex+1)+'/'+total+' 题</small><p><b>'+item.q+'</b></p>'+source+'</div>'+item.opts.map((v,i)=>'<button class="item-choice quiz-answer" data-answer="'+i+'">'+v+'</button>').join("")+'<p id="quiz-feedback">选一个答案</p>';
  $("event-content").querySelectorAll("[data-answer]").forEach(btn=>btn.onclick=()=>{
   if(finished)return;
   if(Number(btn.dataset.answer)===item.ans){score++;qindex++;showQuestion()}
   else{$("quiz-feedback").textContent="再想想，可以重选；需要时可用星星跳过。"}
  });
 }
 showQuestion();
 const skip=document.createElement("button");
 skip.className="item-choice challenge-skip";
 skip.textContent="用 3 颗星兑换通过";
 $("event-card").appendChild(skip);
 skip.onclick=()=>{
  if(finished)return;
  if(stars<3){$("event-description").textContent="星星不足：跳过需要 3 颗星。";return}
  stars-=3;
  $("star-count").textContent=stars;
  finished=true;
  $("event-content").querySelectorAll(".quiz-answer").forEach(button=>button.disabled=true);
  $("event-content").insertAdjacentHTML("beforeend",'<p class="progress-copy">已花费 3 星跳过本关，不领取答题奖励。</p>');
  finish();
  skip.disabled=true;
 };
 } else if(k==="挑战关"){
 const mode=challengeCount++%4;
 let level=lap;
 const labels=["找不同","收纳整理","零件消除","点亮电路"];
 const title=labels[mode];
 $("event-title").textContent=title+" · Lv."+level;
 $("event-description").textContent="挑战随圈数升级。已到达第 "+lap+" 圈；可以重玩旧等级，也可以花 3 星跳过且不领取通关奖励。";
 const skip=document.createElement("button");skip.className="item-choice challenge-skip";skip.textContent="用 3 颗星跳过（不领奖励）";$("event-card").insertBefore(skip,$("event-content"));
 let completed=false;
 function lockChallenge(){$("event-content").querySelectorAll("button").forEach(button=>button.disabled=true)}
 function win(reward){if(completed)return;completed=true;stars+=reward;$("star-count").textContent=stars;skip.disabled=true;lockChallenge();$("event-content").insertAdjacentHTML("beforeend",'<p class="progress-copy">挑战完成，获得 +'+reward+' 星！</p>');finish()}
 skip.onclick=()=>{if(completed)return;if(stars<3){$("event-description").textContent="星星不足：挑战关跳过需要 3 颗星。";return}stars-=3;$("star-count").textContent=stars;completed=true;skip.disabled=true;lockChallenge();$("event-content").insertAdjacentHTML("afterbegin",'<p class="progress-copy">已花费 3 星跳过，本关不领取挑战奖励。</p>');saveGame();finish()};
 function oldLevels(){let h='<div class="replay-levels"><b>重玩等级：</b>';for(let n=1;n<=lap;n++)h+='<button class="item-choice" data-level="'+n+'">Lv.'+n+(n===level?"（重试）":"")+'</button>';return h+'</div>'}
 function startGame(){
 completed=false;skip.disabled=false;$("finish-event").hidden=true;
 $("event-card").querySelectorAll(".replay-levels").forEach(element=>element.remove());
 if(mode===0){
 const n=Math.min(4+level,9),base=["🔧","💡","📻","📡","🔋","⚙️","🪵","🦾","✨"],left=base.slice(0,n),right=left.slice(),diffs=Math.min(1+Math.floor((level-1)/2),n-1),targets=new Set();
 while(targets.size<diffs){const x=Math.floor(Math.random()*n);targets.add(x)}
 const alts=["🧩","🎈","🔩","🧲","🪛"];
 [...targets].forEach((idx,j)=>right[idx]=alts[j%alts.length]);
 let found=new Set(),tries=0,limit=n+level;
 $("event-content").innerHTML='<div class="goal-card"><b>找出两排零件中的不同处</b><p>找出 '+diffs+' 处不同；点第二排对应零件。最多点 '+limit+' 次。</p></div><button id="use-magnifier" class="item-choice" '+(tools.magnifier?"":"disabled")+'>🔍 使用放大镜（剩余 '+tools.magnifier+'）</button><div class="diff-row">'+left.map((x,i)=>'<span class="diff-tile">'+x+'</span>').join("")+'</div><div class="diff-row">'+right.map((x,i)=>'<button class="diff-tile" data-diff="'+i+'">'+x+'</button>').join("")+'</div><p id="diff-status">已找到 0/'+diffs+'</p>';
 $("event-content").querySelectorAll("[data-diff]").forEach(btn=>btn.onclick=()=>{if(completed||tries>=limit||found.has(Number(btn.dataset.diff)))return;tries++;const idx=Number(btn.dataset.diff);if(targets.has(idx)){found.add(idx);btn.disabled=true;btn.classList.add("found");$("diff-status").textContent="找到了 "+found.size+"/"+diffs} else $("diff-status").textContent="这处相同，再仔细看看（"+tries+"/"+limit+"）";if(found.size===diffs)win(2+Math.floor(level/2));else if(tries>=limit){$("diff-status").textContent="次数用完，可以重玩这个等级或用星兑换";lockChallenge()}});
 $("use-magnifier").onclick=()=>{if(completed||tries>=limit||!tools.magnifier)return;const idx=[...targets].find(x=>!found.has(x));if(idx===undefined)return;tools.magnifier--;guideUsedTool=true;renderInventory();renderGuide();found.add(idx);const target=$("event-content").querySelector('[data-diff="'+idx+'"]');target.disabled=true;target.classList.add("found");$("diff-status").textContent="放大镜指出了第 "+(idx+1)+" 个零件的差异（"+found.size+"/"+diffs+"）";$("use-magnifier").textContent="🔍 使用放大镜（剩余 "+tools.magnifier+"）";$("use-magnifier").disabled=tools.magnifier===0;if(found.size===diffs)win(2+Math.floor(level/2))};
 } else if(mode===1){
 const size=level===1?3:level===2?4:5,blocked=level===1?[4]:level===2?[0,3,12,15]:[12],total=size*size-blocked.length,pieces=total/2;
 const openCells=size*size-blocked.length;
 let used=new Set(blocked),orient="h",placed=0,moveCount=0,anchor=null;
 function pack(){
  const cellMarkup=Array.from({length:size*size},(_,i)=>{
   if(blocked.includes(i))return '<span class="pack-cell blocked">×</span>';
   return '<button class="pack-cell '+(used.has(i)?"packed":"")+'" data-cell="'+i+'">'+(used.has(i)?"🧩":"")+'</button>';
  }).join("");
  const pieceMarkup=Array.from({length:pieces-placed},(_,i)=>
   '<button class="tray-part '+(anchor===i?"is-selected":"")+'" data-piece="'+i+'">🧩 零件 '+(i+1)+'</button>'
  ).join("");
  $("event-content").innerHTML=
   '<div class="goal-card"><b>把零件整齐放进工具箱</b><p>选择一个零件，再点空格；方向可切换。工具箱 '+size+'×'+size+'，需放好 '+pieces+' 个长零件。</p><button id="orient" class="item-choice">方向：'+(orient==="h"?"横向":"纵向")+'（切换）</button></div>'+
   '<div class="pack-grid" style="grid-template-columns:repeat('+size+',1fr)">'+cellMarkup+'</div>'+
   '<div class="part-tray">'+pieceMarkup+'</div>'+
   '<p id="pack-status">已放好 '+placed+'/'+pieces+' · 操作 '+moveCount+'</p>';

  $("orient").onpointerup=(event)=>{
   event.preventDefault();
   orient=orient==="h"?"v":"h";
   pack();
  };
  $("event-content").querySelectorAll("[data-piece]").forEach((button)=>{
   button.onclick=()=>{
    anchor=Number(button.dataset.piece);
    pack();
   };
  });
  $("event-content").querySelectorAll("[data-cell]").forEach((button)=>{
   button.onclick=()=>{
    if(completed)return;
    if(anchor===null){
     $("pack-status").textContent="先选一个零件";
     return;
    }
    const index=Number(button.dataset.cell);
    const next=orient==="h"?(index%size<size-1?index+1:-1):index+size;
    if(next<0||next>=size*size||blocked.includes(next)||used.has(index)||used.has(next)){
     $("pack-status").textContent="这里放不下，请换位置或旋转方向";
     return;
    }

    // 一个长零件必须占两个有效格；只有全部有效格填满才结算奖励。
    used.add(index);
    used.add(next);
    placed++;
    moveCount++;
    anchor=null;
    pack();

    const filledCellCount=[...used].filter((cell)=>!blocked.includes(cell)).length;
    if(placed===pieces&&filledCellCount===openCells){
     win(2+Math.floor(level/2));
    }else if(placed>=pieces){
     $("pack-status").textContent="还有空格没有放满，请继续调整";
    }
   };
  });
 } pack();
 } else if(mode===2) {
 const size=5,icons=["🔋","💡","📻","⚙️"],goal=3+Math.floor(level/2),limit=Math.max(5,8-level),g=Array.from({length:size*size},()=>icons[Math.floor(Math.random()*icons.length)]);let first=null,turns=0,cleared=0,matchMessage="";
 function matches(){const set=new Set();for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x;if(x<size-2&&g[i]===g[i+1]&&g[i]===g[i+2]){set.add(i);set.add(i+1);set.add(i+2)}if(y<size-2&&g[i]===g[i+size]&&g[i]===g[i+2*size]){set.add(i);set.add(i+size);set.add(i+2*size)}}return set}
 function fill(){let set=matches();let tries=0;while(set.size&&tries++<20){set.forEach(i=>g[i]=icons[Math.floor(Math.random()*icons.length)]);set=matches()}}
 fill();
 function candy(){ $("event-content").innerHTML='<div class="goal-card"><b>连接同类零件，完成三消</b><p>相邻交换，消除至少 3 个相同组件。目标 '+goal+' 个；剩余 '+Math.max(0,limit-turns)+' 步。</p></div><div class="match-grid">'+g.map((v,i)=>'<button class="match-cell '+(first===i?"is-selected":"")+'" data-match="'+i+'" '+(turns>=limit?"disabled":"")+'>'+v+'</button>').join("")+'</div><p id="match-status">'+(matchMessage||"已消除 "+cleared+"/"+goal)+'</p>';
 $("event-content").querySelectorAll("[data-match]").forEach(btn=>btn.onclick=()=>{
  if(completed||turns>=limit)return;
  const i=Number(btn.dataset.match);
  if(first===null){first=i;btn.classList.add("is-selected");return}
  const adjacent=Math.abs(first-i)===size||(Math.floor(first/size)===Math.floor(i/size)&&Math.abs(first-i)===1);
  if(!adjacent){first=i;candy();return}
  const a=first,b=i,temp=g[a];g[a]=g[b];g[b]=temp;first=null;turns++;
  const set=matches();
  if(!set.size){const t=g[a];g[a]=g[b];g[b]=t;matchMessage="没有连成三个，交换已还原，再试试"}
  else{cleared+=set.size;set.forEach(k=>g[k]=icons[Math.floor(Math.random()*icons.length)]);fill();matchMessage="已消除 "+cleared+"/"+goal+" · 剩余 "+Math.max(0,limit-turns)+" 步"}
  if(turns>=limit&&cleared<goal)matchMessage="步数用完，可重玩这个等级或用星兑换";
  candy();
  if(cleared>=goal)win(3+Math.floor(level/2));
 });
 } candy();
 } else {
 const count=5,switches=Array.from({length:count},(_,i)=>i).sort(()=>Math.random()-.5).slice(0,Math.min(2+Math.floor(level/2),4));
 const lights=Array(count).fill(false),toggle=index=>{for(const i of [index-1,index,index+1])if(i>=0&&i<count)lights[i]=!lights[i]};
 switches.forEach(toggle);const limit=switches.length+2;let moves=0;
 function circuit(){const complete=lights.every(x=>!x);$("event-content").innerHTML='<div class="goal-card"><b>关闭全部警示灯</b><p>按一个开关，会同时切换它和左右相邻的灯。请在 '+limit+' 步内关闭所有灯。</p><div class="circuit-row">'+lights.map((on,i)=>'<button class="circuit-switch '+(on?'is-on':'')+'" data-circuit="'+i+'" '+(complete||moves>=limit?'disabled':'')+' aria-label="第'+(i+1)+'个开关，灯'+(on?'亮':'灭')+'">'+(on?'💡':'⚫')+'</button>').join('')+'</div><p>'+(moves>=limit&&!complete?'步数用完，可重试或跳过。':'已使用 '+moves+'/'+limit+' 步')+'</p></div>';
  $("event-content").querySelectorAll('[data-circuit]').forEach(button=>button.onclick=()=>{if(completed||moves>=limit)return;toggle(Number(button.dataset.circuit));moves++;circuit();if(lights.every(x=>!x))win(3+Math.floor(level/2));});
 }circuit();
 }
 $("event-card").insertAdjacentHTML("beforeend",oldLevels());
 $("event-card").querySelectorAll("[data-level]").forEach(btn=>btn.onclick=()=>{level=Number(btn.dataset.level);$("event-title").textContent=title+" · Lv."+level;completed=false;startGame()});
 }
 startGame();

 } else if(k==="奇遇格"){
 const event=Math.floor(Math.random()*5);
 if(event===0){const all=D.items.flatMap(x=>x.parts),p=all[Math.floor(Math.random()*all.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);$("event-title").textContent="旅行者的零件箱";$("event-description").textContent="旅行者送来组件："+p.emoji+" "+p.name+"，已加入背包。"}
 else if(event===1){stars+=2;$("star-count").textContent=stars;$("event-title").textContent="幸运发现";$("event-description").textContent="你捡到两颗星星，奖励 +2 星。"}
 else if(event===2){$("event-title").textContent="配方线索";$("event-description").textContent="线索：试着把灯具组件和收音机核心组合，或许能做出会播放声音的灯。";$("discovery-count").textContent="线索：灯具组件 + 收音机核心"}
 else {
  const item=({森林:'导线',海岸:'导线',遗迹:'齿轮'})[zone];
  $("event-title").textContent=event===3?'旅行者的交换站':'漂流补给箱';
  $("event-description").textContent=event===3?'旅人愿意交换物资。选择保留星币，或用星币换本区域材料。':'补给箱里空间有限，请选择带走星币还是本区域材料。';
  c.innerHTML='<div class="goal-card"><b>只能选择一次</b><div class="region-puzzle"><button class="item-choice" id="encounter-stars">'+(event===3?'保留星币，领取 1 星':'领取 2 星')+'</button><button class="item-choice" id="encounter-material">'+(event===3?'支付 2 星，换 ':'领取 ')+item+' ×2</button></div><p id="encounter-status"></p></div>';
  let resolved=false;const resolve=()=>{resolved=true;c.querySelectorAll('button').forEach(b=>b.disabled=true);renderInventory();$("star-count").textContent=stars;finish()};
  $("encounter-stars").onclick=()=>{if(resolved)return;stars+=event===3?1:2;$("encounter-status").textContent='星币已放入背包。';resolve()};
  $("encounter-material").onclick=()=>{if(resolved)return;if(event===3&&stars<2){$("encounter-status").textContent='星币不足，可以选择领取星币。';return}if(event===3)stars-=2;materials[item]+=2;$("encounter-status").textContent='获得 '+item+' ×2。';resolve()};
 }
 if(event<3)finish();
 } else if(k==="故障格"){
 $("event-title").textContent="修复断开的电路";
 $("event-description").textContent="旋转线路，让左上电源连接到右下灯泡；也可使用维修包或绕过故障。";
 c.innerHTML='<div class="goal-card"><b>⚡ 电源 → 电路 → 灯泡 💡</b><p>每点一次旋转90度。电流必须从左上格左侧进入，并从右下格右侧离开。</p><div id="repair-grid" class="repair-grid"></div><p id="fixmsg">寻找能连通的路径。</p></div><button id="use-repair-kit" class="item-choice" '+(tools.repairKit?"":"disabled")+'>🧰 使用维修包（剩余 '+tools.repairKit+'）</button><button id="bypass" class="item-choice">绕过：拿零件，下次少走一步</button>';
 const base=[10,12,10,10,3,12,10,10,3],turns=[1,2,1,2,2,3,1,3,1];let resolved=false,moves=0;
 const mask=index=>{const shift=turns[index]%4,value=base[index];return ((value<<shift)|(value>>(4-shift)))&15};
 const symbols={3:'└',5:'│',6:'┌',9:'┘',10:'─',12:'┐'};
 function connected(){let index=0,entry=8;const visited=new Set();while(!visited.has(index)){visited.add(index);const exits=mask(index);if(!(exits&entry))return false;const exit=exits&~entry;if(index===8&&exit===2)return true;const row=Math.floor(index/3),column=index%3;if(exit===1&&row>0){index-=3;entry=4}else if(exit===2&&column<2){index++;entry=8}else if(exit===4&&row<2){index+=3;entry=1}else if(exit===8&&column>0){index--;entry=2}else return false}return false}
 function renderCircuit(){const grid=$("repair-grid");grid.innerHTML=base.map((_,index)=>'<button class="repair-wire" data-wire="'+index+'" aria-label="旋转第 '+(index+1)+' 段线路">'+symbols[mask(index)]+'</button>').join('');grid.querySelectorAll('[data-wire]').forEach(button=>button.onclick=()=>{if(resolved)return;turns[Number(button.dataset.wire)]++;moves++;renderCircuit();$("fixmsg").textContent='已旋转 '+moves+' 次，继续接通线路。';if(connected()){resolved=true;stars++;$("star-count").textContent=stars;$("fixmsg").textContent='线路接通！获得 +1 星。';c.querySelectorAll('button').forEach(item=>item.disabled=true);finish()}})}
 renderCircuit();
 $("use-repair-kit").onclick=()=>{if(resolved||!tools.repairKit)return;resolved=true;tools.repairKit--;guideUsedTool=true;renderInventory();renderGuide();stars++;$("star-count").textContent=stars;$("fixmsg").textContent="维修包快速修复完成，获得 +1 星。";c.querySelectorAll("button").forEach(item=>item.disabled=true);finish()};
 $("bypass").onclick=()=>{if(resolved)return;resolved=true;const all=D.items.flatMap(item=>item.parts),part=all[Math.floor(Math.random()*all.length)];if(!bag.some(item=>item.id===part.id))bag.push(part);nextRollPenalty=1;$("fixmsg").textContent="故障已绕过，获得 "+part.name+"；下次掷骰少走一步。";c.querySelectorAll("button").forEach(item=>item.disabled=true);finish()};
 } else if(k==="飞船工坊"){
 $("event-title").textContent="飞船工坊";
 $("event-description").textContent="用三个模块位配置飞船：船体决定耐久与护甲，引擎提高机动，武器决定火力。装好后可随时迎战外星侦察机。";
 const c=$("event-content");
 function drawShip(){
  const slotNames=["船体","引擎","武器"];
  const cards=slotNames.map(slot=>'<section class="ship-slot"><h3>'+({船体:"🛡️ 船体",引擎:"🚀 引擎",武器:"🔫 武器"}[slot])+'</h3>'+shipModules.filter(m=>m.slot===slot).map(m=>{
   const unlocked=shipUnlocked.has(m.id),active=shipLoadout[slot]===m.id;
   const stat=m.hp?"耐久 "+m.hp+" · 护甲 "+m.armor:m.speed?"机动 "+m.speed:"火力 "+m.damage;
   const cost=m.cost?Object.entries(m.cost).map(([n,v])=>n+" ×"+v).join(" + "):"基础模块";
   return '<div class="ship-module '+(active?"is-equipped":"")+'"><div><b>'+m.emoji+' '+m.name+'</b><small>'+stat+' · '+cost+'</small></div>'+(unlocked?'<button class="item-choice" data-equip="'+m.id+'" '+(active?"disabled":"")+'>'+(active?"已装配":"装配")+'</button>':'<button class="item-choice" data-build="'+m.id+'">制作</button>')+'</div>'
  }).join("")+'</section>').join("");
  c.innerHTML='<div class="goal-card"><b>🛸 侦察机正在靠近</b><p>基础模块已免费备好。试着用岛上材料制作强化模块，再挑战一次回合战斗。</p><small>胜利奖励 +2 星、齿轮 ×1；战斗可重复，失败也能继续改装。</small></div><div class="ship-layout">'+cards+'</div><div class="goal-card"><b>当前配置</b><p>'+slotNames.map(slot=>{const m=shipModules.find(x=>x.id===shipLoadout[slot]);return m.emoji+" "+slot+"："+m.name}).join("<br>")+'</p></div><div id="battle-result"></div><button id="start-battle" class="primary-button">⚔️ 出击迎战</button>';
  c.querySelectorAll("[data-equip]").forEach(btn=>btn.onclick=()=>{const m=shipModules.find(x=>x.id===btn.dataset.equip);shipLoadout[m.slot]=m.id;saveGame();drawShip()});
  c.querySelectorAll("[data-build]").forEach(btn=>btn.onclick=()=>{const m=shipModules.find(x=>x.id===btn.dataset.build);if(!m||shipUnlocked.has(m.id))return;const enough=Object.entries(m.cost).every(([n,v])=>materials[n]>=v);if(!enough){$("event-description").textContent="材料不足："+Object.entries(m.cost).filter(([n,v])=>materials[n]<v).map(([n,v])=>n+" 还差 "+(v-materials[n])).join("、")+"。在地图首次探索森林、海岸和遗迹可各获得一种材料。";return}Object.entries(m.cost).forEach(([n,v])=>materials[n]-=v);shipUnlocked.add(m.id);shipLoadout[m.slot]=m.id;renderInventory();drawShip()});
  $("start-battle").onclick=()=>fight();
 }
 // Battle scene owns its own interface and turn-by-turn actions.
 function fight(){
  $("finish-event").hidden=true;
  window.BATTLE_SCENE.mount({
   container:c,
   modules:shipModules,
   loadout:shipLoadout,
   unlocked:[...shipUnlocked],
   battleNumber:battleCount+1,
   onExit:()=>{drawShip();finish()},
   onResult:(result)=>{battleCount++;renderGuide();if(result.won){stars+=2;materials.齿轮++;$("star-count").textContent=stars;renderInventory()}saveGame()}
  });
 }
 drawShip();finish();$("finish-event").textContent="返回棋盘";
 }else{$("event-description").textContent="完成一圈！可以继续探索和收集配方。";finish()}
 $("event-description").textContent+=" 区域："+zone+"。"+(zoneReward||"本圈已探索过该区域")+"。";renderGuide();saveGame();
}
$("ship-button").onclick=()=>{if(isMoving||!$("event-card").hidden)return;open("飞船工坊")};
$("roll-button").onclick=async()=>{
 if(isMoving||!$("event-card").hidden||journey.restUntil>Date.now())return;
 const spent=J.spendEnergy(journey.energy);journey.energy=spent.state;
 if(!spent.ok){energyPanel();$("energy-dialog").showModal();tickJourney();return}
 const snapshot=progressSnapshot(),face=J.chooseDie(pos,kinds,nextRollPenalty,Math.random,journey.avoidRareNext),advance=Math.max(1,face-nextRollPenalty);
 journey.pending={snapshot,face,advance};saveGame();await runJourney(journey.pending);
};
$("home-button").onclick=()=>{if(isMoving||!$("event-card").hidden)return;open("家园")};
$("explore-button").onclick=()=>{if(isMoving||!$("event-card").hidden||journey.restUntil>Date.now())return;exploreRegion()};
const tileDescriptions={'森林关':'四季森林：春季收树苗、夏季采花、秋季摘果，冬季限时砍伐。','物品关':'拆解旧物并组装新作品。','奇遇格':'可能遇到旅人、补给或配方线索。','工坊关':'制作工具或尝试作品配方。','挑战关':'完成找不同、收纳、消除或电路挑战。','解答关':'回答知识问题赢取星币。','故障格':'旋转零件接通电路，或者消耗维修包。','悠闲格':'休息两分钟，看看小猫或太阳系。','回退格':'返回本次掷骰前的出发点。','建筑格':'使用材料建造或升级家园。','终点':'完成一圈的旅程。'};
window.addEventListener('map-tile-selected',event=>{if(isMoving||!$("event-card").hidden)return;const index=event.detail.index,kind=kinds[index],tip=$("tile-tip");if(!kind)return;tip.innerHTML='<button class="tile-tip-close" aria-label="关闭说明">×</button><b>第 '+(index+1)+' 格 · '+kind+'</b><p>'+tileDescriptions[kind]+'</p>';tip.hidden=false;tip.querySelector('button').onclick=()=>tip.hidden=true});
if(previewMode){
 const panel=document.createElement('div');panel.className='preview-panel';panel.innerHTML='<b>🛠 本机试玩模式</b><p>独立存档，不影响正式进度。</p><label>选格子 <select id="preview-tile">'+kinds.map((kind,index)=>'<option value="'+index+'">'+(index+1)+' · '+kind+'</option>').join('')+'</select></label><label>森林季节 <select id="preview-season"><option value="0">春季</option><option value="1">夏季</option><option value="2">秋季</option><option value="3">冬季</option></select></label><button class="item-choice" id="preview-enter">直接试玩</button>';
 document.querySelector('.hud-settings .hud-actions').append(panel);
 panel.querySelector('#preview-enter').onclick=()=>{if(isMoving||!$("event-card").hidden)return;const index=Number(panel.querySelector('#preview-tile').value);pos=index;journey.restUntil=0;journey.forestRun=null;if(kinds[index]==='回退格'){pos=(index-1+kinds.length)%kinds.length;board();journey.pending={snapshot:progressSnapshot(),face:1,advance:1};saveGame();runJourney(journey.pending);return}board();if(kinds[index]==='森林关')showForest(false,Number(panel.querySelector('#preview-season').value));else open(kinds[index]);saveGame()};
}
$("goal-select").onchange=event=>{journey.goalId=event.target.value;renderGoal();saveGame()};
$("energy-button").onclick=()=>{if(isMoving)return;energyPanel();$("energy-dialog").showModal();tickJourney()};
$("close-energy").onclick=()=>$("energy-dialog").close();
$("finish-event").onclick=()=>{if($("event-card").dataset.kind==="悠闲格"){if(journey.restUntil>Date.now())return;journey.restUntil=0;restView?.dispose();restView=null}$("event-card").hidden=true;$("event-card").dataset.kind="";$("board-message").textContent="事件完成，继续掷骰";selected=null;saveGame();tickJourney()};
loadGame();loadJourney();$("star-count").textContent=stars;renderInventory();board();renderGuide();setDie(journey.lastDie);if(journey.lastAdvance)$("dice-result").textContent='上次 '+journey.lastDie+' 点 · 前进 '+journey.lastAdvance+' 格';$("discovery-count").textContent=discoveries.size?"已发现 "+discoveries.size+" 种作品配方":"尚未发现隐藏配方";
if(journey.pending)runJourney(journey.pending);else if(journey.forestRun)showForest(true);else if(journey.restUntil)showRest();
tickJourney();setInterval(tickJourney,1000);window.addEventListener("focus",tickJourney);document.addEventListener("visibilitychange",tickJourney);
$("reset-button").onclick=()=>{if(confirm("确定清空本机保存的游戏进度吗？此操作无法撤销。")){localStorage.removeItem(SAVE_KEY);location.reload()}};window.addEventListener("pagehide",saveGame);
})();
