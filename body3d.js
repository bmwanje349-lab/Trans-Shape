import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';

const PRESETS={lean:.78,slim:.88,average:1,athletic:1.1,muscular:1.27,large:1.38};
const PARTS=['shoulders','chest','right_arm','left_arm','triceps','forearms','abs','obliques','back','glutes','right_leg','left_leg','quads','hamstrings','calves'];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function createBodyStudio(canvas,onSelect=()=>{}){
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0c171d');scene.fog=new THREE.Fog('#0c171d',9,19);
  const camera=new THREE.PerspectiveCamera(34,1,.1,80);camera.position.set(0,.85,7.5);camera.lookAt(0,.05,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  scene.add(new THREE.HemisphereLight(0xd7ece5,0x18232a,2));
  const key=new THREE.DirectionalLight(0xffdfc7,3.1);key.position.set(-3.5,5,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x72c9bb,1.6);fill.position.set(4,2,3);scene.add(fill);
  const rim=new THREE.DirectionalLight(0x7c9cb3,2.2);rim.position.set(0,3,-4);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(4.5,64),new THREE.MeshStandardMaterial({color:'#15252b',roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.05;scene.add(floor);
  const baseMat=new THREE.MeshPhysicalMaterial({color:'#c18e73',roughness:.5,clearcoat:.2});
  const femaleMat=new THREE.MeshPhysicalMaterial({color:'#c99a80',roughness:.51,clearcoat:.2});
  const overlayMat=new THREE.MeshPhysicalMaterial({color:'#b77c66',roughness:.48,clearcoat:.16});
  const activeMat=new THREE.MeshPhysicalMaterial({color:'#8ed8c2',roughness:.42,clearcoat:.25,emissive:'#15564b',emissiveIntensity:.22});
  let sex='male',preset='athletic',selected='right_arm',volume=112,definition=65,anatomy=false,compare=false,rotation=0,view='front';
  let avatar=null,compareModels=[];let raf=0;const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),pointers=new Map();let drag=false,moved=false,lastX=0,lastPinch=0;
  const materialFor=id=>id===selected?activeMat:(anatomy?overlayMat:(sex==='female'?femaleMat:baseMat));
  function ball(parent,pos,size,id,mat){const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,20),mat);m.position.set(...pos);m.scale.set(...size);m.castShadow=true;m.receiveShadow=true;m.userData.partId=id||null;parent.add(m);return m;}
  function capsule(parent,a,b,r,id,mat){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=new THREE.Vector3().subVectors(end,start);const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.02,dir.length()),8,16),mat);m.position.copy(start).add(end).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());m.castShadow=true;m.userData.partId=id||null;parent.add(m);return m;}
  function makeModel(type,modelSex){
    const root=new THREE.Group(),parts={};const male=modelSex==='male',skin=male?baseMat:femaleMat;
    const group=id=>{const g=new THREE.Group();g.userData.partId=id;parts[id]=g;root.add(g);return g;};
    const shoulder=male?1:.91,hip=male?.94:1.07,chest=male?1:.94;
    const torsoPts=(male?[[.29,0],[.34,.22],[.39,.5],[.44,.78],[.52,1.05],[.57,1.3],[.55,1.48],[.32,1.68]]:[[.32,0],[.37,.22],[.36,.5],[.4,.78],[.47,1.05],[.49,1.3],[.46,1.48],[.3,1.68]]).map(([r,y])=>new THREE.Vector2(r*(y<.3?hip:1),y));
    const torso=new THREE.Mesh(new THREE.LatheGeometry(torsoPts,56),skin);torso.castShadow=true;root.add(torso);
    ball(root,[0,.12,0],[.39*hip,.3,.29],null,skin);capsule(root,[0,1.48,0],[0,1.75,0],.15,null,skin);ball(root,[0,1.99,0],[.245,.31,.23],null,skin);
    ball(root,[-.24,2,0],[.055,.09,.055],null,skin);ball(root,[.24,2,0],[.055,.09,.055],null,skin);
    for(const s of [-1,1]){
      capsule(root,[s*.53,1.38,0],[s*.66,.72,0],.135,null,skin);ball(root,[s*.66,.72,0],[.135,.14,.13],null,skin);
      capsule(root,[s*.66,.72,0],[s*.77,.13,.01],.105,null,skin);ball(root,[s*.78,.08,.02],[.105,.15,.075],null,skin);
      capsule(root,[s*.22,-.02,0],[s*.24,-.98,0],.19,null,skin);ball(root,[s*.24,-.98,0],[.17,.17,.16],null,skin);
      capsule(root,[s*.24,-.98,0],[s*.25,-1.7,.01],.125,null,skin);ball(root,[s*.25,-1.83,.12],[.15,.12,.25],null,skin);
    }
    const shorts=new THREE.Mesh(new THREE.CylinderGeometry(.4*hip,.34*hip,.42,40,1,true),new THREE.MeshStandardMaterial({color:'#172932',roughness:.7}));shorts.position.y=-.05;shorts.scale.z=.78;root.add(shorts);
    const shoulders=group('shoulders');for(const s of [-1,1])ball(shoulders,[s*.55*shoulder,0,.03],[.25,.27,.24],'shoulders',skin);
    const pecs=group('chest');for(const s of [-1,1])ball(pecs,[s*.23*chest,.02,.2],[.26,.21,.12],'chest',skin);
    const right=group('right_arm'),left=group('left_arm'),tri=group('triceps'),fore=group('forearms');
    for(const s of [-1,1]){
      const arm=s<0?right:left,id=s<0?'right_arm':'left_arm';
      ball(arm,[s*.66,.02,.1],[.14,.27,.145],id,skin);ball(arm,[s*.67,.01,-.1],[.14,.26,.13],id,skin);
      ball(arm,[s*.735,-.03,.02],[.12,.3,.12],id,skin);
      ball(tri,[s*.665,.01,-.13],[.13,.25,.1],'triceps',skin);
      ball(fore,[s*.735,-.36,.02],[.11,.23,.1],'forearms',skin);
    }
    const abs=group('abs');for(let row=0;row<3;row++)for(const s of [-1,1])ball(abs,[s*.12,.19-row*.18,.22],[.115,.08,.055],'abs',skin);
    const ob=group('obliques');for(const s of [-1,1])ball(ob,[s*.33,-.02,.08],[.09,.27,.09],'obliques',skin);
    const back=group('back');ball(back,[0,.12,-.18],[.22,.42,.12],'back',skin);for(const s of [-1,1])ball(back,[s*.3,.06,-.13],[.19,.37,.13],'back',skin);
    const glutes=group('glutes'),rleg=group('right_leg'),lleg=group('left_leg'),quads=group('quads'),hams=group('hamstrings'),calves=group('calves');
    for(const s of [-1,1]){
      ball(glutes,[s*.2,-.02,-.16],[.23,.24,.15],'glutes',skin);
      const leg=s<0?rleg:lleg,id=s<0?'right_leg':'left_leg';
      ball(leg,[s*.235,-.5,.08],[.18,.42,.16],id,skin);ball(leg,[s*.24,-1.32,.01],[.13,.32,.13],id,skin);
      ball(quads,[s*.235,-.48,.19],[.155,.36,.07],'quads',skin);
      ball(hams,[s*.235,-.5,-.13],[.16,.36,.08],'hamstrings',skin);
      ball(calves,[s*.25,-1.35,.12],[.13,.29,.1],'calves',skin);
    }
    root.userData={parts,preset:type};
    applyMorphs(root);
    return root;
  }
  function applyMorphs(root){
    const factor=PRESETS[root.userData.preset]||1;
    for(const id of PARTS){const g=root.userData.parts[id];if(!g)continue;const v=(id===selected?volume:100)*factor/100;const def=1+(definition-50)/1000;g.scale.set(clamp(1+(v-1)*.75,.64,1.55),clamp(1+(v-1)*.9,.64,1.58),clamp(1+(v-1)*.68*def,.62,1.5));}
  }
  function styleModel(root){for(const id of PARTS){root.userData.parts[id]?.traverse(o=>{if(o.isMesh)o.material=materialFor(id);});}}
  function dispose(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();});scene.remove(root);}
  function clearModels(){if(avatar){dispose(avatar);avatar=null;}compareModels.forEach(dispose);compareModels=[];}
  function build(){
    clearModels();
    if(compare){const a=makeModel('average',sex),b=makeModel(preset,sex);a.scale.setScalar(.64);b.scale.setScalar(.64);a.position.x=-1.15;b.position.x=1.15;a.rotation.y=rotation;b.rotation.y=rotation;scene.add(a,b);compareModels=[a,b];styleModel(a);styleModel(b);}
    else{avatar=makeModel(preset,sex);avatar.rotation.y=rotation;scene.add(avatar);styleModel(avatar);}
  }
  function roots(){return compare?compareModels:(avatar?[avatar]:[]);}
  function updateStyles(){roots().forEach(styleModel);}
  function updateMorphs(){roots().forEach(applyMorphs);}
  function resize(){const w=canvas.clientWidth||360,h=canvas.clientHeight||360;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function setCamera(next){view=next;rotation=next==='side'?Math.PI/2:next==='back'?Math.PI:0;roots().forEach(g=>g.rotation.y=rotation);}
  function setSex(next){sex=next;build();}
  function setPreset(next){preset=next;build();}
  function setSelected(next){selected=next;updateMorphs();updateStyles();}
  function setVolume(next){volume=clamp(Number(next),65,150);updateMorphs();}
  function setDefinition(next){definition=clamp(Number(next),0,100);updateMorphs();}
  function setAnatomy(next){anatomy=!!next;updateStyles();}
  function setCompare(next){compare=!!next;build();}
  const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  function down(e){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);if(pointers.size===1){drag=true;moved=false;lastX=e.clientX;}else{drag=false;moved=true;lastPinch=distance();}}
  function move(e){if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const d=distance();if(lastPinch)camera.position.z=clamp(camera.position.z+(lastPinch-d)*.014,5.2,10.8);lastPinch=d;camera.lookAt(0,.08,0);return;}if(drag){const dx=e.clientX-lastX;if(Math.abs(dx)>3)moved=true;rotation+=dx*.009;roots().forEach(g=>g.rotation.y=rotation);lastX=e.clientX;}}
  function up(e){const tap=drag&&!moved&&pointers.size===1;pointers.delete(e.pointerId);drag=false;lastPinch=0;if(tap){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(roots(),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.partId)o=o.parent;if(o?.userData.partId){onSelect(o.userData.partId);break;}}}}
  function wheel(e){e.preventDefault();camera.position.z=clamp(camera.position.z+e.deltaY*.004,5.2,10.8);camera.lookAt(0,.08,0);}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});
  const observer=new ResizeObserver(resize);observer.observe(canvas.parentElement);resize();build();
  function animate(){raf=requestAnimationFrame(animate);renderer.render(scene,camera);}animate();
  return {setSex,setPreset,setSelected,setVolume,setDefinition,setAnatomy,setCompare,setCamera,reset(){rotation=0;setCamera('front');camera.position.set(0,.85,7.5);camera.lookAt(0,.05,0);},destroy(){cancelAnimationFrame(raf);observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);clearModels();renderer.dispose();}};
}