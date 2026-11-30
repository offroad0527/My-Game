(() => {
const D=window.GAME_DATA,$=x=>document.getElementById(x);
const kinds=["物品关","奇遇格","工坊关","挑战关","故障格","物品关","工坊关","奇遇格","挑战关","故障格","物品关","终点"];
const icons={"物品关":"🧩","奇遇格":"🎁","工坊关":"🛠️","挑战关":"⏱️","故障格":"⚠️","终点":"🏁"};
let pos=0,stars=0,bag=[],selected=null,challengeCount=0,discoveries=new Set(),nextRollPenalty=0;
function board(){$("board").innerHTML=kinds.map((k,i)=>'<div class="board-tile '+(i===pos?"current":"")+'"><b>'+(i+1)+'</b><span>'+icons[k]+'</span><small>'+k+'</small></div>').join("")}
function finish(){ $("finish-event").hidden=false; }
function open(k){
 $("event-card").hidden=false;$("event-type").textContent=k;$("event-title").textContent=k;$("finish-event").hidden=true;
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
 '<button id="check-goal" class="item-choice">检查作品功能</button> <button id="clear-build" class="item-choice">清空重组</button>';
 c.querySelectorAll("[data-dis]").forEach(b=>b.onclick=()=>{activeItem=b.dataset.dis;if(dismantled[activeItem]===undefined)dismantled[activeItem]=0;selected=null;draw()});
 const take=$("take-part");if(take)take.onclick=()=>{const id=order[activeItem][dismantled[activeItem]];if(id){dismantled[activeItem]++;removed.add(id);const p=parts.find(x=>x.id===id);if(!bag.some(x=>x.id===id))bag.push(p);moves++;draw()}};
 c.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{selected=b.dataset.p;draw()});
 c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const key=b.dataset.s;if(slots[key]){const returned=slots[key];delete slots[key];selected=null;$("feedback").textContent="已取回「"+parts.find(p=>p.id===returned).name+"」，可重新选择组件";draw();return}if(!selected){$("feedback").textContent="先从零件箱选一个组件";return}const id=selected;slots[key]=id;selected=null;moves++;draw();if(id!==goal[key]){const target=parts.find(p=>p.id===goal[key]);$("feedback").textContent="功能还不匹配：「"+names[key]+"」需要"+feature[target.id]+"类型的组件"}});
 $("clear-build").onclick=()=>{Object.keys(slots).forEach(k=>delete slots[k]);selected=null;draw()};
 $("check-goal").onclick=()=>{const notDismantled=Object.values(order).some((seq,i)=>{const id=Object.keys(order)[i];return !dismantled[id]});if(notDismantled){$("feedback").textContent="先把收音机和台灯都拆解完成，再检查作品";return}const missing=Object.keys(goal).filter(k=>slots[k]!==goal[k]);if(missing.length){const map={base:"支撑底座",body:"连接结构",top:"照明部件",core:"声音核心"};$("feedback").textContent="尚未达成「"+map[missing[0]]+"」功能，请调整对应槽位。";return}if(completed){$("feedback").textContent="本关奖励已领取。";return}completed=true;stars++;$("star-count").textContent=stars;$("discovery-count").textContent="已发现：深夜电台灯";$("feedback").textContent="功能达成！新作品「深夜电台灯」启动，奖励 +1 星。";finish()};
 }
 draw();
 } else if(k==="工坊关"){
 $("event-description").textContent="从旅途背包选择配方，检查材料是否齐全。缺少组件时会告诉你名称和获取方式；新作品每种只发一次发现奖励。";
 const recipes=[
 {id:"radio-lamp",name:"深夜电台灯",emoji:"📻💡",parts:["lamp-base","lamp-shade","radio-core"],desc:"能照明，也能播放电台"},
 {id:"signal-beacon",name:"信号灯塔",emoji:"🗼",parts:["lamp-base","lamp-core","radio-antenna"],desc:"把信号送得更远"},
 {id:"portable-radio",name:"便携收音机",emoji:"📻",parts:["radio-base","radio-body","radio-core"],desc:"轻巧的随身声音盒"}
 ];
 function renderWorkshop(){
 $("event-content").innerHTML='<div class="goal-card"><b>零件背包</b><p>'+ (bag.map(p=>p.emoji+" "+p.name).join("　")||"暂时没有零件，先去物品关收集。")+'</p><small>配方材料消耗规则：发现作品会记录配方；材料暂不消耗，可继续尝试其他组合。</small></div>'+
 recipes.map(r=>{const missing=r.parts.filter(id=>!bag.some(p=>p.id===id));const names=r.parts.map(id=>{const p=D.items.flatMap(x=>x.parts).find(q=>q.id===id);return p?p.emoji+p.name:id}).join(" + ");const done=discoveries.has(r.id);return '<div class="recipe-card"><b>'+r.emoji+' '+r.name+(done?" · 已发现":"")+'</b><p>'+r.desc+'</p><small>配方：'+names+'</small><p class="recipe-status">'+(done?"已收入图鉴":missing.length?"还缺：":"材料齐全，可以制作")+(missing.length?missing.map(id=>{const p=D.items.flatMap(x=>x.parts).find(q=>q.id===id);return p?p.name+"（到"+(p.id.startsWith("radio")?"收音机":"台灯")+"物品关拆解）":id}).join("、"):"")+'</p><button class="item-choice" data-craft="'+r.id+'" '+(missing.length||done?"disabled":"")+'>制作配方</button></div>'}).join("");
 $("event-content").querySelectorAll("[data-craft]").forEach(btn=>btn.onclick=()=>{const recipe=recipes.find(r=>r.id===btn.dataset.craft);if(discoveries.has(recipe.id))return;discoveries.add(recipe.id);stars+=3;$("star-count").textContent=stars;$("discovery-count").textContent="已发现 "+discoveries.size+" 种作品配方";$("event-content").querySelectorAll(".recipe-card").forEach(card=>{if(card.innerHTML.includes(recipe.name)){card.querySelector(".recipe-status").textContent="制作成功！作品已加入图鉴，奖励 +3 星。";card.querySelector("button").disabled=true;card.querySelector("button").textContent="已发现"}})});
 }
 renderWorkshop();c.insertAdjacentHTML("afterbegin",'<button id="scrap-search" class="item-choice">翻找废料：找一个尚未收集的零件</button>');
 $("scrap-search").onclick=()=>{const all=D.items.flatMap(x=>x.parts),missing=all.filter(p=>!bag.some(q=>q.id===p.id));if(!missing.length){$("scrap-search").textContent="基础零件已收集齐，可继续尝试配方";$("scrap-search").disabled=true;return}const p=missing[Math.floor(Math.random()*missing.length)];bag.push(p);$("scrap-search").textContent="找到："+p.emoji+" "+p.name+"！重新查看配方";$("scrap-search").disabled=true;renderWorkshop();finish()};
 finish();
 } else if(k==="挑战关"){
 const mode=challengeCount++%3;
 if(mode===0){
 $("event-title").textContent="零件归位";
 $("event-description").textContent="快速判断组件功能，把它放进对应类别。连续答对 3 个即可通关。";
 const qs=[["💡 暖光灯芯","照明"],["🔋 调频核心","声音"],["🪵 木底座","支撑"]];
 let i=0,correct=0;
 function qdraw(){if(i>=qs.length){$("event-content").innerHTML='<p>挑战完成！答对 '+correct+'/3，奖励 +2 星。</p>';stars+=2;$("star-count").textContent=stars;finish();return}
 $("event-content").innerHTML='<div class="goal-card"><b>'+qs[i][0]+'</b><p>它主要提供什么功能？</p></div>'+["照明","声音","支撑"].map(v=>'<button class="item-choice" data-answer="'+v+'">'+v+'</button>').join("")+'<p id="quiz-status">第 '+(i+1)+'/3 题</p>';
 $("event-content").querySelectorAll("[data-answer]").forEach(btn=>btn.onclick=()=>{if(btn.dataset.answer===qs[i][1]){correct++;$("quiz-status").textContent="答对了！"}else $("quiz-status").textContent="不太对，正确功能是「"+qs[i][1]+"」";i++;setTimeout(qdraw,450)});
 } qdraw();
 } else if(mode===1){
 $("event-title").textContent="线路接通";
 $("event-description").textContent="按顺序接通电池到灯泡。点线路块旋转方向，三段全部朝右即通电。";
 let rot=[0,3,2,0],moves=0;const target=[1,1,1,1],arrows=["↑","→","↓","←"];
 function circuit(){ $("event-content").innerHTML='<div class="goal-card"><b>🔋 电池　'+rot.map((v,i)=>'<button class="item-choice" data-wire="'+i+'">'+arrows[v]+'</button>').join('　')+'　💡 灯泡</b><p>目标：电池 → 线路 → 灯泡</p><small>点线路块旋转；当前操作 '+moves+'/6</small></div>';
 $("event-content").querySelectorAll("[data-wire]").forEach(btn=>btn.onclick=()=>{const i=Number(btn.dataset.wire);rot[i]=(rot[i]+1)%4;moves++;if(rot.every((v,n)=>v===target[n])){ $("event-content").innerHTML='<p>线路接通！灯亮起来了，奖励 +2 星。</p>';stars+=2;$("star-count").textContent=stars;finish()}else if(moves>=9){$("event-content").innerHTML='<p>这次没接通。线路方向已重置，你可以再试一次。</p><button id="retry-wire" class="item-choice">重试</button>';document.getElementById("retry-wire").onclick=()=>{rot=[0,3,2,0];moves=0;circuit()}}else circuit()});
 } circuit();
 } else {
 $("event-title").textContent="限步组装";
 $("event-description").textContent="用 3 次放置操作，让作品同时具备照明和播放声音功能。";
 const pcs=[{id:"lamp-core",name:"暖光灯芯",emoji:"✨",type:"light"},{id:"radio-core",name:"调频核心",emoji:"🔋",type:"sound"},{id:"radio-antenna",name:"天线",emoji:"📡",type:"other"}];
 let chosen=null,placed={},moves=0;
 function build(){ $("event-content").innerHTML='<div class="part-tray">'+pcs.map(p=>'<button class="tray-part '+(chosen===p.id?"is-selected":"")+'" data-p="'+p.id+'">'+p.emoji+' '+p.name+'</button>').join("")+'</div><div class="assembly-stage">'+["light","sound"].map(k=>'<button class="assembly-slot can-place" data-slot="'+k+'"><span class="slot-label">'+(k==="light"?"照明":"声音")+'</span><span class="slot-content">'+(placed[k]?pcs.find(p=>p.id===placed[k]).name:"放入组件")+'</span></button>').join("")+'</div><p id="limit-status">操作 '+moves+'/3</p>';
 $("event-content").querySelectorAll("[data-p]").forEach(btn=>btn.onclick=()=>{chosen=btn.dataset.p;build()});
 $("event-content").querySelectorAll("[data-slot]").forEach(btn=>btn.onclick=()=>{if(!chosen){$("limit-status").textContent="先选一个组件";return}const p=pcs.find(x=>x.id===chosen);moves++;if(p.type===btn.dataset.slot)placed[btn.dataset.slot]=p.id;chosen=null;if(placed.light&&placed.sound){$("event-content").innerHTML='<p>限步组装成功！奖励 +3 星。</p>';stars+=3;$("star-count").textContent=stars;finish()}else if(moves>=3){$("event-content").innerHTML='<p>操作次数用完，挑战未完成。</p>';finish()}else build()});
 } build();
 }
 c.insertAdjacentHTML("beforeend",'<button id="skip-challenge" class="item-choice">用 3 颗星兑换过关</button>');
 const skip=$("skip-challenge");skip.onclick=()=>{if(!$("finish-event").hidden)return;if(stars<3){c.insertAdjacentHTML("beforeend",'<p class="progress-copy">星星不足，兑换需要 3 颗。</p>');skip.disabled=true;return}stars-=3;$("star-count").textContent=stars;c.insertAdjacentHTML("beforeend",'<p class="progress-copy">已使用 3 颗星兑换过关。</p>');skip.disabled=true;finish()};
 } else if(k==="奇遇格"){
 const event=Math.floor(Math.random()*3);
 if(event===0){const all=D.items.flatMap(x=>x.parts),p=all[Math.floor(Math.random()*all.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);$("event-title").textContent="旅行者的零件箱";$("event-description").textContent="旅行者送来组件："+p.emoji+" "+p.name+"，已加入背包。"}
 else if(event===1){stars+=2;$("star-count").textContent=stars;$("event-title").textContent="幸运发现";$("event-description").textContent="你捡到两颗星星，奖励 +2 星。"}
 else{$("event-title").textContent="配方线索";$("event-description").textContent="线索：试着把灯具组件和收音机核心组合，或许能做出会播放声音的灯。";$("discovery-count").textContent="线索：灯具组件 + 收音机核心"}
 finish();
 } else if(k==="故障格"){
 $("event-title").textContent="零件卡住了";
 $("event-description").textContent="可按顺序修理获得 +1 星，或绕过故障拿零件但下次掷骰少走一步。";
 c.innerHTML='<div class="goal-card"><b>维修顺序：电源 → 接口 → 灯泡</b><p>按顺序点选三个部位。</p></div><div id="repair-buttons"></div><p id="fixmsg"></p><button id="bypass" class="item-choice">绕过：拿零件，下次少走一步</button>';
 const order=["电源","接口","灯泡"];let step=0,resolved=false;
 $("repair-buttons").innerHTML=order.map(x=>'<button class="item-choice" data-repair="'+x+'">'+x+'</button>').join("");
 c.querySelectorAll("[data-repair]").forEach(btn=>btn.onclick=()=>{if(resolved)return;if(btn.dataset.repair!==order[step]){step=0;$("fixmsg").textContent="顺序错误，从电源重新检查。";return}step++;$("fixmsg").textContent="维修进度 "+step+"/3";if(step===3){resolved=true;stars++;$("star-count").textContent=stars;$("fixmsg").textContent="修好了！获得 +1 星。";c.querySelectorAll("button").forEach(x=>x.disabled=true);finish()}});
 $("bypass").onclick=()=>{if(resolved)return;resolved=true;const all=D.items.flatMap(x=>x.parts),p=all[Math.floor(Math.random()*all.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);nextRollPenalty=1;$("fixmsg").textContent="故障已绕过，获得 "+p.name+"；下次掷骰少走一步。";c.querySelectorAll("button").forEach(x=>x.disabled=true);finish()};
 }else{$("event-description").textContent="完成一圈！可以继续探索和收集配方。";finish()}
}
$("roll-button").onclick=()=>{if(!$("event-card").hidden)return;let d=1+Math.floor(Math.random()*6);if(nextRollPenalty){d=Math.max(1,d-nextRollPenalty);nextRollPenalty=0}pos=(pos+d)%kinds.length;board();$("board-message").textContent="掷出 "+d+" 点，前进到第 "+(pos+1)+" 格";open(kinds[pos])};
$("finish-event").onclick=()=>{$("event-card").hidden=true;$("board-message").textContent="事件完成，继续掷骰";selected=null};
board();
})();