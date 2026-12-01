(() => {
const D=window.GAME_DATA,$=x=>document.getElementById(x);
const kinds=["物品关","奇遇格","工坊关","挑战关","故障格","物品关","工坊关","解答关","挑战关","故障格","物品关","终点"];
const icons={"物品关":"🧩","奇遇格":"🎁","工坊关":"🛠️","挑战关":"⏱️","解答关":"📚","故障格":"⚠️","终点":"🏁"};
let pos=0,stars=0,bag=[],selected=null,challengeCount=0,discoveries=new Set(),nextRollPenalty=0,lap=1,visitedZones=new Set(),codexTab="works";
const zoneNames=["森林","森林","森林","森林","海岸","海岸","海岸","海岸","遗迹","遗迹","遗迹","遗迹"];
const materials={木料:0,导线:0,齿轮:0};
const tools={magnifier:0,repairKit:0};
const shipModules=[{id:"hull-basic",slot:"船体",name:"木甲船壳",emoji:"🛡️",hp:26,armor:2,cost:null},{id:"hull-reinforced",slot:"船体",name:"齿轮强化船壳",emoji:"🧱",hp:34,armor:4,cost:{木料:2,齿轮:1}},{id:"engine-basic",slot:"引擎",name:"旧式推进器",emoji:"🚀",speed:2,cost:null},{id:"engine-turbo",slot:"引擎",name:"导线涡轮引擎",emoji:"⚡",speed:4,cost:{导线:2,齿轮:1}},{id:"weapon-basic",slot:"武器",name:"脉冲发射器",emoji:"🔫",damage:10,type:"pulse",cost:null},{id:"weapon-arc",slot:"武器",name:"电弧炮",emoji:"💥",damage:14,type:"electric",cost:{导线:2,齿轮:1}}];
const recipeCatalog=[{id:"radio-lamp",name:"深夜电台灯",emoji:"📻💡",parts:["lamp-base","lamp-shade","radio-core"],desc:"能照明，也能播放电台"},{id:"signal-beacon",name:"信号灯塔",emoji:"🗼",parts:["lamp-base","lamp-core","radio-antenna"],desc:"把信号送得更远"},{id:"portable-radio",name:"便携收音机",emoji:"📻",parts:["radio-base","radio-body","radio-core"],desc:"轻巧的随身声音盒"}];
const shipUnlocked=new Set(["hull-basic","engine-basic","weapon-basic"]);let shipLoadout={船体:"hull-basic",引擎:"engine-basic",武器:"weapon-basic"},battleCount=0;
const SAVE_KEY="拆拆奇遇存档-v1";let guideRegions=new Set(),guideCraftedTool=false,guideUsedTool=false;
function saveGame(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({pos,stars,bag:bag.map(p=>p.id),challengeCount,discoveries:[...discoveries],nextRollPenalty,lap,visitedZones:[...visitedZones],materials,tools,shipUnlocked:[...shipUnlocked],shipLoadout,battleCount,guide:{regions:[...guideRegions],craftedTool:guideCraftedTool,usedTool:guideUsedTool}}))}catch(e){}}
function loadGame(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(!s)return;if(Number.isInteger(s.pos)&&s.pos>=0&&s.pos<kinds.length)pos=s.pos;if(Number.isFinite(s.stars))stars=Math.max(0,s.stars);if(Array.isArray(s.bag)){const all=D.items.flatMap(x=>x.parts);bag=s.bag.map(id=>all.find(p=>p.id===id)).filter(Boolean)}if(Number.isInteger(s.challengeCount))challengeCount=Math.max(0,s.challengeCount);if(Array.isArray(s.discoveries))discoveries=new Set(s.discoveries.filter(x=>typeof x==="string"));if(Number.isInteger(s.nextRollPenalty))nextRollPenalty=Math.max(0,s.nextRollPenalty);if(Number.isInteger(s.lap))lap=Math.max(1,s.lap);if(Array.isArray(s.visitedZones))visitedZones=new Set(s.visitedZones.filter(x=>zoneNames.includes(x)));for(const n of Object.keys(materials))if(Number.isFinite(s.materials?.[n]))materials[n]=Math.max(0,s.materials[n]);for(const n of Object.keys(tools))if(Number.isFinite(s.tools?.[n]))tools[n]=Math.max(0,s.tools[n]);if(Array.isArray(s.shipUnlocked))s.shipUnlocked.filter(id=>shipModules.some(m=>m.id===id)).forEach(id=>shipUnlocked.add(id));if(s.shipLoadout)for(const slot of Object.keys(shipLoadout)){const id=s.shipLoadout[slot];if(shipModules.some(m=>m.id===id&&m.slot===slot))shipLoadout[slot]=id}if(Number.isInteger(s.battleCount))battleCount=Math.max(0,s.battleCount);if(Array.isArray(s.guide?.regions))guideRegions=new Set(s.guide.regions.filter(x=>zoneNames.includes(x)));guideCraftedTool=!!s.guide?.craftedTool;guideUsedTool=!!s.guide?.usedTool}catch(e){}}
function renderGuide(){const el=$("guide-progress");if(!el)return;const steps=[{done:guideRegions.size>=3,title:"探索森林、海岸和遗迹",detail:"首次到达每个区域可收集木料、导线或齿轮。"}, {done:guideCraftedTool,title:"在工坊制作工具",detail:"放大镜用于找不同；维修包用于故障格。材料够时再制作。"}, {done:guideUsedTool,title:"遇到合适关卡时试用工具",detail:"使用是可选的；也可以把工具留到之后。"}, {done:battleCount>0,title:"配置飞船并迎战",detail:"船体、引擎、武器影响战斗；可以直接出击，也可先收集材料改装。"}];el.innerHTML=steps.map((x,i)=>'<div class="guide-step '+(x.done?"is-done":"")+'"><span>'+(x.done?"✓":(i+1))+'</span><div><b>'+x.title+'</b><small>'+x.detail+'</small></div></div>').join("")}
function renderCodex(){const tabs=$("codex-tabs"),body=$("codex-content"),count=$("codex-count");if(!tabs||!body)return;const parts=D.items.flatMap(x=>x.parts),partCount=parts.filter(p=>bag.some(q=>q.id===p.id)).length;const title={works:"作品配方",parts:"零件收藏",modules:"飞船模块"};const counts={works:discoveries.size+"/"+recipeCatalog.length,parts:partCount+"/"+parts.length,modules:shipUnlocked.size+"/"+shipModules.length};if(count)count.textContent=Object.values(counts).join(" · ");tabs.innerHTML=Object.keys(title).map(k=>'<button class="codex-tab '+(codexTab===k?"is-active":"")+'" data-codex-tab="'+k+'">'+title[k]+' <small>'+counts[k]+'</small></button>').join("");tabs.querySelectorAll("[data-codex-tab]").forEach(btn=>btn.onclick=()=>{codexTab=btn.dataset.codexTab;renderCodex()});if(codexTab==="works")body.innerHTML=recipeCatalog.map(x=>{const yes=discoveries.has(x.id);return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?x.emoji:"🔒")+'</span><div><b>'+x.name+'</b><small>'+(yes?x.desc:"尚未发现 · 到工坊尝试零件配方")+'</small></div><em>'+(yes?"已发现":"未发现")+'</em></article>'}).join("");else if(codexTab==="parts")body.innerHTML=parts.map(p=>{const yes=bag.some(q=>q.id===p.id),source=p.id.startsWith("radio")?"收音机物品关":"台灯物品关";return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?p.emoji:"🔒")+'</span><div><b>'+(yes?p.name:"未收集零件")+'</b><small>'+(yes?"已收入零件背包":"获取线索："+source+" · 拆解收集")+'</small></div><em>'+(yes?"已收集":"未收集")+'</em></article>'}).join("");else body.innerHTML=shipModules.map(m=>{const yes=shipUnlocked.has(m.id),stat=m.hp?"耐久 "+m.hp+" · 护甲 "+m.armor:m.speed?"机动 "+m.speed:"火力 "+m.damage,cost=m.cost?Object.entries(m.cost).map(([n,v])=>n+" ×"+v).join(" + "):"初始模块";return '<article class="codex-item '+(yes?"is-found":"")+'"><span class="codex-art">'+(yes?m.emoji:"🔒")+'</span><div><b>'+m.name+'</b><small>'+stat+' · '+(yes?"已解锁":cost+" · 飞船工坊制作")+'</small></div><em>'+(yes?"已解锁":"未解锁")+'</em></article>'}).join("")}
function zoneAt(i){return zoneNames[i]}
function renderInventory(){const el=$("inventory");if(el)el.innerHTML=Object.entries(materials).map(([n,v])=>'<span class="material-chip">'+n+' × '+v+'</span>').join("")+'<div class="tool-inventory">🔍 放大镜 ×'+tools.magnifier+'　🧰 维修包 ×'+tools.repairKit+'</div><div class="inventory-parts">零件：'+(bag.map(p=>p.emoji+p.name).join("、")||"尚未收集")+'</div>';saveGame();renderCodex()}
function board(){
 const map=$("board");
 const points=[[50,8],[69,12],[84,25],[91,43],[88,63],[77,81],[59,91],[40,91],[22,82],[10,65],[9,44],[20,23]];
 if(!map.dataset.ready){
 map.innerHTML='<div class="island-center"><strong>漂流工坊岛</strong><span>中央工坊</span></div><div class="island-zone zone-forest">🌲 森林</div><div class="island-zone zone-coast">🌊 海岸</div><div class="island-zone zone-ruins">🪨 遗迹</div><div class="route-dashes"></div>'+kinds.map((k,i)=>'<div class="board-tile" id="map-tile-'+i+'" style="left:'+points[i][0]+'%;top:'+points[i][1]+'%"><b>'+String(i+1).padStart(2,"0")+'</b><span>'+icons[k]+'</span><small>'+k+'</small><em>'+zoneAt(i)+'</em></div>').join("")+'<div id="player-piece" class="player-piece" aria-label="玩家棋子">🧑‍🔧</div>';
 map.dataset.ready="1";
 }
 kinds.forEach((k,i)=>$("map-tile-"+i).classList.toggle("current",i===pos));
 const piece=$("player-piece");piece.style.left=points[pos][0]+"%";piece.style.top=points[pos][1]+"%";
}
function finish(){ $("finish-event").hidden=false;saveGame(); }
function open(k){
 $("event-card").hidden=false;$("event-type").textContent=k;$("event-title").textContent=k;$("finish-event").hidden=true;
 document.querySelectorAll(".replay-levels,.challenge-skip").forEach(x=>x.remove());
 const zone=zoneAt(pos);let zoneReward="";if(k!=="飞船工坊"&&!visitedZones.has(zone)){visitedZones.add(zone);guideRegions.add(zone);const item=zone==="森林"?"木料":zone==="海岸"?"导线":"齿轮";materials[item]++;zoneReward="首次探索获得 "+item+" ×1";renderInventory()}
 const c=$("event-content");
 if(k==="物品关"){
 $("event-description").textContent="目标作品：深夜电台灯。按步骤拆开旧物，逐件收集组件，再组装出支撑、连接、照明和播放声音四种功能。";
 const parts=D.items.flatMap(x=>x.parts), removed=new Set(), slots={}, goal={base:"lamp-base",body:"lamp-body",top:"lamp-shade",core:"radio-core"};
 const feature={"radio-base":"支撑底座","radio-body":"保护外壳","radio-antenna":"接收信号","radio-core":"播放声音","lamp-base":"支撑底座","lamp-body":"连接结构","lamp-shade":"聚拢照明","lamp-core":"提供暖光"};
 const dismantled={}, order={radio:["radio-body","radio-antenna","radio-core","radio-base"],lamp:["lamp-shade","lamp-body","lamp-core","lamp-base"]};
 let moves=0,completed=false,activeItem=null;
 function draw(){
 const names={base:"支撑底座",body:"连接结构",top:"照明部件",core:"声音核心"};
 const objectButtons=D.items.map(x=>{const done=dismantled[x.id]||0,seq=order[x.id];return '<button class="item-choice" data-dis="'+x.id+'">'+x.emoji+' '+x.name+' · '+done+'/'+seq.length+'</button>'}).join("");
 const next=activeItem&&dismantled[activeItem]<order[activeItem].length?parts.find(p=>p.id===order[activeItem][dismantled[activeItem]]):null;
 c.innerHTML='<div class="goal-card"><b>本关目标：深夜电台灯</b><p>功能目标：支撑 + 连接 + 照明 + 播放声音</p><small>放错组件会提示检查哪个功能槽；点已装组件可取回替换。</small></div>'+
 '<p><b>① 选择并逐步拆解旧物</b></p><div class="item-picker">'+objectButtons+'</div>'+
 (activeItem?'<div class="dismantle-step"><span>下一步拆下：</span><b>'+(next?next.emoji+" "+next.name:"已拆完")+'</b><small>'+(next?"功能："+feature[next.id]:"该物品拆解完成")+'</small><button id="take-part" class="item-choice" '+(next?"":"disabled")+'>'+(next?"拆下这个组件":"已全部拆下")+'</button></div>':'<p class="progress-copy">先选择收音机或台灯开始拆解。</p>')+
 '<p><b>② 零件箱</b> · 点选零件，再点对应功能槽位（'+removed.size+' 件）</p><div class="part-tray">'+parts.filter(p=>removed.has(p.id)&&!Object.values(slots).includes(p.id)).map(p=>'<button class="tray-part '+(selected===p.id?"is-selected":"")+'" data-p="'+p.id+'">'+p.emoji+' '+p.name+'<small>功能：'+feature[p.id]+'</small></button>').join("")+'</div>'+
 '<p><b>③ 组装新作品</b></p><div class="assembly-stage">'+Object.keys(goal).map(k=>'<button class="assembly-slot '+(slots[k]?"has-part":"can-place")+'" data-s="'+k+'"><span class="slot-art">'+(slots[k]?parts.find(p=>p.id===slots[k]).emoji:"🔧")+'</span><span class="slot-label">'+names[k]+'</span><span class="slot-content">'+(slots[k]?parts.find(p=>p.id===slots[k]).name+" · 点此取回":"选择组件放入")+'</span></button>').join("")+'</div><p id="feedback">目标进度：'+Object.keys(goal).filter(k=>slots[k]===goal[k]).length+'/4 个功能 · 操作 '+moves+'</p>'+
 '<button id="check-goal" class="item-choice">检查作品功能</button> <button id="clear-build" class="item-choice">清空重组</button> <button id="item-skip" class="item-choice">用 3 颗星跳过本关</button>';
 c.querySelectorAll("[data-dis]").forEach(b=>b.onclick=()=>{activeItem=b.dataset.dis;if(dismantled[activeItem]===undefined)dismantled[activeItem]=0;selected=null;draw()});
 const take=$("take-part");if(take)take.onclick=()=>{const id=order[activeItem][dismantled[activeItem]];if(id){dismantled[activeItem]++;removed.add(id);const p=parts.find(x=>x.id===id);if(!bag.some(x=>x.id===id))bag.push(p);moves++;draw()}};
 c.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{selected=b.dataset.p;draw()});
 c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const key=b.dataset.s;if(slots[key]){const returned=slots[key];delete slots[key];selected=null;$("feedback").textContent="已取回「"+parts.find(p=>p.id===returned).name+"」，可重新选择组件";draw();return}if(!selected){$("feedback").textContent="先从零件箱选一个组件";return}const id=selected;slots[key]=id;selected=null;moves++;draw();if(id!==goal[key]){const target=parts.find(p=>p.id===goal[key]);$("feedback").textContent="功能还不匹配：「"+names[key]+"」需要"+feature[target.id]+"类型的组件"}});
 $("clear-build").onclick=()=>{Object.keys(slots).forEach(k=>delete slots[k]);selected=null;draw()};
 $("item-skip").onclick=()=>{if(completed)return;if(stars<3){$("feedback").textContent="星星不足：跳过物品关需要 3 颗星。";return}stars-=3;$("star-count").textContent=stars;completed=true;saveGame();$("feedback").textContent="已花费 3 颗星跳过本关，本关不领取通关奖励。";$("item-skip").disabled=true;finish()};
 $("check-goal").onclick=()=>{const notDismantled=Object.values(order).some((seq,i)=>{const id=Object.keys(order)[i];return !dismantled[id]});if(notDismantled){$("feedback").textContent="先把收音机和台灯都拆解完成，再检查作品";return}const missing=Object.keys(goal).filter(k=>slots[k]!==goal[k]);if(missing.length){const map={base:"支撑底座",body:"连接结构",top:"照明部件",core:"声音核心"};$("feedback").textContent="尚未达成「"+map[missing[0]]+"」功能，请调整对应槽位。";return}if(completed){$("feedback").textContent="本关奖励已领取。";return}completed=true;stars++;$("star-count").textContent=stars;saveGame();$("discovery-count").textContent="已发现：深夜电台灯";$("feedback").textContent="功能达成！新作品「深夜电台灯」启动，奖励 +1 星。";finish()};
 }
 draw();
 } else if(k==="工坊关"){
 $("event-description").textContent="从旅途背包选择配方，检查材料是否齐全。缺少组件时会告诉你名称和获取方式；新作品每种只发一次发现奖励。";
 const recipes=recipeCatalog;
 const toolRecipes=[{id:"magnifier",name:"放大镜",emoji:"🔍",cost:{导线:1,齿轮:1},description:"找不同关中揭示一处差异"},{id:"repairKit",name:"维修包",emoji:"🧰",cost:{木料:1,齿轮:1},description:"故障格中快速修复并获得 +1 星"}];
 function toolBench(){return '<div class="goal-card"><b>🧰 制作实用工具</b><p>选好要制作的工具；制作时扣除材料，工具留在背包，遇到对应关卡再决定是否使用。</p><small>森林首次到达得木料，海岸得导线，遗迹得齿轮；每圈每区限一次。</small></div>'+toolRecipes.map(t=>'<div class="tool-recipe"><div><b>'+t.emoji+' '+t.name+'　库存 ×'+tools[t.id]+'</b><small>'+t.description+' · 配方：'+Object.entries(t.cost).map(([n,v])=>n+' ×'+v).join(' + ')+'</small></div><button class="item-choice" data-tool-craft="'+t.id+'">制作</button></div>').join('')+'<p id="tool-craft-status" class="tool-status">材料足够时即可制作；也可以保留材料。</p>'}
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
 $("event-description").textContent="古诗、成语接龙、猜谜和科普题轮换出现。答错可以再试；本圈越往后，连续题数越多。可花 3 星跳过。";
 const bank=[
 {type:"古诗",q:"床前明月光，疑是地上霜。下一句是？",opts:["举头望明月","低头思故乡","春风花草香"],ans:1},
 {type:"古诗",q:"白日依山尽，黄河入海流。下一句是？",opts:["欲穷千里目","更上一层楼","会当凌绝顶"],ans:0},
 {type:"成语接龙",q:"“画蛇添足”的“足”接哪个成语？",opts:["足智多谋","画龙点睛","自相矛盾"],ans:0},
 {type:"成语接龙",q:"“一心一意”的“意”接哪个成语？",opts:["意味深长","意气风发","意想不到"],ans:0},
 {type:"猜谜",q:"有面没有口，有脚没有手，虽有四只脚，自己不会走。猜一物？",opts:["桌子","风筝","钟表"],ans:0},
 {type:"猜谜",q:"什么东西越洗越脏？",opts:["水","毛巾","肥皂"],ans:0},
 {type:"科普",q:"植物进行光合作用时，主要吸收哪种气体？",opts:["氧气","二氧化碳","氮气"],ans:1},
 {type:"科普",q:"地球绕太阳一周大约需要多久？",opts:["一天","一个月","一年"],ans:2}
 ];
 const total=Math.min(1+Math.floor((lap-1)/2),4);
 let qindex=0,score=0,question=0,finished=false;
 const order=[];while(order.length<total){const idx=(challengeCount*3+order.length*2+lap)%bank.length;if(!order.includes(idx))order.push(idx)}
 function showQuestion(){
 if(qindex>=total){finished=true;const reward=score+1;stars+=reward;$("star-count").textContent=stars;$("event-content").innerHTML='<div class="goal-card"><b>问答完成</b><p>答对 '+score+'/'+total+' 题，获得 '+reward+' 星。</p></div>';finish();return}
 const item=bank[order[qindex]];
 $("event-content").innerHTML='<div class="goal-card"><small>'+item.type+' · 第 '+(qindex+1)+'/'+total+' 题</small><p><b>'+item.q+'</b></p></div>'+item.opts.map((v,i)=>'<button class="item-choice" data-answer="'+i+'">'+v+'</button>').join("")+'<p id="quiz-feedback">选一个答案</p>';
 $("event-content").querySelectorAll("[data-answer]").forEach(btn=>btn.onclick=()=>{if(Number(btn.dataset.answer)===item.ans){score++;qindex++;showQuestion()}else{$("quiz-feedback").textContent="再想想，可以重选；需要时可用星星跳过。"}});
 }
 showQuestion();
 const skip=document.createElement("button");skip.className="item-choice challenge-skip";skip.textContent="用 3 颗星兑换通过";
 $("event-card").appendChild(skip);
 skip.onclick=()=>{if(finished)return;if(stars<3){$("event-description").textContent="星星不足：跳过需要 3 颗星。";return}stars-=3;$("star-count").textContent=stars;finished=true;$("event-content").insertAdjacentHTML("beforeend",'<p class="progress-copy">已花费 3 星跳过本关，不领取答题奖励。</p>');finish();skip.disabled=true};
 } else if(k==="挑战关"){
 const mode=challengeCount++%3;
 let level=lap;
 const labels=["找不同","收纳整理","零件消除"];
 const title=labels[mode];
 $("event-title").textContent=title+" · Lv."+level;
 $("event-description").textContent="挑战随圈数升级。已到达第 "+lap+" 圈；可以重玩旧等级，也可以花 3 星跳过且不领取通关奖励。";
 const skip=document.createElement("button");skip.className="item-choice challenge-skip";skip.textContent="用 3 颗星跳过（不领奖励）";$("event-card").insertBefore(skip,$("event-content"));
 let completed=false;
 function win(reward){if(completed)return;completed=true;stars+=reward;$("star-count").textContent=stars;skip.disabled=true;$("event-content").insertAdjacentHTML("beforeend",'<p class="progress-copy">挑战完成，获得 +'+reward+' 星！</p>');finish()}
 skip.onclick=()=>{if(completed)return;if(stars<3){$("event-description").textContent="星星不足：挑战关跳过需要 3 颗星。";return}stars-=3;$("star-count").textContent=stars;completed=true;skip.disabled=true;$("event-content").insertAdjacentHTML("afterbegin",'<p class="progress-copy">已花费 3 星跳过，本关不领取挑战奖励。</p>');saveGame();finish()};
 function oldLevels(){if(lap<=1)return "";let h='<div class="replay-levels"><b>重玩旧等级：</b>';for(let n=1;n<lap;n++)h+='<button class="item-choice" data-level="'+n+'">Lv.'+n+'</button>';return h+'</div>'}
 function startGame(){
 if(mode===0){
 const n=Math.min(4+level,9),base=["🔧","💡","📻","📡","🔋","⚙️","🪵","🦾","✨"],left=base.slice(0,n),right=left.slice(),diffs=Math.min(1+Math.floor((level-1)/2),n-1),targets=new Set();
 while(targets.size<diffs){const x=Math.floor(Math.random()*n);targets.add(x)}
 const alts=["🧩","🎈","🔩","🧲","🪛"];
 [...targets].forEach((idx,j)=>right[idx]=alts[j%alts.length]);
 let found=new Set(),tries=0,limit=n+level;
 $("event-content").innerHTML='<div class="goal-card"><b>找出两排零件中的不同处</b><p>找出 '+diffs+' 处不同；点第二排对应零件。最多点 '+limit+' 次。</p></div><button id="use-magnifier" class="item-choice" '+(tools.magnifier?"":"disabled")+'>🔍 使用放大镜（剩余 '+tools.magnifier+'）</button><div class="diff-row">'+left.map((x,i)=>'<span class="diff-tile">'+x+'</span>').join("")+'</div><div class="diff-row">'+right.map((x,i)=>'<button class="diff-tile" data-diff="'+i+'">'+x+'</button>').join("")+'</div><p id="diff-status">已找到 0/'+diffs+'</p>';
 $("event-content").querySelectorAll("[data-diff]").forEach(btn=>btn.onclick=()=>{if(found.has(Number(btn.dataset.diff)))return;tries++;const idx=Number(btn.dataset.diff);if(targets.has(idx)){found.add(idx);btn.disabled=true;btn.classList.add("found");$("diff-status").textContent="找到了 "+found.size+"/"+diffs} else $("diff-status").textContent="这处相同，再仔细看看（"+tries+"/"+limit+"）";if(found.size===diffs)win(2+Math.floor(level/2));else if(tries>=limit){$("diff-status").textContent="次数用完，可以重玩这个等级或用星兑换";}});
 $("use-magnifier").onclick=()=>{if(!tools.magnifier)return;const idx=[...targets].find(x=>!found.has(x));if(idx===undefined)return;tools.magnifier--;guideUsedTool=true;renderInventory();renderGuide();found.add(idx);const target=$("event-content").querySelector('[data-diff="'+idx+'"]');target.disabled=true;target.classList.add("found");$("diff-status").textContent="放大镜指出了第 "+(idx+1)+" 个零件的差异（"+found.size+"/"+diffs+"）";$("use-magnifier").textContent="🔍 使用放大镜（剩余 "+tools.magnifier+"）";$("use-magnifier").disabled=tools.magnifier===0;if(found.size===diffs)win(2+Math.floor(level/2))};
 } else if(mode===1){
 const size=level===1?3:level===2?4:5,blocked=level===1?[4]:level===2?[0,3,12,15]:[12],total=size*size-blocked.length,pieces=total/2;
 let used=new Set(blocked),orient="h",placed=0,moveCount=0,anchor=null;
 function pack(){
 $("event-content").innerHTML='<div class="goal-card"><b>把零件整齐放进工具箱</b><p>选择一个零件，再点空格；方向可切换。工具箱 '+size+'×'+size+'，需放好 '+pieces+' 个长零件。</p><button id="orient" class="item-choice">方向：'+(orient==="h"?"横向":"纵向")+'（切换）</button></div><div class="pack-grid" style="grid-template-columns:repeat('+size+',1fr)">'+Array.from({length:size*size},(_,i)=>blocked.includes(i)?'<span class="pack-cell blocked">×</span>':'<button class="pack-cell '+(used.has(i)?"packed":"")+'" data-cell="'+i+'">'+(used.has(i)?"🧩":"")+'</button>').join("")+'</div><div class="part-tray">'+Array.from({length:pieces-placed},(_,i)=>'<button class="tray-part '+(anchor===i?"is-selected":"")+'" data-piece="'+i+'">🧩 零件 '+(i+1)+'</button>').join("")+'</div><p id="pack-status">已放好 '+placed+'/'+pieces+' · 操作 '+moveCount+'</p>';
 $("orient").onpointerup=(event)=>{event.preventDefault();orient=orient==="h"?"v":"h";pack()};
 $("event-content").querySelectorAll("[data-piece]").forEach(btn=>btn.onclick=()=>{anchor=Number(btn.dataset.piece);pack()});
 $("event-content").querySelectorAll("[data-cell]").forEach(btn=>btn.onclick=()=>{if(anchor===null){$("pack-status").textContent="先选一个零件";return}const i=Number(btn.dataset.cell),j=orient==="h"?(i%size<size-1?i+1:-1):(i+size<size*size?i+size:-1);if(j<0||blocked.includes(j)||used.has(i)||used.has(j)){$("pack-status").textContent="这里放不下，请换位置或旋转方向";return}used.add(i);used.add(j);placed++;moveCount++;anchor=null;if(placed===pieces)win(2+Math.floor(level/2));else pack()});
 } pack();
 } else {
 const size=5,icons=["🔋","💡","📻","⚙️"],goal=3+Math.floor(level/2),limit=Math.max(5,8-level),g=Array.from({length:size*size},()=>icons[Math.floor(Math.random()*icons.length)]);let first=null,turns=0,cleared=0;
 function matches(){const set=new Set();for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x;if(x<size-2&&g[i]===g[i+1]&&g[i]===g[i+2]){set.add(i);set.add(i+1);set.add(i+2)}if(y<size-2&&g[i]===g[i+size]&&g[i]===g[i+2*size]){set.add(i);set.add(i+size);set.add(i+2*size)}}return set}
 function fill(){let set=matches();let tries=0;while(set.size&&tries++<20){set.forEach(i=>g[i]=icons[Math.floor(Math.random()*icons.length)]);set=matches()}}
 fill();
 function candy(){ $("event-content").innerHTML='<div class="goal-card"><b>连接同类零件，完成三消</b><p>相邻交换，消除至少 3 个相同组件。目标 '+goal+' 个；剩余 '+Math.max(0,limit-turns)+' 步。</p></div><div class="match-grid">'+g.map((v,i)=>'<button class="match-cell '+(first===i?"is-selected":"")+'" data-match="'+i+'">'+v+'</button>').join("")+'</div><p id="match-status">已消除 '+cleared+'/'+goal+'</p>';
 $("event-content").querySelectorAll("[data-match]").forEach(btn=>btn.onclick=()=>{const i=Number(btn.dataset.match);if(first===null){first=i;btn.classList.add("is-selected");return}if(Math.abs(first-i)!==1&&Math.abs(first-i)!==size){first=i;candy();return}const a=first,b=i,temp=g[a];g[a]=g[b];g[b]=temp;first=null;turns++;const set=matches();if(!set.size){const t=g[a];g[a]=g[b];g[b]=t;$("match-status").textContent="没有连成三个，交换已还原，再试试";}else{cleared+=set.size;set.forEach(k=>g[k]=icons[Math.floor(Math.random()*icons.length)]);fill();$("match-status").textContent="已消除 "+cleared+"/"+goal+" · 剩余 "+Math.max(0,limit-turns)+" 步";if(cleared>=goal){win(3+Math.floor(level/2));return}}if(turns>=limit&&cleared<goal)$("match-status").textContent="步数用完，可重玩或用星兑换";candy()});
 } candy();
 }
 $("event-card").insertAdjacentHTML("beforeend",oldLevels());
 $("event-card").querySelectorAll("[data-level]").forEach(btn=>btn.onclick=()=>{level=Number(btn.dataset.level);$("event-title").textContent=title+" · Lv."+level;completed=false;startGame()});
 }
 startGame();

 } else if(k==="奇遇格"){
 const event=Math.floor(Math.random()*3);
 if(event===0){const all=D.items.flatMap(x=>x.parts),p=all[Math.floor(Math.random()*all.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);$("event-title").textContent="旅行者的零件箱";$("event-description").textContent="旅行者送来组件："+p.emoji+" "+p.name+"，已加入背包。"}
 else if(event===1){stars+=2;$("star-count").textContent=stars;$("event-title").textContent="幸运发现";$("event-description").textContent="你捡到两颗星星，奖励 +2 星。"}
 else{$("event-title").textContent="配方线索";$("event-description").textContent="线索：试着把灯具组件和收音机核心组合，或许能做出会播放声音的灯。";$("discovery-count").textContent="线索：灯具组件 + 收音机核心"}
 finish();
 } else if(k==="故障格"){
 $("event-title").textContent="零件卡住了";
 $("event-description").textContent="可按顺序修理获得 +1 星，或绕过故障拿零件但下次掷骰少走一步。";
 c.innerHTML='<div class="goal-card"><b>维修顺序：电源 → 接口 → 灯泡</b><p>按顺序点选三个部位；也可以使用库存中的维修包快速修复。</p></div><div id="repair-buttons"></div><p id="fixmsg"></p><button id="use-repair-kit" class="item-choice" '+(tools.repairKit?"":"disabled")+'>🧰 使用维修包（剩余 '+tools.repairKit+'）</button><button id="bypass" class="item-choice">绕过：拿零件，下次少走一步</button>';
 const order=["电源","接口","灯泡"];let step=0,resolved=false;
 $("repair-buttons").innerHTML=order.map(x=>'<button class="item-choice" data-repair="'+x+'">'+x+'</button>').join("");
 $("use-repair-kit").onclick=()=>{if(resolved||!tools.repairKit)return;resolved=true;tools.repairKit--;guideUsedTool=true;renderInventory();renderGuide();stars++;$("star-count").textContent=stars;$("fixmsg").textContent="维修包快速修复完成，获得 +1 星。";c.querySelectorAll("button").forEach(x=>x.disabled=true);finish()};
 c.querySelectorAll("[data-repair]").forEach(btn=>btn.onclick=()=>{if(resolved)return;if(btn.dataset.repair!==order[step]){step=0;$("fixmsg").textContent="顺序错误，从电源重新检查。";return}step++;$("fixmsg").textContent="维修进度 "+step+"/3";if(step===3){resolved=true;stars++;$("star-count").textContent=stars;$("fixmsg").textContent="修好了！获得 +1 星。";c.querySelectorAll("button").forEach(x=>x.disabled=true);finish()}});
 $("bypass").onclick=()=>{if(resolved)return;resolved=true;const all=D.items.flatMap(x=>x.parts),p=all[Math.floor(Math.random()*all.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);nextRollPenalty=1;$("fixmsg").textContent="故障已绕过，获得 "+p.name+"；下次掷骰少走一步。";c.querySelectorAll("button").forEach(x=>x.disabled=true);finish()};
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
  c.innerHTML='<div class="goal-card"><b>🛸 侦察机正在靠近</b><p>基础模块已免费备好。试着用岛上材料制作强化模块，再挑战一次自动战斗。</p><small>胜利奖励 +2 星、齿轮 ×1；战斗可重复，失败也能继续改装。</small></div><div class="ship-layout">'+cards+'</div><div class="goal-card"><b>当前配置</b><p>'+slotNames.map(slot=>{const m=shipModules.find(x=>x.id===shipLoadout[slot]);return m.emoji+" "+slot+"："+m.name}).join("<br>")+'</p></div><div id="battle-result"></div><button id="start-battle" class="primary-button">⚔️ 出击迎战</button>';
  c.querySelectorAll("[data-equip]").forEach(btn=>btn.onclick=()=>{const m=shipModules.find(x=>x.id===btn.dataset.equip);shipLoadout[m.slot]=m.id;saveGame();drawShip()});
  c.querySelectorAll("[data-build]").forEach(btn=>btn.onclick=()=>{const m=shipModules.find(x=>x.id===btn.dataset.build);if(!m||shipUnlocked.has(m.id))return;const enough=Object.entries(m.cost).every(([n,v])=>materials[n]>=v);if(!enough){$("event-description").textContent="材料不足："+Object.entries(m.cost).filter(([n,v])=>materials[n]<v).map(([n,v])=>n+" 还差 "+(v-materials[n])).join("、")+"。在地图首次探索森林、海岸和遗迹可各获得一种材料。";return}Object.entries(m.cost).forEach(([n,v])=>materials[n]-=v);shipUnlocked.add(m.id);shipLoadout[m.slot]=m.id;renderInventory();drawShip()});
  $("start-battle").onclick=()=>fight();
 }
 function fight(){
  const hull=shipModules.find(m=>m.id===shipLoadout.船体),engine=shipModules.find(m=>m.id===shipLoadout.引擎),weapon=shipModules.find(m=>m.id===shipLoadout.武器);
  const enemy={name:"外星侦察机",emoji:"🛸",hp:30,attack:9,weakness:"电弧武器"};
  let tactic="balanced";
  $("finish-event").hidden=true;
  c.innerHTML='<div class="battle-screen"><button id="back-to-ship" class="item-choice">← 返回飞船配置</button><div class="battle-arena"><div class="battle-side"><small>敌方目标</small><span>'+enemy.emoji+'</span><b>'+enemy.name+'</b><em>耐久 '+enemy.hp+'</em></div><div class="battle-vs">VS</div><div class="battle-side"><small>你的飞船</small><span>🚀</span><b>'+hull.name+'</b><em>武器：'+weapon.name+'</em></div></div><div class="goal-card"><b>侦察报告</b><p>目标弱点：'+enemy.weakness+'。电弧炮命中时伤害提高 50%；脉冲发射器伤害正常。</p><small>你的引擎机动 '+engine.speed+'，船体护甲 '+hull.armor+'。选好武器和战术再开火。</small></div><h3 class="battle-title">选择武器</h3><div class="battle-weapons">'+shipModules.filter(m=>m.slot==="武器"&&shipUnlocked.has(m.id)).map(m=>'<button class="tactic-card '+(m.id===weapon.id?"is-selected":"")+'" data-battle-weapon="'+m.id+'"><b>'+m.emoji+' '+m.name+'</b><small>火力 '+m.damage+(m.type==="electric"?" · 克制目标弱点":" · 常规伤害")+'</small></button>').join("")+'</div><h3 class="battle-title">选择战术</h3><div class="tactic-list"><button class="tactic-card is-selected" data-tactic="balanced"><b>⚖️ 稳扎稳打</b><small>标准伤害与防御</small></button><button class="tactic-card" data-tactic="overload"><b>⚡ 全功率齐射</b><small>每回合 +4 伤害，受到攻击 +2</small></button><button class="tactic-card" data-tactic="evade"><b>🌀 机动规避</b><small>利用引擎，每回合少受 '+Math.min(3,engine.speed)+' 点伤害</small></button></div><p id="tactic-hint" class="progress-copy">当前武器：'+weapon.name+(weapon.type==="electric"?" · 克制目标弱点":" · 未克制目标弱点")+'</p><button id="launch-battle" class="primary-button">🚀 开始交战</button></div>';
  $("back-to-ship").onclick=()=>{drawShip();finish()};
  c.querySelectorAll("[data-battle-weapon]").forEach(btn=>btn.onclick=()=>{shipLoadout.武器=btn.dataset.battleWeapon;saveGame();fight()});
  c.querySelectorAll("[data-tactic]").forEach(btn=>btn.onclick=()=>{tactic=btn.dataset.tactic;c.querySelectorAll("[data-tactic]").forEach(x=>x.classList.toggle("is-selected",x===btn))});
  $("launch-battle").onclick=()=>{
   let playerHp=hull.hp,enemyHp=enemy.hp,round=0,won=false;const log=[];
   while(playerHp>0&&enemyHp>0&&round<8){round++;let hit=weapon.damage+(engine.speed>=4?2:0)+(tactic==="overload"?4:0);if(weapon.type==="electric")hit=Math.round(hit*1.5);enemyHp=Math.max(0,enemyHp-hit);log.push("第 "+round+" 回合：我方用"+weapon.name+"造成 "+hit+" 点伤害，敌方剩余耐久 "+enemyHp+"。");if(enemyHp<=0){won=true;break}let incoming=Math.max(2,enemy.attack-hull.armor+(tactic==="overload"?2:0)-(tactic==="evade"?Math.min(3,engine.speed):0));playerHp=Math.max(0,playerHp-incoming);log.push("侦察机反击 "+incoming+" 点，我方剩余耐久 "+playerHp+"。")}
   battleCount++;renderGuide();if(won){stars+=2;materials.齿轮++;$("star-count").textContent=stars;renderInventory()}
   const outcome=won?"击退侦察机！获得 +2 星和齿轮 ×1。":"飞船受损，侦察机撤离了。调整武器或战术后可以再战。";
   c.innerHTML='<div class="battle-screen"><div class="battle-arena"><div class="battle-side"><small>外星目标</small><span>'+(won?"💥":"🛸")+'</span><b>'+(won?"侦察机已撤退":"侦察机撤离")+'</b><em>剩余耐久 '+enemyHp+'</em></div><div class="battle-vs">结果</div><div class="battle-side"><small>你的飞船</small><span>'+(won?"🚀":"🩹")+'</span><b>'+hull.name+'</b><em>剩余耐久 '+playerHp+'</em></div></div><div class="goal-card battle-log"><b>'+(won?"🏆 战斗胜利":"🩹 战斗失利")+' · 第 '+battleCount+' 次出击</b><p>'+outcome+'</p><small>'+log.join("<br>")+'</small></div><button id="battle-again" class="primary-button">返回飞船配置</button></div>';
   $("battle-again").onclick=()=>{drawShip();finish()};
   saveGame();
  };
 }
 drawShip();finish();$("finish-event").textContent="返回棋盘";
 }else{$("event-description").textContent="完成一圈！可以继续探索和收集配方。";finish()}
 $("event-description").textContent+=" 区域："+zone+"。"+(zoneReward||"本圈已探索过该区域")+"。";renderGuide();saveGame();
}
$("ship-button").onclick=()=>{if(!$("event-card").hidden)return;open("飞船工坊")};
$("roll-button").onclick=async()=>{if(!$("event-card").hidden)return;const btn=$("roll-button");btn.disabled=true;let d=1+Math.floor(Math.random()*6);if(nextRollPenalty){d=Math.max(1,d-nextRollPenalty);nextRollPenalty=0}for(let n=0;n<d;n++){pos=(pos+1)%kinds.length;if(pos===0){lap++;visitedZones.clear()}board();await new Promise(resolve=>setTimeout(resolve,180))}$("board-message").textContent="掷出 "+d+" 点，停在第 "+(pos+1)+" 格 · 第 "+lap+" 圈";btn.disabled=false;open(kinds[pos]);saveGame()};
$("finish-event").onclick=()=>{$("event-card").hidden=true;$("board-message").textContent="事件完成，继续掷骰";selected=null};
loadGame();$("star-count").textContent=stars;renderInventory();board();renderGuide();$("discovery-count").textContent=discoveries.size?"已发现 "+discoveries.size+" 种作品配方":"尚未发现隐藏配方";$("reset-button").onclick=()=>{if(confirm("确定清空本机保存的游戏进度吗？此操作无法撤销。")){localStorage.removeItem(SAVE_KEY);location.reload()}};window.addEventListener("pagehide",saveGame);
})();