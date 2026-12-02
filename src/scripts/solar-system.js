/* A schematic top-down solar system. Orbital speeds use NASA periods in Earth days. */
(() => {
  const planets = [
    { name: '水星', days: 88, radius: 40, size: 4, color: '#aeb7b9', fact: '离太阳最近的行星，表面布满撞击坑。' },
    { name: '金星', days: 224.7, radius: 65, size: 6, color: '#f1c889', fact: '浓厚的大气使它成为太阳系最热的行星。' },
    { name: '地球', days: 365.2, radius: 91, size: 6, color: '#59a9da', fact: '我们的家园，表面有大量液态水。' },
    { name: '火星', days: 687, radius: 117, size: 5, color: '#dd7657', fact: '被称为红色星球，拥有太阳系最高的火山。' },
    { name: '木星', days: 4331, radius: 158, size: 13, color: '#e6b886', fact: '太阳系最大的行星，是一颗气态巨行星。' },
    { name: '土星', days: 10747, radius: 199, size: 11, color: '#e4d5a3', fact: '明亮的行星环主要由冰粒和岩石碎片组成。' },
    { name: '天王星', days: 30589, radius: 244, size: 8, color: '#9bd9df', fact: '自转轴大幅倾斜，像侧躺着旋转。' },
    { name: '海王星', days: 59800, radius: 283, size: 8, color: '#6b92e8', fact: '最远的八大行星，有强劲的高空风暴。' },
  ];
  const SVG = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs = {}) => { const el = document.createElementNS(SVG, tag); for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value); return el; };
  const periodLabel = days => days < 1000 ? `${days} 地球日` : `约 ${(days / 365.2).toFixed(1)} 地球年`;
  function mount(host) {
    const frame = host.querySelector('.solar-frame');
    if (!frame || frame.dataset.ready) return;
    frame.dataset.ready = '1';
    const stage = frame.querySelector('.solar-stage');
    const info = host.parentElement.querySelector('.solar-info');
    const svg = node('svg', {viewBox:'0 0 600 600', class:'solar-svg', role:'img', 'aria-label':'太阳及八大行星公转示意图'});
    const defs = node('defs');
    const glow = node('radialGradient', {id:'solar-sun-glow'});
    [['0%','#fff9bf'],['40%','#ffd46c'],['100%','#ff8c45']].forEach(([offset,color])=>glow.append(node('stop',{offset,'stop-color':color})));
    defs.append(glow);svg.append(defs);
    planets.forEach(p=>svg.append(node('circle',{cx:300,cy:300,r:p.radius,class:'solar-orbit'})));
    const sun = node('circle',{cx:300,cy:300,r:19,fill:'url(#solar-sun-glow)',class:'solar-sun',tabindex:0,role:'button','aria-label':'太阳，点击查看信息'});
    svg.append(sun);
    const select = (name,period,fact)=>{info.innerHTML=`<b>${name}</b><span>${period}</span><p>${fact}</p>`;};
    sun.addEventListener('click',()=>select('太阳','恒星','太阳系的中心恒星；八大行星围绕它公转。'));
    sun.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sun.click();}});
    const bodies = planets.map((p,index)=>{
      const group=node('g',{class:'solar-body',tabindex:0,role:'button','aria-label':`${p.name}，公转周期${periodLabel(p.days)}，点击查看信息`});
      if(p.name==='土星') group.append(node('ellipse',{cx:0,cy:0,rx:19,ry:6,class:'saturn-ring'}));
      group.append(node('circle',{cx:0,cy:0,r:p.size,fill:p.color,stroke:'#ffffff99','stroke-width':1}));
      group.append(node('circle',{cx:0,cy:0,r:Math.max(12,p.size+5),fill:'transparent',class:'solar-hit'}));
      const choose=()=>select(p.name,`公转一周：${periodLabel(p.days)}`,p.fact);
      group.addEventListener('click',choose);
      group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
      svg.append(group);
      return {p,index,group};
    });
    stage.append(svg);
    select('太阳系','拖动旋转视角 · 点击行星','从太阳北极上方看，八大行星均逆时针公转。轨道间距与行星大小为便于观看的示意比例。');
    let azimuth=0,tilt=20,pointer=null,moved=false;
    stage.addEventListener('pointerdown',event=>{if(event.button!==0)return;pointer={id:event.pointerId,x:event.clientX,y:event.clientY,azimuth,tilt};moved=false;});
    stage.addEventListener('pointermove',event=>{if(!pointer||pointer.id!==event.pointerId)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;if(Math.abs(dx)+Math.abs(dy)>5&&!moved){moved=true;stage.setPointerCapture(event.pointerId)}if(!moved)return;azimuth=pointer.azimuth+dx*.45;tilt=Math.min(58,Math.max(0,pointer.tilt-dy*.25));stage.style.setProperty('--solar-azimuth',`${azimuth}deg`);stage.style.setProperty('--solar-tilt',`${tilt}deg`);});
    stage.addEventListener('pointerup',()=>{pointer=null;});
    stage.addEventListener('pointercancel',()=>{pointer=null;});
    stage.addEventListener('click',event=>{if(moved){event.preventDefault();event.stopPropagation();moved=false;}},true);
    const started=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function animate(now){
      if(!host.isConnected)return;
      const earthDays=reduced?0:(now-started)/60000*365.2;
      for(const {p,index,group} of bodies){
        const angle=(index*1.91+earthDays/p.days*Math.PI*2);
        group.setAttribute('transform',`translate(${(300+p.radius*Math.cos(angle)).toFixed(2)} ${(300-p.radius*Math.sin(angle)).toFixed(2)})`);
      }
      if(!reduced)requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
  window.SOLAR_SYSTEM={mount};
})();
