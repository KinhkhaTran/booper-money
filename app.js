"use strict";
/* Booper Money — original personal-finance dashboard. All data is local. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const money0=n=>"$"+Math.round(Number(n||0)).toLocaleString("en-US");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const TODAY=new Date(); TODAY.setHours(0,0,0,0);
const dparse=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const diso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dfmt=s=>dparse(s).toLocaleDateString("en-US",{month:"short",day:"numeric"});
const dfmtY=s=>dparse(s).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
const daysUntil=s=>Math.round((dparse(s)-TODAY)/864e5);
const relDay=s=>{const d=daysUntil(s);return d<0?`${-d}d ago`:d===0?"today":d===1?"tomorrow":`in ${d} days`};
function nextMonthly(iso){let d=dparse(iso);while(d<TODAY){d=new Date(d.getFullYear(),d.getMonth()+1,d.getDate())}return diso(d)}

const COLORS=["#22c55e","#38bdf8","#a78bfa","#f59e0b","#f472b6","#f87171","#2dd4bf","#facc15","#94a3b8"];
const colorFor=name=>COLORS[[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
const initials=name=>name.replace(/[^A-Za-z ]/g,"").split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"•";

const GUIDES={
  "Claude (Anthropic)":{url:"https://claude.ai/settings/billing",steps:["Open <b>claude.ai/settings/billing</b> and sign in.","Choose <b>Cancel subscription</b> under your Max plan.","Confirm — access continues until the end of the paid period."]},
  "Spotify":{url:"https://www.spotify.com/account",steps:["Open <b>spotify.com/account</b> and sign in.","Under <b>Your plan</b>, choose <b>Change plan</b>.","Scroll to <b>Cancel Premium</b> and confirm."]},
  "Amazon Prime":{url:"https://www.amazon.com/gp/primecentral",steps:["Open <b>amazon.com/gp/primecentral</b>.","Choose <b>Manage membership → End membership</b>.","Decline the save offers and confirm the end date."]},
  "Amazon":{url:"https://www.amazon.com/your-account",steps:["First identify it: open <b>Amazon → Your Orders / Memberships & subscriptions</b>.","Check Prime Video channels and Subscribe & Save.","Cancel the matching channel/subscription, then watch the next statement."]},
  "Splice":{url:"https://splice.com/settings/billing",steps:["Open <b>splice.com</b> and sign in.","Go to <b>Settings → Billing / Subscription</b>.","Choose <b>Cancel plan</b> — spend your remaining credits first."]},
  "Apple":{url:"https://support.apple.com/en-us/118428",steps:["On iPhone: <b>Settings → your name → Subscriptions</b>.","Tap the subscription, then <b>Cancel Subscription</b>.","For iCloud+: Settings → your name → iCloud → Manage Storage → Change Storage Plan."]},
  "Apple iCloud":{url:"https://support.apple.com/en-us/118428",steps:["On iPhone: <b>Settings → your name → iCloud</b>.","Tap <b>Manage Account Storage → Change Storage Plan</b>.","Downgrade only after checking photos/backups fit the smaller plan."]},
  "Rocket Money":{url:"https://www.rocketmoney.com",steps:["Open the Rocket Money app or <b>rocketmoney.com</b> and sign in.","Go to <b>Settings → Membership / Subscription</b>.","Choose <b>Cancel membership</b> and confirm; screenshot the confirmation."]},
  "EXOS Capital One Fitness":{url:"https://www.capitalone.com",steps:["Check whether this is billed through Capital One's fitness benefit or EXOS directly.","Ask the Capital One gym/front desk or EXOS member services to cancel.","Get written confirmation before the next billing date."]}
};
const guideFor=name=>GUIDES[name]||{url:"https://www.google.com/search?q="+encodeURIComponent("cancel "+name+" subscription"),steps:[`Search for <b>cancel ${esc(name)} subscription</b> and use the official site.`,`Sign in, open <b>Settings / Billing</b>, and choose cancel.`,"Save the confirmation email or screenshot."]};

function seed(){return{
  theme:"dark",
  budget:{investing:25,emergency:15,essentials:50,fun:10},
  income:{amount:3193.14,frequency:"biweekly",next:"2026-12-25",label:"Capital One payroll"},
  subs:[
    {id:uid(),name:"Claude (Anthropic)",amount:100,cycle:"monthly",next:"2026-12-16",category:"AI tools",status:"keep",note:"Max plan"},
    {id:uid(),name:"EXOS Capital One Fitness",amount:25,cycle:"monthly",next:"2027-01-03",category:"Health",status:"keep",note:""},
    {id:uid(),name:"Apple",amount:15.81,cycle:"monthly",next:"2026-12-30",category:"Apple services",status:"later",note:"Possibly iCloud+ 2TB or a bundle — verify"},
    {id:uid(),name:"Amazon Prime",amount:15.06,cycle:"monthly",next:"2027-01-11",category:"Shopping",status:"later",note:"Price increased from $7.53 — student discount may have ended",flag:"price"},
    {id:uid(),name:"Splice",amount:13.70,cycle:"monthly",next:"2026-12-27",category:"Music production",status:"keep",note:""},
    {id:uid(),name:"Spotify",amount:13.70,cycle:"monthly",next:"2026-12-18",category:"Music",status:"keep",note:""},
    {id:uid(),name:"Amazon",amount:7.37,cycle:"monthly",next:"2027-01-10",category:"Shopping",status:"later",note:"Unknown — separate from Prime. Identify before renewing.",flag:"unknown"},
    {id:uid(),name:"Rocket Money",amount:3,cycle:"monthly",next:"2026-12-17",category:"Finance",status:"cancel",note:"Redundant now that Booper Money tracks this",flag:"redundant"},
    {id:uid(),name:"Apple iCloud",amount:2.99,cycle:"monthly",next:"2026-12-27",category:"Apple services",status:"later",note:"iCloud+ 200GB — check overlap with the $15.81 Apple charge"}
  ],
  bills:[
    {id:uid(),name:"Rent (Weinstein)",amount:1700,cycle:"monthly",next:"2026-12-30",category:"Housing",note:"Approximate — last payment ~$1,699.88"},
    {id:uid(),name:"Capital One auto loan",amount:638.26,cycle:"monthly",next:"2026-12-23",category:"Auto",note:""},
    {id:uid(),name:"Tesla Insurance",amount:160.93,cycle:"monthly",next:"2027-01-13",category:"Auto",note:"Drops to $127.22 from Jan 13 (Safety Score 100)"},
    {id:uid(),name:"Dominion Energy",amount:80,cycle:"monthly",next:"2027-01-07",category:"Utilities",note:"Approximate"},
    {id:uid(),name:"EDC layaway",amount:102,cycle:"monthly",next:"2026-12-18",category:"Events",note:"EDC Las Vegas passes"},
    {id:uid(),name:"Venture X annual fee",amount:395,cycle:"yearly",next:"2027-09-24",category:"Cards",note:"Paid Sep 24, 2026"},
    {id:uid(),name:"Sapphire annual fee",amount:95,cycle:"yearly",next:"2027-06-01",category:"Cards",note:"Paid Jun 1, 2026"}
  ],
  txns:[
    {id:uid(),name:"Food & drink (Dec 1–14 total)",amount:1364.54,category:"Food & drink",date:"2026-12-14"},
    {id:uid(),name:"Tesla Insurance",amount:160.93,category:"Auto",date:"2026-12-13"},
    {id:uid(),name:"Amazon Prime",amount:15.06,category:"Subscriptions",date:"2026-12-11"},
    {id:uid(),name:"Dominion Energy",amount:80.44,category:"Utilities",date:"2026-12-07"},
    {id:uid(),name:"EXOS Capital One Fitness",amount:25,category:"Health",date:"2026-12-03"}
  ]
}}
let state;
try{state=JSON.parse(localStorage.getItem("booperMoneyV1"))||seed()}catch(e){state=seed()}
if(!state.subs)state=seed();
const save=()=>localStorage.setItem("booperMoneyV1",JSON.stringify(state));
const monthlyOf=x=>x.cycle==="yearly"?x.amount/12:x.cycle==="weekly"?x.amount*52/12:x.amount;
const yearlyOf=x=>monthlyOf(x)*12;
const activeSubs=()=>state.subs.filter(s=>s.status!=="cancel");
const subsMonthly=()=>activeSubs().reduce((a,s)=>a+monthlyOf(s),0);
const billsMonthly=()=>state.bills.reduce((a,b)=>a+monthlyOf(b),0);
const incomeMonthly=()=>state.income.amount*26/12;
let view="dashboard",subFilter="all",subSort="next",subQuery="",txnQuery="",calCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);

function toast(msg){const t=document.createElement("div");t.className="toast";t.textContent=msg;$("#toastWrap").append(t);setTimeout(()=>t.remove(),3400)}
function openModal(title,html){$("#modalTitle").textContent=title;$("#modalBody").innerHTML=html;$("#modalBackdrop").hidden=false}
function closeModal(){$("#modalBackdrop").hidden=true}
$("#modalClose").onclick=closeModal;
$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});

function upcoming(days=14){
  const items=[
    ...state.subs.map(s=>({...s,kind:"sub"})),
    ...state.bills.map(b=>({...b,kind:"bill"}))
  ].map(x=>({...x,next:nextMonthly(x.next)})).filter(x=>daysUntil(x.next)<=days&&daysUntil(x.next)>=-1)
   .sort((a,b)=>a.next.localeCompare(b.next));
  return items;
}
function alerts(){
  const a=[];
  state.subs.forEach(s=>{
    if(s.flag==="price")a.push({icon:"↗",cls:"amber",title:`${s.name} price increased`,body:`Now ${money(s.amount)}/mo. ${s.note}. Renewing ${dfmt(s.next)} (${relDay(s.next)}).`,id:s.id});
    if(s.flag==="unknown")a.push({icon:"?",cls:"red",title:`Unknown charge: ${s.name} ${money(s.amount)}`,body:`${s.note} Next charge ${dfmt(s.next)}.`,id:s.id});
    if(s.flag==="redundant")a.push({icon:"✂",cls:"green",title:`Cancel candidate: ${s.name}`,body:`${money(s.amount)}/mo (${money0(yearlyOf(s))}/yr). ${s.note}. Renews ${dfmt(s.next)}.`,id:s.id});
  });
  const apples=state.subs.filter(s=>s.name.toLowerCase().includes("apple"));
  if(apples.length>1)a.push({icon:"⧉",cls:"blue",title:"Two Apple charges",body:`${apples.map(s=>`${s.name} ${money(s.amount)}`).join(" + ")} = ${money(apples.reduce((x,s)=>x+s.amount,0))}/mo. Check for overlapping iCloud/storage plans.`});
  const food=state.txns.filter(t=>t.category==="Food & drink").reduce((x,t)=>x+t.amount,0);
  const funBudget=incomeMonthly()*state.budget.fun/100;
  if(food>funBudget)a.push({icon:"🍜",cls:"amber",title:"Food & drink pacing high",body:`${money(food)} so far this month vs a ${money0(funBudget)} fun budget (${state.budget.fun}% rule). Already ${money0(food-funBudget)} over with half the month left.`});
  state.bills.filter(b=>b.cycle==="yearly").forEach(b=>a.push({icon:"▦",cls:"blue",title:`${b.name}: ${money0(b.amount)}`,body:`Annual fee lands ${dfmtY(b.next)}. Set aside ${money(b.amount/12)}/mo so it never surprises you.`}));
  return a;
}
function categoryTotals(){
  const map={};
  state.txns.forEach(t=>map[t.category]=(map[t.category]||0)+t.amount);
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}
function donut(entries){
  const total=entries.reduce((a,[,v])=>a+v,0)||1;let acc=0;const R=70,C=2*Math.PI*R;
  const segs=entries.map(([name,v],i)=>{
    const frac=v/total,off=acc;acc+=frac;
    return `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="26"
      stroke-dasharray="${Math.max(frac*C-3,0)} ${C}" stroke-dashoffset="${-off*C}" transform="rotate(-90 90 90)" stroke-linecap="round"/>`;
  }).join("");
  return `<svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Spending by category">${segs}
    <text x="90" y="86" text-anchor="middle" fill="var(--muted)" font-size="12" font-weight="700">THIS MONTH</text>
    <text x="90" y="112" text-anchor="middle" fill="var(--text)" font-size="25" font-weight="850">${money0(total)}</text></svg>`;
}
function itemRow(x,opts={}){
  const next=nextMonthly(x.next),d=daysUntil(next);
  return `<div class="row">
    <div class="avatar" style="--c:${colorFor(x.name)}">${initials(x.name)}</div>
    <div class="row-main"><strong>${esc(x.name)}</strong>
      <span>${dfmt(next)} · ${relDay(next)}${x.note?` · ${esc(x.note)}`:""}</span></div>
    ${d<=3?`<span class="pill ${d<=1?"red":"amber"}">${d===0?"Due today":d+"d"}</span>`:""}
    <div class="row-amt"><strong>${money(x.amount)}</strong><span>${x.cycle==="yearly"?"per year":"per month"}</span></div>
    ${opts.actions||""}
  </div>`;
}

/* ---------- Dashboard ---------- */
function renderDashboard(){
  const inc=incomeMonthly(),subs=subsMonthly(),bills=billsMonthly();
  const spent=state.txns.reduce((a,t)=>a+t.amount,0);
  const cancelSave=state.subs.filter(s=>s.status==="cancel").reduce((a,s)=>a+monthlyOf(s),0);
  const up=upcoming(14),al=alerts(),cats=categoryTotals();
  const perCheck=state.income.amount;
  const buckets=[
    ["Investing",state.budget.investing,"#22c55e"],["Emergency fund",state.budget.emergency,"#38bdf8"],
    ["Essentials",state.budget.essentials,"#a78bfa"],["Fun",state.budget.fun,"#f59e0b"]];
  $("#view-dashboard").innerHTML=`
  <div class="grid two mb">
    <div class="card hero">
      <span class="pill green">● On track-ish</span>
      <p class="eyebrow" style="color:#9fc7ae;margin-top:16px">Monthly money picture</p>
      <div class="big">${money0(inc-subs-bills)}</div>
      <p class="sub">left each month after ${money0(subs)} of subscriptions and ${money0(bills)} of bills, on ~${money0(inc)}/mo take-home (${money(perCheck)} biweekly). Next payday ${dfmt(state.income.next)}.</p>
      <div class="flex" style="margin-top:18px">
        <button class="btn primary" onclick="go('subs')">Review subscriptions</button>
        <button class="btn" onclick="go('insights')">See ${al.length} insights</button>
      </div>
    </div>
    <div class="card">
      <h2>Coming up · next 14 days</h2><p class="sub">${money0(up.reduce((a,x)=>a+x.amount,0))} scheduled</p>
      <div class="list">${up.length?up.slice(0,6).map(x=>itemRow(x)).join(""):`<div class="empty"><div class="big-icon">🌤️</div>Nothing due in the next two weeks.</div>`}</div>
    </div>
  </div>
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value">${money(subs)}<small style="font-size:14px;color:var(--muted)">/mo</small></div><span class="delta">${activeSubs().length} active · ${money0(subs*12)}/year</span></div>
    <div class="card kpi"><span class="label">Bills</span><div class="value">${money0(bills)}<small style="font-size:14px;color:var(--muted)">/mo</small></div><span class="delta">Rent, auto, insurance & more</span></div>
    <div class="card kpi"><span class="label">Spent this month</span><div class="value">${money0(spent)}</div><span class="delta warn">Food & drink is the driver</span></div>
    <div class="card kpi"><span class="label">Cancel savings</span><div class="value pos">${money(cancelSave)}<small style="font-size:14px;color:var(--muted)">/mo</small></div><span class="delta">${money0(cancelSave*12)}/year if you follow through</span></div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Spending by category</h2><p class="sub mb">December so far, from tracked transactions</p>
      <div class="donut-wrap">${donut(cats)}<div class="legend">
        ${cats.map(([n,v],i)=>`<div><span class="dot" style="--c:${COLORS[i%COLORS.length]}"></span>${esc(n)}<b>${money0(v)}</b></div>`).join("")}
      </div></div>
    </div>
    <div class="card"><h2>Your paycheck rule</h2><p class="sub">Per ${money(perCheck)} paycheck</p>
      ${buckets.map(([n,p,c])=>`<div class="budget-row"><div class="budget-head"><strong>${n}</strong><span>${p}% · ${money(perCheck*p/100)}</span></div>
        <div class="bar"><i style="--c:${c};width:${p*2}%"></i></div></div>`).join("")}
      <button class="btn small ghost" onclick="go('settings')">Edit percentages →</button>
    </div>
  </div>
  <div class="card mt"><div class="flex"><h2>Alerts</h2><span class="pill amber">${al.length} to review</span>
    <button class="btn small right" onclick="go('insights')">All insights</button></div>
    ${al.slice(0,3).map(alertHtml).join("")||`<p class="sub">All clear. 🎉</p>`}
  </div>`;
}
function alertHtml(a){return `<div class="alert"><div class="alert-icon">${a.icon}</div>
  <div style="flex:1"><strong>${esc(a.title)}</strong><p>${esc(a.body)}</p></div>
  ${a.id?`<button class="btn small" onclick="cancelGuide('${a.id}')">Cancel guide</button>`:""}</div>`}

