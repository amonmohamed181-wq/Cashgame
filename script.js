const ADMIN_PHONE = "01554088478";
const MIN_BET = 15;
const MAX_BET = 2000;
const RECHARGE_TARGET_PHONE = "01044101582";
const LEVEL_REWARDS = [1,5,10,25,35,50,70,100,200];
const SAFE_PER_LEVEL = [3,2,2,2,2,2,2,2,1];
const TOTAL_APPLES = 5;

const db = JSON.parse(localStorage.getItem("cashk_db") || `{"players":[],"rechargeRequests":[],"withdrawRequests":[]}`);

function saveDB(){ localStorage.setItem("cashk_db", JSON.stringify(db)); }
function getOrCreatePlayer(phone){
  let p = db.players.find(x=>x.phone===phone);
  if(!p){ p={phone,points:0,totalEarned:0}; db.players.push(p); saveDB(); }
  return p;
}
function setCurrentUser(phone){ localStorage.setItem("cashk_current",phone); }
function getCurrentUserPhone(){ return localStorage.getItem("cashk_current"); }
function clearCurrentUser(){ localStorage.removeItem("cashk_current"); }

// تسجيل الدخول
document.getElementById("loginBtn")?.addEventListener("click", ()=>{
  const phone = (document.getElementById("phone").value||"").trim();
  if(!phone) return alert("اكتب رقمك.");
  setCurrentUser(phone);
  if(phone === ADMIN_PHONE){ window.location.href = "admin.html"; }
  else { getOrCreatePlayer(phone); window.location.href = "game.html"; }
});

// تسجيل الخروج
document.getElementById("logoutBtn")?.addEventListener("click", ()=>{
  clearCurrentUser(); window.location.href = "index.html";
});

// تحديث اسم ورصيد اللاعب
function refreshPlayerHeader(){
  const phone = getCurrentUserPhone();
  const nameSpan = document.getElementById("playerPhone");
  const pts = document.getElementById("playerPoints");
  if(!phone || !nameSpan || !pts) return;
  const player = getOrCreatePlayer(phone);
  nameSpan.textContent = phone;
  pts.textContent = player.points;
}

// زر إعادة التعبئة
document.getElementById("rechargeBtn")?.addEventListener("click", ()=>{
  const phone = getCurrentUserPhone(); if(!phone) return;
  const fromPhone = prompt("رقم الموبايل الذي حولت منه:");
  const amountStr = prompt(`اكتب مبلغ الشحن (35-2000) وحوّل على الرقم: ${RECHARGE_TARGET_PHONE}`);
  const screenshot = prompt("رابط أو وصف صورة التحويل:");
  const amount = parseInt(amountStr||"0",10);
  if(!amount || amount<35 || amount>2000) return alert("مبلغ خارج الحدود.");
  db.rechargeRequests.push({id:Date.now(),playerPhone:phone,amount,fromPhone:(fromPhone||"").trim(),screenshot:(screenshot||"").trim(),status:"انتظار"});
  saveDB(); alert("تم إرسال طلب الشحن.");
});

// زر طلب السحب
document.getElementById("withdrawBtn")?.addEventListener("click", ()=>{
  const phone = getCurrentUserPhone(); if(!phone) return;
  const cashPhone = prompt("رقم الكاش الخاص بك:");
  const amountStr = prompt("اكتب المبلغ المراد سحبه:");
  const amount = parseInt(amountStr||"0",10);
  const player = getOrCreatePlayer(phone);
  if(!amount || amount<=0) return alert("مبلغ غير صالح.");
  if(amount > player.points) return alert("رصيدك أقل من المبلغ.");
  db.withdrawRequests.push({id:Date.now(),playerPhone:phone,amount,cashPhone:(cashPhone||"").trim(),status:"انتظار"});
  saveDB(); alert("تم إرسال طلب السحب.");
});

