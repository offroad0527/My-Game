import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, onLangChange } from './i18n.js?v=lang-v1';

// Orbital periods are NASA mean periods in Earth days; geometry is illustrative.
const planets = [
  {name:'水星',days:88,radius:2.1,size:.13,color:0xaca9a1,fact:'离太阳最近的行星，表面布满撞击坑。'},
  {name:'金星',days:224.7,radius:2.9,size:.20,color:0xe9c58b,fact:'浓厚的大气使它成为太阳系最热的行星。'},
  {name:'地球',days:365.2,radius:3.8,size:.21,color:0x398bcc,fact:'我们的家园，表面有大量液态水。'},
  {name:'火星',days:687,radius:4.8,size:.17,color:0xd36d4c,fact:'被称为红色星球，拥有太阳系最高的火山。'},
  {name:'木星',days:4331,radius:6.2,size:.48,color:0xd7a778,fact:'太阳系最大的行星，是一颗气态巨行星。'},
  {name:'土星',days:10747,radius:7.7,size:.41,color:0xe4d1a0,fact:'明亮的行星环主要由冰粒和岩石碎片组成。'},
  {name:'天王星',days:30589,radius:9.2,size:.30,color:0x9dd8df,fact:'自转轴大幅倾斜，像侧躺着旋转。'},
  {name:'海王星',days:59800,radius:10.6,size:.29,color:0x5d84db,fact:'最远的八大行星，有强劲的高空风暴。'}
];
const period = days => days < 1000
  ? t('{days} 地球日', { days })
  : t('约 {years} 地球年', { years: (days / 365.2).toFixed(1) });
