(() => {
  "use strict";
  const SHAPES = [
    {id:"slim",name:"Slim",desc:"Leaner, tighter",title:"Slim & Toned Right Arm",planDesc:"Build strength and definition with manageable resistance, consistent training and balanced meals.",exercises:["Tricep Dips — 3 sets × 12 reps · Bodyweight","Dumbbell Curls — 3 sets × 15 reps · Light weight","Cable Pushdowns — 3 sets × 15 reps","Arm Circles — 2 sets × 30 sec · Warmup"],foods:[["🥚","Eggs","Protein to support muscle repair"],["🥬","Leafy greens","Fiber and useful micronutrients"],["🐟","Grilled fish","A source of lean protein"],["💧","Water","Stay hydrated throughout the day"]]},
    {id:"medium",name:"Medium",desc:"Balanced, athletic",title:"Balanced Athletic Right Arm",planDesc:"Work toward balanced strength with steady resistance training, adequate recovery and sustainable nutrition.",exercises:["Dumbbell Curls — 3 sets × 10 reps","Hammer Curls — 3 sets × 10 reps","Tricep Extensions — 3 sets × 10 reps","Push-ups — 3 sets × 15 reps"],foods:[["🍗","Chicken breast","Protein for muscle maintenance and growth"],["🍚","Rice","Carbohydrates to support training energy"],["🥑","Avocado","Unsaturated fats and energy"],["🥛","Milk","Protein, calcium and energy"]]},
    {id:"muscular",name:"Muscular",desc:"Bigger, stronger",title:"Build a Muscular Right Arm",planDesc:"A strength-focused routine built around progressive resistance, good technique, sufficient food and recovery.",exercises:["Barbell Curls — 4 sets × 8 reps · Heavy but controlled","Preacher Curls — 3 sets × 10 reps","Close-Grip Bench Press — 4 sets × 8 reps","Overhead Tricep Extension — 3 sets × 10 reps","Chin-ups — 3 sets × 6–8 reps"],foods:[["🥩","Beef","Protein, iron and creatine"],["🍚","Rice","Carbohydrates for training and recovery"],["🥜","Groundnuts","Energy, protein and healthy fats"],["🥛","Whole milk","Protein and additional energy"],["🍌","Matooke","A familiar carbohydrate source"]]},
    {id:"lean",name:"Lean",desc:"Cut and defined",title:"Lean Defined Right Arm",planDesc:"Develop strength while supporting overall fitness with consistent resistance work, recovery and balanced nutrition.",exercises:["Dumbbell Curls (slow tempo) — 3 sets × 12 reps","Diamond Push-ups — 3 sets × 12 reps","Cable Curls — 3 sets × 15 reps","Cardio (HIIT) — up to 15 min · 3 times per week"],foods:[["🥚","Eggs or egg whites","High-quality protein"],["🐟","Tilapia","A source of lean fish protein"],["🥦","Vegetables","Fiber and micronutrients"],["💧","Water","Hydration supports normal performance"]]}
  ];
  const $ = (selector) => document.querySelector(selector);
  const cards = [...document.querySelectorAll(".shape-card")];
  const picker = $("#pickerScreen"), plan = $("#planScreen"), tracker = $("#trackerScreen");
  const pickerAction = $("#pickerAction"), planAction = $("#planAction"), trackerAction = $("#trackerAction");
  const continueButton = $("#continueButton");
  let selectedId = null, toastTimer = null;
  const storageKey = "transshape_goal";
  const progressStorageKey = "transshape_progress";
  const lastCheckinStorageKey = "transshape_last_checkin_date";
  function getShape(id){return SHAPES.find(shape => shape.id === id);}
  function ensureSelectedGoal(){
    let stored=null;
    try{stored=JSON.parse(localStorage.getItem(storageKey)||"null");}catch(error){stored=null;}
    const shape=stored&&stored.bodyPart==="right_arm"?getShape(stored.shapeId):null;
    if(!shape){
      selectedId=null;
      cards.forEach(card=>{card.classList.remove("selected");card.setAttribute("aria-pressed","false");});
      continueButton.disabled=true;
      showPicker();
      showToast("Please choose a goal first.");
      return false;
    }
    selectedId=shape.id;
    selectShape(shape.id,false);
    return true;
  }
  function updateReturnReminder(){
    const banner=$("#returnReminder");
    if(!banner)return;
    let lastCheckin=0,stored=null;
    try{
      lastCheckin=Number(localStorage.getItem(lastCheckinStorageKey)||0);
      stored=JSON.parse(localStorage.getItem(storageKey)||"null");
      if(!(lastCheckin>0)){
        const progress=JSON.parse(localStorage.getItem(progressStorageKey)||"null");
        if(progress&&Array.isArray(progress.entries)&&progress.entries.length){
          const latest=progress.entries.reduce((newest,entry)=>new Date(entry.date)>new Date(newest.date)?entry:newest);
          const migratedTime=new Date(latest.date).getTime();
          if(Number.isFinite(migratedTime)&&migratedTime>0){
            lastCheckin=migratedTime;
            localStorage.setItem(lastCheckinStorageKey,String(lastCheckin));
          }
        }
      }
    }catch(error){lastCheckin=0;stored=null;}
    const hasGoal=Boolean(stored&&stored.bodyPart==="right_arm"&&getShape(stored.shapeId));
    const olderThanWeek=Number.isFinite(lastCheckin)&&lastCheckin>0&&(Date.now()-lastCheckin)>7*24*60*60*1000;
    banner.hidden=!(hasGoal&&olderThanWeek);
  }
  function showToast(message){
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
  }
  function saveSelection(shape){
    const record = {bodyPart:"right_arm",shapeId:shape.id,shapeName:shape.name,setAt:new Date().toISOString()};
    try{localStorage.setItem(storageKey,JSON.stringify(record));}catch(error){showToast("Could not save on this browser");}
  }
  function selectShape(id, shouldSave=true){
    const shape = getShape(id);
    if(!shape)return;
    selectedId = id;
    cards.forEach(card => {
      const active = card.dataset.shape === id;
      card.classList.toggle("selected",active);
      card.setAttribute("aria-pressed",String(active));
    });
    continueButton.disabled = false;
    if(shouldSave)saveSelection(shape);
  }
  const habitStorageKey = "transshape_daily_habits";
  function localDayKey(){
    const now=new Date();
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  }
  function readHabitState(shapeId){
    try{
      const saved=JSON.parse(localStorage.getItem(habitStorageKey)||"{}");
      const today=localDayKey();
      return saved.day===today && saved.shapeId===shapeId && saved.items && typeof saved.items==="object" ? saved.items : {};
    }catch(error){return {};}
  }
  function saveHabitState(shapeId,items){
    try{
      localStorage.setItem(habitStorageKey,JSON.stringify({day:localDayKey(),shapeId,items}));
    }catch(error){showToast("Could not save checklist on this browser");}
  }
  function makeHabitControl(kind,index,label,shapeId,items,article){
    const wrapper=document.createElement("label");
    wrapper.className="habit-check";
    const input=document.createElement("input");
    input.type="checkbox";
    input.checked=Boolean(items[kind+"-"+index]);
    input.setAttribute("aria-label","Mark "+label+" complete");
    const mark=document.createElement("span");
    mark.className="habit-check-mark";
    wrapper.append(input,mark);
    article.classList.toggle("completed",input.checked);
    input.addEventListener("change",()=>{
      const next=readHabitState(shapeId);
      next[kind+"-"+index]=input.checked;
      saveHabitState(shapeId,next);
      article.classList.toggle("completed",input.checked);
    });
    return wrapper;
  }
  function renderPlan(shape){
    const habitState=readHabitState(shape.id);
    $("#planTitle").textContent = shape.title;
    $("#planDescription").textContent = shape.planDesc;
    $("#planShapeTag").textContent = shape.name.toUpperCase()+" GOAL";
    $("#exerciseList").replaceChildren(...shape.exercises.map((item,index)=>{
      const [name,...details] = item.split(" — ");
      const article = document.createElement("article");
      article.className = "exercise-item";
      const number = document.createElement("span");number.className="exercise-number";number.textContent=String(index+1).padStart(2,"0");
      const content = document.createElement("div");
      const title = document.createElement("strong");title.textContent=name;
      const note = document.createElement("small");note.textContent=details.join(" — ") || "Use controlled form and a comfortable range of motion.";
      content.append(title,note);
      article.append(number,makeHabitControl("exercise",index,name,shape.id,habitState,article),content);
      return article;
    }));
    $("#foodList").replaceChildren(...shape.foods.map(([emoji,name,why],index)=>{
      const item=document.createElement("article");item.className="food-item";
      const icon=document.createElement("span");icon.className="food-emoji";icon.textContent=emoji;
      const title=document.createElement("strong");title.textContent=name;
      const note=document.createElement("small");note.textContent=why;
      item.append(makeHabitControl("food",index,name,shape.id,habitState,item),icon,title,note);
      return item;
    }));
  }
  async function sharePlan(){
    if(!ensureSelectedGoal())return;
    const shape=getShape(selectedId);
    const exerciseList=shape.exercises.map((exercise,index)=>(index+1)+". "+exercise).join("\n");
    const shareText="I'm working on my "+shape.name+" Right Arm goal with Trans Shape. My training plan:\n"+exerciseList;
    if(typeof navigator.share==="function"){
      try{
        await navigator.share({title:"My Trans Shape plan",text:shareText});
        showToast("Plan shared");
        return;
      }catch(error){
        if(error&&error.name==="AbortError")return;
      }
    }
    try{
      if(navigator.clipboard&&typeof navigator.clipboard.writeText==="function"){
        try{await navigator.clipboard.writeText(shareText);}
        catch(clipboardError){
          const field=document.createElement("textarea");
          field.value=shareText;field.setAttribute("readonly","");
          field.style.position="fixed";field.style.opacity="0";
          document.body.append(field);field.select();
          const copied=document.execCommand("copy");field.remove();
          if(!copied)throw clipboardError;
        }
      }else{
        const field=document.createElement("textarea");
        field.value=shareText;field.setAttribute("readonly","");
        field.style.position="fixed";field.style.opacity="0";
        document.body.append(field);field.select();
        const copied=document.execCommand("copy");field.remove();
        if(!copied)throw new Error("Clipboard copy was not available");
      }
      showToast("Plan copied to clipboard!");
    }catch(error){showToast("Unable to share or copy this plan.");}
  }
  function showPlan(){
    if(!ensureSelectedGoal())return;
    const shape=getShape(selectedId);
    if(!shape)return;
    saveSelection(shape);
    renderPlan(shape);
    picker.classList.remove("active");picker.hidden=true;
    plan.hidden=false;plan.classList.add("active");
    pickerAction.hidden=true;planAction.hidden=false;
    window.scrollTo({top:0,behavior:"smooth"});
    showToast("Goal saved: "+shape.name+" Right Arm");
  }
  function showPicker(){
    plan.classList.remove("active");plan.hidden=true;
    tracker.classList.remove("active");tracker.hidden=true;
    picker.hidden=false;picker.classList.add("active");
    planAction.hidden=true;trackerAction.hidden=true;pickerAction.hidden=false;
    updateReturnReminder();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function readProgress(){
    try{
      const data=JSON.parse(localStorage.getItem(progressStorageKey)||"null");
      if(!data || !Array.isArray(data.entries))return null;
      // Older Phase 2 entries did not store the target. Backfill them from
      // the saved target so existing history remains useful after upgrading.
      let migrated=false;
      data.entries.forEach(entry=>{
        if(entry.targetArmCm==null && Number(data.targetArmCm)>0){
          entry.targetArmCm=Number(data.targetArmCm);
          migrated=true;
        }
      });
      // Use the earliest recorded arm size as the starting point for progress.
      if(!(Number(data.startArmCm)>0) && data.entries.length){
        const earliest=[...data.entries].sort((a,b)=>new Date(a.date)-new Date(b.date))[0];
        if(Number(earliest.currentArmCm)>0){
          data.startArmCm=Number(earliest.currentArmCm);
          migrated=true;
        }
      }
      if(migrated)localStorage.setItem(progressStorageKey,JSON.stringify(data));
      return data;
    }catch(error){return null;}
  }
  function formatDate(value){
    const date=new Date(value);
    if(Number.isNaN(date.getTime()))return "Saved check-in";
    const today=new Date();
    if(date.getFullYear()===today.getFullYear()&&date.getMonth()===today.getMonth()&&date.getDate()===today.getDate())return "Today";
    // Keep dates clear without exposing a misleading year from a device clock.
    return date.toLocaleDateString(undefined,{day:"numeric",month:"short"});
  }
  function updateProgressVisual(currentValue,targetValue,startValue){
    const current=Number(currentValue), target=Number(targetValue);
    const validCurrent=Number.isFinite(current)&&current>0?current:0;
    const validTarget=Number.isFinite(target)&&target>0?target:0;
    const start=Number.isFinite(Number(startValue))&&Number(startValue)>0?Number(startValue):validCurrent;
    const span=validTarget-start;
    const percentage=validTarget>0?(Math.abs(span)<0.000001?(validCurrent===validTarget?100:0):Math.min(100,Math.max(0,((validCurrent-start)/span)*100))):0;
    const remaining=validTarget>0?Math.abs(validTarget-validCurrent):0;
    const fill=$("#goalProgressFill"), track=fill?fill.parentElement:null;
    if(fill){
      const width=percentage.toFixed(1)+"%";
      // Drive the real fill element directly and keep it visibly blue.
      fill.style.setProperty("--progress-width",width);
      fill.style.setProperty("display","block","important");
      fill.style.setProperty("position","absolute","important");
      fill.style.setProperty("left","0","important");
      fill.style.setProperty("top","0","important");
      fill.style.setProperty("bottom","0","important");
      fill.style.setProperty("height","100%","important");
      fill.style.setProperty("width",width,"important");
      fill.style.setProperty("background","#00d4ff","important");
      fill.style.setProperty("background-image","linear-gradient(90deg,#00d4ff 0%,#0066ff 100%)","important");
      fill.style.setProperty("opacity","1","important");
      fill.style.setProperty("visibility","visible","important");
      if(track){
        track.setAttribute("aria-valuenow",String(Math.round(percentage)));
        track.setAttribute("aria-valuetext",Math.round(percentage)+" percent");
      }
    }
    $("#goalProgressPercent").textContent=validTarget>0?Math.round(percentage)+"%":"—";
    $("#goalProgressMessage").textContent=validTarget>0?(remaining>0?remaining.toFixed(1)+" cm away from your goal":"Target reached — great work!"):"Enter a current and target measurement to preview your progress.";
    $("#summaryCurrent").textContent=validCurrent>0?validCurrent.toFixed(1)+" cm":"—";
    $("#summaryTarget").textContent=validTarget>0?validTarget.toFixed(1)+" cm":"—";
  }
  function renderProgress(){
    const data=readProgress();
    $("#summaryWeight").textContent=data?Number(data.weightKg).toFixed(1)+" kg":"—";
    const current=data&&Number(data.currentArmCm)>0?Number(data.currentArmCm):0;
    const target=data&&Number(data.targetArmCm)>0?Number(data.targetArmCm):0;
    updateProgressVisual(current,target,data&&Number(data.startArmCm)>0?Number(data.startArmCm):current);
    const history=$("#progressHistory");
    const entries=data?[...data.entries].sort((a,b)=>new Date(b.date)-new Date(a.date)):[];
    $("#historyCount").textContent=entries.length+" "+(entries.length===1?"ENTRY":"ENTRIES");
    if(!entries.length){
      history.innerHTML='<p class="history-empty">No check-ins yet. Save your first measurement above.</p>';
      return;
    }
    history.replaceChildren(...entries.slice(0,12).map(entry=>{
      const article=document.createElement("article");article.className="history-entry";
      const left=document.createElement("div");
      const date=document.createElement("strong");date.textContent=formatDate(entry.date);
      const note=document.createElement("small");note.textContent="Right arm measurement";
      left.append(date,note);
      const values=document.createElement("div");values.className="history-values";
      values.innerHTML='<div>Current: <b></b> cm</div><div>Target: <b></b> cm</div><div>Weight: <b></b> kg</div>';
      const valueCells=values.querySelectorAll("b");
      valueCells[0].textContent=Number(entry.currentArmCm).toFixed(1);
      valueCells[1].textContent=Number.isFinite(Number(entry.targetArmCm))&&entry.targetArmCm!==null?Number(entry.targetArmCm).toFixed(1):"Not recorded";
      valueCells[2].textContent=Number(entry.weightKg).toFixed(1);
      article.append(left,values);return article;
    }));
  }
  function showTracker(){
    if(!ensureSelectedGoal())return;
    const data=readProgress();
    $("#currentArmInput").value=data?data.currentArmCm:"";
    $("#targetArmInput").value=data?data.targetArmCm:"";
    $("#weightInput").value=data?data.weightKg:"";
    $("#formError").hidden=true;
    plan.classList.remove("active");plan.hidden=true;
    picker.classList.remove("active");picker.hidden=true;
    tracker.hidden=false;tracker.classList.add("active");
    pickerAction.hidden=true;planAction.hidden=true;trackerAction.hidden=false;
    renderProgress();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function saveProgress(event){
    event.preventDefault();
    if(!ensureSelectedGoal())return;
    const current=Number($("#currentArmInput").value);
    const target=Number($("#targetArmInput").value);
    const weight=Number($("#weightInput").value);
    const error=$("#formError");
    if(!Number.isFinite(current)||current<5||current>100||
       !Number.isFinite(target)||target<5||target>100||
       !Number.isFinite(weight)||weight<20||weight>400){
      error.textContent="Enter valid measurements: arm sizes from 5–100 cm and body weight from 20–400 kg.";
      error.hidden=false;return;
    }
    const previous=readProgress();
    const now=new Date().toISOString();
    const startingArm=previous&&Number(previous.startArmCm)>0?Number(previous.startArmCm):(previous&&previous.entries&&previous.entries.length?Number(previous.entries[0].currentArmCm):current);
    const entry={date:now,currentArmCm:Number(current.toFixed(1)),targetArmCm:Number(target.toFixed(1)),weightKg:Number(weight.toFixed(1))};
    const data={
      bodyPart:"right_arm",
      startArmCm:startingArm,
      currentArmCm:entry.currentArmCm,
      targetArmCm:Number(target.toFixed(1)),
      weightKg:entry.weightKg,
      updatedAt:now,
      entries:previous&&Array.isArray(previous.entries)?[...previous.entries,entry]:[entry]
    };
    try{
      localStorage.setItem(progressStorageKey,JSON.stringify(data));
      localStorage.setItem(lastCheckinStorageKey,String(Date.now()));
      error.hidden=true;
      renderProgress();
      showToast("Progress entry saved");
    }catch(storageError){
      error.textContent="Your browser could not save this entry. Check available device storage and try again.";
      error.hidden=false;
    }
  }
  cards.forEach(card=>card.addEventListener("click",()=>selectShape(card.dataset.shape)));
  continueButton.addEventListener("click",showPlan);
  $("#resetChecklistButton").addEventListener("click",()=>{
    if(!ensureSelectedGoal())return;
    saveHabitState(selectedId,{});
    renderPlan(getShape(selectedId));
    showToast("Daily checklist reset");
  });
  $("#backButton").addEventListener("click",showPicker);
  $("#trackingButton").addEventListener("click",showTracker);
  $("#returnReminderButton").addEventListener("click",showTracker);
  $("#sharePlanButton").addEventListener("click",sharePlan);
  $("#trackerBackButton").addEventListener("click",()=>{
    if(!ensureSelectedGoal())return;
    tracker.classList.remove("active");tracker.hidden=true;plan.hidden=false;plan.classList.add("active");
    trackerAction.hidden=true;planAction.hidden=false;window.scrollTo({top:0,behavior:"smooth"});
  });
  $("#progressForm").addEventListener("submit",saveProgress);
  // Live preview: update the percentage and blue fill immediately as either
  // measurement changes, without requiring a save or page refresh.
  ["#currentArmInput","#targetArmInput"].forEach(selector=>{
    $(selector).addEventListener("input",()=>{
      const saved=readProgress();
      const current=$("#currentArmInput").value;
      updateProgressVisual(current,$("#targetArmInput").value,saved&&Number(saved.startArmCm)>0?Number(saved.startArmCm):current);
    });
  });
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey)||"null");
    if(stored && stored.bodyPart==="right_arm" && getShape(stored.shapeId))selectShape(stored.shapeId,false);
  }catch(error){localStorage.removeItem(storageKey);}
  updateReturnReminder();

  // Installable/offline app support (GitHub Pages is served over HTTPS).
  if ("serviceWorker" in navigator && window.location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", {scope:"./"}).catch(error => {
        console.warn("Trans Shape offline support could not be registered:", error);
      });
    }, {once:true});
  }
})();