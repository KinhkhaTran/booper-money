"use strict";
/* Booper Money — original personal-finance dashboard. All data is local. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const money0=n=>"$"+Math.round(Number(n||0)).toLocaleString("en-US");
/* Dimmed-cents rendering for display amounts (hero, KPIs, rows). Plain money() stays for toasts/sentences. */
const moneyHTML=n=>{const v=Number(n||0),neg=v<0,[d,c]=Math.abs(v).toFixed(2).split(".");
  return `${neg?"−":""}$${Number(d).toLocaleString("en-US")}<span class="cents">.${c}</span>`};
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
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Icons (Lucide-style, stroke) ---------- */
const ICONS={
  home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  calendar:'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 15v3"/><path d="M12 10v8"/><path d="M17 6v12"/>',
  sparkles:'<path d="M9.9 15.5 12 3l2.1 12.5L21 12l-6.9-3.5L12 21l-2.1-12.5L3 12z" transform="scale(.92) translate(1 1)"/><path d="M19 3v4"/><path d="M21 5h-4"/>',
  settings:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  pencil:'<path d="M21.17 6.83a2.83 2.83 0 1 0-4-4L3.83 16.17a2 2 0 0 0-.58 1.41V21a1 1 0 0 0 1 1h3.42a2 2 0 0 0 1.41-.58Z"/><path d="m15 5 4 4"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',
  chevR:'<path d="m9 18 6-6-6-6"/>',
  arrowUR:'<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  trending:'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88"/><path d="M14.47 14.48 20 20"/><path d="M8.12 8.12 12 12"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  wallet:'<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
  receipt:'<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  rotate:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  party:'<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10.5"/><path d="m9.3 15.6 2.1 2.1"/><path d="M9.88 5.94A9 9 0 0 1 18.06 14.12"/>'
};
const icon=(name,cls="")=>`<span class="ic ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||""}</svg></span>`;

/* Muted categorical palette — tinted avatar chips, chart series */
const COLORS=["#5ec8a5","#6fa8dc","#b49af0","#e0b15e","#e58bb1","#e58e7a","#5fb8b0","#a8c256","#9aa3ad"];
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

/* ---------- Shell helpers ---------- */
function toast(msg,undoFn){
  const t=document.createElement("div");t.className="toast";
  t.innerHTML=`${icon("check")}<span>${esc(msg)}</span>${undoFn?'<button class="toast-undo" type="button">Undo</button>':""}`;
  $("#toastWrap").append(t);
  const dismiss=()=>{t.classList.add("leaving");setTimeout(()=>t.remove(),260)};
  const timer=setTimeout(dismiss,undoFn?6000:3200);
  if(undoFn)t.querySelector(".toast-undo").onclick=()=>{clearTimeout(timer);undoFn();dismiss()};
}
const modalDlg=$("#modalDialog");
function openModal(title,html){
  $("#modalTitle").textContent=title;$("#modalBody").innerHTML=html;
  if(!modalDlg.open)modalDlg.showModal();
  $("#modalBody").scrollTop=0;
}
function closeModal(){if(modalDlg.open)modalDlg.close()}
$("#modalClose").innerHTML=icon("x");
$("#modalClose").onclick=closeModal;
/* click on the backdrop area (the dialog element itself) closes; Escape is native */
modalDlg.addEventListener("click",e=>{if(e.target===modalDlg)closeModal()});

/* animated money counters (dashboard hero + KPIs) */
function countUp(el){
  const target=parseFloat(el.dataset.value),fmt=el.dataset.format==="money"?money:money0;
  if(reducedMotion||!isFinite(target)){el.dataset.format==="money"?el.innerHTML=moneyHTML(target):el.textContent=fmt(target);return}
  const dur=750,t0=performance.now();
  const tick=t=>{const p=Math.min((t-t0)/dur,1),e=1-Math.pow(1-p,3);
    el.textContent=fmt(target*e);
    if(p<1)requestAnimationFrame(tick);
    else if(el.dataset.format==="money")el.innerHTML=moneyHTML(target)};
  requestAnimationFrame(tick);
}
function runCounters(scope){$$(scope+" .countup").forEach(countUp)}

