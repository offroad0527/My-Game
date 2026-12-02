(() => {
  const seasons=[{name:'春季',icon:'🌱',item:'树苗',verb:'收集树苗',background:'spring'},{name:'夏季',icon:'🌼',item:'花卉',verb:'采摘花卉',background:'summer'},{name:'秋季',icon:'🍎',item:'果实',verb:'采摘果实',background:'autumn'},{name:'冬季',icon:'🪵',item:'木料',verb:'挥斧砍树',background:'winter'}];
  function mount({container,run,save,onResult,onEscape}){
    const season=seasons[run.season];let timer=0,closed=false;
    const slots=()=>5-run.gear.length;
    const persist=()=>save();
    const close=()=>{closed=true;clearInterval(timer)};
    const complete=(success,reason)=>{if(closed)return;close();onResult({success,reason,season:run.season,loot:success?run.loot:0})};
    function prepare(){
      container.innerHTML='<div class="forest-intro"><b>'+season.icon+' '+season.name+'的森林</b><p>'+(run.season===0?'春季保护幼树，不能砍伐；收集树苗带回家种植。':run.season===1?'夏季有虫害，不带喷雾时虫子每10秒会吃掉1朵已采花卉。':run.season===2?'秋季天气舒适，可安心采摘果实。':'冬季需要在冻僵前砍到3份木料，未完成会自动撤离并丢失本次收获。')+'</p><p>副本背包共5格，每件携带物品和每份材料各占1格。保温毯与喷雾为本次借用，不消耗原有背包物品。</p><div class="forest-gear"><label><input type="checkbox" value="blanket" '+(run.gear.includes('blanket')?'checked':'')+'> 🧣 保温毯（冬季多30秒）</label><label><input type="checkbox" value="spray" '+(run.gear.includes('spray')?'checked':'')+'> 🧴 防虫喷雾（抵御夏季虫害）</label></div><p id="forest-slots"></p><button id="forest-start" class="primary-button">带上物品，进入森林</button> <button id="forest-cancel" class="item-choice">暂不探索</button></div>';
      const update=()=>{run.gear=[...container.querySelectorAll('.forest-gear input:checked')].map(input=>input.value);container.querySelector('#forest-slots').textContent='携带 '+run.gear.length+'/5 格；剩余 '+slots()+' 格可装材料。';persist()};
      container.querySelectorAll('.forest-gear input').forEach(input=>input.onchange=update);update();
      container.querySelector('#forest-cancel').onclick=()=>{close();onEscape()};
      container.querySelector('#forest-start').onclick=()=>{run.phase='active';run.deadline=run.season===3?Date.now()+(run.gear.includes('blanket')?90000:60000):0;run.nextBug=Date.now()+10000;persist();show()};
    }
    function show(){
      const tree=run.season===0?'🌳':run.season===1?'🌼':run.season===2?'🍎':'🌲';
      container.innerHTML='<div class="forest-scene '+season.background+'"><div class="forest-sky">'+season.icon+' '+season.name+(run.season===1?'　🦋 🐛':'')+'</div><div class="forest-art"><button class="forest-tree" aria-label="'+season.verb+'">'+tree+'</button><span class="forest-player">'+(run.season===3?'<span id="cold-bar" class="cold-bar"></span>':'')+'🧑‍🚀<i class="forest-axe">🪓</i></span><button class="forest-tree" aria-label="'+season.verb+'">'+tree+'</button></div><div class="forest-ground"></div></div><div class="forest-hud"><b id="forest-status"></b><span id="forest-bag"></span><div id="forest-slot-icons" class="forest-slot-icons" aria-label="副本背包"></div></div><p id="forest-hint"></p><div class="forest-actions"><button id="forest-gather" class="primary-button">'+season.verb+'</button><button id="forest-leave" class="item-choice">返回浮岛</button></div>';
      container.querySelector('#forest-gather').onclick=()=>{
        if(closed||!advance())return;
        if(run.loot>=slots()){container.querySelector('#forest-hint').textContent='背包已满，返回浮岛带走收获。';return}
        if(run.season===3){const player=container.querySelector('.forest-player');player.classList.remove('is-chopping');void player.offsetWidth;player.classList.add('is-chopping');run.hits++;if(run.hits===3){run.hits=0;run.loot++}if(run.loot>=3){persist();complete(true,'冬季砍伐完成');return}}
        else run.loot++;
        persist();updateView();
      };
      container.querySelector('#forest-leave').onclick=()=>{if(run.season===3&&run.loot<3)complete(false,'冬季未完成砍伐，已撤离；本次收获未带回');else complete(true,'已安全返回')};
      container.querySelectorAll('.forest-tree').forEach(treeButton=>treeButton.onclick=()=>container.querySelector('#forest-gather').click());
      updateView();if(!closed)timer=setInterval(()=>{if(advance())updateView()},1000);
    }
    function advance(){
      if(run.season===3&&Date.now()>=run.deadline){close();onResult({success:false,reason:'体温耗尽，小修冻僵后被救回；本次收获未带回',season:run.season,loot:0,timeout:true});return false}
      if(run.season===1&&!run.gear.includes('spray')&&Date.now()>=run.nextBug){const attacks=Math.floor((Date.now()-run.nextBug)/10000)+1;run.loot=Math.max(0,run.loot-attacks);run.nextBug+=attacks*10000;persist();const hint=container.querySelector('#forest-hint');if(hint)hint.textContent='虫子来了！没有喷雾，采到的花可能被吃掉。';}
      return true;
    }
    function updateView(){
      if(!advance())return;
      const count=container.querySelector('#forest-bag'),status=container.querySelector('#forest-status'),hint=container.querySelector('#forest-hint');if(!count||!status)return;
      count.textContent='背包 '+(run.gear.length+run.loot)+'/5 · '+season.item+' ×'+run.loot;
      const itemIcon=['🌱','🌼','🍎','🪵'][run.season];const items=run.gear.map(item=>item==='blanket'?'🧣':'🧴').concat(Array(run.loot).fill(itemIcon));container.querySelector('#forest-slot-icons').innerHTML=Array.from({length:5},(_,index)=>'<span>'+(items[index]||'·')+'</span>').join('');
      status.textContent=run.season===3?'目标：木料 '+run.loot+'/3 · 每份挥斧3次':'收集 '+season.item+' · 安全返回后带回家';
      if(run.season===3){const remaining=Math.max(0,run.deadline-Date.now());const total=run.gear.includes('blanket')?90000:60000;const bar=container.querySelector('#cold-bar');bar.textContent='体温 '+Math.ceil(remaining/1000)+'秒';bar.style.setProperty('--warmth',Math.max(0,remaining/total*100)+'%');hint.textContent='本份木料：挥斧 '+run.hits+'/3；超时将自动撤离。'}
      if(run.season===1&&run.gear.includes('spray'))hint.textContent='防虫喷雾正在保护花卉。';
      container.querySelector('#forest-gather').disabled=run.loot>=slots();
    }
    if(run.phase==='active')show();else prepare();
    return {dispose:close};
  }
  window.FOREST_EXPLORATION={seasons,mount};
})();