/* ---------- Subscriptions ---------- */
function renderSubs(){
  let list=[...state.subs];
  if(subFilter!=="all")list=list.filter(s=>s.status===subFilter);
  if(subQuery)list=list.filter(s=>(s.name+s.category).toLowerCase().includes(subQuery.toLowerCase()));
  list.sort((a,b)=>subSort==="amount"?b.amount-a.amount:subSort==="name"?a.name.localeCompare(b.name):nextMonthly(a.next).localeCompare(nextMonthly(b.next)));
  const cancel=state.subs.filter(s=>s.status==="cancel");
  const saveM=cancel.reduce((a,s)=>a+monthlyOf(s),0);
  $("#view-subs").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Active total</span><div class="value">${money(subsMonthly())}/mo</div><span class="delta">${money0(subsMonthly()*12)} per year</span></div>
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value">${state.subs.length}</div><span class="delta">${activeSubs().length} keeping · ${cancel.length} to cancel</span></div>
    <div class="card kpi savings"><span class="label">If you cancel marked</span><div class="value pos">${money(saveM)}/mo</div><span class="delta">${money0(saveM*12)} saved per year</span></div>
    <div class="card kpi"><span class="label">Biggest</span><div class="value">${money(Math.max(...state.subs.map(s=>s.amount)))}</div><span class="delta">${esc([...state.subs].sort((a,b)=>b.amount-a.amount)[0].name)}</span></div>
  </div>
  <div class="toolbar">
    ${[["all","All"],["keep","Keeping"],["cancel","Cancel"],["later","Decide later"]].map(([v,l])=>`<button class="chip ${subFilter===v?"active":""}" onclick="setSubFilter('${v}')">${l}</button>`).join("")}
    <span class="spacer"></span>
    <input class="input" placeholder="Search subscriptions…" value="${esc(subQuery)}" oninput="subQuery=this.value;renderSubs();restoreSearch(this)">
    <select class="input" onchange="subSort=this.value;renderSubs()">
      <option value="next" ${subSort==="next"?"selected":""}>Next renewal</option>
      <option value="amount" ${subSort==="amount"?"selected":""}>Highest cost</option>
      <option value="name" ${subSort==="name"?"selected":""}>Name</option>
    </select>
    <button class="btn primary" onclick="editItem('sub')">+ Add subscription</button>
  </div>
  <div class="card"><div class="list">
    ${list.length?list.map(s=>`<div class="row" style="${s.status==="cancel"?"opacity:.62":""}">
      <div class="avatar" style="--c:${colorFor(s.name)}">${initials(s.name)}</div>
      <div class="row-main"><strong>${esc(s.name)} ${s.flag?`<span class="pill ${s.flag==="unknown"?"red":"amber"}">${s.flag}</span>`:""}</strong>
      <span>${esc(s.category)} · renews ${dfmt(nextMonthly(s.next))} (${relDay(nextMonthly(s.next))})${s.note?` · ${esc(s.note)}`:""}</span></div>
      <div class="segmented" role="group" aria-label="Decision for ${esc(s.name)}">
        <button class="${s.status==="keep"?"on-keep":""}" onclick="setStatus('${s.id}','keep')">Keep</button>
        <button class="${s.status==="later"?"on-later":""}" onclick="setStatus('${s.id}','later')">Later</button>
        <button class="${s.status==="cancel"?"on-cancel":""}" onclick="setStatus('${s.id}','cancel')">Cancel</button>
      </div>
      <div class="row-amt"><strong>${money(s.amount)}</strong><span>${money0(yearlyOf(s))}/yr</span></div>
      <button class="btn small hide-sm" onclick="cancelGuide('${s.id}')">How to cancel</button>
      <button class="icon-btn" aria-label="Edit ${esc(s.name)}" onclick="editItem('sub','${s.id}')">✎</button>
    </div>`).join(""):`<div class="empty"><div class="big-icon">🔍</div>No subscriptions match that filter.</div>`}
  </div></div>
  <div class="card savings mt"><h2>Savings calculator</h2>
    <p class="sub">${cancel.length?`Cancelling ${cancel.map(s=>esc(s.name)).join(", ")} saves <b class="pos">${money(saveM)}/month</b> — that's <b class="pos">${money0(saveM*12)} a year</b>, or ${money0(saveM*12*5)} over five years invested at 0% (more if it goes into your investing bucket).`:"Mark a subscription “Cancel” and I'll total up what you save."}</p>
  </div>`;
}
function restoreSearch(el){const v=el.value;el.focus();el.setSelectionRange(v.length,v.length)}
function setSubFilter(v){subFilter=v;renderSubs()}
function setStatus(id,status){const s=state.subs.find(x=>x.id===id);s.status=status;save();renderSubs();
  toast(status==="cancel"?`${s.name} marked to cancel — saving ${money(monthlyOf(s))}/mo`:status==="keep"?`Keeping ${s.name}`:`${s.name}: decide later`)}
function cancelGuide(id){
  const s=state.subs.find(x=>x.id===id);if(!s)return;const g=guideFor(s.name);
  openModal(`Cancel ${s.name}`,`
    <p class="sub">You're paying <b>${money(s.amount)}/mo</b> (${money0(yearlyOf(s))}/yr). Next renewal <b>${dfmtY(nextMonthly(s.next))}</b> — cancel before then to avoid another charge.</p>
    <ol class="steps">${g.steps.map(x=>`<li>${x}</li>`).join("")}</ol>
    <div class="flex" style="margin-top:16px">
      <a class="btn primary" href="${g.url}" target="_blank" rel="noopener">Open cancellation page ↗</a>
      <button class="btn" onclick="setStatus('${s.id}','cancel');closeModal()">Mark as cancelling</button>
    </div>`);
}

/* ---------- Bills ---------- */
function renderBills(){
  const y=calCursor.getFullYear(),m=calCursor.getMonth();
  const first=new Date(y,m,1),start=new Date(y,m,1-first.getDay());
  const events={};
  const add=(iso,label,cls)=>{const d=dparse(iso);if(d.getFullYear()===y&&d.getMonth()===m)(events[iso]=events[iso]||[]).push({label,cls})};
  // expand monthly items across the visible month
  [...state.bills.map(b=>({...b,cls:""})),...state.subs.filter(s=>s.status!=="cancel").map(s=>({...s,cls:"sub"}))]
    .forEach(x=>{const base=dparse(x.next);const day=Math.min(base.getDate(),new Date(y,m+1,0).getDate());
      if(x.cycle==="yearly"&&base.getMonth()!==m)return;
      add(diso(new Date(y,m,day)),`${x.name} ${money0(x.amount)}`,x.cls)});
  let pay=dparse(state.income.next);
  while(pay<new Date(y,m,1))pay=new Date(pay.getTime()+14*864e5);
  while(pay.getMonth()===m&&pay.getFullYear()===y){add(diso(pay),"💵 Payday","pay");pay=new Date(pay.getTime()+14*864e5)}
  let cells="";
  for(let i=0;i<42;i++){const d=new Date(start.getTime()+i*864e5),iso=diso(d);
    cells+=`<div class="day ${d.getMonth()!==m?"out":""} ${iso===diso(TODAY)?"today":""}"><b>${d.getDate()}</b>
      ${(events[iso]||[]).slice(0,3).map(e=>`<span class="cal-item ${e.cls}" title="${esc(e.label)}">${esc(e.label)}</span>`).join("")}</div>`}
  const monthTotal=[...state.bills,...activeSubs()].reduce((a,x)=>a+(x.cycle==="yearly"?(dparse(x.next).getMonth()===m?x.amount:0):monthlyOf(x)),0);
  $("#view-bills").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Due this month</span><div class="value">${money0(monthTotal)}</div><span class="delta">Bills + subscriptions</span></div>
    <div class="card kpi"><span class="label">Bills total</span><div class="value">${money0(billsMonthly())}/mo</div><span class="delta">${state.bills.length} recurring bills</span></div>
    <div class="card kpi"><span class="label">Next bill</span><div class="value" style="font-size:24px">${esc([...state.bills].sort((a,b)=>nextMonthly(a.next).localeCompare(nextMonthly(b.next)))[0].name)}</div><span class="delta">${dfmt(nextMonthly([...state.bills].sort((a,b)=>nextMonthly(a.next).localeCompare(nextMonthly(b.next)))[0].next))}</span></div>
    <div class="card kpi"><span class="label">Next payday</span><div class="value">${dfmt(state.income.next)}</div><span class="delta pos">+${money(state.income.amount)}</span></div>
  </div>
  <div class="grid two">
    <div class="card">
      <div class="calendar-head"><button class="icon-btn" onclick="moveCal(-1)" aria-label="Previous month">‹</button>
        <h2>${calCursor.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h2>
        <button class="icon-btn" onclick="moveCal(1)" aria-label="Next month">›</button></div>
      <div class="cal">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}</div>
      <p class="sub" style="margin-top:12px"><span class="pill blue">Bill</span> <span class="pill" style="color:var(--violet)">Subscription</span> <span class="pill green">Payday</span></p>
    </div>
    <div class="card"><div class="flex"><h2>All bills</h2><button class="btn small primary right" onclick="editItem('bill')">+ Add bill</button></div>
      <div class="list">${[...state.bills].sort((a,b)=>nextMonthly(a.next).localeCompare(nextMonthly(b.next)))
        .map(b=>itemRow(b,{actions:`<button class="icon-btn" aria-label="Edit ${esc(b.name)}" onclick="editItem('bill','${b.id}')">✎</button>`})).join("")}</div>
    </div>
  </div>`;
}
function moveCal(n){calCursor=new Date(calCursor.getFullYear(),calCursor.getMonth()+n,1);renderBills()}