function upcoming(days=14){
  return [...state.subs.map(s=>({...s,kind:"sub"})),...state.bills.map(b=>({...b,kind:"bill"}))]
    .map(x=>({...x,next:nextMonthly(x.next)}))
    .filter(x=>daysUntil(x.next)<=days&&daysUntil(x.next)>=-1)
    .sort((a,b)=>a.next.localeCompare(b.next));
}
function alerts(){
  const a=[];
  state.subs.forEach(s=>{
    if(s.flag==="price")a.push({icon:"trending",cls:"",title:`${s.name} price increased`,body:`Now ${money(s.amount)}/mo. ${s.note}. Renewing ${dfmt(s.next)} (${relDay(s.next)}).`,id:s.id});
    if(s.flag==="unknown")a.push({icon:"help",cls:"red",title:`Unknown charge: ${s.name} ${money(s.amount)}`,body:`${s.note} Next charge ${dfmt(s.next)}.`,id:s.id});
    if(s.flag==="redundant")a.push({icon:"scissors",cls:"green",title:`Cancel candidate: ${s.name}`,body:`${money(s.amount)}/mo (${money0(yearlyOf(s))}/yr). ${s.note}. Renews ${dfmt(s.next)}.`,id:s.id});
  });
  const apples=state.subs.filter(s=>s.name.toLowerCase().includes("apple"));
  if(apples.length>1)a.push({icon:"copy",cls:"blue",title:"Two Apple charges",body:`${apples.map(s=>`${s.name} ${money(s.amount)}`).join(" + ")} = ${money(apples.reduce((x,s)=>x+s.amount,0))}/mo. Check for overlapping iCloud/storage plans.`});
  const food=state.txns.filter(t=>t.category==="Food & drink").reduce((x,t)=>x+t.amount,0);
  const funBudget=incomeMonthly()*state.budget.fun/100;
  if(food>funBudget)a.push({icon:"alert",cls:"",title:"Food & drink pacing high",body:`${money(food)} so far this month vs a ${money0(funBudget)} fun budget (${state.budget.fun}% rule). Already ${money0(food-funBudget)} over with half the month left.`});
  state.bills.filter(b=>b.cycle==="yearly").forEach(b=>a.push({icon:"calendar",cls:"blue",title:`${b.name}: ${money0(b.amount)}`,body:`Annual fee lands ${dfmtY(b.next)}. Set aside ${money(b.amount/12)}/mo so it never surprises you.`}));
  return a;
}
function categoryTotals(){
  const map={};
  state.txns.forEach(t=>map[t.category]=(map[t.category]||0)+t.amount);
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}
/* Top 5 categories + "Other" so the donut/stacked bar stay legible */
function topCats(cats){
  if(cats.length<=6)return cats;
  const rest=cats.slice(5).reduce((a,[,v])=>a+v,0);
  return [...cats.slice(0,5),["Other",rest]];
}
function stackedBar(cats){
  const total=cats.reduce((a,[,v])=>a+v,0)||1;
  return `<div class="stacked" role="img" aria-label="Spending share by category">${cats.map(([n,v],i)=>
    `<i style="--c:${COLORS[i%COLORS.length]};width:${v/total*100}%" title="${esc(n)} ${money0(v)}"></i>`).join("")}</div>`;
}
function donut(entries){
  const total=entries.reduce((a,[,v])=>a+v,0)||1;let acc=0;const R=72,C=2*Math.PI*R;
  const segs=entries.map(([name,v],i)=>{
    const frac=v/total,off=acc;acc+=frac;
    return `<circle class="seg" cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="17"
      stroke-dasharray="${Math.max(frac*C-2.5,0)} ${C}" stroke-dashoffset="${-off*C}" transform="rotate(-90 90 90)" stroke-linecap="butt"/>`;
  }).join("");
  return `<svg class="donut-svg" width="176" height="176" viewBox="0 0 180 180" role="img" aria-label="Spending by category">
    <circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--inset)" stroke-width="17"/>${segs}
    <text x="90" y="85" text-anchor="middle" fill="var(--text-3)" font-size="10.5" font-weight="650" letter-spacing="1.2">THIS MONTH</text>
    <text x="90" y="112" text-anchor="middle" fill="var(--text)" font-size="26" font-weight="700" letter-spacing="-.5">${money0(total)}</text></svg>`;
}
function duePill(next){
  const d=daysUntil(next);
  if(d>3)return"";
  return `<span class="pill due-pill ${d<=1?"red":"amber"}">${d<0?"Overdue":d===0?"Due today":d===1?"Tomorrow":"In "+d+" days"}</span>`;
}
function itemRow(x,opts={}){
  const next=nextMonthly(x.next);
  return `<div class="row">
    <div class="avatar" style="--c:${colorFor(x.name)}">${initials(x.name)}</div>
    <div class="row-main"><strong>${esc(x.name)}</strong>
      <span>${dfmt(next)} · ${relDay(next)}${x.note?` · ${esc(x.note)}`:""}</span></div>
    ${duePill(next)}
    <div class="row-amt"><strong>${moneyHTML(x.amount)}</strong><span>${x.cycle==="yearly"?"per year":"per month"}</span></div>
    ${opts.actions||""}
  </div>`;
}
function emptyState(iconName,title,body){
  return `<div class="empty"><div class="empty-icon">${icon(iconName)}</div><strong>${title}</strong><p>${body}</p></div>`;
}
function alertHtml(a){return `<div class="alert"><div class="alert-icon ${a.cls}">${icon(a.icon)}</div>
  <div class="alert-body"><strong>${esc(a.title)}</strong><p>${esc(a.body)}</p></div>
  ${a.id?`<button class="btn small" onclick="cancelGuide('${a.id}')">Cancel guide</button>`:""}</div>`}

