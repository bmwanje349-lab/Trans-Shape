import {createBodyStudio} from './body3d.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const KEY='trans-shape-v1';
const defaults={sex:'male',preset:'athletic',selected:'upper_arm_muscles_r',volume:112,definition:65,anatomy:false,experience:'intermediate',equipment:'gym',equation:'average',checkins:[],workoutDone:[]};
let state=load();
function load(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return {...defaults};}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){toast('Device storage is full. Export your data and clear old records.');}}
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2500);}
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
const parts=[['shoulders','Shoulders'],['chest','Chest / pecs'],['right_arm','Right arm'],['left_arm','Left arm'],['triceps','Triceps'],['forearms','Forearms'],['abs','Abdominals'],['obliques','Obliques'],['back','Back'],['glutes','Glutes'],['right_leg','Right leg'],['left_leg','Left leg'],['quads','Quadriceps'],['hamstrings','Hamstrings'],['calves','Calves']];
const labels=Object.fromEntries(parts);
let muscleCatalog=[];
let focus='right_arm';
const MUSCLE_TO_FOCUS={
  abdominal_muscles:'abs',back_muscles_l:'back',back_muscles_r:'back',calf_l:'calves',calf_r:'calves',
  chest_muscles_l:'chest',chest_muscles_r:'chest',deltoid_l:'shoulders',deltoid_r:'shoulders',
  diaphragm:'abs',foot_muscles_l:'calves',foot_muscles_r:'calves',forearm_muscles_l:'forearms',forearm_muscles_r:'forearms',
  gluteal_l:'glutes',gluteal_r:'glutes',hamstrings_l:'hamstrings',hamstrings_r:'hamstrings',hand_muscles_l:'forearms',hand_muscles_r:'forearms',
  iliopsoas_l:'glutes',iliopsoas_r:'glutes',adductors_l:'quads',adductors_r:'quads',intercostals_l:'abs',intercostals_r:'abs',
  neck_muscles_l:'shoulders',neck_muscles_r:'shoulders',pelvic_floor:'abs',quadriceps_l:'quads',quadriceps_r:'quads',
  rotator_cuff_l:'shoulders',rotator_cuff_r:'shoulders',shin_muscles_l:'calves',shin_muscles_r:'calves',
  shoulder_muscles_l:'shoulders',shoulder_muscles_r:'shoulders',trapezius_l:'back',trapezius_r:'back',
  upper_arm_muscles_l:'left_arm',upper_arm_muscles_r:'right_arm'
};
const FOCUS_TO_MUSCLE={shoulders:'deltoid_r',chest:'chest_muscles_r',right_arm:'upper_arm_muscles_r',left_arm:'upper_arm_muscles_l',triceps:'upper_arm_muscles_r',forearms:'forearm_muscles_r',abs:'abdominal_muscles',obliques:'abdominal_muscles',back:'back_muscles_r',glutes:'gluteal_r',right_leg:'quadriceps_r',left_leg:'quadriceps_l',quads:'quadriceps_r',hamstrings:'hamstrings_r',calves:'calf_r'};
const DETAILED_FOCUS_MATCH={
  shoulders:/right deltoid|right.*shoulder girdle/i,chest:/right.*pectoralis major/i,
  right_arm:/long head of right biceps brachii|short head of right biceps brachii/i,
  left_arm:/long head of left biceps brachii|short head of left biceps brachii/i,
  triceps:/lateral head of right triceps brachii|long head of right triceps brachii/i,
  forearms:/right brachioradialis|right flexor carpi radialis/i,abs:/right rectus abdominis/i,
  obliques:/right external oblique/i,back:/right latissimus dorsi|right trapezius/i,
  glutes:/right gluteus maximus/i,right_leg:/right vastus lateralis|right rectus femoris/i,
  left_leg:/left vastus lateralis|left rectus femoris/i,quads:/right vastus lateralis|right rectus femoris/i,
  hamstrings:/right biceps femoris|right semitendinosus/i,calves:/medial head of right gastrocnemius|right soleus/i
};
function muscleKeyForFocus(id){
  const preferred=FOCUS_TO_MUSCLE[id];
  if(preferred&&muscleCatalog.some(x=>x.key===preferred))return preferred;
  const pattern=DETAILED_FOCUS_MATCH[id];
  return (pattern&&muscleCatalog.find(x=>pattern.test(x.label)))?.key||muscleCatalog[0]?.key||preferred;
}
function renderMuscleList(){
  const q=($('#muscleSearch')?.value||'').trim().toLowerCase();
  const rows=muscleCatalog.filter(x=>!q||x.label.toLowerCase().includes(q)||String(x.layer||'').toLowerCase().includes(q));
  $('#partGrid').innerHTML=rows.map(x=>'<button class="part-btn" data-part="'+x.key+'" title="'+x.label.replace(/"/g,'&quot;')+'">'+x.label+'</button>').join('')||'<p class="fine">No muscles match that search.</p>';
  $$('#partGrid [data-part]').forEach(b=>b.classList.toggle('active',b.dataset.part===state.selected));
}
function set3dControlsEnabled(enabled){
  $$('[data-sex],[data-preset],[data-camera],[data-view]').forEach(el=>el.disabled=!enabled);
  ['#volume','#definition','#anatomyBtn','#resetView','#saveDesign','#goCompare','#muscleSearch'].forEach(sel=>{const el=$(sel);if(el)el.disabled=!enabled;});
}
function onModelStatus(info){
  const el=$('#modelStatus');if(!el)return;
  el.textContent=info.message+(info.progress!==null&&info.progress!==undefined?' · '+Math.round(info.progress)+'%':'');
  el.classList.toggle('error',!!info.error);el.hidden=!info.message;
  $('#canvasFallback').hidden=!info.error;set3dControlsEnabled(!info.error);
}
function onMuscleCatalog(items){
  muscleCatalog=items||[];
  if(!muscleCatalog.some(x=>x.key===state.selected)){
    const preferred=muscleCatalog.find(x=>/right.*biceps brachii/i.test(x.label))||muscleCatalog.find(x=>x.key==='upper_arm_muscles_r')||muscleCatalog[0];
    if(preferred)state.selected=preferred.key;
  }
  renderMuscleList();sync();studio.setSelected(state.selected);save();
}
$('#muscleSearch').addEventListener('input',renderMuscleList);
$('#partGrid').addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b)selectPart(b.dataset.part);});
let studio={setSex(){},setPreset(){},setSelected(){},setVolume(){},setDefinition(){},setAnatomy(){},setCompare(){},setCamera(){},reset(){}};
try{const probe=document.createElement('canvas').getContext('webgl2');if(!probe)throw new Error('WebGL 2 is unavailable');probe.getExtension('WEBGL_lose_context')?.loseContext();studio=createBodyStudio($('#bodyCanvas'),selectPart,onModelStatus,onMuscleCatalog);}catch(e){console.warn('3D viewer unavailable:',e.message);const status=$('#modelStatus');status.textContent='3D rendering is unavailable in this browser. Enable WebGL 2 or open Trans Shape in Chrome.';status.classList.add('error');status.hidden=false;$('#canvasFallback').hidden=false;set3dControlsEnabled(false);}
function sync(){
  const selectedInfo=muscleCatalog.find(x=>x.key===state.selected);$('#selectedPart').textContent=selectedInfo?.label||labels[state.selected]||'Full body';$('#selectedSide').textContent=(selectedInfo?.side||'both').toUpperCase();
  $('#volume').value=state.volume;$('#volumeOut').textContent=state.volume+'%';$('#definition').value=state.definition;$('#definitionOut').textContent=state.definition+'%';
  $$('.part-btn').forEach(b=>b.classList.toggle('active',b.dataset.part===state.selected));$$('[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset===state.preset));$$('[data-sex]').forEach(b=>b.classList.toggle('active',b.dataset.sex===state.sex));
  $('#modelTitle').textContent=state.preset[0].toUpperCase()+state.preset.slice(1)+' physique';$('#anatomyState').textContent=state.anatomy?'ON':'OFF';
}
function selectPart(id){let info=muscleCatalog.find(x=>x.key===id);if(!info&&labels[id]){focus=id;id=muscleKeyForFocus(id);info=muscleCatalog.find(x=>x.key===id);}if(!info)return;state.selected=id;focus=MUSCLE_TO_FOCUS[id]||(/chest|pec/i.test(info.label)?'chest':/quad|thigh|hamstring/i.test(info.label)?'quads':/calf|shin|soleus|gastrocnemius/i.test(info.label)?'calves':/back|lat|trap/i.test(info.label)?'back':/glute|hip/i.test(info.label)?'glutes':/abdom|oblique|intercostal/i.test(info.label)?'abs':/forearm|hand|brachioradialis/i.test(info.label)?'forearms':/deltoid|shoulder|rotator/i.test(info.label)?'shoulders':/triceps/i.test(info.label)?'triceps':/biceps/i.test(info.label)?(info.side==='left'?'left_arm':'right_arm'):'right_arm');studio.setSelected(state.selected);sync();renderMuscleList();renderWorkout();save();}

$$('[data-preset]').forEach(b=>b.addEventListener('click',()=>{state.preset=b.dataset.preset;studio.setPreset(state.preset);sync();save();}));
$$('[data-sex]').forEach(b=>b.addEventListener('click',()=>{state.sex=b.dataset.sex;state.selected='upper_arm_muscles_r';studio.setSex(state.sex);sync();save();}));
$('#volume').addEventListener('input',e=>{state.volume=+e.target.value;$('#volumeOut').textContent=state.volume+'%';studio.setVolume(state.volume);});$('#volume').addEventListener('change',save);
$('#definition').addEventListener('input',e=>{state.definition=+e.target.value;$('#definitionOut').textContent=state.definition+'%';studio.setDefinition(state.definition);});$('#definition').addEventListener('change',save);
$('#anatomyBtn').addEventListener('click',()=>{state.anatomy=!state.anatomy;studio.setAnatomy(state.anatomy);sync();save();});
$('#resetView').addEventListener('click',()=>{studio.reset();$$('[data-camera]').forEach(b=>b.classList.toggle('active',b.dataset.camera==='front'));});
$$('[data-camera]').forEach(b=>b.addEventListener('click',()=>{studio.setCamera(b.dataset.camera);$$('[data-camera]').forEach(x=>x.classList.toggle('active',x===b));}));
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.view,compare=v==='compare';studio.setCompare(compare);$$('[data-view]').forEach(x=>x.classList.toggle('active',x===b));$('#compareLeft').hidden=!compare;$('#compareRight').hidden=!compare;$('#modelTitle').textContent=v==='reference'?'Reference physique':v==='compare'?'Reference vs target':state.preset[0].toUpperCase()+state.preset.slice(1)+' physique';if(v==='reference'&&!compare)studio.setPreset('average');else if(!compare)studio.setPreset(state.preset);}));
$('#goCompare').addEventListener('click',()=>{$('[data-view="compare"]').click();$('.viewer').scrollIntoView({behavior:'smooth'});});
$('#saveDesign').addEventListener('click',()=>{state.savedDesign={sex:state.sex,preset:state.preset,selected:state.selected,volume:state.volume,definition:state.definition,savedAt:new Date().toISOString()};save();toast('Physique design saved on this device.');});
const exercises={
  shoulders:[['Dumbbell shoulder press','Brace your trunk and use a pain-free range.','3 × 8–10','dumbbells'],['Lateral raise','Use light weights and avoid swinging.','3 × 12–15','dumbbells'],['Face pull','Pull toward the face without shrugging.','2 × 12–15','gym']],
  chest:[['Dumbbell bench press','Lower with control and keep shoulders stable.','3 × 8–12','dumbbells'],['Push-up','Keep a straight body line; elevate hands if needed.','3 × 8–15','home'],['Cable fly','Use light resistance and controlled motion.','2 × 12–15','gym']],
  right_arm:[['Dumbbell biceps curl','Keep elbows close and lower slowly.','3 × 8–12','dumbbells'],['Hammer curl','Keep wrists neutral; do not swing.','3 × 10–12','dumbbells'],['Incline curl','Use a comfortable stretch.','2 × 10–12','dumbbells']],
  left_arm:[['Single-arm curl','Train each side with the same load and reps.','3 × 8–12','dumbbells'],['Concentration curl','Keep the upper arm still.','2 × 10–12','dumbbells'],['Hammer curl','Keep wrists neutral and control the lowering.','2 × 10–12','dumbbells']],
  triceps:[['Cable press-down','Keep upper arms still as you extend.','3 × 10–12','gym'],['Overhead extension','Brace your trunk and use a comfortable range.','3 × 10–12','dumbbells'],['Close-grip push-up','Keep a rigid body line.','2 × 6–12','home']],
  forearms:[['Wrist curl','Use a light load and slow reps.','2 × 12–15','dumbbells'],['Reverse curl','Keep wrists neutral.','2 × 10–12','dumbbells'],['Farmer carry','Walk tall with a manageable load.','3 × 30 sec','dumbbells']],
  abs:[['Dead bug','Keep your lower back steady.','3 × 8 each side','home'],['Front plank','Keep ribs down and breathe normally.','3 × 20–45 sec','home'],['Reverse crunch','Curl the pelvis without swinging.','2 × 10–15','home']],
  obliques:[['Side plank','Keep hips lifted and breathe steadily.','3 × 20–40 sec','home'],['Pallof press','Resist rotation with hips square.','3 × 10 each side','gym'],['Bird dog','Move slowly without rotating the pelvis.','2 × 8 each side','home']],
  back:[['Lat pulldown','Pull elbows down without leaning far back.','3 × 8–12','gym'],['One-arm row','Keep spine neutral and row toward the hip.','3 × 10–12','dumbbells'],['Band row','Pause briefly without shrugging.','3 × 12–15','home']],
  glutes:[['Hip thrust','Finish with glutes, not a low-back arch.','3 × 8–12','gym'],['Glute bridge','Pause at the top.','3 × 12–15','home'],['Split squat','Use support for balance.','2 × 8 each side','dumbbells']],
  right_leg:[['Goblet squat','Keep feet planted and use a comfortable depth.','3 × 8–12','dumbbells'],['Split squat','Keep the knee tracking over the toes.','3 × 8 each side','home'],['Leg press','Use a supported range of motion.','3 × 10–12','gym']],
  left_leg:[['Single-leg squat to box','Use support and a controlled range.','2 × 8 each side','home'],['Step-up','Use a stable step and control the descent.','3 × 8 each side','home'],['Leg press','Keep pelvis and back supported.','3 × 10–12','gym']],
  quads:[['Goblet squat','Keep feet planted and use a comfortable depth.','3 × 8–12','dumbbells'],['Leg extension','Use a controlled range without jerking.','3 × 10–12','gym'],['Split squat','Keep the front foot stable.','2 × 8 each side','home']],
  hamstrings:[['Romanian deadlift','Push hips back and keep weights close.','3 × 8–10','dumbbells'],['Hamstring curl','Use a controlled tempo.','3 × 10–12','gym'],['Single-leg hip hinge','Use light support and keep hips level.','2 × 8 each side','home']],
  calves:[['Standing calf raise','Pause at the top and lower slowly.','3 × 12–15','home'],['Seated calf raise','Avoid bouncing.','3 × 12–15','gym'],['Single-leg calf raise','Use a wall for balance.','2 × 10 each side','home']]
};