/* ---------- Spending ---------- */
function renderSpending(){
  const cats=categoryTotals(),total=cats.reduce((a,[,v])=>a+v,0);
  const day=TODAY.getDate(),dim=new Date(TODAY.getFullYear(),TODAY.getMonth()+1,0).getDate();
  const pace=total/Math.max(day,1)*dim;
  const essentials=incomeMonthly()*state.budget.essentials/100,fun=incomeMonthly()*state.budget.fun/100;
  let txns=[...state.txns].sort((a,b)=>b.date.localeCompare(a.date));
  if(txnQuery)txns=txns.filter(t=>(t.name+t.category).toLowerCase().includes(txnQuery.toLowerCase()));
  $("#view-spending").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Tracked this month</span><div class="value">${money0(total)}</div><span class="delta">Day ${day} of ${dim}</span></div>
    <div class="card kpi"><span class="label">Pacing to</span><div class="value ${pace>essentials+fun?"neg":""}">${money0(pace)}</div><span class="delta">Essentials+fun budget ${money0(essentials+fun)}</span></div>
    <div class="card kpi"><span class="label">Food & drink</span><div class="value warn">${money0(cats.find(c=>c[0]==="Food & drink")?.[1]||0)}</div><span class="delta">Fun budget ${money0(fun)} — over already</span></div>
    <div class="card kpi"><span class="label">Daily average</span><div class="value">${money0(total/Math.max(day,1))}</div><span class="delta">Across tracked categories</span></div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Categories</h2><p class="sub mb">Share of tracked spending</p>
      ${cats.map(([n,v],i)=>`<div class="budget-row"><div class="budget-head"><strong>${esc(n)}</strong><span>${money(v)} · ${Math.round(v/total*100)}%</span></div>
        <div class="bar"><i style="--c:${COLORS[i%COLORS.length]};width:${v/total*100}%"></i></div></div>`).join("")||`<div class="empty">No spending tracked yet.</div>`}
      <div class="budget-row"><div class="budget-head"><strong>Month progress</strong><span>${day}/${dim} days</span></div>
        <div class="bar"><i style="--c:var(--blue);width:${day/dim*100}%"></i></div></div>
    </div>
    <div class="card"><div class="flex"><h2>Transactions</h2><button class="btn small primary right" onclick="editTxn()">+ Add</button></div>
      <input class="input" style="width:100%;margin:10px 0" placeholder="Search transactions…" value="${esc(txnQuery)}"
        oninput="txnQuery=this.value;renderSpending();restoreSearch(this)">
      <div class="list">${txns.length?txns.map(t=>`<div class="row">
        <div class="avatar" style="--c:${colorFor(t.category)}">${initials(t.category)}</div>
        <div class="row-main"><strong>${esc(t.name)}</strong><span>${esc(t.category)} · ${dfmt(t.date)}</span></div>
        <div class="row-amt"><strong>−${money(t.amount)}</strong></div>
        <button class="icon-btn" aria-label="Delete transaction" onclick="delTxn('${t.id}')">✕</button></div>`).join("")
        :`<div class="empty"><div class="big-icon">🧾</div>No transactions match.</div>`}</div>
    </div>
  </div>`;
}
function delTxn(id){state.txns=state.txns.filter(t=>t.id!==id);save();renderSpending();toast("Transaction removed")}
function editTxn(){
  openModal("Add transaction",`<form class="form" id="txnForm">
    <div class="field full"><label>Name</label><input class="input" name="name" required placeholder="e.g. Groceries at Kroger"></div>
    <div class="field"><label>Amount ($)</label><input class="input" name="amount" type="number" step="0.01" min="0" required></div>
    <div class="field"><label>Date</label><input class="input" name="date" type="date" value="${diso(TODAY)}" required></div>
    <div class="field full"><label>Category</label><select class="input" name="category">
      ${["Food & drink","Groceries","Transport","Shopping","Subscriptions","Auto","Health","Entertainment","Utilities","Other"].map(c=>`<option>${c}</option>`).join("")}
    </select></div>
    <div class="field full"><button class="btn primary" type="submit">Add transaction</button></div></form>`);
  $("#txnForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    state.txns.push({id:uid(),name:f.get("name"),amount:+f.get("amount"),date:f.get("date"),category:f.get("category")});
    save();closeModal();renderSpending();toast("Transaction added")};
}

/* ---------- Insights ---------- */
function renderInsights(){
  const al=alerts();
  const yearlySubs=subsMonthly()*12;
  const claude=state.subs.find(s=>s.name.includes("Claude"));
  $("#view-insights").innerHTML=`
  <div class="grid three mb">
    <div class="card kpi"><span class="label">Subscription burn</span><div class="value">${money0(yearlySubs)}/yr</div><span class="delta">${Math.round(subsMonthly()/incomeMonthly()*100)}% of take-home pay</span></div>
    <div class="card kpi"><span class="label">Claude alone</span><div class="value">${claude?money0(yearlyOf(claude))+"/yr":"—"}</div><span class="delta">Your biggest subscription by far</span></div>
    <div class="card kpi savings"><span class="label">Easy wins</span><div class="value pos">${money(state.subs.filter(s=>s.status==="cancel").reduce((a,s)=>a+monthlyOf(s),0))}/mo</div><span class="delta">Already marked to cancel</span></div>
  </div>
  <div class="card"><h2>What Booper noticed</h2><p class="sub">Duplicates, price hikes, unknown charges and annual fees — checked against your tracked data.</p>
    ${al.map(alertHtml).join("")||`<div class="empty"><div class="big-icon">🎉</div>Nothing suspicious. Your subscriptions are clean.</div>`}
  </div>
  <div class="card mt"><h2>Smart moves</h2><div class="list">
    <div class="row"><div class="avatar" style="--c:#22c55e">1</div><div class="row-main"><strong>Cancel Rocket Money before Dec 17</strong><span>Booper Money now does the tracking — that's $36/yr back.</span></div><span class="pill green">Save $36/yr</span></div>
    <div class="row"><div class="avatar" style="--c:#f59e0b">2</div><div class="row-main"><strong>Identify the $7.37 Amazon charge</strong><span>Separate from Prime — likely a Prime Video channel or Subscribe & Save.</span></div><span class="pill amber">Save $88/yr</span></div>
    <div class="row"><div class="avatar" style="--c:#38bdf8">3</div><div class="row-main"><strong>Check Prime's price jump</strong><span>$7.53 → $15.06 suggests the young-adult discount ended. Re-verify eligibility.</span></div><span class="pill blue">Save $90/yr</span></div>
    <div class="row"><div class="avatar" style="--c:#a78bfa">4</div><div class="row-main"><strong>Reconcile the two Apple charges</strong><span>$15.81 + $2.99 may overlap on iCloud storage.</span></div><span class="pill">Save up to $36/yr</span></div>
  </div></div>`;
}

/* ---------- Settings / forms ---------- */
function renderSettings(){
  const b=state.budget,total=b.investing+b.emergency+b.essentials+b.fun;
  $("#view-settings").innerHTML=`
  <div class="grid two">
    <div class="card"><h2>Budget rule</h2><p class="sub mb">How each paycheck splits. Currently totals <b class="${total===100?"pos":"neg"}">${total}%</b>.</p>
      <form class="form" id="budgetForm">
        ${[["investing","Investing"],["emergency","Emergency fund"],["essentials","Essentials"],["fun","Fun"]]
          .map(([k,l])=>`<div class="field"><label>${l} %</label><input class="input" name="${k}" type="number" min="0" max="100" value="${b[k]}"></div>`).join("")}
        <div class="field full"><button class="btn primary" type="submit">Save budget rule</button></div>
      </form></div>
    <div class="card"><h2>Appearance & data</h2><p class="sub mb">Everything is stored only in this browser (localStorage).</p>
      <div class="flex">
        <button class="btn" onclick="toggleTheme()">${state.theme==="dark"?"☀ Switch to light":"☾ Switch to dark"}</button>
        <button class="btn" onclick="exportData()">⬇ Export backup (JSON)</button>
        <button class="btn danger" onclick="resetData()">Reset to Dec 14 seed data</button>
      </div>
      <div class="alert"><div class="alert-icon">🔒</div><div><strong>Private by design</strong>
      <p>No bank credentials, no account numbers, no analytics. Host it on GitHub Pages and your edits still never leave your device.</p></div></div>
    </div>
  </div>
  <div class="card mt"><h2>Income</h2><p class="sub">${esc(state.income.label)} · ${money(state.income.amount)} ${state.income.frequency} · next ${dfmtY(state.income.next)} · ≈ ${money0(incomeMonthly())}/month</p></div>`;
  $("#budgetForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    ["investing","emergency","essentials","fun"].forEach(k=>state.budget[k]=+f.get(k)||0);
    save();renderSettings();toast("Budget rule saved")};
}
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="booper-money-backup.json";a.click();
  URL.revokeObjectURL(a.href);toast("Backup downloaded");
}
function resetData(){
  openModal("Reset everything?",`<p class="sub">This restores the original Dec 14, 2026 seed data and removes your edits on this device.</p>
    <div class="flex" style="margin-top:16px"><button class="btn danger" onclick="state=seed();save();applyTheme();closeModal();render();toast('Reset to seed data')">Yes, reset</button>
    <button class="btn" onclick="closeModal()">Keep my data</button></div>`);
}
function editItem(kind,id){
  const arr=kind==="sub"?state.subs:state.bills;
  const x=id?arr.find(i=>i.id===id):{name:"",amount:"",cycle:"monthly",next:diso(TODAY),category:"",note:"",status:"keep"};
  openModal(`${id?"Edit":"Add"} ${kind==="sub"?"subscription":"bill"}`,`<form class="form" id="itemForm">
    <div class="field full"><label>Name</label><input class="input" name="name" required value="${esc(x.name)}" placeholder="e.g. Netflix"></div>
    <div class="field"><label>Amount ($)</label><input class="input" name="amount" type="number" step="0.01" min="0" required value="${x.amount}"></div>
    <div class="field"><label>Cycle</label><select class="input" name="cycle">
      ${["monthly","yearly","weekly"].map(c=>`<option ${x.cycle===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field"><label>Next charge</label><input class="input" name="next" type="date" required value="${x.next}"></div>
    <div class="field"><label>Category</label><input class="input" name="category" value="${esc(x.category||"")}" placeholder="e.g. Entertainment"></div>
    <div class="field full"><label>Note</label><input class="input" name="note" value="${esc(x.note||"")}" placeholder="Optional"></div>
    <div class="field full flex"><button class="btn primary" type="submit">${id?"Save changes":"Add"}</button>
    ${id?`<button class="btn danger" type="button" onclick="deleteItem('${kind}','${id}')">Delete</button>`:""}</div></form>`);
  $("#itemForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const data={name:f.get("name"),amount:+f.get("amount"),cycle:f.get("cycle"),next:f.get("next"),category:f.get("category")||"Other",note:f.get("note")};
    if(id)Object.assign(x,data);else arr.push({id:uid(),status:"keep",...data});
    save();closeModal();render();toast(id?"Saved":"Added")};
}
function deleteItem(kind,id){
  if(kind==="sub")state.subs=state.subs.filter(s=>s.id!==id);else state.bills=state.bills.filter(b=>b.id!==id);
  save();closeModal();render();toast("Deleted");
}

/* ---------- Shell ---------- */
const TITLES={dashboard:"Dashboard",subs:"Subscriptions",bills:"Bills calendar",spending:"Spending",insights:"Insights",settings:"Settings"};
const RENDER={dashboard:renderDashboard,subs:renderSubs,bills:renderBills,spending:renderSpending,insights:renderInsights,settings:renderSettings};
function go(v){view=v;render();window.scrollTo({top:0,behavior:"smooth"})}
function render(){
  $$(".view").forEach(el=>el.classList.toggle("active",el.id==="view-"+view));
  $$("#nav button,#bottomNav button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("#viewTitle").textContent=TITLES[view];
  RENDER[view]();
}
function applyTheme(){document.documentElement.dataset.theme=state.theme;$("#themeBtn").textContent=state.theme==="dark"?"☀":"☾"}
function toggleTheme(){state.theme=state.theme==="dark"?"light":"dark";save();applyTheme();if(view==="settings")renderSettings()}
$$("#nav button,#bottomNav button").forEach(b=>b.onclick=()=>go(b.dataset.view));
$("#themeBtn").onclick=toggleTheme;
$("#quickAdd").onclick=()=>openModal("Add something",`<div class="grid">
  <button class="btn" onclick="closeModal();editItem('sub')">↻ &nbsp;Subscription</button>
  <button class="btn" onclick="closeModal();editItem('bill')">▦ &nbsp;Bill</button>
  <button class="btn" onclick="closeModal();editTxn()">🧾 &nbsp;Transaction</button></div>`);
$("#todayLabel").textContent=TODAY.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
$("#sidePayday").textContent=dfmt(state.income.next);
applyTheme();render();
