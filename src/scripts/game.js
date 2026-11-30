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
 $("event-description").textContent="目标：用拆出的零件做一盏会播放电台节目的夜灯。先点物品拆解，再选零件放入同类型接口。";
 const parts=D.items.flatMap(x=>x.parts);let removed=new Set(),slots={},moves=0;
 const draw=()=>{c.innerHTML='<div class="item-picker">'+D.items.map(x=>'<button class="item-choice" data-dis="'+x.id+'">'+x.emoji+' 拆解 '+x.name+'</button>').join("")+'</div><p>拆下的零件（点选）</p><div class="part-tray">'+parts.filter(p=>removed.has(p.id)).map(p=>'<button class="tray-part '+(selected===p.id?"is-selected":"")+'" data-p="'+p.id+'">'+p.emoji+' '+p.name+'</button>').join("")+'</div><div class="assembly-stage">'+["base","body","top","core"].map((t,i)=>'<button class="assembly-slot can-place" data-s="'+t+'"><span class="slot-art">'+(slots[t]?parts.find(p=>p.id===slots[t]).emoji:"🔧")+'</span><span class="slot-label">'+["底座","主体","顶部","核心"][i]+'</span><span class="slot-content">'+(slots[t]?parts.find(p=>p.id===slots[t]).name:"点此放入")+'</span></button>').join("")+'</div><p id="feedback">目标功能：照明 + 播放声音 · 操作 '+moves+'</p>';
 c.querySelectorAll("[data-dis]").forEach(b=>b.onclick=()=>{D.items.find(x=>x.id===b.dataset.dis).parts.forEach(p=>{removed.add(p.id);if(!bag.some(q=>q.id===p.id))bag.push(p)});draw()});
 c.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{selected=b.dataset.p;draw()});
 c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{if(!selected){$("feedback").textContent="先选一个零件";return}let p=parts.find(x=>x.id===selected);if(p.type!==b.dataset.s){$("feedback").textContent="接口不匹配，选对应类型的槽位";return}slots[b.dataset.s]=selected;selected=null;moves++;draw();if(["base","body","top","core"].every(t=>slots[t])){let secret=slots.base==="lamp-base"&&slots.body==="lamp-body"&&slots.top==="lamp-shade"&&slots.core==="radio-core";$("feedback").textContent=secret?"彩蛋：深夜电台灯！":"功能目标完成：作品启动！";stars+=secret?3:1;$("star-count").textContent=stars;finish()}})};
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