const focusNames=Object.fromEntries(parts);
$('#focusGrid').innerHTML=parts.map(([id,name])=>'<button class="focus-btn" data-focus="'+id+'">'+name+'</button>').join('');
function renderWorkout(){
  const level=$('#experience').value,equip=$('#equipment').value;$$('[data-focus]').forEach(b=>b.classList.toggle('active',b.dataset.focus===focus));$('#workoutTitle').textContent=(focusNames[focus]||'Training')+' development';
  let list=(exercises[focus]||exercises.right_arm).filter(x=>equip==='gym'||(equip==='dumbbells'?x[3]!=='gym':x[3]==='home'));if(!list.length)list=(exercises[focus]||exercises.right_arm).slice(0,2);if(level==='beginner')list=list.slice(0,2);
  $('#exerciseList').innerHTML=list.map((x,i)=>{const key=focus+'-'+i,done=state.workoutDone.includes(key),reps=level==='beginner'?x[2].replace('3 ×','2 ×'):x[2];return '<article class="exercise"><span class="exercise-num">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+x[0]+'</h3><p>'+x[1]+'</p></div><div class="exercise-meta">'+reps+'<button class="done-btn" data-done="'+key+'">'+(done?'✓ Done':'Mark done')+'</button></div></article>';}).join('');
  $$('[data-done]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.done;state.workoutDone=state.workoutDone.includes(k)?state.workoutDone.filter(x=>x!==k):[...state.workoutDone,k];save();renderWorkout();}));
}
$$('[data-focus]').forEach(b=>b.addEventListener('click',()=>{focus=b.dataset.focus;selectPart(muscleKeyForFocus(focus)||'upper_arm_muscles_r');renderWorkout();}));
$('#experience').value=state.experience;$('#equipment').value=state.equipment;$('#experience').addEventListener('change',e=>{state.experience=e.target.value;save();renderWorkout();});$('#equipment').addEventListener('change',e=>{state.equipment=e.target.value;save();renderWorkout();});
function calculate(){
  const age=+$('#age').value,w=+$('#weight').value,h=+$('#height').value,a=+$('#activity').value,goal=$('#goal').value,eq=$('#equation').value;
  if(!Number.isFinite(age)||age<18||age>90||w<35||w>250||h<130||h>230){toast('Enter valid adult age, weight and height values.');return;}
  const offset=eq==='male'?5:eq==='female'?-161:-78,bmr=10*w+6.25*h-5*age+offset,cal=Math.round(bmr*a+(goal==='gain'?200:goal==='lose'?-250:0)),protein=Math.round(w*1.6),fat=Math.round(w*.8),carbs=Math.max(0,Math.round((cal-protein*4-fat*9)/4));
  $('#calories').textContent=cal.toLocaleString();$('#protein').textContent=protein+' g';$('#carbs').textContent=carbs+' g';$('#fat').textContent=fat+' g';
  $('#proteinBar').style.setProperty('--pct',Math.min(100,protein*4/cal*100)+'%');$('#carbBar').style.setProperty('--pct',Math.min(100,carbs*4/cal*100)+'%');$('#fatBar').style.setProperty('--pct',Math.min(100,fat*9/cal*100)+'%');
  state.nutrition={age,weight:w,height:h,activity:a,goal,equation:eq,calories:cal,protein,carbs,fat};save();toast('Nutrition estimates updated.');
}
$('#calculate').addEventListener('click',calculate);
$('#equation').value=state.equation;
const today=localDate();$('#checkDate').value=today;
$('#saveCheck').addEventListener('click',()=>{
  const record={date:$('#checkDate').value||today};let count=0;
  const limits={weight:[30,300],arm:[10,80],chest:[40,180],waist:[30,180],thigh:[20,120]};for(const [key,id] of [['weight','checkWeight'],['arm','checkArm'],['chest','checkChest'],['waist','checkWaist'],['thigh','checkThigh']]){const el=$('#'+id);if(el.value!==''){const n=+el.value,[min,max]=limits[key];if(!Number.isFinite(n)||n<min||n>max){toast(key+' measurement must be between '+min+' and '+max+'.');return;}record[key]=n;count++;}}
  if(!count){toast('Enter at least one measurement.');return;}
  state.checkins=state.checkins.filter(x=>x.date!==record.date);state.checkins.push(record);state.checkins.sort((a,b)=>a.date.localeCompare(b.date));save();renderProgress();toast('Check-in saved on this device.');
});
function renderProgress(){
  const records=state.checkins||[],weights=records.filter(r=>Number.isFinite(r.weight)),chart=$('#chart');
  if(weights.length<2)chart.innerHTML='<p>Save at least two weight check-ins to see a trend.</p>';
  else{const vals=weights.map(x=>x.weight),lo=Math.min(...vals)-1,hi=Math.max(...vals)+1,range=Math.max(1,hi-lo),pts=vals.map((v,i)=>[18+i*484/(vals.length-1),160-((v-lo)/range)*126]),path=pts.map((p,i)=>(i?'L':'M')+p[0]+','+p[1]).join(' ');chart.innerHTML='<svg viewBox="0 0 520 180" preserveAspectRatio="none"><path d="'+path+'" fill="none" stroke="#9bdac0" stroke-width="3" stroke-linecap="round"/>'+pts.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#d0ee83"/>').join('')+'</svg>';}
  $('#history').innerHTML=records.slice().reverse().slice(0,10).map(r=>'<div class="history-row"><span>'+new Date(r.date+'T12:00:00').toLocaleDateString()+'</span><span>'+['weight','arm','chest','waist','thigh'].filter(k=>r[k]!==undefined).map(k=>k+': '+r[k]).join(' · ')+'</span></div>').join('');
}
$('#exportData').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({app:'Trans Shape',version:1,exportedAt:new Date().toISOString(),data:state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='trans-shape-backup.json';a.click();URL.revokeObjectURL(url);toast('Your backup was exported.');});
$('#clearData').addEventListener('click',()=>{if(!confirm('Delete all Trans Shape data saved in this browser? This cannot be undone. Export a backup first if you need one.'))return;localStorage.removeItem(KEY);state={...defaults,checkins:[],workoutDone:[]};focus='right_arm';save();studio.setCompare(false);studio.setSex(state.sex);studio.setPreset(state.preset);studio.setSelected(state.selected);studio.setVolume(state.volume);studio.setDefinition(state.definition);studio.setAnatomy(false);studio.reset();$('#age').value=24;$('#weight').value=70;$('#height').value=175;$('#activity').value='1.375';$('#equation').value='average';$('#goal').value='maintain';$('#checkDate').value=localDate();['checkWeight','checkArm','checkChest','checkWaist','checkThigh'].forEach(id=>$('#'+id).value='');$('#calories').textContent='—';$('#protein').textContent='—';$('#carbs').textContent='—';$('#fat').textContent='—';sync();renderProgress();renderWorkout();toast('Local app data cleared.');});
let stream=null;function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}$('#capture').disabled=true;}
$('#startCamera').addEventListener('click',async()=>{try{stopCamera();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});$('#camera').srcObject=stream;$('#camera').hidden=false;$('#preview').hidden=true;$('#cameraPlaceholder').hidden=true;$('#capture').disabled=false;}catch(e){toast('Camera unavailable. Choose a photo instead.');}});
$('#capture').addEventListener('click',()=>{const v=$('#camera');if(!stream||!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);$('#preview').src=c.toDataURL('image/jpeg',.8);$('#preview').hidden=false;v.hidden=true;$('#cameraPlaceholder').hidden=true;stopCamera();});
$('#photoFile').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('#preview').src=r.result;$('#preview').hidden=false;$('#camera').hidden=true;$('#cameraPlaceholder').hidden=true;stopCamera();};r.readAsDataURL(f);});
window.addEventListener('pagehide',stopCamera);
function go(name){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===name));window.scrollTo({top:0,behavior:'smooth'});if(name==='progress')renderProgress();if(name==='coach')renderWorkout();}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#installBtn').hidden=false;});$('#installBtn').addEventListener('click',async()=>{if(!installPrompt){toast('Use your browser menu and choose Add to Home screen.');return;}installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.warn);
studio.setSex(state.sex);studio.setPreset(state.preset);studio.setSelected(state.selected);studio.setVolume(state.volume);studio.setDefinition(state.definition);studio.setAnatomy(state.anatomy);sync();renderWorkout();renderProgress();
if(state.nutrition){const n=state.nutrition;$('#age').value=n.age;$('#weight').value=n.weight;$('#height').value=n.height;$('#activity').value=n.activity;$('#goal').value=n.goal;$('#equation').value=n.equation||'average';calculate();}