/* ---------- Dashboard ---------- */
function renderDashboard(){
  const inc=incomeMonthly(),subs=subsMonthly(),bills=billsMonthly();
  const spent=state.txns.reduce((a,t)=>a+t.amount,0);
  const cancelSave=state.subs.filter(s=>s.status==="cancel").reduce((a,s)=>a+monthlyOf(s),0);
  const up=upcoming(14),al=alerts(),cats=topCats(categoryTotals()),catTotal=cats.reduce((a,[,v])=>a+v,0)||1;
  /* Hero status derived from spending pace vs essentials+fun budget */
  const dayN=TODAY.getDate(),dimN=new Date(TODAY.getFullYear(),TODAY.getMonth()+1,0).getDate();
  const paceRatio=(spent/Math.max(dayN,1)*dimN)/Math.max(inc*(state.budget.essentials+state.budget.fun)/100,1);
  const heroStatus=inc-subs-bills<0||paceRatio>1.15?["Over budget","red"]:paceRatio>1?["Running hot","amber"]:["On track","green"];
  const perCheck=state.income.amount;
  const buckets=[
    ["Investing",state.budget.investing,COLORS[0]],["Emergency fund",state.budget.emergency,COLORS[1]],
    ["Essentials",state.budget.essentials,COLORS[2]],["Fun",state.budget.fun,COLORS[3]]];
  $("#view-dashboard").innerHTML=`
  <div class="grid two mb">
    <div class="card hero">
      <div class="hero-top"><span class="hero-label">Left each month</span>
        <span class="pill ${heroStatus[1]}"><span class="dot-live"></span>${heroStatus[0]}</span></div>
      <div class="hero-big countup" data-value="${inc-subs-bills}" data-format="money">${moneyHTML(inc-subs-bills)}</div>
      <p class="sub">After subscriptions and bills, on ~${money0(inc)}/mo take-home (${money(perCheck)} biweekly). Next payday <b>${dfmt(state.income.next)}</b>.</p>
      <div class="hero-stats">
        <div class="hero-stat"><span>Income</span><strong class="pos">+${money0(inc)}</strong></div>
        <div class="hero-stat"><span>Subs</span><strong>−${money0(subs)}</strong></div>
        <div class="hero-stat"><span>Bills</span><strong>−${money0(bills)}</strong></div>
      </div>
      <div class="hero-ratio">
        <div class="budget-head"><span>Fixed costs vs take-home</span><span><b class="pos">${Math.round((inc-subs-bills)/inc*100)}% left over</b></span></div>
        <div class="bar"><i style="--c:var(--accent);--w:${Math.round((inc-subs-bills)/inc*100)}%"></i></div>
      </div>
      <div class="hero-actions">
        <button class="btn primary" onclick="go('subs')">Review subscriptions</button>
        <button class="btn" onclick="go('insights')">See ${al.length} insights</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><h2>Coming up</h2><p class="sub">Next 14 days · ${money0(up.reduce((a,x)=>a+x.amount,0))} scheduled</p></div></div>
      <div class="list">${up.length?up.slice(0,6).map(x=>itemRow(x)).join(""):emptyState("calendar","Nothing due","No bills or renewals in the next two weeks.")}</div>
    </div>
  </div>
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value"><span class="countup" data-value="${subs}" data-format="money">${money(subs)}</span><small>/mo</small></div><span class="delta">${activeSubs().length} active · ${money0(subs*12)}/year</span></div>
    <div class="card kpi"><span class="label">Bills</span><div class="value"><span class="countup" data-value="${bills}" data-format="money0">${money0(bills)}</span><small>/mo</small></div><span class="delta">Rent, auto, insurance &amp; more</span></div>
    <div class="card kpi"><span class="label">Spent this month</span><div class="value"><span class="countup" data-value="${spent}" data-format="money0">${money0(spent)}</span></div><span class="delta warn">Food &amp; drink is the driver</span></div>
    <div class="card kpi"><span class="label">Cancel savings</span><div class="value pos"><span class="countup" data-value="${cancelSave}" data-format="money">${money(cancelSave)}</span><small>/mo</small></div><span class="delta">${money0(cancelSave*12)}/year if you follow through</span></div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Spending by category</h2><p class="sub">December so far, from tracked transactions</p>
      <div class="stacked-wrap">${stackedBar(cats)}</div>
      <div class="donut-wrap">${donut(cats)}<div class="legend">
        ${cats.map(([n,v],i)=>`<div><span class="dot" style="--c:${COLORS[i%COLORS.length]}"></span>${esc(n)}<span class="pct">${Math.round(v/catTotal*100)}%</span><b>${money0(v)}</b></div>`).join("")}
      </div></div>
    </div>
    <div class="card"><div class="card-head"><div><h2>Your paycheck rule</h2><p class="sub">Per ${money(perCheck)} paycheck</p></div>
      <button class="btn small ghost right" onclick="go('settings')">Edit ${icon("chevR")}</button></div>
      ${buckets.map(([n,p,c])=>`<div class="budget-row"><div class="budget-head"><strong>${n}</strong><span>${p}% · ${money(perCheck*p/100)}</span></div>
        <div class="bar"><i style="--c:${c};--w:${Math.min(p,100)}%"></i></div></div>`).join("")}
    </div>
  </div>
  <div class="card mt"><div class="card-head"><div class="flex"><h2>Alerts</h2><span class="pill amber">${al.length} to review</span></div>
    <button class="btn small right" onclick="go('insights')">All insights</button></div>
    ${al.slice(0,3).map(alertHtml).join("")||emptyState("party","All clear","Nothing needs your attention right now.")}
  </div>`;
  runCounters("#view-dashboard");
}

