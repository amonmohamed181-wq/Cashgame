const ADMIN_PHONE="01554088478";

function loadDB(){ return JSON.parse(localStorage.getItem("cashk_db")||"{}"); }
function saveDB(db){ localStorage.setItem("cashk_db",JSON.stringify(db)); }
function getCurrentUserPhone(){ return localStorage.getItem("cashk_current"); }

(function guard(){
  const p=getCurrentUserPhone();
  if(p!==ADMIN_PHONE){ window.location.href="index.html"; }
})();

function fillPlayers(){
  const db=loadDB();
  const tbody=document.querySelector("#playersTable tbody");
  tbody.innerHTML="";
  db.players.forEach(pl=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`<td>${pl.phone}</td><td>${pl.points}</td>`;
    tbody.appendChild(tr);
  });
}

function fillRecharge(){
  const db=loadDB();
  const tbody=document.querySelector("#rechargeTable tbody");
  tbody.innerHTML="";
  db.rechargeRequests.forEach(req=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`<td>${req.id}</td>
      <td>${req.playerPhone}</td>
      <td>${req.amount}</td>
      <td>${req.fromPhone||"-"}</td>
      <td>${req.screenshot||"-"}</td>
      <td>${req.status}</td>
      <td>
        <button onclick="approveRecharge(${req.id})">موافقة</button>
        <button class="ghost" onclick="rejectRecharge(${req.id})">رفض</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function fillWithdraw(){
  const db=loadDB();
  const tbody=document.querySelector("#withdrawTable tbody");
  tbody.innerHTML="";
  db.withdrawRequests.forEach(req=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`<td>${req.id}</td>
      <td>${req.playerPhone}</td>
      <td>${req.amount}</td>
      <td>${req.cashPhone||"-"}</td>
      <td>${req.status}</td>
      <td>
        <button onclick="approveWithdraw(${req.id})">موافقة</button>
        <button class="ghost" onclick="rejectWithdraw(${req.id})">رفض</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function approveRecharge(id){
  const db=loadDB();
  const req=db.rechargeRequests.find(r=>r.id===id);
  if(!req||req.status!=="انتظار") return;
  const player=db.players.find(p=>p.phone===req.playerPhone);
  if(!player) return alert("اللاعب غير موجود.");
  player.points += Number(req.amount)||0;
  req.status="مقبول";
  saveDB(db);
  fillPlayers(); fillRecharge();
}

function rejectRecharge(id){
  const db=loadDB();
  const req=db.rechargeRequests.find(r=>r.id===id);
  if(!req) return;
  req.status="مرفوض";
  saveDB(db); fillRecharge();
}

function approveWithdraw(id){
  const db=loadDB();
  const req=db.withdrawRequests.find(r=>r.id===id);
  if(!req||req.status!=="انتظار") return;
  const player=db.players.find(p=>p.phone===req.playerPhone);
  if(!player) return alert("اللاعب غير موجود.");
  if(player.points<req.amount) return alert("رصيد اللاعب أقل من المطلوب.");
  player.points-=Number(req.amount)||0;
  req.status="مقبول";
  saveDB(db); fillPlayers(); fillWithdraw();
}

function rejectWithdraw(id){
  const db=loadDB();
  const req=db.withdrawRequests.find(r=>r.id===id);
  if(!req) return;
  req.status="مرفوض";
  saveDB(db); fillWithdraw();
}

document.getElementById("adminLogout")?.addEventListener("click",()=>{
  localStorage.removeItem("cashk_current");
  window.location.href="index.html";
});

fillPlayers(); fillRecharge(); fillWithdraw();