const sphere = (parent,color,x,y,z,sx,sy,sz) => {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color,roughness:.84}));
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
};
const line = (parent,points,color,width=1) => {
  const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
  const obj=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,linewidth:width}));parent.add(obj);return obj;
};
function makeCat(scene){
  scene.background=new THREE.Color(0x243e62);
  scene.add(new THREE.HemisphereLight(0xe8f3ff,0x647391,2));
  const lamp=new THREE.DirectionalLight(0xffead0,2.7);lamp.position.set(-4,8,8);scene.add(lamp);
  const cushion=sphere(scene,0x829db9,0,-.68,0,2.45,.24,1.55);
  sphere(scene,0xb4c7d5,0,-.52,0,2.28,.13,1.43);
  const cat=new THREE.Group();cat.position.set(0,.05,0);scene.add(cat);
  sphere(cat,0xe7a96f,0,.06,0,1.32,.67,.82);
  sphere(cat,0xffe4b8,0,-.02,.66,.78,.46,.19);
  const head=new THREE.Group();head.position.set(-.20,.32,.55);cat.add(head);
  sphere(head,0xf4c38d,0,0,0,.84,.72,.64);
  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.31,.66,4),new THREE.MeshStandardMaterial({color:0xf0b980,roughness:.8}));
    ear.position.set(side*.55,.52,-.02);ear.rotation.z=-side*.20;ear.rotation.y=Math.PI/4;head.add(ear);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.17,.35,4),new THREE.MeshStandardMaterial({color:0xe9a39d,roughness:.9}));
    inner.position.set(side*.55,.53,.18);inner.rotation.z=-side*.20;inner.rotation.y=Math.PI/4;head.add(inner);
    const x=side*.34;
    const points=[];for(let i=0;i<=12;i++){const t=i/12;points.push([x+(t-.5)*.30,.06+Math.sin(t*Math.PI)*.09,.592]);}line(head,points,0x674b43);
    sphere(head,0xeea6a0,side*.55,-.19,.49,.13,.07,.04);
    for(let i=0;i<3;i++)line(head,[[side*.45,-.20-i*.045,.55],[side*.82,-.15-i*.09,.44]],0xffeed7);
  }
  sphere(head,0xac7167,0,-.18,.62,.09,.06,.05);
  line(head,[[0,-.22,.63],[0,-.29,.62],[-.10,-.32,.59],[-.16,-.29,.57]],0x674b43);
  line(head,[[0,-.29,.62],[.10,-.32,.59],[.16,-.29,.57]],0x674b43);
  const paws=[];for(const side of [-1,1]){const paw=sphere(cat,0xffdfb1,side*.66,-.39,.70,.31,.20,.29);paws.push(paw);}
  const tail=new THREE.Group();tail.position.set(1.02,-.05,-.10);cat.add(tail);
  const tailCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.65,.02,-.15),new THREE.Vector3(1,.15,.2),new THREE.Vector3(.98,.33,.62),new THREE.Vector3(.55,.37,.75)]);
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve,40,.16,10,false),new THREE.MeshStandardMaterial({color:0xd99a62,roughness:.8})));
  const moon=sphere(scene,0xffe5a2,2.6,2.1,-2,.45,.45,.45);moon.material.emissive=new THREE.Color(0x7e5725);
  const stars=[];for(let i=0;i<35;i++){const x=Math.sin(i*39.2)*4.5,y=1.0+(i%5)*.62,z=-3.2;stars.push(sphere(scene,0xfbf4d4,x,y,z,.025,.025,.025));}
  return {animate(time){
    const cycle=time%20,roll=cycle<6?0:cycle<8?(cycle-6)/2*Math.PI:cycle<12?Math.PI:cycle<14?(14-cycle)/2*Math.PI:0;
    cat.rotation.z=roll;cat.position.y=.05+Math.sin(time*1.7)*.025+(roll?Math.sin(roll)*.18:0);
    const stretch=cycle>=15&&cycle<18?Math.sin((cycle-15)/3*Math.PI):0;
    paws[0].position.x=-.66-stretch*.28;paws[1].position.x=.66+stretch*.28;
    paws.forEach(p=>p.position.y=-.39+stretch*.13);head.rotation.z=Math.sin(time*.8)*.025;
    tail.rotation.z=Math.sin(time*1.1)*.10;
  }};
}
function makeSolar(scene, onSelect){
  scene.background=new THREE.Color(0x101f3b);
  scene.add(new THREE.AmbientLight(0x94b5da,1.25));
  const light=new THREE.PointLight(0xffe4b3,180,60);scene.add(light);
  const sun=new THREE.Mesh(new THREE.SphereGeometry(.72,32,24),new THREE.MeshBasicMaterial({color:0xffc363}));
  sun.userData.select=()=>onSelect('太阳');scene.add(sun);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.87,24,16),new THREE.MeshBasicMaterial({color:0xffa442,transparent:true,opacity:.13}));scene.add(glow);
  const bodies=planets.map((p,index)=>{
    const orbitPoints=[];for(let i=0;i<=160;i++){const a=i/160*Math.PI*2;orbitPoints.push([Math.cos(a)*p.radius,0,Math.sin(a)*p.radius]);}line(scene,orbitPoints,0x52708d);
    const mesh=sphere(scene,p.color,0,0,0,p.size,p.size,p.size);
    mesh.material.roughness=.75;mesh.userData.select=()=>onSelect(p.name);
    if(p.name==='土星'){
      const ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.9,48),new THREE.MeshBasicMaterial({color:0xdacb9e,side:THREE.DoubleSide,transparent:true,opacity:.8}));ring.rotation.x=-Math.PI/2;mesh.add(ring);ring.userData.select=mesh.userData.select;
    }
    if(p.name==='地球'){
      for(const [x,y,z,s] of [[.5,.3,.7,.24],[-.5,-.1,.65,.21],[.1,-.55,.8,.15]])sphere(mesh,0x74b87b,x,y,z,s,s*.7,.04);
    }
    return {p,index,mesh};
  });
  const pointPositions=[];for(let i=0;i<500;i++){const a=i*2.39996,z=1-2*(i+.5)/500,r=Math.sqrt(1-z*z),distance=30+(i%11);pointPositions.push(Math.cos(a)*r*distance,z*distance,Math.sin(a)*r*distance);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pointPositions,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xdcecff,size:.09})));
  return {sun,bodies,animate(time){const days=time/60*365.2;for(const {p,index,mesh} of bodies){const angle=index*1.91+days/p.days*Math.PI*2;mesh.position.set(Math.cos(angle)*p.radius,0,-Math.sin(angle)*p.radius);mesh.rotation.y=time*.15;}}};
}
export function mount(host){
  const stage=host.querySelector('.rest-3d'),info=host.parentElement.querySelector('.solar-info');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;stage.append(renderer.domElement);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100),controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=35;controls.enablePan=false;controls.maxPolarAngle=Math.PI*.93;controls.minPolarAngle=.12;
  const catScene=new THREE.Scene(),solarScene=new THREE.Scene();const cat=makeCat(catScene);
  let selectedKey='overview';
  const renderInfo=()=>{
    if(selectedKey==='overview'){
      info.innerHTML=`<b>${t('太阳系')}</b><span>${t('拖动旋转 · 双指缩放 · 点击行星')}</span><p>${t('从太阳北极上方看，八大行星逆时针公转；大小和轨道间距为示意比例。')}</p>`;
    }else if(selectedKey==='太阳'){
      info.innerHTML=`<b>${t('太阳')}</b><span>${t('恒星')}</span><p>${t('太阳系的中心恒星；八大行星围绕它公转。')}</p>`;
    }else{
      const planet=planets.find(p=>p.name===selectedKey);
      if(planet){
        info.innerHTML=`<b>${t(planet.name)}</b><span>${t('公转一周：{period}',{period:period(planet.days)})}</span><p>${t(planet.fact)}</p>`;
      }
    }
  };
  const select=key=>{selectedKey=key;renderInfo();};
  const solar=makeSolar(solarScene,select);let mode='cat';
  renderInfo();
  const buttons=host.parentElement.querySelector('.solar-planets');
  const renderPlanetButtons=()=>{
    buttons.innerHTML=['太阳',...planets.map(p=>p.name)].map(name=>`<button type="button" data-planet="${name}">${t(name)}</button>`).join('');
  };
  renderPlanetButtons();
  const unsubscribeLang=onLangChange(()=>{renderPlanetButtons();renderInfo();});
  buttons.addEventListener('click',e=>{const name=e.target.dataset.planet;if(!name)return;if(name==='太阳')solar.sun.userData.select();else solar.bodies.find(x=>x.p.name===name)?.mesh.userData.select();});
  const raycaster=new THREE.Raycaster(),point=new THREE.Vector2();let press=null;
  renderer.domElement.addEventListener('pointerdown',e=>{press={x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{if(mode!=='solar'||!press||Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)return;const rect=renderer.domElement.getBoundingClientRect();point.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(point,camera);const hit=raycaster.intersectObjects([solar.sun,...solar.bodies.map(x=>x.mesh)],true).find(o=>o.object.userData.select||o.object.parent?.userData.select);(hit?.object.userData.select||hit?.object.parent?.userData.select)?.();press=null;});
  const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  const modeChange=next=>{mode=next;controls.enabled=mode==='solar';controls.target.set(0,0,0);if(mode==='cat')camera.position.set(0,1.7,6.5);else camera.position.set(0,13.5,15.5);controls.update();};
  host.parentElement.querySelector('#solar-zoom-in').onclick=()=>{if(mode==='solar'){camera.position.multiplyScalar(.75);controls.update();}};
  host.parentElement.querySelector('#solar-zoom-out').onclick=()=>{if(mode==='solar'){camera.position.multiplyScalar(1.3);controls.update();}};
  modeChange('cat');const start=performance.now();let raf=0;
  function cleanup(){unsubscribeLang();observer.disconnect();controls.dispose();for(const scene of [catScene,solarScene])scene.traverse(object=>{object.geometry?.dispose();if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material?.dispose();});renderer.dispose();renderer.domElement.remove();}
  function animate(now){if(!host.isConnected){cleanup();return;}raf=requestAnimationFrame(animate);const time=(now-start)/1000;if(mode==='cat')cat.animate(time);else solar.animate(time);controls.update();renderer.render(mode==='cat'?catScene:solarScene,camera);}
  raf=requestAnimationFrame(animate);
  return {show:modeChange,dispose(){cancelAnimationFrame(raf);cleanup();}};
}