/* ---------- Subscriptions ---------- */
function subListHtml(){
  let list=[...state.subs];
  if(subFilter!=="all")list=list.filter(s=>s.status===subFilter);
  if(subQuery)list=list.filter(s=>(s.name+s.category).toLowerCase().includes(subQuery.toLowerCase()));
  list.sort((a,b)=>subSort==="amount"?b.amount-a.amount:subSort==="name"?a.name.localeCompare(b.name):nextMonthly(a.next).localeCompare(nextMonthly(b.next)));
  const badge=s=>s.status==="cancel"?'<span class="pill red">Cancel</span>':s.status==="later"?'<span class="pill amber">Decide</span>':'<span class="pill green">Keeping</span>';
  if(!list.length)return emptyState("search","No matches","No subscriptions match that filter.");
  return list.map(s=>`<button type="button" class="sub-row ${s.status==="cancel"?"is-cancel":""}" onclick="openSubDetail('${s.id}')" aria-label="${esc(s.name)}, ${money(s.amount)} per month. View details">
      <span class="avatar" style="--c:${colorFor(s.name)}">${initials(s.name)}</span>
      <span class="sub-main">
        <span class="sub-title"><strong>${esc(s.name)}</strong>${s.flag?`<span class="pill ${s.flag==="unknown"?"red":"amber"}">${s.flag}</span>`:""}</span>
        <span class="sub-meta">${esc(s.category)} · ${dfmt(nextMonthly(s.next))} (${relDay(nextMonthly(s.next))})</span>
      </span>
      <span class="sub-amt"><strong>${moneyHTML(s.amount)}</strong><span>/mo</span></span>
      ${badge(s)}
      <span class="row-chev">${icon("chevR")}</span>
    </button>`).join("");
}
function renderSubs(){
  const cancel=state.subs.filter(s=>s.status==="cancel");
  const saveM=cancel.reduce((a,s)=>a+monthlyOf(s),0);
  const biggest=[...state.subs].sort((a,b)=>b.amount-a.amount)[0];
  $("#view-subs").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Active total</span><div class="value">${moneyHTML(subsMonthly())}<small>/mo</small></div><span class="delta">${money0(subsMonthly()*12)} per year</span></div>
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value">${state.subs.length}</div><span class="delta">${activeSubs().length} keeping · ${cancel.length} to cancel</span></div>
    <div class="card kpi savings"><span class="label">If you cancel marked</span><div class="value pos">${moneyHTML(saveM)}<small>/mo</small></div><span class="delta">${money0(saveM*12)} saved per year</span></div>
    <div class="card kpi"><span class="label">Biggest</span><div class="value">${moneyHTML(biggest.amount)}</div><span class="delta">${esc(biggest.name)}</span></div>
  </div>
  <div class="toolbar">
    <div class="segmented" role="group" aria-label="Filter subscriptions" id="subFilterSeg">
      ${[["all","All"],["keep","Keeping"],["cancel","Cancel"],["later","Decide later"]].map(([v,l])=>`<button class="${subFilter===v?"active":""}" data-filter="${v}" onclick="setSubFilter('${v}')">${l}</button>`).join("")}
    </div>
    <span class="spacer"></span>
    <div class="search-wrap">${icon("search")}<input class="input" placeholder="Search subscriptions" value="${esc(subQuery)}" oninput="subQuery=this.value;refreshSubList()"></div>
    <select class="input" aria-label="Sort subscriptions" onchange="subSort=this.value;refreshSubList()">
      <option value="next" ${subSort==="next"?"selected":""}>Next renewal</option>
      <option value="amount" ${subSort==="amount"?"selected":""}>Highest cost</option>
      <option value="name" ${subSort==="name"?"selected":""}>Name</option>
    </select>
    <button class="btn primary" onclick="editItem('sub')">${icon("plus")}Add</button>
  </div>
  <div class="card"><div class="list" id="subList">${subListHtml()}</div></div>
  <div class="card savings mt"><h2>Savings calculator</h2>
    <p class="sub">${cancel.length?`Cancelling ${cancel.map(s=>esc(s.name)).join(", ")} saves <b class="pos">${money(saveM)}/month</b> — that's <b class="pos">${money0(saveM*12)} a year</b>, or ${money0(saveM*12*5)} over five years before any investment returns.`:"Mark a subscription “Cancel” and I'll total up what you save."}</p>
  </div>`;
}
/* List-only refresh: search/filter/sort never re-render the view (no focus loss, no animation replay) */
function refreshSubList(){
  const el=$("#subList");if(el)el.innerHTML=subListHtml();
  $$("#subFilterSeg button").forEach(b=>b.classList.toggle("active",b.dataset.filter===subFilter));
}
function openSubDetail(id){
  const s=state.subs.find(x=>x.id===id);if(!s)return;const g=guideFor(s.name);
  const next=nextMonthly(s.next);
  openModal(s.name,`
    <div class="detail-head">
      <div class="avatar lg" style="--c:${colorFor(s.name)}">${initials(s.name)}</div>
      <div class="detail-amt"><strong>${moneyHTML(s.amount)}<small>/mo</small></strong>
      <span>${money0(yearlyOf(s))} per year · ${esc(s.category)}</span></div>
      ${duePill(next)}
    </div>
    <p class="sub">Renews <b>${dfmtY(next)}</b> (${relDay(next)}).${s.note?` ${esc(s.note)}.`:""}</p>
    <div class="detail-decide">
      <span class="field-label">Your call</span>
      <div class="segmented decide wide" role="group" aria-label="Decision for ${esc(s.name)}">
        <button class="${s.status==="keep"?"on-keep":""}" onclick="setStatus('${s.id}','keep',true)">Keep</button>
        <button class="${s.status==="later"?"on-later":""}" onclick="setStatus('${s.id}','later',true)">Decide later</button>
        <button class="${s.status==="cancel"?"on-cancel":""}" onclick="setStatus('${s.id}','cancel',true)">Cancel</button>
      </div>
    </div>
    <h3 class="detail-h">How to cancel</h3>
    <ol class="steps">${g.steps.map(x=>`<li>${x}</li>`).join("")}</ol>
    <div class="flex" style="margin-top:20px">
      <a class="btn primary" href="${g.url}" target="_blank" rel="noopener">Open cancellation page ${icon("arrowUR")}</a>
      <button class="btn" onclick="editItem('sub','${s.id}')">${icon("pencil")}Edit</button>
    </div>`);
}
function setSubFilter(v){subFilter=v;refreshSubList()}
function setStatus(id,status,fromDetail){
  const s=state.subs.find(x=>x.id===id),prev=s.status;
  if(prev===status)return;
  s.status=status;save();updateBadges();
  if(view==="subs")renderSubs();
  if(fromDetail)openSubDetail(id);
  toast(status==="cancel"?`${s.name} marked to cancel — saving ${money(monthlyOf(s))}/mo`:status==="keep"?`Keeping ${s.name}`:`${s.name}: decide later`,
    ()=>{s.status=prev;save();updateBadges();if(view==="subs")renderSubs();if(fromDetail&&modalDlg.open)openSubDetail(id)});
}
function cancelGuide(id){openSubDetail(id)}

/* ---------- Bills ---------- */
function renderBills(){
  const y=calCursor.getFullYear(),m=calCursor.getMonth();
  const first=new Date(y,m,1),start=new Date(y,m,1-first.getDay());
  const events={};
  const agenda=[];
  const add=(iso,label,cls,amt)=>{const d=dparse(iso);if(d.getFullYear()===y&&d.getMonth()===m){(events[iso]=events[iso]||[]).push({label,cls});agenda.push({iso,label,cls,amt})}};
  [...state.bills.map(b=>({...b,cls:""})),...state.subs.filter(s=>s.status!=="cancel").map(s=>({...s,cls:"sub"}))]
    .forEach(x=>{const base=dparse(x.next);const day=Math.min(base.getDate(),new Date(y,m+1,0).getDate());
      if(x.cycle==="yearly"&&base.getMonth()!==m)return;
      add(diso(new Date(y,m,day)),x.name,x.cls,x.amount)});
  let pay=dparse(state.income.next);
  while(pay<new Date(y,m,1))pay=new Date(pay.getTime()+14*864e5);
  while(pay.getMonth()===m&&pay.getFullYear()===y){add(diso(pay),"Payday — "+state.income.label,"pay",state.income.amount);pay=new Date(pay.getTime()+14*864e5)}
  let cells="";
  for(let i=0;i<42;i++){const d=new Date(start.getTime()+i*864e5),iso=diso(d),ev=events[iso]||[];
    cells+=`<div class="day ${d.getMonth()!==m?"out":""} ${iso===diso(TODAY)?"today":""}"><b>${d.getDate()}</b>
      ${ev.slice(0,3).map(e=>`<span class="cal-item ${e.cls}" title="${esc(e.label)}">${esc(e.label.split(" ")[0])}</span>`).join("")}
      ${ev.length>3?`<span class="cal-more">+${ev.length-3} more</span>`:""}</div>`}
  const monthTotal=[...state.bills,...activeSubs()].reduce((a,x)=>a+(x.cycle==="yearly"?(dparse(x.next).getMonth()===m?x.amount:0):monthlyOf(x)),0);
  const nextBill=[...state.bills].sort((a,b)=>nextMonthly(a.next).localeCompare(nextMonthly(b.next)))[0];
  $("#view-bills").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Due this month</span><div class="value">${money0(monthTotal)}</div><span class="delta">Bills + subscriptions</span></div>
    <div class="card kpi"><span class="label">Bills total</span><div class="value">${money0(billsMonthly())}<small>/mo</small></div><span class="delta">${state.bills.length} recurring bills</span></div>
    <div class="card kpi"><span class="label">Next bill</span><div class="value" style="font-size:20px;padding-top:3px">${esc(nextBill.name)}</div><span class="delta">${dfmt(nextMonthly(nextBill.next))} · ${relDay(nextMonthly(nextBill.next))} · ${money(nextBill.amount)}</span></div>
    <div class="card kpi"><span class="label">Next payday</span><div class="value">${dfmt(state.income.next)}</div><span class="delta pos">+${money(state.income.amount)}</span></div>
  </div>
  <div class="grid two">
    <div class="card">
      <div class="calendar-head">
        <button class="icon-btn plain" onclick="moveCal(-1)" aria-label="Previous month">${icon("chevL")}</button>
        <h2>${calCursor.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h2>
        <button class="icon-btn plain" onclick="moveCal(1)" aria-label="Next month">${icon("chevR")}</button>
      </div>
      <div class="cal">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}</div>
      <div class="cal-legend"><span><i></i>Bill</span><span><i class="sub"></i>Subscription</span><span><i class="pay"></i>Payday</span></div>
      <h3 class="detail-h">${calCursor.toLocaleDateString("en-US",{month:"long"})} agenda</h3>
      <div class="list agenda">${agenda.sort((a,b)=>a.iso.localeCompare(b.iso)).map(e=>`<div class="row">
        <span class="agenda-dot ${e.cls}"></span>
        <div class="row-main"><strong>${esc(e.label)}</strong><span>${dfmt(e.iso)} · ${relDay(e.iso)}</span></div>
        <div class="row-amt"><strong class="${e.cls==="pay"?"pos":""}">${e.cls==="pay"?"+":"−"}${moneyHTML(e.amt)}</strong></div></div>`).join("")
        ||emptyState("calendar","Nothing scheduled","No bills, renewals or paydays this month.")}</div>
    </div>
    <div class="card"><div class="card-head"><h2>All bills</h2>
      <button class="btn small primary right" onclick="editItem('bill')">${icon("plus")}Add bill</button></div>
      <div class="list">${[...state.bills].sort((a,b)=>nextMonthly(a.next).localeCompare(nextMonthly(b.next)))
        .map(b=>`<button type="button" class="row row-btn" onclick="editItem('bill','${b.id}')" aria-label="Edit ${esc(b.name)}">
          <span class="avatar" style="--c:${colorFor(b.name)}">${initials(b.name)}</span>
          <span class="row-main"><strong>${esc(b.name)}</strong><span>${dfmt(nextMonthly(b.next))} · ${relDay(nextMonthly(b.next))}${b.note?` · ${esc(b.note)}`:""}</span></span>
          ${duePill(nextMonthly(b.next))}
          <span class="row-amt"><strong>${moneyHTML(b.amount)}</strong><span>${b.cycle==="yearly"?"per year":"per month"}</span></span>
          <span class="row-chev">${icon("chevR")}</span></button>`).join("")}</div>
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
  const food=cats.find(c=>c[0]==="Food & drink")?.[1]||0;
  const foodDelta=food-fun;
  const foodNote=foodDelta>0?`Fun budget ${money0(fun)} — ${money0(foodDelta)} over already`
    :`Fun budget ${money0(fun)} — ${money0(-foodDelta)} of headroom left`;
  $("#view-spending").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Tracked this month</span><div class="value">${money0(total)}</div><span class="delta">Day ${day} of ${dim}</span></div>
    <div class="card kpi"><span class="label">Pacing to</span><div class="value ${pace>essentials+fun?"neg":""}">${money0(pace)}</div><span class="delta">Essentials + fun budget ${money0(essentials+fun)}</span></div>
    <div class="card kpi"><span class="label">Food &amp; drink</span><div class="value ${foodDelta>0?"warn":""}">${money0(food)}</div><span class="delta">${foodNote}</span></div>
    <div class="card kpi"><span class="label">Daily average</span><div class="value">${money0(total/Math.max(day,1))}</div><span class="delta">Across tracked categories</span></div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Categories</h2><p class="sub">Share of tracked spending</p>
      ${cats.map(([n,v],i)=>`<div class="budget-row"><div class="budget-head"><strong>${esc(n)}</strong><span>${money(v)} · ${Math.round(v/total*100)}%</span></div>
        <div class="bar"><i style="--c:${COLORS[i%COLORS.length]};--w:${v/total*100}%"></i></div></div>`).join("")||emptyState("receipt","No spending yet","Add a transaction to start tracking.")}
      <div class="budget-row"><div class="budget-head"><strong>Month progress</strong><span>${day} of ${dim} days</span></div>
        <div class="bar"><i style="--c:var(--info);--w:${day/dim*100}%"></i></div></div>
    </div>
    <div class="card"><div class="card-head"><h2>Transactions</h2>
      <button class="btn small primary right" onclick="editTxn()">${icon("plus")}Add</button></div>
      <div class="search-wrap" style="max-width:none;margin:8px 0 4px">${icon("search")}
        <input class="input" placeholder="Search transactions" value="${esc(txnQuery)}"
          oninput="txnQuery=this.value;refreshTxnList()"></div>
      <div class="list" id="txnList">${txnListHtml()}</div>
    </div>
  </div>`;
}
function txnListHtml(){
  let txns=[...state.txns].sort((a,b)=>b.date.localeCompare(a.date));
  if(txnQuery)txns=txns.filter(t=>(t.name+t.category).toLowerCase().includes(txnQuery.toLowerCase()));
  if(!txns.length)return emptyState("receipt","No transactions","Nothing matches that search.");
  return txns.map(t=>`<div class="row">
        <div class="avatar" style="--c:${colorFor(t.category)}">${initials(t.category)}</div>
        <div class="row-main"><strong>${esc(t.name)}</strong><span>${esc(t.category)} · ${dfmt(t.date)}</span></div>
        <div class="row-amt"><strong>−${moneyHTML(t.amount)}</strong></div>
        <button class="icon-btn plain" aria-label="Delete transaction" onclick="delTxn('${t.id}')">${icon("trash")}</button></div>`).join("");
}
function refreshTxnList(){const el=$("#txnList");if(el)el.innerHTML=txnListHtml()}
function delTxn(id){
  const i=state.txns.findIndex(t=>t.id===id),[gone]=state.txns.splice(i,1);
  save();renderSpending();
  toast("Transaction removed",()=>{state.txns.splice(i,0,gone);save();renderSpending()});
}
function editTxn(){
  openModal("Add transaction",`<form class="form" id="txnForm">
    <div class="field full"><label for="txName">Name</label><input class="input" id="txName" name="name" required placeholder="e.g. Groceries at Kroger"></div>
    <div class="field"><label for="txAmt">Amount ($)</label><input class="input" id="txAmt" name="amount" type="number" step="0.01" min="0" inputmode="decimal" required></div>
    <div class="field"><label for="txDate">Date</label><input class="input" id="txDate" name="date" type="date" value="${diso(TODAY)}" required></div>
    <div class="field full"><label for="txCat">Category</label><select class="input" id="txCat" name="category">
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
  const moves=[
    ["Cancel Rocket Money before Dec 17","Booper Money now does the tracking — that's $36/yr back.","Save $36/yr","green"],
    ["Identify the $7.37 Amazon charge","Separate from Prime — likely a Prime Video channel or Subscribe & Save.","Save $88/yr","amber"],
    ["Check Prime's price jump","$7.53 → $15.06 suggests the young-adult discount ended. Re-verify eligibility.","Save $90/yr","blue"],
    ["Reconcile the two Apple charges","$15.81 + $2.99 may overlap on iCloud storage.","Save up to $36/yr","violet"]
  ];
  $("#view-insights").innerHTML=`
  <div class="grid three mb">
    <div class="card kpi"><span class="label">Subscription burn</span><div class="value">${money0(yearlySubs)}<small>/yr</small></div><span class="delta">${Math.round(subsMonthly()/incomeMonthly()*100)}% of take-home pay</span></div>
    <div class="card kpi"><span class="label">Claude alone</span><div class="value">${claude?money0(yearlyOf(claude))+"<small>/yr</small>":"—"}</div><span class="delta">Your biggest subscription by far</span></div>
    <div class="card kpi savings"><span class="label">Easy wins</span><div class="value pos">${moneyHTML(state.subs.filter(s=>s.status==="cancel").reduce((a,s)=>a+monthlyOf(s),0))}<small>/mo</small></div><span class="delta">Already marked to cancel</span></div>
  </div>
  <div class="card"><h2>What Booper noticed</h2><p class="sub">Duplicates, price hikes, unknown charges and annual fees — checked against your tracked data.</p>
    ${al.map(alertHtml).join("")||emptyState("party","All clean","Nothing suspicious. Your subscriptions are in good shape.")}
  </div>
  <div class="card mt"><h2>Smart moves</h2><div class="list">
    ${moves.map(([t,b,pill,cls],i)=>`<div class="row"><div class="avatar" style="--c:${COLORS[i]}">${i+1}</div>
      <div class="row-main"><strong>${t}</strong><span>${b}</span></div>
      <span class="pill ${cls}">${pill}</span></div>`).join("")}
  </div></div>`;
}

/* ---------- Settings / forms ---------- */
function renderSettings(){
  const b=state.budget,total=b.investing+b.emergency+b.essentials+b.fun;
  $("#view-settings").innerHTML=`
  <div class="grid two-even">
    <div class="card"><h2>Budget rule</h2><p class="sub" style="margin-bottom:16px">How each paycheck splits. Currently totals <b class="${total===100?"pos":"neg"}">${total}%</b>.</p>
      <form class="form" id="budgetForm">
        ${[["investing","Investing"],["emergency","Emergency fund"],["essentials","Essentials"],["fun","Fun"]]
          .map(([k,l])=>`<div class="field"><label for="bg-${k}">${l}</label><div class="pct-wrap"><input class="input" id="bg-${k}" name="${k}" type="number" min="0" max="100" inputmode="numeric" value="${b[k]}"></div></div>`).join("")}
        <div class="field full"><button class="btn primary" type="submit">Save budget rule</button></div>
      </form></div>
    <div class="card"><h2>Appearance &amp; data</h2><p class="sub" style="margin-bottom:16px">Everything is stored only in this browser (localStorage).</p>
      <div class="flex">
        <button class="btn" onclick="toggleTheme()">${icon(state.theme==="dark"?"sun":"moon")}${state.theme==="dark"?"Light theme":"Dark theme"}</button>
        <button class="btn" onclick="exportData()">${icon("download")}Export backup</button>
        <button class="btn danger" onclick="resetData()">${icon("rotate")}Reset data</button>
      </div>
      <div class="alert"><div class="alert-icon green">${icon("lock")}</div><div class="alert-body"><strong>Private by design</strong>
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
    <div class="flex" style="margin-top:20px"><button class="btn danger" onclick="state=seed();save();applyTheme();closeModal();render();toast('Reset to seed data')">Yes, reset</button>
    <button class="btn" onclick="closeModal()">Keep my data</button></div>`);
}
function editItem(kind,id){
  const arr=kind==="sub"?state.subs:state.bills;
  const x=id?arr.find(i=>i.id===id):{name:"",amount:"",cycle:"monthly",next:diso(TODAY),category:"",note:"",status:"keep"};
  openModal(`${id?"Edit":"Add"} ${kind==="sub"?"subscription":"bill"}`,`<form class="form" id="itemForm">
    <div class="field full"><label for="itName">Name</label><input class="input" id="itName" name="name" required value="${esc(x.name)}" placeholder="e.g. Netflix"></div>
    <div class="field"><label for="itAmt">Amount ($)</label><input class="input" id="itAmt" name="amount" type="number" step="0.01" min="0" inputmode="decimal" required value="${x.amount}"></div>
    <div class="field"><label for="itCycle">Cycle</label><select class="input" id="itCycle" name="cycle">
      ${["monthly","yearly","weekly"].map(c=>`<option ${x.cycle===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field"><label for="itNext">Next charge</label><input class="input" id="itNext" name="next" type="date" required value="${x.next}"></div>
    <div class="field"><label for="itCat">Category</label><input class="input" id="itCat" name="category" value="${esc(x.category||"")}" placeholder="e.g. Entertainment"></div>
    <div class="field full"><label for="itNote">Note</label><input class="input" id="itNote" name="note" value="${esc(x.note||"")}" placeholder="Optional"></div>
    <div class="field full flex"><button class="btn primary" type="submit">${id?"Save changes":"Add"}</button>
    ${id?`<button class="btn danger" type="button" onclick="deleteItem('${kind}','${id}')">${icon("trash")}Delete</button>`:""}</div></form>`);
  $("#itemForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const data={name:f.get("name"),amount:+f.get("amount"),cycle:f.get("cycle"),next:f.get("next"),category:f.get("category")||"Other",note:f.get("note")};
    if(id)Object.assign(x,data);else arr.push({id:uid(),status:"keep",...data});
    save();closeModal();render();toast(id?"Saved":"Added")};
}
function deleteItem(kind,id){
  const arr=kind==="sub"?state.subs:state.bills;
  const i=arr.findIndex(x=>x.id===id),[gone]=arr.splice(i,1);
  save();closeModal();render();
  toast(`${gone.name} deleted`,()=>{arr.splice(i,0,gone);save();render()});
}

/* ---------- Shell ---------- */
const TITLES={dashboard:"Dashboard",subs:"Subscriptions",bills:"Bills",spending:"Spending",insights:"Insights",settings:"Settings"};
const RENDER={dashboard:renderDashboard,subs:renderSubs,bills:renderBills,spending:renderSpending,insights:renderInsights,settings:renderSettings};
function go(v){view=v;render();window.scrollTo({top:0,behavior:reducedMotion?"auto":"smooth"})}
function updateBadges(){
  const sb=$("#navSubBadge"),ib=$("#navInsightBadge");
  if(sb)sb.textContent=state.subs.length;
  if(ib)ib.textContent=alerts().length;
}
function render(){
  $$(".view").forEach(el=>el.classList.toggle("active",el.id==="view-"+view));
  $$("#nav button,#bottomNav button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("#viewTitle").textContent=TITLES[view];
  RENDER[view]();
  updateBadges();
}
function applyTheme(){
  document.documentElement.dataset.theme=state.theme;
  $("#themeBtn").innerHTML=icon(state.theme==="dark"?"sun":"moon");
  document.querySelector('meta[name="theme-color"]').content=state.theme==="dark"?"#0a0a0b":"#f7f7f8";
}
function toggleTheme(){state.theme=state.theme==="dark"?"light":"dark";save();applyTheme();if(view==="settings")renderSettings()}
$$("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon).replace(/^<span class="ic " aria-hidden="true">|<\/span>$/g,""));
$$("#nav button,#bottomNav button").forEach(b=>b.onclick=()=>go(b.dataset.view));
$("#themeBtn").onclick=toggleTheme;
$("#settingsBtn").onclick=()=>go("settings");
$("#quickAdd").onclick=()=>openModal("Add something",`<div class="quick-add">
  <button onclick="closeModal();editItem('sub')"><span class="qa-icon">${icon("refresh")}</span><span>Subscription<small>Recurring service you pay for</small></span><span class="chev">${icon("chevR")}</span></button>
  <button onclick="closeModal();editItem('bill')"><span class="qa-icon">${icon("calendar")}</span><span>Bill<small>Rent, utilities, loans, fees</small></span><span class="chev">${icon("chevR")}</span></button>
  <button onclick="closeModal();editTxn()"><span class="qa-icon">${icon("receipt")}</span><span>Transaction<small>One-off spending this month</small></span><span class="chev">${icon("chevR")}</span></button></div>`);
$("#todayLabel").textContent=TODAY.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
$("#sidePayday").textContent=dfmt(state.income.next);
$("#sidePaydaySub").innerHTML=`${esc(state.income.label)}<br>${money(state.income.amount)} ${state.income.frequency}`;
applyTheme();render();
