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
  const picker = $("#pickerScreen"), plan = $("#planScreen");
  const pickerAction = $("#pickerAction"), planAction = $("#planAction");
  const continueButton = $("#continueButton");
  let selectedId = null, toastTimer = null;
  const storageKey = "transshape_goal";
  function getShape(id){return SHAPES.find(shape => shape.id === id);}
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
  function renderPlan(shape){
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
      content.append(title,note);article.append(number,content);return article;
    }));
    $("#foodList").replaceChildren(...shape.foods.map(([emoji,name,why])=>{
      const item=document.createElement("article");item.className="food-item";
      const icon=document.createElement("span");icon.className="food-emoji";icon.textContent=emoji;
      const title=document.createElement("strong");title.textContent=name;
      const note=document.createElement("small");note.textContent=why;
      item.append(icon,title,note);return item;
    }));
  }
  function showPlan(){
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
    picker.hidden=false;picker.classList.add("active");
    planAction.hidden=true;pickerAction.hidden=false;
    window.scrollTo({top:0,behavior:"smooth"});
  }
  cards.forEach(card=>card.addEventListener("click",()=>selectShape(card.dataset.shape)));
  continueButton.addEventListener("click",showPlan);
  $("#backButton").addEventListener("click",showPicker);
  $("#trackingButton").addEventListener("click",()=>showToast("Progress tracking is coming next"));
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey)||"null");
    if(stored && stored.bodyPart==="right_arm" && getShape(stored.shapeId))selectShape(stored.shapeId,false);
  }catch(error){localStorage.removeItem(storageKey);}
})();