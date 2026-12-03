import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const OPEN_BASE='https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/';
const OPEN_CATALOG='https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/catalog.json';
const ECORCHE_MODEL='https://cdn.jsdelivr.net/gh/Charleeh/ecorche@320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/ecorche.meshopt.glb';
const ECORCHE_CATALOG='https://cdn.jsdelivr.net/gh/Charleeh/ecorche@320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/ecorche.structures.json';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PRESETS={lean:[.94,1.015,.96],slim:[.97,1,.98],average:[1,1,1],athletic:[1.035,1,1.02],muscular:[1.075,1,1.045],large:[1.11,1,1.07]};
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export function createBodyStudio(canvas,onSelect=()=>{},onStatus=()=>{},onCatalog=()=>{}){
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0c171d');scene.fog=new THREE.Fog('#0c171d',9,20);
  const camera=new THREE.PerspectiveCamera(34,1,.1,80);camera.position.set(0,.8,7.3);camera.lookAt(0,.02,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.7;
  scene.add(new THREE.HemisphereLight(0xe5eee9,0x18232a,1.7));
  const key=new THREE.DirectionalLight(0xffe2cf,2.6);key.position.set(-3.5,5,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x83c8bd,1.25);fill.position.set(4,2,3);scene.add(fill);
  const rim=new THREE.DirectionalLight(0x8ea5c4,1.8);rim.position.set(0,3,-4);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(4.5,64),new THREE.MeshStandardMaterial({color:'#14242a',roughness:.92}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.92;scene.add(floor);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),pointers=new Map();
  let sex='male',preset='athletic',selected='upper_arm_muscles_r',volume=112,definition=65,anatomy=false,compare=false,rotation=0;
  let modelRoot=null,compareRoots=[],catalog=[],catalogByKey=new Map(),skinMeshes=[],muscleMeshes=[],muscleCenters=new Map(),activeMorph=[],activeMorphKey=null;
  let loadToken=0,raf=0,drag=false,moved=false,lastX=0,lastPinch=0,disposed=false;
  const roots=()=>compare?compareRoots:(modelRoot?[modelRoot]:[]);
  const emit=(message,progress=null,error=false)=>onStatus({message,progress,error});
  const materialCache=new Map();
  function makeMaterial(system,original){
    const key=system+':'+(original?.name||'base');if(materialCache.has(key))return materialCache.get(key).clone();
    let m;
    if(system==='skin')m=new THREE.MeshPhysicalMaterial({color:'#c89178',roughness:.48,clearcoat:.12,clearcoatRoughness:.42,side:THREE.DoubleSide});
    else if(system==='skeleton')m=new THREE.MeshStandardMaterial({color:'#e9dfc9',roughness:.72,transparent:true,opacity:.48,depthWrite:false});
    else if(system==='muscles')m=new THREE.MeshStandardMaterial({color:'#a9433e',roughness:.64,metalness:0,emissive:'#210707',emissiveIntensity:.04});
    else m=new THREE.MeshStandardMaterial({color:'#9c786a',roughness:.7,transparent:true,opacity:.2,depthWrite:false});
    materialCache.set(key,m);return m.clone();
  }
  function cloneMaterial(mesh,system){
    const old=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    const mat=makeMaterial(system,old);
    if(system==='muscles'&&old?.vertexColors){mat.vertexColors=true;mat.color.set('#ffffff');}
    mesh.material=mat;mesh.userData.baseMaterial=mat;
  }
  function nearestOwner(mesh,keys){
    let n=mesh;while(n){if(keys.has(n.name))return n.name;n=n.parent;}return null;
  }
  function normalize(root){
    root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const factor=3.68/Math.max(.01,size.y);
    const group=new THREE.Group();group.add(root);group.scale.set(factor,factor,factor);group.position.set(-center.x*factor,-box.min.y*factor-1.84,-center.z*factor);
    group.updateMatrixWorld(true);return group;
  }
  function prepareOpen(root,sexValue,rawCatalog){
    const muscleRows=rawCatalog.filter(x=>x.system==='muscles'&&(!x.sex||x.sex===sexValue));
    const keys=new Set(muscleRows.map(x=>x.key));catalog=muscleRows.map(x=>({key:x.key,label:x.label,side:/\(L\)|_l$/.test(x.label+' '+x.key)?'left':(/\(R\)|_r$/.test(x.label+' '+x.key)?'right':'both'),layer:'muscles',source:'Open Anatomy 3D'}));
    catalogByKey=new Map(catalog.map(x=>[x.key,x]));
    skinMeshes=[];muscleMeshes=[];muscleCenters.clear();
    root.traverse(o=>{
      if(!o.isMesh)return;
      const key=nearestOwner(o,keys);
      if(key){o.userData.partId=key;o.userData.system='muscles';cloneMaterial(o,'muscles');muscleMeshes.push(o);return;}
      let p=o;while(p&&p.name!=='skin'&&p.name!=='skeleton'&&p.name!=='organs'&&p.name!=='vessels'&&p.name!=='nerves')p=p.parent;
      const system=p?.name;
      if(system==='skin'){o.userData.system='skin';cloneMaterial(o,'skin');skinMeshes.push(o);}
      else if(system){o.userData.system=system;cloneMaterial(o,system);o.visible=system==='skeleton';}
    });
    buildCenters(root);onCatalog(catalog);
  }
  function prepareEcorche(root,rawCatalog){
    catalog=rawCatalog.filter(x=>x.layer==='deep muscles'||x.layer==='superficial muscles').map(x=>({key:x.name,label:x.name,side:x.side||'both',layer:x.layer,group:x.group||x.name,source:x.source||'Écorché'}));
    catalogByKey=new Map(catalog.map(x=>[x.key,x]));skinMeshes=[];muscleMeshes=[];muscleCenters.clear();
    root.traverse(o=>{
      if(!o.isMesh)return;
      const data=o.userData||{},layer=data.layer;
      if(layer==='deep muscles'||layer==='superficial muscles'){
        const key=data.name||o.name;o.userData.partId=key;o.userData.system='muscles';cloneMaterial(o,'muscles');muscleMeshes.push(o);
      }else if(layer==='skeleton'){o.userData.system='skeleton';cloneMaterial(o,'skeleton');o.visible=false;}
    });
    buildCenters(root);onCatalog(catalog);
  }
  function buildCenters(root){
    root.updateMatrixWorld(true);
    for(const key of catalogByKey.keys()){
      const box=new THREE.Box3();let found=false;
      for(const m of muscleMeshes)if(m.userData.partId===key){box.expandByObject(m);found=true;}
      if(found){const c=box.getCenter(new THREE.Vector3());root.worldToLocal(c);muscleCenters.set(key,{center:c,size:box.getSize(new THREE.Vector3()).divideScalar(Math.max(.0001,root.scale.x))});}
    }
  }
  function clearMorph(){
    for(const item of activeMorph){item.mesh.geometry.dispose();item.mesh.geometry=item.original;}
    activeMorph=[];activeMorphKey=null;
  }
  function morphMuscle(){
    if(!modelRoot||!selected){clearMorph();return;}
    const amount=(volume-100)/100;
    const targetRoot=compare?(compareRoots[1]||modelRoot):modelRoot;
    const targets=[];targetRoot.traverse(o=>{if(o.isMesh&&(anatomy?(o.userData.system==='muscles'&&o.userData.partId===selected):o.userData.system==='skin'))targets.push(o);});
    const morphKey=(anatomy?'muscle:':'skin:')+selected+(compare?':target':'');
    if(volume===100||!targets.length){clearMorph();return;}
    if(activeMorphKey!==morphKey){clearMorph();activeMorphKey=morphKey;}
    for(const mesh of targets){
      let item=activeMorph.find(x=>x.mesh===mesh);
      if(!item){const original=mesh.geometry,geometry=original.clone();mesh.geometry=geometry;item={mesh,original,geometry,base:geometry.attributes.position.array.slice()};activeMorph.push(item);}
      const geometry=item.geometry,pos=geometry.attributes.position,base=item.base;pos.array.set(base);
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      const box=geometry.boundingBox,size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      if(!anatomy&&muscleCenters.has(selected)){
        const rawRoot=targetRoot.children[0],worldCenter=rawRoot.localToWorld(muscleCenters.get(selected).center.clone());
        const localCenter=mesh.worldToLocal(worldCenter.clone());
        const muscleSize=muscleCenters.get(selected).size;
        const radius=Math.max(.055,muscleSize.length()*.48);
        const normal=geometry.attributes.normal;
        for(let i=0;i<pos.count;i++){
          const p=new THREE.Vector3(base[i*3],base[i*3+1],base[i*3+2]);
          const d=p.distanceTo(localCenter),weight=Math.exp(-(d*d)/(radius*radius*1.15));
          if(weight>.015&&normal){const push=amount*.045*weight;p.addScaledVector(new THREE.Vector3(normal.getX(i),normal.getY(i),normal.getZ(i)),push);pos.setXYZ(i,p.x,p.y,p.z);}
        }
      }else{
        const axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
        const maxAxis=Math.max(size[axis],.001),radial=axis==='x'?['y','z']:axis==='y'?['x','z']:['x','y'];
        for(let i=0;i<pos.count;i++){
          const x=base[i*3],y=base[i*3+1],z=base[i*3+2],p={x,y,z};
          const along=Math.abs((p[axis]-center[axis])/maxAxis),taper=clamp(1-Math.pow(along*1.7,3),0,1);
          const f=1+amount*.34*taper;
          p[radial[0]]=center[radial[0]]+(p[radial[0]]-center[radial[0]])*f;
          p[radial[1]]=center[radial[1]]+(p[radial[1]]-center[radial[1]])*f;
          pos.setXYZ(i,p.x,p.y,p.z);
        }
      }
      pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
    }
  }
  function styleSelection(){
    const allMuscles=[...muscleMeshes],allSkin=[...skinMeshes];
    for(const root of compareRoots)root.traverse(o=>{if(!o.isMesh)return;if(o.userData.system==='muscles')allMuscles.push(o);if(o.userData.system==='skin')allSkin.push(o);});
    for(const skin of allSkin){if(skin.material)skin.material.roughness=clamp(.68-definition*.0025,.38,.68);}
    for(const m of allMuscles){const mat=m.material;if(!mat?.emissive)continue;const active=m.userData.partId===selected;mat.emissive.set(active?'#5bd6b1':'#210707');mat.emissiveIntensity=active?.48:.035;mat.roughness=clamp(.78-definition*.003,.42,.78);}
  }
  function applyPreset(){
    if(!modelRoot)return;const s=PRESETS[preset]||PRESETS.average;modelRoot.scale.set(s[0],s[1],s[2]);
    if(compareRoots.length===2){const ref=PRESETS.average,target=s;compareRoots[0].scale.set(ref[0]*.52,ref[1]*.52,ref[2]*.52);compareRoots[1].scale.set(target[0]*.52,target[1]*.52,target[2]*.52);}
  }
  function setLayers(){
    if(sex==='male'&&anatomy){for(const m of skinMeshes)m.visible=false;for(const m of muscleMeshes)m.visible=true;}
    else{
      for(const m of skinMeshes)m.visible=!anatomy;
      for(const m of muscleMeshes)m.visible=anatomy;
    }
    for(const m of scene.children){if(m.userData.system==='skeleton')m.visible=anatomy;}
    if(modelRoot)modelRoot.traverse(o=>{if(o.isMesh&&o.userData.system==='skeleton')o.visible=anatomy;});
  }
  function rebuildCompare(){
    compareRoots.forEach(r=>scene.remove(r));compareRoots=[];if(!modelRoot)return;
    modelRoot.visible=!compare;
    if(compare){
      const a=modelRoot.clone(true),b=modelRoot.clone(true);
      a.visible=true;b.visible=true;a.position.x=-.92;b.position.x=.92;
      a.traverse(o=>{if(o.isMesh&&o.material)o.material=o.material.clone();});
      b.traverse(o=>{if(o.isMesh&&o.material)o.material=o.material.clone();});
      scene.add(a,b);compareRoots=[a,b];applyPreset();
    }
  }
  async function loadModel(){
    const token=++loadToken;clearMorph();if(modelRoot){scene.remove(modelRoot);modelRoot=null;}compareRoots.forEach(r=>scene.remove(r));compareRoots=[];
    const detailed=sex==='male'&&anatomy;
    emit(detailed?'Loading detailed muscle anatomy…':'Loading anatomical body model…',0);
    try{
      const modelUrl=detailed?ECORCHE_MODEL:OPEN_BASE+(sex==='female'?'anatomy-female.glb':'anatomy-male.glb');
      const catalogUrl=detailed?ECORCHE_CATALOG:OPEN_CATALOG;
      const [gltf,catResponse]=await Promise.all([loader.loadAsync(modelUrl,(e)=>{if(token===loadToken)emit('Loading 3D anatomy…',e.total?e.loaded/e.total*100:null);}),fetch(catalogUrl,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('Muscle catalogue could not be loaded');return r.json();})]);
      if(token!==loadToken||disposed)return;
      const rawRoot=gltf.scene;const group=normalize(rawRoot);
      if(detailed)prepareEcorche(rawRoot,catResponse);else prepareOpen(rawRoot,sex,catResponse);
      modelRoot=group;scene.add(modelRoot);modelRoot.rotation.y=rotation;applyPreset();setLayers();rebuildCompare();styleSelection();morphMuscle();
      emit(detailed?'Detailed anatomy ready · 362 selectable muscle structures':'Anatomical model ready · 41 selectable muscle groups',100);
    }catch(error){if(token!==loadToken)return;console.error(error);emit('3D anatomy failed to load. Check your connection and reload.',null,true);}
  }
  function resize(){const w=canvas.clientWidth||360,h=canvas.clientHeight||360;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function setCamera(next){rotation=next==='side'?Math.PI/2:next==='back'?Math.PI:0;roots().forEach(g=>g.rotation.y=rotation);if(modelRoot)modelRoot.rotation.y=rotation;}
  function setSex(next){if(sex===next)return;sex=next;selected=next==='male'?'upper_arm_muscles_r':'upper_arm_muscles_r';loadModel();}
  function setPreset(next){preset=next;applyPreset();}
  function setSelected(next){selected=next;styleSelection();morphMuscle();}
  function setVolume(next){volume=clamp(Number(next),65,150);morphMuscle();}
  function setDefinition(next){definition=clamp(Number(next),0,100);styleSelection();}
  function setAnatomy(next){if(anatomy===!!next)return;anatomy=!!next;loadModel();}
  function setCompare(next){compare=!!next;clearMorph();rebuildCompare();styleSelection();morphMuscle();}
  function down(e){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);if(pointers.size===1){drag=true;moved=false;lastX=e.clientX;}else{drag=false;moved=true;lastPinch=distance();}}
  const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  function move(e){if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const d=distance();if(lastPinch)camera.position.z=clamp(camera.position.z+(lastPinch-d)*.014,5.2,10.8);lastPinch=d;camera.lookAt(0,.02,0);return;}if(drag){const dx=e.clientX-lastX;if(Math.abs(dx)>3)moved=true;rotation+=dx*.009;roots().forEach(g=>g.rotation.y=rotation);lastX=e.clientX;}}
  function nearestMuscle(point,root=modelRoot){let best=null,bestD=Infinity;const source=root?.children[0]||root;for(const [key,data] of muscleCenters){const world=source.localToWorld(data.center.clone()),d=world.distanceTo(point);if(d<bestD){bestD=d;best=key;}}return best;}
  function up(e){
    const tap=drag&&!moved&&pointers.size===1;pointers.delete(e.pointerId);drag=false;lastPinch=0;if(!tap||!modelRoot)return;
    const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObjects(roots(),true);for(const hit of hits){const id=hit.object.userData.partId;if(id&&catalogByKey.has(id)){onSelect(id);return;}if(hit.object.userData.system==='skin'){const hitRoot=roots().find(r=>r.getObjectById(hit.object.id));const id=nearestMuscle(hit.point,hitRoot||modelRoot);if(id){onSelect(id);return;}}}
  }
  function wheel(e){e.preventDefault();camera.position.z=clamp(camera.position.z+e.deltaY*.004,5.2,10.8);camera.lookAt(0,.02,0);}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});
  const observer=new ResizeObserver(resize);observer.observe(canvas.parentElement);resize();
  function animate(){raf=requestAnimationFrame(animate);renderer.render(scene,camera);}animate();loadModel();
  return {setSex,setPreset,setSelected,setVolume,setDefinition,setAnatomy,setCompare,setCamera,reset(){rotation=0;setCamera('front');camera.position.set(0,.8,7.3);camera.lookAt(0,.02,0);},destroy(){disposed=true;loadToken++;cancelAnimationFrame(raf);observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);clearMorph();if(modelRoot)scene.remove(modelRoot);compareRoots.forEach(r=>scene.remove(r));renderer.dispose();pmrem.dispose();}};
}