// زر سحب الأرباح المكتسبة
document.getElementById("quickWithdrawBtn")?.addEventListener("click", ()=>{
  const phone = getCurrentUserPhone(); if(!phone) return;
  const player = getOrCreatePlayer(phone);
  if(player.points<=0) return alert("رصيدك صفر، لا يمكن سحب.");
  const cashPhone = prompt("اكتب رقم الكاش الخاص بك:");
  const amountStr = prompt(`رصيدك الحالي: ${player.points}\nاكتب المبلغ المراد سحبه:`);
  const amount = parseInt(amountStr||"0",10);
  if(!amount || amount<=0) return alert("مبلغ غير صالح.");
  if(amount > player.points) return alert("المبلغ أكبر من رصيدك.");
  db.withdrawRequests.push({id:Date.now(),playerPhone:phone,amount,cashPhone:(cashPhone||"").trim(),status:"انتظار"});
  saveDB(); alert("تم إرسال طلب السحب للإدارة.");
});

// زر اكتساب النقاط الجديدة
document.getElementById("claimRewardBtn")?.addEventListener("click", ()=>{
  const phone = getCurrentUserPhone();
  if(!phone) return;
  const player = getOrCreatePlayer(phone);

  const idx = state.level - 1;
  const reward = LEVEL_REWARDS[idx] || 0;
  if(reward <= 0) return alert("لا يوجد نقاط جديدة للاستحواذ.");

  player.points += reward;
  player.totalEarned += reward;
  saveDB();
  refreshPlayerHeader();
  alert(`تمت إضافة ${reward} نقطة إلى رصيدك!`);
});

// اللعبة
let state={level:0,inRun:false,bet:0};
document.getElementById("startBtn")?.addEventListener("click", startGame);

function startGame(){
  const phone = getCurrentUserPhone(); if(!phone) return;
  const player = getOrCreatePlayer(phone);
  if(state.inRun) return alert("جولة قائمة بالفعل.");
  const betInput = document.getElementById("betInput");
  const bet = parseInt(betInput?.value||"0",10);
  if(isNaN(bet)||bet<MIN_BET||bet>MAX_BET) return alert(`الرهان من ${MIN_BET} إلى ${MAX_BET}.`);
  if(player.points<bet) return alert("رصيدك أقل من الرهان.");

  player.points-=bet; saveDB(); refreshPlayerHeader();
  state.level=1; state.inRun=true; state.bet=bet; renderLevel();
}

function renderLevel(){
  const board = document.getElementById("board");
  const levelInfo = document.getElementById("levelInfo");
  const status = document.getElementById("status");
  if(!board) return;

  const idx = state.level-1;
  const safeCount = SAFE_PER_LEVEL[idx] || 1;
  const reward = LEVEL_REWARDS[idx] || 0;
  levelInfo.textContent = `المستوى: ${state.level} | مكافأة المرور: +${reward}`;
  status.textContent = "اختر تفاحة سليمة 🍎";

  let arr = Array(TOTAL_APPLES).fill("bad");
  for(let i=0;i<safeCount;i++) arr[i]="good";
  shuffle(arr);

  board.innerHTML="";
  arr.forEach((t,i)=>{
    const d=document.createElement("div");
    d.className="apple"; d.textContent="🍎";
    d.addEventListener("click",()=>pickApple(t,d));
    board.appendChild(d);
  });
}

function pickApple(type, el){
  if(!state.inRun) return;
  el.classList.add("revealed");

  const phone = getCurrentUserPhone();
  const player = getOrCreatePlayer(phone);

  if(type === "bad"){
    endRound(false);
  } else {
    const reward = LEVEL_REWARDS[state.level-1] || 0;
    player.points += reward;
    player.totalEarned += reward;
    saveDB(); refreshPlayerHeader();

    if(state.level >= LEVEL_REWARDS.length){
      endRound(true);
    } else {
      state.level++;
      renderLevel();
    }
  }
}

function endRound(wonAll){
  const status = document.getElementById("status");
  const board = document.getElementById("board");
  if(wonAll){
    status.textContent = "🎉 مبروك! عديت كل المستويات.";
  } else {
    status.textContent = `💔 خسرت الجولة. الرهان (${state.bet}) اتخصم.`;
  }
  state.inRun=false; state.bet=0;
  Array.from(board.children).forEach(c=>c.classList.add("revealed"));
}

function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

if(document.getElementById("playerPhone")){
  const phone = getCurrentUserPhone();
  if(!phone || phone===ADMIN_PHONE){ window.location.href="index.html"; }
  refreshPlayerHeader();
}
