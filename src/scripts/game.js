(() => {
const D=window.GAME_DATA,$=x=>document.getElementById(x);
const kinds=["物品关","奇遇格","工坊关","挑战关","故障格","物品关","工坊关","奇遇格","挑战关","故障格","物品关","终点"];
const icons={"物品关":"🧩","奇遇格":"🎁","工坊关":"🛠️","挑战关":"⏱️","故障格":"⚠️","终点":"🏁"};
let pos=0,stars=0,bag=[],selected=null;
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
 $("event-description").textContent="使用旅途中已有零件试配方；集齐灯座、灯罩与调频核心可发现深夜电台灯。";
 c.innerHTML='<p>背包：'+(bag.map(p=>p.name).join("、")||"空")+'</p><button id="recipe" class="item-choice">尝试深夜电台灯配方</button><p id="recipe-result"></p>';
 $("recipe").onclick=()=>{let ok=["lamp-base","lamp-shade","radio-core"].every(id=>bag.some(p=>p.id===id));$("recipe-result").textContent=ok?"隐藏配方发现！奖励 +3 星":"还缺零件，去物品关收集";if(ok){stars+=3;$("star-count").textContent=stars;$("discovery-count").textContent="已发现：深夜电台灯"}finish()};
 } else if(k==="挑战关"){
 $("event-description").textContent="限 3 次操作，组装出带照明功能的作品，成功获得额外奖励。";
 c.innerHTML='<p>挑战：点击按钮完成 3 次装配操作</p><button id="step" class="item-choice">进行一次操作</button><p id="steps">剩余 3 次</p>';let n=0;$("step").onclick=()=>{n++;$("steps").textContent=n<3?"操作 "+n+"/3":"挑战完成，奖励 +2 星";if(n===3){stars+=2;$("star-count").textContent=stars;finish()}};
 } else if(k==="奇遇格"){
 let p=D.items[0].parts[Math.floor(Math.random()*D.items[0].parts.length)];if(!bag.some(x=>x.id===p.id))bag.push(p);
 $("event-description").textContent="遇见旅行者，获得零件："+p.emoji+" "+p.name+"。零件可用于工坊配方。";finish();
 } else if(k==="故障格"){
 $("event-description").textContent="小故障：可以点击 3 次快速修理，或领取 +1 星补偿并让下次骰子少走 1 格。";
 c.innerHTML='<button id="fix" class="item-choice">快速修理</button><button id="comp" class="item-choice">接受限制并领补偿</button><p id="fixmsg"></p>';let n=0;$("fix").onclick=()=>{n++;$("fixmsg").textContent=n<3?"修理 "+n+"/3":"修好了";if(n>=3)finish()};$("comp").onclick=()=>{stars++;$("star-count").textContent=stars;$("fixmsg").textContent="补偿已领取；下一次掷骰少走一步";finish()};
 }else{$("event-description").textContent="完成一圈！可以继续探索和收集配方。";finish()}
}
$("roll-button").onclick=()=>{if(!$("event-card").hidden)return;let d=1+Math.floor(Math.random()*6);pos=(pos+d)%kinds.length;board();$("board-message").textContent="掷出 "+d+" 点，前进到第 "+(pos+1)+" 格";open(kinds[pos])};
$("finish-event").onclick=()=>{$("event-card").hidden=true;$("board-message").textContent="事件完成，继续掷骰";selected=null};
board();
})();