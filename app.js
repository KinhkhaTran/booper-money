"use strict";
/* Booper Money — original personal-finance dashboard. All data is local. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const money0=n=>"$"+Math.round(Number(n||0)).toLocaleString("en-US");
/* Dimmed-cents rendering for display amounts. Plain money() stays for toasts/sentences.
   Approximate amounts get a ~ prefix everywhere via amtHTML()/amtText(). */
const moneyHTML=(n,approx)=>{const v=Number(n||0),neg=v<0,[d,c]=Math.abs(v).toFixed(2).split(".");
  return `${approx?"~":""}${neg?"−":""}$${Number(d).toLocaleString("en-US")}<span class="cents">.${c}</span>`};
const amtHTML=x=>moneyHTML(x.amount,x.approx);
const amtText=x=>(x.approx?"~":"")+money(x.amount);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const TODAY=new Date(); TODAY.setHours(0,0,0,0);
const dparse=s=>{const[y,m,d]=String(s).split("-").map(Number);return new Date(y,m-1,d)};
const diso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dfmt=s=>dparse(s).toLocaleDateString("en-US",{month:"short",day:"numeric"});
const dfmtY=s=>dparse(s).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const daysUntil=s=>Math.round((dparse(s)-TODAY)/864e5);
const relDay=s=>{const d=daysUntil(s);return d<0?`${-d}d ago`:d===0?"today":d===1?"tomorrow":`in ${d} days`};
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Recurrence ----------
   anchorDay is the intended day-of-month; it clamps to month-end instead of
   drifting (Jan 31 -> Feb 28 -> Mar 31, never Mar 3). */
const dimOf=(y,m)=>new Date(y,m+1,0).getDate();
function anchorOf(x){return x.anchorDay||dparse(x.next).getDate()}
function monthlyOn(y,m,anchor){return new Date(y,m,Math.min(anchor,dimOf(y,m)))}
function nextOccurrence(x,from=TODAY){
  const base=dparse(x.next),anchor=anchorOf(x);
  if(x.cycle==="weekly"){
    let d=new Date(base);
    if(d<from)d=addDays(d,7*Math.ceil((from-d)/(7*864e5)));
    return diso(d);
  }
  if(x.cycle==="yearly"){
    let d=monthlyOn(from.getFullYear(),base.getMonth(),anchor);
    if(d<from)d=monthlyOn(from.getFullYear()+1,base.getMonth(),anchor);
    return diso(d);
  }
  let d=monthlyOn(from.getFullYear(),from.getMonth(),anchor);
  if(d<from)d=monthlyOn(from.getFullYear(),from.getMonth()+1,anchor);
  return diso(d);
}
/* All occurrence ISO dates in [start,end] inclusive. */
function occurrencesBetween(x,start,end){
  const out=[];let guard=0;
  let cur=nextOccurrence(x,start);
  while(dparse(cur)<=end&&guard++<400){
    out.push(cur);
    cur=nextOccurrence(x,addDays(dparse(cur),1));
  }
  return out;
}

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
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  rotate:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  party:'<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10.5"/><path d="m9.3 15.6 2.1 2.1"/><path d="M9.88 5.94A9 9 0 0 1 18.06 14.12"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'
};
const icon=(name,cls="")=>`<span class="ic ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||""}</svg></span>`;

/* Clay & cream categorical palette — tinted avatar chips, chart series */
const COLORS=["#c4704f","#7d8560","#d9a441","#c98a7d","#a9b183","#a5573a","#8a9a7b","#b08968","#7d6a8a"];
const colorFor=name=>COLORS[[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
/* Single-letter monogram */
const initials=name=>(name.replace(/[^A-Za-z]/g,"")[0]||"•").toUpperCase();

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

/* ---------- State: seed, migrate, persist ----------
   Lifecycle status: active | trial | review (unsure) | cancelling | cancelled.
   v1 used keep/later/cancel — migrate() maps them without wiping user data. */
const SCHEMA_VERSION=2;
function seed(){return{
  schemaVersion:SCHEMA_VERSION,
  theme:"light",
  budget:{investing:25,emergency:15,essentials:50,fun:10},
  income:{amount:3193.14,frequency:"biweekly",next:"2026-12-25",label:"Capital One payroll"},
  meta:{lastBackupAt:null,lastEditAt:null,icsGeneratedAt:null,icsStale:false,f2Theme:true},
  subs:[
    {id:uid(),name:"Claude (Anthropic)",amount:100,cycle:"monthly",next:"2026-12-16",category:"AI tools",status:"active",note:"Max plan",lastCharged:"2026-11-16"},
    {id:uid(),name:"EXOS Capital One Fitness",amount:25,cycle:"monthly",next:"2027-01-03",category:"Health",status:"active",note:"",lastCharged:"2026-12-03"},
    {id:uid(),name:"Apple",amount:15.81,cycle:"monthly",next:"2026-12-30",category:"Apple services",status:"review",note:"Possibly iCloud+ 2TB or a bundle — verify",lastCharged:"2026-11-30"},
    {id:uid(),name:"Amazon Prime",amount:15.06,cycle:"monthly",next:"2027-01-11",category:"Shopping",status:"review",note:"Price increased from $7.53 — student discount may have ended",flag:"price",lastCharged:"2026-12-11",
      priceHistory:[{date:"2026-11-11",amount:7.53},{date:"2026-12-11",amount:15.06}]},
    {id:uid(),name:"Splice",amount:13.70,cycle:"monthly",next:"2026-12-27",category:"Music production",status:"active",note:"",lastCharged:"2026-11-27"},
    {id:uid(),name:"Spotify",amount:13.70,cycle:"monthly",next:"2026-12-18",category:"Music",status:"active",note:"",lastCharged:"2026-11-18"},
    {id:uid(),name:"Amazon",amount:7.37,cycle:"monthly",next:"2027-01-10",category:"Shopping",status:"review",note:"Unknown — separate from Prime. Identify before renewing.",flag:"unknown",lastCharged:"2026-12-10"},
    {id:uid(),name:"Rocket Money",amount:3,cycle:"monthly",next:"2026-12-17",category:"Finance",status:"cancelling",note:"Redundant now that Booper Money tracks this",flag:"redundant",lastCharged:"2026-11-17",
      cancel:{markedAt:"2026-12-14",deadline:"2026-12-17",doneAt:null,confirmation:"",verifyBy:"2026-12-17"}},
    {id:uid(),name:"Apple iCloud",amount:2.99,cycle:"monthly",next:"2026-12-27",category:"Apple services",status:"review",note:"iCloud+ 200GB — check overlap with the $15.81 Apple charge",lastCharged:"2026-11-27"}
  ],
  bills:[
    {id:uid(),name:"Rent (Weinstein)",amount:1700,approx:true,cycle:"monthly",next:"2026-12-30",category:"Housing",note:"Last payment ~$1,699.88"},
    {id:uid(),name:"Capital One auto loan",amount:638.26,cycle:"monthly",next:"2026-12-23",category:"Auto",note:""},
    {id:uid(),name:"Tesla Insurance",amount:160.93,cycle:"monthly",next:"2027-01-13",category:"Auto",note:"Drops to $127.22 from Jan 13 (Safety Score 100)"},
    {id:uid(),name:"Dominion Energy",amount:80,approx:true,cycle:"monthly",next:"2027-01-07",category:"Utilities",note:"Varies with usage"},
    {id:uid(),name:"EDC layaway",amount:102,cycle:"monthly",next:"2026-12-18",category:"Events",note:"EDC Las Vegas passes"},
    {id:uid(),name:"Venture X annual fee",amount:395,cycle:"yearly",next:"2027-09-24",category:"Cards",note:"Paid Sep 24, 2026"},
    {id:uid(),name:"Sapphire annual fee",amount:95,cycle:"yearly",next:"2027-06-01",category:"Cards",note:"Paid Jun 1, 2026"}
  ],
  txns:[
    {id:uid(),name:"Food & drink (Dec 1–14 total)",amount:1364.54,category:"Food & drink",date:"2026-12-14",periodStart:"2026-12-01"},
    {id:uid(),name:"Tesla Insurance",amount:160.93,category:"Auto",date:"2026-12-13",fixedCost:true},
    {id:uid(),name:"Amazon Prime",amount:15.06,category:"Subscriptions",date:"2026-12-11",fixedCost:true},
    {id:uid(),name:"Dominion Energy",amount:80.44,category:"Utilities",date:"2026-12-07",fixedCost:true},
    {id:uid(),name:"EXOS Capital One Fitness",amount:25,category:"Health",date:"2026-12-03",fixedCost:true}
  ]
}}
const STATUS_MAP={keep:"active",later:"review",cancel:"cancelling"};
function migrate(s){
  if(!s||typeof s!=="object"||!Array.isArray(s.subs))return seed();
  const out={...seed(),...s};
  out.budget={...seed().budget,...(s.budget||{})};
  out.income={...seed().income,...(s.income||{})};
  out.meta={lastBackupAt:null,lastEditAt:null,icsGeneratedAt:null,icsStale:false,...(s.meta||{})};
  if(!out.meta.f2Theme){out.theme="light";out.meta.f2Theme=true}
  out.subs=(s.subs||[]).map(x=>{
    const sub={...x};
    if(STATUS_MAP[sub.status])sub.status=STATUS_MAP[sub.status];
    if(!sub.status)sub.status="active";
    if(!sub.anchorDay&&sub.next)sub.anchorDay=dparse(sub.next).getDate();
    if(sub.status==="cancelling"&&!sub.cancel)
      sub.cancel={markedAt:diso(TODAY),deadline:nextOccurrence(sub),doneAt:null,confirmation:"",verifyBy:nextOccurrence(sub)};
    if(sub.name==="Amazon Prime"&&!sub.priceHistory)
      sub.priceHistory=[{date:"2026-11-11",amount:7.53},{date:"2026-12-11",amount:sub.amount}];
    return sub;
  });
  out.bills=(s.bills||[]).map(x=>({approx:/approx/i.test(x.note||"")||undefined,...x,
    anchorDay:x.anchorDay||(x.next?dparse(x.next).getDate():1)}));
  const fixedNames=new Set([...out.subs.map(x=>x.name),...out.bills.map(x=>x.name)]);
  out.txns=(s.txns||[]).map(t=>{
    const txn={...t};
    if(txn.fixedCost===undefined&&fixedNames.has(txn.name))txn.fixedCost=true;
    if(/Food & drink \(Dec 1/.test(txn.name)&&!txn.periodStart)txn.periodStart="2026-12-01";
    return txn;
  });
  out.schemaVersion=SCHEMA_VERSION;
  return out;
}
let state;
try{state=migrate(JSON.parse(localStorage.getItem("booperMoneyV1")))}catch(e){state=seed()}
let persistRequested=false;
function save(isEdit=true){
  if(isEdit){
    state.meta.lastEditAt=new Date().toISOString();
    if(state.meta.icsGeneratedAt)state.meta.icsStale=true;
  }
  try{
    localStorage.setItem("booperMoneyV1",JSON.stringify(state));
  }catch(e){
    toast("Couldn't save — browser storage is full or blocked. Export a backup from Settings.");
    return false;
  }
  if(!persistRequested){
    persistRequested=true;
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  }
  return true;
}
function backupStale(){
  const{lastBackupAt,lastEditAt}=state.meta;
  if(!lastEditAt)return false;
  const edited=new Date(lastEditAt),now=Date.now();
  if(!lastBackupAt)return now-edited>14*864e5;
  return edited>new Date(lastBackupAt)&&now-new Date(lastBackupAt)>14*864e5;
}

/* ---------- Derived money math ---------- */
const monthlyOf=x=>x.cycle==="yearly"?x.amount/12:x.cycle==="weekly"?x.amount*52/12:x.amount;
const yearlyOf=x=>monthlyOf(x)*12;
const isLiveSub=s=>["active","trial","review"].includes(s.status);
const activeSubs=()=>state.subs.filter(isLiveSub);
const cancellingSubs=()=>state.subs.filter(s=>s.status==="cancelling");
const cancelledSubs=()=>state.subs.filter(s=>s.status==="cancelled");
const subsMonthly=()=>activeSubs().reduce((a,s)=>a+monthlyOf(s),0);
const billsMonthly=()=>state.bills.reduce((a,b)=>a+monthlyOf(b),0);
const incomeMonthly=()=>state.income.amount*26/12;
const pendingSaveM=()=>cancellingSubs().reduce((a,s)=>a+monthlyOf(s),0);
const savedSaveM=()=>cancelledSubs().reduce((a,s)=>a+monthlyOf(s),0);
let view="dashboard",subFilter="all",subSort="next",subQuery="",txnQuery="",
    calCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1),
    spendCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1),
    comingExpanded=false;

/* Payday cycle: next payday rolls forward by 14 days; last payday is 14 before. */
function payCycle(){
  let next=dparse(state.income.next);
  while(next<=TODAY)next=addDays(next,14);
  return{next,last:addDays(next,-14)};
}
/* Amount of a transaction falling in [start,end]; aggregate txns with
   periodStart..date are prorated by overlapping days. */
function txnAmountIn(t,start,end){
  const d=dparse(t.date);
  if(!t.periodStart)return d>=start&&d<=end?t.amount:0;
  const p0=dparse(t.periodStart);
  const o0=Math.max(p0,start),o1=Math.min(d,end);
  if(o1<o0)return 0;
  const totalDays=Math.round((d-p0)/864e5)+1,overlap=Math.round((o1-o0)/864e5)+1;
  return t.amount*overlap/totalDays;
}
/* Variable spending only — fixed-cost transactions (already counted as
   bills/subs) are excluded so nothing double-counts. */
function variableSpent(start,end){
  return state.txns.filter(t=>!t.fixedCost).reduce((a,t)=>a+txnAmountIn(t,start,end),0);
}
function fixedDueBefore(payday){
  const items=[];
  const consider=(x,kind)=>{
    occurrencesBetween(x,TODAY,addDays(payday,-1)).forEach(iso=>items.push({...x,kind,next:iso}));
  };
  activeSubs().forEach(s=>consider(s,"sub"));
  state.bills.forEach(b=>consider(b,"bill"));
  return items.sort((a,b)=>a.next.localeCompare(b.next));
}
/* Safe to spend until next payday =
   paycheck − savings rule (investing+emergency) − fixed due before payday
   − variable spent since last payday. Never clamped. */
function safeToSpend(){
  const{next,last}=payCycle();
  const paycheck=state.income.amount;
  const savingsPct=state.budget.investing+state.budget.emergency;
  const savings=paycheck*savingsPct/100;
  const fixedItems=fixedDueBefore(next);
  const fixed=fixedItems.reduce((a,x)=>a+x.amount,0);
  const variable=variableSpent(last,TODAY);
  const safe=paycheck-savings-fixed-variable;
  const daysLeft=Math.max(Math.round((next-TODAY)/864e5),1);
  return{paycheck,savingsPct,savings,fixed,fixedItems,variable,safe,
    perDay:safe/daysLeft,daysLeft,nextPayday:diso(next),lastPayday:diso(last)};
}
/* Upcoming charges — cancelling/cancelled subs are NOT normal charges;
   they surface as Needs-action rows instead. */
function upcoming(days=14){
  const end=addDays(TODAY,days);
  const items=[];
  const consider=(x,kind)=>occurrencesBetween(x,TODAY,end).forEach(iso=>items.push({...x,kind,next:iso}));
  activeSubs().forEach(s=>consider(s,"sub"));
  state.bills.forEach(b=>consider(b,"bill"));
  return items.sort((a,b)=>a.next.localeCompare(b.next));
}
function needsAction(){
  return cancellingSubs().map(s=>({sub:s,deadline:s.cancel?.deadline||nextOccurrence(s),
    missed:daysUntil(s.cancel?.deadline||nextOccurrence(s))<0&&!s.cancel?.doneAt}))
    .sort((a,b)=>a.deadline.localeCompare(b.deadline));
}
function alerts(){
  const a=[];
  needsAction().filter(n=>n.missed).forEach(n=>a.push({icon:"alert",cls:"red",
    title:`Cancel deadline missed: ${n.sub.name}`,
    body:`Deadline was ${dfmt(n.deadline)} and it isn't marked done — you may be charged ${amtText(n.sub)} on ${dfmt(nextOccurrence(n.sub))}. Cancel now and verify.`,id:n.sub.id}));
  state.subs.filter(s=>s.status==="trial"&&s.trialEndsAt&&daysUntil(s.trialEndsAt)<=7).forEach(s=>a.push({icon:"clock",cls:"red",
    title:`Trial ends ${relDay(s.trialEndsAt)}: ${s.name}`,
    body:`Converts to ${money(s.convertsTo||s.amount)}/mo on ${dfmt(s.trialEndsAt)} unless you cancel.`,id:s.id}));
  state.subs.forEach(s=>{
    if(s.status==="cancelled")return;
    if(s.flag==="price")a.push({icon:"trending",cls:"",title:`${s.name} price increased`,body:`Now ${money(s.amount)}/mo. ${s.note}. Renewing ${dfmt(nextOccurrence(s))} (${relDay(nextOccurrence(s))}).`,id:s.id});
    if(s.flag==="unknown")a.push({icon:"help",cls:"red",title:`Unknown charge: ${s.name} ${money(s.amount)}`,body:`${s.note} Next charge ${dfmt(nextOccurrence(s))}.`,id:s.id});
    if(s.flag==="redundant"&&s.status!=="cancelling")a.push({icon:"scissors",cls:"green",title:`Cancel candidate: ${s.name}`,body:`${money(s.amount)}/mo (${money0(yearlyOf(s))}/yr). ${s.note}. Renews ${dfmt(nextOccurrence(s))}.`,id:s.id});
  });
  const apples=state.subs.filter(s=>s.name.toLowerCase().includes("apple")&&s.status!=="cancelled");
  if(apples.length>1)a.push({icon:"copy",cls:"blue",title:"Two Apple charges",body:`${apples.map(s=>`${s.name} ${money(s.amount)}`).join(" + ")} = ${money(apples.reduce((x,s)=>x+s.amount,0))}/mo. Check for overlapping iCloud/storage plans.`});
  const mStart=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);
  const food=state.txns.filter(t=>t.category==="Food & drink"&&!t.fixedCost)
    .reduce((x,t)=>x+txnAmountIn(t,mStart,TODAY),0);
  const funBudget=incomeMonthly()*state.budget.fun/100;
  if(food>funBudget)a.push({icon:"alert",cls:"",title:"Food & drink pacing high",body:`${money(food)} so far this month vs a ${money0(funBudget)} fun budget (${state.budget.fun}% rule). Already ${money0(food-funBudget)} over.`});
  state.bills.filter(b=>b.cycle==="yearly").forEach(b=>a.push({icon:"calendar",cls:"blue",title:`${b.name}: ${money0(b.amount)}`,body:`Annual fee lands ${dfmtY(nextOccurrence(b))}. Set aside ${money(b.amount/12)}/mo so it never surprises you.`}));
  return a;
}
function categoryTotals(monthDate){
  const start=new Date(monthDate.getFullYear(),monthDate.getMonth(),1);
  const end=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0);
  const map={};
  state.txns.filter(t=>!t.fixedCost).forEach(t=>{
    const amt=txnAmountIn(t,start,end);
    if(amt>0)map[t.category]=(map[t.category]||0)+amt;
  });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}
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
    <text x="90" y="112" text-anchor="middle" fill="var(--text)" font-family="Georgia,serif" font-size="27" font-weight="700" letter-spacing="-.5">${money0(total)}</text></svg>`;
}
function duePill(next){
  const d=daysUntil(next);
  if(d>3)return"";
  return `<span class="pill due-pill ${d<=1?"red":"amber"}">${d<0?"Overdue":d===0?"Due today":d===1?"Tomorrow":"In "+d+" days"}</span>`;
}
function emptyState(iconName,title,body){
  return `<div class="empty"><div class="empty-icon">${icon(iconName)}</div><strong>${title}</strong><p>${body}</p></div>`;
}
function alertHtml(a){return `<div class="alert"><div class="alert-icon ${a.cls}">${icon(a.icon)}</div>
  <div class="alert-body"><strong>${esc(a.title)}</strong><p>${esc(a.body)}</p></div>
  ${a.id?`<button class="btn small" onclick="openSubDetail('${a.id}')">Review</button>`:""}</div>`}
function backupBanner(){
  if(!backupStale())return"";
  return `<div class="alert backup-banner"><div class="alert-icon">${icon("shield")}</div>
    <div class="alert-body"><strong>Back up your data</strong>
    <p>You've edited since your last backup${state.meta.lastBackupAt?` on ${dfmtY(state.meta.lastBackupAt.slice(0,10))}`:""} — over 14 days ago. Your data lives only in this browser.</p></div>
    <button class="btn small" onclick="exportData()">Export now</button></div>`;
}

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
  $("#modalTitle").textContent=title;$("#modalTitle").tabIndex=-1;
  $("#modalBody").innerHTML=html;
  if(!modalDlg.open)modalDlg.showModal();
  $("#modalBody").scrollTop=0;
  /* Focus the title, not the close button (no green ring on ✕) */
  requestAnimationFrame(()=>$("#modalTitle").focus({preventScroll:true}));
}
function closeModal(){if(modalDlg.open)modalDlg.close()}
$("#modalClose").innerHTML=icon("x");
$("#modalClose").onclick=closeModal;
modalDlg.addEventListener("click",e=>{if(e.target===modalDlg)closeModal()});
function countUp(el){
  const target=parseFloat(el.dataset.value),fmt=el.dataset.format==="money"?money:money0;
  const render=v=>{el.dataset.format==="money"?el.innerHTML=moneyHTML(v):el.textContent=fmt(v)};
  if(reducedMotion||!isFinite(target)){render(target);return}
  const dur=750,t0=performance.now();
  const tick=t=>{const p=Math.min((t-t0)/dur,1),e=1-Math.pow(1-p,3);
    el.textContent=(target<0?"−":"")+fmt(Math.abs(target*e));
    if(p<1)requestAnimationFrame(tick);else render(target)};
  requestAnimationFrame(tick);
}
function runCounters(scope){$$(scope+" .countup").forEach(countUp)}

/* ---------- Dashboard ---------- */
function comingRow(x){
  const when=dparse(x.next).toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"});
  const rel=relDay(x.next);
  const sub=x.cycle==="yearly"?"annual fee":`${money0(yearlyOf(x))} / yr`;
  return `<div class="coming-row">
    <span class="avatar" style="--c:${colorFor(x.name)}">${initials(x.name)}</span>
    <span class="coming-main"><strong>${esc(x.name)}</strong><small>${rel==="today"||rel==="tomorrow"?rel[0].toUpperCase()+rel.slice(1)+" · ":""}${when}</small></span>
    ${duePill(x.next)}
    <span class="coming-amt">−${amtHTML(x)}<small>${sub}</small></span>
  </div>`;
}
function comingHtml(up){
  if(!up.length)return emptyState("calendar","Nothing due","No charges between you and payday.");
  const shown=comingExpanded?up:up.slice(0,4);
  let html=shown.map(comingRow).join("");
  if(up.length>4)html+=`<button class="see-all" onclick="comingExpanded=!comingExpanded;renderDashboard()">${comingExpanded?"Show less":`See all ${up.length}`}</button>`;
  return html;
}
function needsActionHtml(excludeId){
  const na=needsAction().filter(n=>n.sub.id!==excludeId);
  if(!na.length)return"";
  return `<div class="needs-action"><div class="needs-head">${icon("alert")}Needs action</div>
    ${na.map(({sub:s,deadline,missed})=>`<button type="button" class="action-row ${missed?"missed":""}" onclick="openSubDetail('${s.id}')">
      <span class="avatar sm" style="--c:${colorFor(s.name)}">${initials(s.name)}</span>
      <span class="coming-main"><strong>Cancel ${esc(s.name)}</strong>
      <span class="action-sub">${s.cancel?.doneAt?`Cancelled — verify no charge by ${dfmt(s.cancel.verifyBy||deadline)}`
        :missed?`Deadline missed (${dfmt(deadline)}) — cancel now to stop the next ${amtText(s)} charge`
        :`By ${dfmt(deadline)} (${relDay(deadline)}) to avoid the ${amtText(s)} charge`}</span></span>
      <span class="pill ${missed?"red":"amber"}">${missed?"Missed":s.cancel?.doneAt?"Verify":relDay(deadline)}</span>
    </button>`).join("")}</div>`;
}
function openSafeBreakdown(){
  const s=safeToSpend();
  const row=(label,amt,cls="")=>`<div class="break-row"><span>${label}</span><strong class="${cls}">${amt}</strong></div>`;
  openModal("Safe to spend",`
    <p class="sub" style="margin-bottom:14px">Until payday on <b>${dfmtY(s.nextPayday)}</b> (${s.daysLeft} days). Tap any number's row in the app to change the inputs.</p>
    ${row(`Paycheck (${dfmt(s.lastPayday)})`,"+"+money(s.paycheck),"pos")}
    ${row(`Savings rule — investing ${state.budget.investing}% + emergency ${state.budget.emergency}%`,"−"+money(s.savings))}
    ${row(`Fixed due before payday (${s.fixedItems.length} charges)`,"−"+money(s.fixed))}
    ${s.fixedItems.map(x=>`<div class="break-row indent"><span>${esc(x.name)} · ${dfmt(x.next)}</span><span>${amtText(x)}</span></div>`).join("")}
    ${row(`Variable spent since ${dfmt(s.lastPayday)}`,"−"+money(s.variable))}
    <div class="break-row total"><span>Safe to spend</span><strong class="${s.safe<0?"neg":"pos"}">${s.safe<0?"−":""}${money(Math.abs(s.safe))}</strong></div>
    <p class="sub" style="margin-top:12px">That's <b>${s.perDay<0?"−":""}${money(Math.abs(s.perDay))}/day</b> for the next ${s.daysLeft} days. Cancelling-marked subscriptions don't count as fixed — they're in Needs action until verified.</p>`);
}
/* Dashboard month calendar — heat from daily variable transactions only
   (aggregate period totals are not broken into fake daily values);
   dots mark bills/renewals/deadlines due that day. */
function monthCalendarHtml(food){
  const y=TODAY.getFullYear(),m=TODAY.getMonth();
  const mStart=new Date(y,m,1),mEnd=new Date(y,m+1,0),dim=mEnd.getDate();
  const daily={};
  state.txns.filter(t=>!t.fixedCost&&!t.periodStart).forEach(t=>{
    const d=dparse(t.date);
    if(d>=mStart&&d<=mEnd)daily[t.date]=(daily[t.date]||0)+t.amount;
  });
  const maxDay=Math.max(0,...Object.values(daily));
  const due=new Set();
  const mark=(x)=>occurrencesBetween(x,TODAY>mStart?TODAY:mStart,mEnd).forEach(iso=>due.add(iso));
  state.bills.forEach(mark);activeSubs().forEach(mark);
  cancellingSubs().forEach(s=>{const d=s.cancel?.deadline;if(d&&dparse(d)>=TODAY&&dparse(d)<=mEnd)due.add(d)});
  let cells="";
  for(let i=0;i<mStart.getDay();i++)cells+='<div class="mday blank"></div>';
  for(let d=1;d<=dim;d++){
    const iso=diso(new Date(y,m,d)),amt=daily[iso]||0;
    let cls="";
    if(iso===diso(TODAY))cls="today";
    else if(amt>0&&maxDay>0){const r=amt/maxDay;cls=r<=.33?"s1":r<=.66?"s2":r<=.85?"s3":"s4"}
    else if(d>TODAY.getDate())cls="future";
    cells+=`<div class="mday ${cls}" ${amt?`title="${money(amt)} spent"`:""}><span>${d}</span><span class="dots">${due.has(iso)?"<i></i>":""}</span></div>`;
  }
  const monthName=TODAY.toLocaleDateString("en-US",{month:"long"});
  const nextCharge=upcoming(60)[0];
  const heaviest=Object.entries(daily).sort((a,b)=>b[1]-a[1])[0];
  const note=heaviest
    ?`<b>Heaviest day: ${dfmt(heaviest[0])}</b> at ${money(heaviest[1])} of variable spending.${nextCharge?` Next charge: ${esc(nextCharge.name)}, ${relDay(nextCharge.next)}.`:""}`
    :`Daily spending isn't broken out yet — add transactions and heavier days will shade darker.${nextCharge?` Next charge: <b>${esc(nextCharge.name)}</b>, ${relDay(nextCharge.next)}.`:""}`;
  return `<h2 class="sec">${monthName}, so far</h2>
  <div class="sub2">${maxDay>0?"Darker days were heavier spending days":"A dot marks a bill coming due"}</div>
  <div class="calcard">
    <div class="calhead"><b>${monthName} ${y}</b><span class="num">${food>0?money(food)+" on food":money0(variableSpent(mStart,TODAY))+" variable"}</span></div>
    <div class="calsub">A dot marks a bill coming due</div>
    <div class="dow-row">${["S","M","T","W","T","F","S"].map(d=>`<div>${d}</div>`).join("")}</div>
    <div class="month-cal">${cells}</div>
    <div class="cal-legend2">
      ${maxDay>0?`<span><i style="background:var(--olive-soft)"></i>light</span>
      <span><i style="background:var(--ochre-soft)"></i>medium</span>
      <span><i style="background:var(--clay-soft)"></i>heavy</span>`:""}
      <span><i style="background:var(--ink)"></i>bill due</span>
      <span><i style="background:var(--clay)"></i>today</span></div>
    <div class="calnote">${note}</div>
  </div>`;
}
function renderDashboard(){
  const s=safeToSpend();
  const subs=subsMonthly(),bills=billsMonthly();
  const mStart=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);
  const mEnd=new Date(TODAY.getFullYear(),TODAY.getMonth()+1,0);
  const spent=variableSpent(mStart,TODAY);
  const food=state.txns.filter(t=>t.category==="Food & drink"&&!t.fixedCost)
    .reduce((x,t)=>x+txnAmountIn(t,mStart,TODAY),0);
  const funBudget=incomeMonthly()*state.budget.fun/100;
  const foodPct=funBudget?food/funBudget*100:0;
  const daysLeftMonth=mEnd.getDate()-TODAY.getDate();
  const al=alerts();
  const cats=topCats(categoryTotals(TODAY)),catTotal=cats.reduce((a,[,v])=>a+v,0)||1;
  const perCheck=state.income.amount;
  const buckets=[
    ["Investing",state.budget.investing,"#7d8560"],["Emergency fund",state.budget.emergency,"#a9b183"],
    ["Essentials",state.budget.essentials,"#c4704f"],["Fun",state.budget.fun,"#d9a441"]];
  const over=s.safe<0;
  const status=over?["OVER","over"]:s.safe<s.paycheck*.15?["TIGHT","tight"]:["ON TRACK ✓",""];
  /* Paycheck split bar: savings rule + fixed + spent + safe, scaled to fit */
  const seg=[["Invest "+state.budget.investing+"%",state.budget.investing,"#7d8560"],
    ["Emerg. "+state.budget.emergency+"%",state.budget.emergency,"#a9b183"],
    ["Fixed",s.fixed/s.paycheck*100,"#fdfaf2"],
    ["Spent",s.variable/s.paycheck*100,"#c98a7d"],
    ["Safe",Math.max(s.safe,0)/s.paycheck*100,"#d9a441"]];
  const segTotal=seg.reduce((a,[,v])=>a+v,0)||1;
  const heroNum=moneyHTML(Math.abs(s.safe)).replace("$",'<span class="dollar">$</span>');
  /* Ticker marquee: one sequence of stats, repeated so each half of the
     track is wider than the pill; CSS slides the track -50% and loops. */
  const tickSeq=(hidden)=>`<div class="ticker-seq"${hidden?' aria-hidden="true"':""}>${[
    `PAYCHECK <b class="o num">${money(s.paycheck)}</b>`,
    `SUBS <b class="y num">${money(subs)}/mo</b>`,
    `SAVING <b class="c">${s.savingsPct}%</b>`,
    `${over?"OVER":"SAFE"} <b class="o num">${money(Math.abs(s.perDay))}/day</b>`,
    `NEXT PAYDAY <b class="y">${dfmt(s.nextPayday)}</b>`,
    `BILLS <b class="c num">${money0(bills)}/mo</b>`,
    `FOOD <b class="o num">${money0(food)}</b> this month`,
  ].map(t=>`<span class="tick">${t}</span><span class="tick-sep" aria-hidden="true">✦</span>`).join("")}</div>`;
  const tickGroup=(hidden)=>`<div class="ticker-group"${hidden?' aria-hidden="true"':""}>${tickSeq(hidden)}${tickSeq(true)}</div>`;
  /* One thing to do: nearest cancel deadline / trial end */
  const action=needsAction().find(n=>!n.sub.cancel?.doneAt)
    ||state.subs.filter(x=>x.status==="trial"&&x.trialEndsAt)
      .sort((a,b)=>a.trialEndsAt.localeCompare(b.trialEndsAt))
      .map(x=>({sub:x,deadline:x.trialEndsAt,missed:daysUntil(x.trialEndsAt)<0}))[0];
  $("#view-dashboard").innerHTML=`
  ${backupBanner()}
  <button type="button" class="card hero" onclick="openSafeBreakdown()" aria-label="Safe to spend breakdown">
    <span class="sticker ${status[1]}">${status[0].replace(" ","<br>")}</span>
    <span class="hero-kicker">${over?"Over budget until":"Safe to spend until"} ${dfmt(s.nextPayday)}
      <small>payday in ${s.daysLeft} day${s.daysLeft===1?"":"s"}</small></span>
    <span class="hero-big">${over?"−":""}${heroNum}</span>
    <span class="hero-sub">that's <b>${over?"−":""}${money(Math.abs(s.perDay))} / day</b></span>
    <span class="split">${seg.map(([,v,c])=>`<div style="width:${v/segTotal*100}%;background:${c}"></div>`).join("")}</span>
    <span class="splitlab">${seg.map(([l,,c])=>`<span><i style="background:${c}"></i>${l}</span>`).join("")}</span>
    <span class="paynote">From your ${money(s.paycheck)} paycheck · ${money0(s.variable)} spent since ${dfmt(s.lastPayday)} · ${money0(s.fixed)} fixed still due</span>
  </button>
  <div class="ticker"><div class="ticker-track">${tickGroup(false)}${tickGroup(true)}</div></div>
  ${action?`<h2 class="sec">One thing to do</h2>
  <div class="sub2">${action.missed?"Deadline missed —":"Before"} ${dparse(action.deadline).toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})}</div>
  <div class="action-card"><span class="tag">Saves ${money0(yearlyOf(action.sub))} a year</span>
    <h3>Cancel ${esc(action.sub.name)}</h3>
    <p>Kill it before the ${amtText(action.sub)} charge hits on ${dfmt(nextOccurrence(action.sub))}.${action.sub.name==="Rocket Money"?" You're literally using its replacement right now.":""}</p>
    <button class="btn primary" onclick="openSubDetail('${action.sub.id}')">Cancel it now</button></div>`:""}
  <h2 class="sec">Coming up <small>until payday · ${money0(s.fixed)}</small></h2>
  <div class="sub2">${s.fixedItems.length} charge${s.fixedItems.length===1?"":"s"} between you and payday</div>
  <div class="card" style="padding-top:6px;padding-bottom:6px">
    ${needsActionHtml(action?action.sub.id:null)}
    <div class="coming-list">${comingHtml(s.fixedItems)}</div>
  </div>
  ${monthCalendarHtml(food)}
  <h2 class="sec">This month</h2>
  <div class="sub2">Where ${TODAY.toLocaleDateString("en-US",{month:"long"})} is going</div>
  <div class="duo">
    <div class="tile"><div class="t">Food &amp; drink</div>
      <div><div class="big num">${money(food)}</div>
      <div class="foodbar"><i style="width:${Math.min(foodPct,100)}%"></i></div>
      <small>${Math.round(foodPct)}% of your ${money0(funBudget)} fun budget, with ${daysLeftMonth} days to go</small></div></div>
    <div class="tile"><div class="t">Subscriptions</div>
      <div><div class="big num">${money(subs)}</div>
      <div class="subdots">${activeSubs().map((x,i)=>`<i style="background:${COLORS[i%COLORS.length]}"></i>`).join("")}</div>
      <small>a month across ${activeSubs().length} services — ${money0(subs*12)} a year</small></div></div>
  </div>
  <div class="grid three mt">
    <div class="card kpi"><span class="label">Bills</span><div class="value">${money0(bills)}<small>/mo</small></div><span class="delta">Rent, auto, insurance &amp; more</span></div>
    <div class="card kpi"><span class="label">Spent this month</span><div class="value">${money0(spent)}</div><span class="delta">Variable only — fixed bills counted separately</span></div>
    <div class="card kpi savings"><span class="label">Cancel savings</span><div class="value pos">${moneyHTML(savedSaveM())}<small>/mo saved</small></div><span class="delta">${money(pendingSaveM())}/mo pending verification</span></div>
  </div>
  <div class="grid two mt">
    <div class="card"><h2>Spending by category</h2><p class="sub">${TODAY.toLocaleDateString("en-US",{month:"long"})} variable spending</p>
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
}

/* ---------- Subscriptions ---------- */
const STATUS_BADGE={
  active:'<span class="pill green">Keeping</span>',
  trial:'<span class="pill blue">Trial</span>',
  review:'<span class="pill amber">Unsure</span>',
  cancelling:'<span class="pill red">Cancelling</span>',
  cancelled:'<span class="pill">Cancelled</span>'
};
function subRowHtml(s){
  const next=nextOccurrence(s);
  const meta=s.status==="trial"&&s.trialEndsAt?`Trial ends ${dfmt(s.trialEndsAt)} (${relDay(s.trialEndsAt)})`
    :s.status==="cancelled"?`Cancelled${s.cancel?.doneAt?` ${dfmt(s.cancel.doneAt)}`:""}`
    :s.status==="cancelling"?`Cancel by ${dfmt(s.cancel?.deadline||next)} (${relDay(s.cancel?.deadline||next)})`
    :`${esc(s.category)} · ${dfmt(next)} (${relDay(next)})`;
  return `<button type="button" class="sub-row ${s.status==="cancelled"?"is-cancel":""}" onclick="openSubDetail('${s.id}')" aria-label="${esc(s.name)}, ${amtText(s)} per month. View details">
      <span class="avatar" style="--c:${colorFor(s.name)}">${initials(s.name)}</span>
      <span class="sub-main">
        <span class="sub-title"><strong>${esc(s.name)}</strong>${s.flag?`<span class="pill ${s.flag==="unknown"?"red":"amber"}">${s.flag}</span>`:""}</span>
        <span class="sub-meta">${meta}</span>
      </span>
      <span class="sub-amt"><strong>${amtHTML(s)}</strong><span>/mo</span></span>
      ${STATUS_BADGE[s.status]||""}
      <span class="row-chev">${icon("chevR")}</span>
    </button>`;
}
function subListHtml(){
  let list=[...state.subs];
  if(subFilter!=="all")list=list.filter(s=>subFilter==="active"?["active","trial"].includes(s.status):s.status===subFilter);
  if(subQuery)list=list.filter(s=>(s.name+s.category).toLowerCase().includes(subQuery.toLowerCase()));
  list.sort((a,b)=>subSort==="amount"?b.amount-a.amount:subSort==="name"?a.name.localeCompare(b.name):nextOccurrence(a).localeCompare(nextOccurrence(b)));
  if(!list.length)return emptyState("search","No matches","No subscriptions match that filter.");
  return list.map(subRowHtml).join("");
}
function renderSubs(){
  const cancelling=cancellingSubs(),cancelled=cancelledSubs();
  const biggest=[...state.subs].sort((a,b)=>b.amount-a.amount)[0];
  $("#view-subs").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Active total</span><div class="value">${moneyHTML(subsMonthly())}<small>/mo</small></div><span class="delta">${money0(subsMonthly()*12)} per year</span></div>
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value">${state.subs.length}</div><span class="delta">${activeSubs().length} keeping · ${cancelling.length} cancelling</span></div>
    <div class="card kpi savings"><span class="label">Saved (verified)</span><div class="value pos">${moneyHTML(savedSaveM())}<small>/mo</small></div><span class="delta">${money(pendingSaveM())}/mo pending · ${money0((savedSaveM()+pendingSaveM())*12)}/yr total</span></div>
    <div class="card kpi"><span class="label">Biggest</span><div class="value">${biggest?amtHTML(biggest):"—"}</div><span class="delta">${biggest?esc(biggest.name):""}</span></div>
  </div>
  ${cancelling.length?`<div class="card cancelling-card mb"><div class="needs-head">${icon("scissors")}Cancelling</div>
    <div class="list">${needsAction().map(({sub:s,deadline,missed})=>`
      <button type="button" class="action-row ${missed?"missed":""}" onclick="openSubDetail('${s.id}')">
        <span class="avatar sm" style="--c:${colorFor(s.name)}">${initials(s.name)}</span>
        <span class="coming-main"><strong>${esc(s.name)}</strong>
        <span class="action-sub">${s.cancel?.doneAt?`Cancelled ${dfmt(s.cancel.doneAt)} — verify no charge by ${dfmt(s.cancel.verifyBy||deadline)}`
          :missed?`Deadline missed ${dfmt(deadline)} — cancel now`
          :`Cancel by ${dfmt(deadline)} to avoid the ${amtText(s)} charge`}</span></span>
        <span class="pill ${missed?"red":s.cancel?.doneAt?"blue":"amber"}">${missed?"Missed":s.cancel?.doneAt?"Verify":relDay(deadline)}</span>
        <span class="coming-amt">${amtHTML(s)}<small>/mo</small></span>
      </button>`).join("")}</div></div>`:""}
  <div class="toolbar">
    <div class="segmented" role="group" aria-label="Filter subscriptions" id="subFilterSeg">
      ${[["all","All"],["active","Keeping"],["review","Unsure"],["cancelling","Cancelling"],["cancelled","Cancelled"]].map(([v,l])=>`<button class="${subFilter===v?"active":""}" data-filter="${v}" onclick="setSubFilter('${v}')">${l}</button>`).join("")}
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
    <p class="sub">${cancelling.length||cancelled.length
      ?`Verified cancelled saves <b class="pos">${money(savedSaveM())}/month</b>; cancelling in progress adds <b class="pos">${money(pendingSaveM())}/month</b> once verified — <b class="pos">${money0((savedSaveM()+pendingSaveM())*12)} a year</b> combined.`
      :"Mark a subscription “Cancel it” and I'll track it through verification."}</p>
  </div>`;
}
function refreshSubList(){
  const el=$("#subList");if(el)el.innerHTML=subListHtml();
  $$("#subFilterSeg button").forEach(b=>b.classList.toggle("active",b.dataset.filter===subFilter));
}
function priceHistoryHtml(s){
  if(!s.priceHistory||s.priceHistory.length<2)return"";
  const max=Math.max(...s.priceHistory.map(p=>p.amount));
  return `<h3 class="detail-h">Price history</h3><div class="price-strip">
    ${s.priceHistory.map(p=>`<div class="price-pt"><span class="price-bar" style="height:${Math.max(14,p.amount/max*44)}px"></span>
      <strong>${money(p.amount)}</strong><span>${dfmt(p.date)}</span></div>`).join("")}
  </div>`;
}
function cancelChecklistHtml(s){
  const g=guideFor(s.name),c=s.cancel||{};
  const step=(done,label,inner)=>`<li class="check-step ${done?"done":""}">
    <span class="check-box">${done?icon("check"):""}</span>
    <span class="check-main"><strong>${label}</strong>${inner||""}</span></li>`;
  return `<h3 class="detail-h">Cancellation checklist</h3>
  <ol class="checklist">
    ${step(!!c.doneAt,"Open the cancellation page",
      `<span class="check-sub">${g.steps.map(x=>x.replace(/<[^>]+>/g,"")).join(" ")}</span>
       <a class="btn small" href="${g.url}" target="_blank" rel="noopener">Open cancellation page ${icon("arrowUR")}</a>`)}
    ${step(!!c.doneAt,"I cancelled it",
      c.doneAt?`<span class="check-sub">Done ${dfmtY(c.doneAt)}${c.confirmation?` · confirmation ${esc(c.confirmation)}`:""}</span>`
      :`<span class="check-sub">Then record it here so savings count as pending, not lost.</span>
        <span class="confirm-row"><input class="input" id="confirmNum" placeholder="Confirmation # (optional)" aria-label="Confirmation number">
        <button class="btn primary small" onclick="markCancelled('${s.id}')">I cancelled it</button></span>`)}
    ${step(s.status==="cancelled","Verified no charge",
      s.status==="cancelled"?`<span class="check-sub">Verified — ${money(monthlyOf(s))}/mo counts as saved.</span>`
      :`<span class="check-sub">After ${dfmt(c.verifyBy||nextOccurrence(s))}, check your statement. No charge = verified savings.</span>
        <button class="btn small" ${c.doneAt?"":"disabled"} onclick="verifyCancelled('${s.id}')">Verified — no charge</button>`)}
  </ol>`;
}
function openSubDetail(id){
  const s=state.subs.find(x=>x.id===id);if(!s)return;const g=guideFor(s.name);
  const next=nextOccurrence(s);
  const headline=s.status==="cancelling"
    ?`<p class="detail-headline ${daysUntil(s.cancel?.deadline||next)<0&&!s.cancel?.doneAt?"neg":""}">Cancel by ${dfmt(s.cancel?.deadline||next)} to avoid the ${amtText(s)} charge on ${dfmt(next)}</p>`
    :s.status==="trial"&&s.trialEndsAt
    ?`<p class="detail-headline">Trial ends ${dfmt(s.trialEndsAt)} (${relDay(s.trialEndsAt)}) — converts to ${money(s.convertsTo||s.amount)}/mo</p>`
    :s.status==="cancelled"
    ?`<p class="detail-headline pos">Cancelled — saving ${money(monthlyOf(s))}/mo, verified</p>`:"";
  const accessUntil=s.accessUntil||(s.status==="cancelling"||s.status==="cancelled"?next:null);
  const primary=s.status==="cancelling"&&!s.cancel?.doneAt
    ?`<a class="btn primary detail-primary" href="${g.url}" target="_blank" rel="noopener">Open cancellation page ${icon("arrowUR")}</a>`
    :s.status==="cancelling"
    ?`<button class="btn primary detail-primary" onclick="verifyCancelled('${s.id}')">Verified — no charge</button>`
    :s.status==="trial"
    ?`<button class="btn primary detail-primary" onclick="setStatus('${s.id}','cancelling',true)">Cancel before trial ends</button>`:"";
  openModal(s.name,`
    <div class="detail-head">
      <div class="avatar lg" style="--c:${colorFor(s.name)}">${initials(s.name)}</div>
      <div class="detail-amt"><strong>${amtHTML(s)}<small>/mo</small></strong>
      <span class="yearly">${money0(yearlyOf(s))} per year</span><span> · ${esc(s.category)}</span></div>
      <button class="btn small ghost" onclick="editItem('sub','${s.id}')">Edit</button>
    </div>
    ${headline}
    <p class="sub">${s.status==="cancelled"?"":`Renews <b>${dfmtY(next)}</b> (${relDay(next)}). `}
      ${s.lastCharged?`Last charged ${dfmtY(s.lastCharged)}. `:""}
      ${accessUntil?`Access until <b>${dfmtY(accessUntil)}</b>. `:""}
      ${s.note?esc(s.note)+".":""}</p>
    <div class="detail-decide">
      <span class="field-label">Your call</span>
      <div class="segmented decide wide" role="group" aria-label="Decision for ${esc(s.name)}">
        <button class="${s.status==="active"||s.status==="trial"?"on-keep":""}" onclick="setStatus('${s.id}','active',true)">Keep</button>
        <button class="${s.status==="review"?"on-later":""}" onclick="setStatus('${s.id}','review',true)">Unsure</button>
        <button class="${s.status==="cancelling"||s.status==="cancelled"?"on-cancel":""}" onclick="setStatus('${s.id}','cancelling',true)">Cancel it</button>
      </div>
    </div>
    ${priceHistoryHtml(s)}
    ${s.status==="cancelling"||s.status==="cancelled"?cancelChecklistHtml(s):`
      <h3 class="detail-h">How to cancel</h3>
      <ol class="steps">${g.steps.map(x=>`<li>${x}</li>`).join("")}</ol>`}
    ${primary?`<div class="detail-actions">${primary}</div>`:""}`);
}
function setSubFilter(v){subFilter=v;refreshSubList()}
function setStatus(id,status,fromDetail){
  const s=state.subs.find(x=>x.id===id),prev=s.status,prevCancel=s.cancel?{...s.cancel}:null;
  if(prev===status)return;
  s.status=status;
  if(status==="cancelling"){
    const next=nextOccurrence(s);
    s.cancel={markedAt:diso(TODAY),deadline:s.trialEndsAt&&daysUntil(s.trialEndsAt)>=0?s.trialEndsAt:next,
      doneAt:null,confirmation:"",verifyBy:next};
    s.accessUntil=next;
  }
  save();updateBadges();
  if(view==="subs")renderSubs();if(view==="dashboard")renderDashboard();
  if(fromDetail)openSubDetail(id);
  toast(status==="cancelling"?`${s.name}: cancel by ${dfmt(s.cancel.deadline)} — ${money(monthlyOf(s))}/mo pending`
    :status==="active"?`Keeping ${s.name}`:`${s.name}: unsure — decide before ${dfmt(nextOccurrence(s))}`,
    ()=>{s.status=prev;s.cancel=prevCancel;save();updateBadges();
      if(view==="subs")renderSubs();if(view==="dashboard")renderDashboard();
      if(fromDetail&&modalDlg.open)openSubDetail(id)});
}
function markCancelled(id){
  const s=state.subs.find(x=>x.id===id);
  s.cancel=s.cancel||{markedAt:diso(TODAY),deadline:nextOccurrence(s),verifyBy:nextOccurrence(s)};
  s.cancel.doneAt=diso(TODAY);
  s.cancel.confirmation=($("#confirmNum")?.value||"").trim();
  s.accessUntil=s.accessUntil||nextOccurrence(s);
  save();updateBadges();openSubDetail(id);
  if(view==="subs")renderSubs();if(view==="dashboard")renderDashboard();
  toast(`${s.name} cancelled — verify no charge after ${dfmt(s.cancel.verifyBy)}`);
}
function verifyCancelled(id){
  const s=state.subs.find(x=>x.id===id),prev=s.status;
  s.status="cancelled";
  if(s.cancel&&!s.cancel.doneAt)s.cancel.doneAt=diso(TODAY);
  save();updateBadges();openSubDetail(id);
  if(view==="subs")renderSubs();if(view==="dashboard")renderDashboard();
  toast(`Verified — ${money(monthlyOf(s))}/mo saved`,()=>{
    s.status=prev;save();updateBadges();openSubDetail(id);
    if(view==="subs")renderSubs();if(view==="dashboard")renderDashboard()});
}

/* ---------- Bills ---------- */
function renderBills(){
  const y=calCursor.getFullYear(),m=calCursor.getMonth();
  const first=new Date(y,m,1),start=new Date(y,m,1-first.getDay());
  const mStart=first,mEnd=new Date(y,m+1,0);
  const events={},agenda=[];
  const add=(iso,label,cls,amt,approx)=>{(events[iso]=events[iso]||[]).push({label,cls});
    agenda.push({iso,label,cls,amt,approx})};
  state.bills.forEach(b=>occurrencesBetween(b,mStart,mEnd)
    .forEach(iso=>add(iso,b.name,"",b.amount,b.approx)));
  activeSubs().forEach(s=>occurrencesBetween(s,mStart,mEnd)
    .forEach(iso=>add(iso,s.name,"sub",s.amount,s.approx)));
  cancellingSubs().forEach(s=>{
    const d=s.cancel?.deadline;
    if(d&&dparse(d)>=mStart&&dparse(d)<=mEnd)add(d,`Cancel ${s.name} by`,"cancel",s.amount,s.approx);
  });
  state.subs.filter(s=>s.status==="trial"&&s.trialEndsAt).forEach(s=>{
    if(dparse(s.trialEndsAt)>=mStart&&dparse(s.trialEndsAt)<=mEnd)
      add(s.trialEndsAt,`${s.name} trial ends`,"cancel",s.convertsTo||s.amount,s.approx);
  });
  let pay=payCycle().last;
  while(pay<mStart)pay=addDays(pay,14);
  while(pay<=mEnd){add(diso(pay),"Payday — "+state.income.label,"pay",state.income.amount);pay=addDays(pay,14)}
  let cells="";
  for(let i=0;i<42;i++){const d=new Date(start.getTime()+i*864e5),iso=diso(d),ev=events[iso]||[];
    cells+=`<div class="day ${d.getMonth()!==m?"out":""} ${iso===diso(TODAY)?"today":""}"><b>${d.getDate()}</b>
      ${ev.slice(0,3).map(e=>`<span class="cal-item ${e.cls}" title="${esc(e.label)}">${esc(e.label.split(" ")[0])}</span>`).join("")}
      ${ev.length>3?`<span class="cal-more">+${ev.length-3} more</span>`:""}</div>`}
  const monthTotal=agenda.filter(e=>e.cls!=="pay"&&e.cls!=="cancel").reduce((a,e)=>a+e.amt,0);
  const nextBill=[...state.bills].sort((a,b)=>nextOccurrence(a).localeCompare(nextOccurrence(b)))[0];
  const{next:nextPay}=payCycle();
  $("#view-bills").innerHTML=`
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Due this month</span><div class="value">${money0(monthTotal)}</div><span class="delta">Bills + subscriptions</span></div>
    <div class="card kpi"><span class="label">Bills total</span><div class="value">${money0(billsMonthly())}<small>/mo</small></div><span class="delta">${state.bills.length} recurring bills</span></div>
    <div class="card kpi"><span class="label">Next bill</span><div class="value" style="font-size:20px;padding-top:3px">${nextBill?esc(nextBill.name):"—"}</div><span class="delta">${nextBill?`${dfmt(nextOccurrence(nextBill))} · ${relDay(nextOccurrence(nextBill))} · ${amtText(nextBill)}`:""}</span></div>
    <div class="card kpi"><span class="label">Next payday</span><div class="value">${dfmt(diso(nextPay))}</div><span class="delta pos">+${money(state.income.amount)}</span></div>
  </div>
  <div class="grid two">
    <div class="card">
      <div class="calendar-head">
        <button class="icon-btn plain" onclick="moveCal(-1)" aria-label="Previous month">${icon("chevL")}</button>
        <h2>${calCursor.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h2>
        <button class="icon-btn plain" onclick="moveCal(1)" aria-label="Next month">${icon("chevR")}</button>
      </div>
      <div class="cal">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<div class="dow">${d}</div>`).join("")}${cells}</div>
      <div class="cal-legend"><span><i></i>Bill</span><span><i class="sub"></i>Subscription</span><span><i class="pay"></i>Payday</span><span><i class="cancel"></i>Deadline</span></div>
      <h3 class="detail-h">${calCursor.toLocaleDateString("en-US",{month:"long"})} agenda</h3>
      <div class="list agenda">${agenda.sort((a,b)=>a.iso.localeCompare(b.iso)).map(e=>`<div class="row">
        <span class="agenda-dot ${e.cls}"></span>
        <div class="row-main"><strong>${esc(e.label)}</strong><span>${dfmt(e.iso)} · ${relDay(e.iso)}</span></div>
        <div class="row-amt"><strong class="${e.cls==="pay"?"pos":""}">${e.cls==="pay"?"+":"−"}${moneyHTML(e.amt,e.approx)}</strong></div></div>`).join("")
        ||emptyState("calendar","Nothing scheduled","No bills, renewals or paydays this month.")}</div>
    </div>
    <div class="card"><div class="card-head"><h2>All bills</h2>
      <button class="btn small primary right" onclick="editItem('bill')">${icon("plus")}Add bill</button></div>
      <div class="list">${[...state.bills].sort((a,b)=>nextOccurrence(a).localeCompare(nextOccurrence(b)))
        .map(b=>`<button type="button" class="row row-btn" onclick="editItem('bill','${b.id}')" aria-label="Edit ${esc(b.name)}">
          <span class="avatar" style="--c:${colorFor(b.name)}">${initials(b.name)}</span>
          <span class="row-main"><strong>${esc(b.name)}</strong><span>${dfmt(nextOccurrence(b))} · ${relDay(nextOccurrence(b))}${b.note?` · ${esc(b.note)}`:""}</span></span>
          ${duePill(nextOccurrence(b))}
          <span class="row-amt"><strong>${amtHTML(b)}</strong><span>${b.cycle==="yearly"?"per year":b.cycle==="weekly"?"per week":"per month"}</span></span>
          <span class="row-chev">${icon("chevR")}</span></button>`).join("")}</div>
    </div>
  </div>`;
}
function moveCal(n){calCursor=new Date(calCursor.getFullYear(),calCursor.getMonth()+n,1);renderBills()}

/* ---------- Spending (month-scoped, variable only) ---------- */
function moveSpend(n){spendCursor=new Date(spendCursor.getFullYear(),spendCursor.getMonth()+n,1);renderSpending()}
function renderSpending(){
  const y=spendCursor.getFullYear(),m=spendCursor.getMonth();
  const mStart=new Date(y,m,1),mEnd=new Date(y,m+1,0);
  const isCurrent=y===TODAY.getFullYear()&&m===TODAY.getMonth();
  const cats=categoryTotals(spendCursor),total=cats.reduce((a,[,v])=>a+v,0);
  const day=isCurrent?TODAY.getDate():mEnd.getDate(),dim=mEnd.getDate();
  const pace=total/Math.max(day,1)*dim;
  const essentials=incomeMonthly()*state.budget.essentials/100,fun=incomeMonthly()*state.budget.fun/100;
  const food=cats.find(c=>c[0]==="Food & drink")?.[1]||0;
  const foodDelta=food-fun;
  const foodNote=foodDelta>0?`Fun budget ${money0(fun)} — ${money0(foodDelta)} over`
    :`Fun budget ${money0(fun)} — ${money0(-foodDelta)} of headroom`;
  const monthLabel=spendCursor.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  $("#view-spending").innerHTML=`
  <div class="month-switcher">
    <button class="icon-btn plain" onclick="moveSpend(-1)" aria-label="Previous month">${icon("chevL")}</button>
    <strong>${monthLabel}</strong>
    <button class="icon-btn plain" onclick="moveSpend(1)" aria-label="Next month" ${isCurrent?"disabled":""}>${icon("chevR")}</button>
    ${isCurrent?"":'<button class="btn small ghost" onclick="spendCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);renderSpending()">This month</button>'}
  </div>
  <div class="grid kpis mb">
    <div class="card kpi"><span class="label">Variable spending</span><div class="value">${money0(total)}</div><span class="delta">${isCurrent?`Day ${day} of ${dim}`:monthLabel} · fixed bills excluded</span></div>
    <div class="card kpi"><span class="label">${isCurrent?"Pacing to":"Month total"}</span><div class="value ${pace>essentials+fun?"neg":""}">${money0(pace)}</div><span class="delta">Essentials + fun budget ${money0(essentials+fun)}</span></div>
    <div class="card kpi"><span class="label">Food &amp; drink</span><div class="value ${foodDelta>0?"warn":""}">${money0(food)}</div><span class="delta">${foodNote}</span></div>
    <div class="card kpi"><span class="label">Daily average</span><div class="value">${money0(total/Math.max(day,1))}</div><span class="delta">Across variable categories</span></div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Categories</h2><p class="sub">Share of variable spending, ${monthLabel}</p>
      ${cats.map(([n,v],i)=>`<div class="budget-row"><div class="budget-head"><strong>${esc(n)}</strong><span>${money(v)} · ${total?Math.round(v/total*100):0}%</span></div>
        <div class="bar"><i style="--c:${COLORS[i%COLORS.length]};--w:${total?v/total*100:0}%"></i></div></div>`).join("")||emptyState("receipt","No spending yet","Add a transaction to start tracking.")}
      ${isCurrent?`<div class="budget-row"><div class="budget-head"><strong>Month progress</strong><span>${day} of ${dim} days</span></div>
        <div class="bar"><i style="--c:var(--info);--w:${day/dim*100}%"></i></div></div>`:""}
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
  const mStart=new Date(spendCursor.getFullYear(),spendCursor.getMonth(),1);
  const mEnd=new Date(spendCursor.getFullYear(),spendCursor.getMonth()+1,0);
  let txns=[...state.txns].filter(t=>txnAmountIn(t,mStart,mEnd)>0)
    .sort((a,b)=>b.date.localeCompare(a.date));
  if(txnQuery)txns=txns.filter(t=>(t.name+t.category).toLowerCase().includes(txnQuery.toLowerCase()));
  if(!txns.length)return emptyState("receipt","No transactions","Nothing in this month matches.");
  return txns.map(t=>`<div class="row">
        <div class="avatar" style="--c:${colorFor(t.category)}">${initials(t.category)}</div>
        <div class="row-main"><strong>${esc(t.name)}</strong><span>${esc(t.category)} · ${dfmt(t.date)}${t.fixedCost?' · <span class="pill fixed-pill">Fixed</span>':""}</span></div>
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
    <div class="field full"><label class="check-label"><input type="checkbox" name="fixedCost"> Fixed cost (already counted as a bill/subscription)</label></div>
    <div class="field full"><button class="btn primary" type="submit">Add transaction</button></div></form>`);
  $("#txnForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    state.txns.push({id:uid(),name:f.get("name"),amount:+f.get("amount"),date:f.get("date"),
      category:f.get("category"),fixedCost:!!f.get("fixedCost")});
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
    <div class="card kpi savings"><span class="label">Cancel savings</span><div class="value pos">${moneyHTML(savedSaveM())}<small>/mo saved</small></div><span class="delta">${money(pendingSaveM())}/mo pending verification</span></div>
  </div>
  <div class="card"><h2>What Booper noticed</h2><p class="sub">Duplicates, price hikes, unknown charges, deadlines and annual fees — checked against your tracked data.</p>
    ${al.map(alertHtml).join("")||emptyState("party","All clean","Nothing suspicious. Your subscriptions are in good shape.")}
  </div>
  <div class="card mt"><h2>Smart moves</h2><div class="list">
    ${moves.map(([t,b,pill,cls],i)=>`<div class="row"><div class="avatar" style="--c:${COLORS[i]}">${i+1}</div>
      <div class="row-main"><strong>${t}</strong><span>${b}</span></div>
      <span class="pill ${cls}">${pill}</span></div>`).join("")}
  </div></div>`;
}

/* ---------- Settings: budget, backup import/export, ICS ---------- */
function renderSettings(){
  const b=state.budget,total=b.investing+b.emergency+b.essentials+b.fun;
  const meta=state.meta;
  $("#view-settings").innerHTML=`
  ${backupBanner()}
  <div class="grid two-even">
    <div class="card"><h2>Budget rule</h2><p class="sub" style="margin-bottom:16px">How each paycheck splits. Currently totals <b class="${total===100?"pos":"neg"}">${total}%</b>.</p>
      <form class="form" id="budgetForm">
        ${[["investing","Investing"],["emergency","Emergency fund"],["essentials","Essentials"],["fun","Fun"]]
          .map(([k,l])=>`<div class="field"><label for="bg-${k}">${l}</label><div class="pct-wrap"><input class="input" id="bg-${k}" name="${k}" type="number" min="0" max="100" inputmode="numeric" value="${b[k]}"></div></div>`).join("")}
        <div class="field full"><button class="btn primary" type="submit">Save budget rule</button></div>
      </form></div>
    <div class="card"><h2>Appearance &amp; data</h2><p class="sub" style="margin-bottom:16px">Everything is stored only in this browser (localStorage), schema v${state.schemaVersion}.
      ${meta.lastBackupAt?`Last backup ${dfmtY(meta.lastBackupAt.slice(0,10))}.`:"No backup exported yet."}</p>
      <div class="flex">
        <button class="btn" onclick="toggleTheme()">${icon(state.theme==="dark"?"sun":"moon")}${state.theme==="dark"?"Light theme":"Dark theme"}</button>
        <button class="btn" onclick="exportData()">${icon("download")}Export backup</button>
        <button class="btn" onclick="document.getElementById('importFile').click()">${icon("upload")}Import backup</button>
        <input type="file" id="importFile" accept="application/json,.json" hidden onchange="importData(this)">
        <button class="btn danger" onclick="resetData()">${icon("rotate")}Reset data</button>
      </div>
      <div class="alert"><div class="alert-icon green">${icon("lock")}</div><div class="alert-body"><strong>Private by design</strong>
      <p>No bank credentials, no account numbers, no analytics. Host it on GitHub Pages and your edits still never leave your device.</p></div></div>
    </div>
  </div>
  <div class="card mt"><h2>Calendar reminders</h2>
    <p class="sub">Download an .ics with bills, renewals, cancel deadlines and trial ends for the next year — each with reminders 3 days and 1 day before. Import it into Apple/Google Calendar.
    ${meta.icsGeneratedAt?`Last generated ${dfmtY(meta.icsGeneratedAt.slice(0,10))}.${meta.icsStale?' <b class="warn">Your data changed since — regenerate to update your calendar.</b>':""}`:""}</p>
    <div class="flex" style="margin-top:14px">
      <button class="btn ${meta.icsStale?"primary":""}" onclick="downloadICS()">${icon("calendar")}Add reminders to Calendar${meta.icsStale?" (stale)":""}</button>
    </div>
  </div>
  <div class="card mt"><h2>Income</h2><p class="sub">${esc(state.income.label)} · ${money(state.income.amount)} ${state.income.frequency} · next payday ${dfmtY(diso(payCycle().next))} · ≈ ${money0(incomeMonthly())}/month</p></div>`;
  $("#budgetForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    ["investing","emergency","essentials","fun"].forEach(k=>state.budget[k]=+f.get(k)||0);
    save();renderSettings();toast("Budget rule saved")};
}
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="booper-money-backup.json";a.click();
  URL.revokeObjectURL(a.href);
  state.meta.lastBackupAt=new Date().toISOString();save(false);
  if(view==="settings")renderSettings();if(view==="dashboard")renderDashboard();
  toast("Backup downloaded");
}
function importData(input){
  const file=input.files&&input.files[0];input.value="";
  if(!file)return;
  file.text().then(text=>{
    let parsed;
    try{parsed=JSON.parse(text)}catch(e){toast("That file isn't valid JSON — nothing imported.");return}
    if(!parsed||!Array.isArray(parsed.subs)||!Array.isArray(parsed.bills)||!Array.isArray(parsed.txns)){
      toast("That doesn't look like a Booper Money backup — nothing imported.");return}
    const incoming=migrate(parsed);
    window.__pendingImport=incoming;
    openModal("Import backup?",`
      <p class="sub">This file contains:</p>
      <div class="break-row"><span>Subscriptions</span><strong>${incoming.subs.length}</strong></div>
      <div class="break-row"><span>Bills</span><strong>${incoming.bills.length}</strong></div>
      <div class="break-row"><span>Transactions</span><strong>${incoming.txns.length}</strong></div>
      <div class="break-row"><span>Schema</span><strong>v${parsed.schemaVersion||1} → v${SCHEMA_VERSION}</strong></div>
      <p class="sub" style="margin-top:12px">Replacing overwrites everything currently on this device (${state.subs.length} subs, ${state.bills.length} bills, ${state.txns.length} transactions). Export first if you're unsure.</p>
      <div class="flex" style="margin-top:18px">
        <button class="btn primary" onclick="confirmImport()">Replace my data</button>
        <button class="btn" onclick="window.__pendingImport=null;closeModal()">Cancel</button>
      </div>`);
  }).catch(()=>toast("Couldn't read that file — nothing imported."));
}
function confirmImport(){
  if(!window.__pendingImport)return;
  state=window.__pendingImport;window.__pendingImport=null;
  state.meta.lastBackupAt=new Date().toISOString();
  save(false);applyTheme();closeModal();render();
  toast("Backup imported");
}
/* ICS: stable UIDs so re-imports update rather than duplicate. */
function icsEscape(s){return String(s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n")}
function buildICS(){
  const horizon=addDays(TODAY,365);
  const stamp=new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Booper Money//Reminders//EN","CALSCALE:GREGORIAN"];
  const event=(uidKey,iso,summary,desc,status)=>{
    lines.push("BEGIN:VEVENT",
      `UID:booper-${uidKey}@booper.money`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${iso.replace(/-/g,"")}`,
      `DTEND;VALUE=DATE:${diso(addDays(dparse(iso),1)).replace(/-/g,"")}`,
      `SUMMARY:${icsEscape(summary)}`);
    if(desc)lines.push(`DESCRIPTION:${icsEscape(desc)}`);
    if(status)lines.push(`STATUS:${status}`);
    lines.push("BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${icsEscape(summary)}`,"TRIGGER:-P3D","END:VALARM",
      "BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${icsEscape(summary)}`,"TRIGGER:-P1D","END:VALARM",
      "END:VEVENT");
  };
  state.bills.forEach(b=>occurrencesBetween(b,TODAY,horizon).forEach(iso=>
    event(`${b.id}-${iso}`,iso,`${b.name} — ${amtText(b)}`,`Booper Money bill reminder. ${b.note||""}`)));
  activeSubs().forEach(s=>occurrencesBetween(s,TODAY,horizon).forEach(iso=>
    event(`${s.id}-${iso}`,iso,`${s.name} renews — ${amtText(s)}`,`Booper Money subscription renewal. ${s.note||""}`)));
  cancellingSubs().forEach(s=>{
    const d=s.cancel?.deadline||nextOccurrence(s);
    if(dparse(d)>=TODAY)event(`${s.id}-cancel-deadline`,d,
      `Cancel ${s.name} by today — avoid ${amtText(s)} charge`,
      `Marked to cancel in Booper Money. Verify no charge after ${s.cancel?.verifyBy||d}.`);
  });
  state.subs.filter(s=>s.status==="trial"&&s.trialEndsAt&&dparse(s.trialEndsAt)>=TODAY).forEach(s=>
    event(`${s.id}-trial-end`,s.trialEndsAt,
      `${s.name} trial ends — converts to ${money(s.convertsTo||s.amount)}/mo`,
      "Cancel before this date to avoid the first charge."));
  cancelledSubs().forEach(s=>{
    const d=s.cancel?.verifyBy||s.cancel?.doneAt||nextOccurrence(s);
    event(`${s.id}-cancelled`,d,`${s.name} — cancelled (verify no charge)`,
      `Cancelled in Booper Money${s.cancel?.confirmation?`, confirmation ${s.cancel.confirmation}`:""}.`,"CANCELLED");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n")+"\r\n";
}
function downloadICS(){
  const blob=new Blob([buildICS()],{type:"text/calendar"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="booper.ics";a.click();
  URL.revokeObjectURL(a.href);
  state.meta.icsGeneratedAt=new Date().toISOString();state.meta.icsStale=false;save(false);
  if(view==="settings")renderSettings();
  toast("booper.ics downloaded — import it into your calendar");
}
function resetData(){
  openModal("Reset everything?",`<p class="sub">This restores the original Dec 14, 2026 seed data and removes your edits on this device.</p>
    <div class="flex" style="margin-top:20px"><button class="btn danger" onclick="state=seed();save();applyTheme();closeModal();render();toast('Reset to seed data')">Yes, reset</button>
    <button class="btn" onclick="closeModal()">Keep my data</button></div>`);
}
function editItem(kind,id){
  const arr=kind==="sub"?state.subs:state.bills;
  const x=id?arr.find(i=>i.id===id):{name:"",amount:"",cycle:"monthly",next:diso(TODAY),category:"",note:"",status:"active"};
  const isSub=kind==="sub";
  openModal(`${id?"Edit":"Add"} ${isSub?"subscription":"bill"}`,`<form class="form" id="itemForm">
    <div class="field full"><label for="itName">Name</label><input class="input" id="itName" name="name" required value="${esc(x.name)}" placeholder="e.g. Netflix"></div>
    <div class="field"><label for="itAmt">Amount ($)</label><input class="input" id="itAmt" name="amount" type="number" step="0.01" min="0" inputmode="decimal" required value="${x.amount}"></div>
    <div class="field"><label for="itCycle">Cycle</label><select class="input" id="itCycle" name="cycle">
      ${["monthly","yearly","weekly"].map(c=>`<option ${x.cycle===c?"selected":""}>${c}</option>`).join("")}</select></div>
    <div class="field"><label for="itNext">Next charge</label><input class="input" id="itNext" name="next" type="date" required value="${x.next}"></div>
    <div class="field"><label for="itCat">Category</label><input class="input" id="itCat" name="category" value="${esc(x.category||"")}" placeholder="e.g. Entertainment"></div>
    <div class="field full"><label for="itNote">Note</label><input class="input" id="itNote" name="note" value="${esc(x.note||"")}" placeholder="Optional"></div>
    <div class="field full"><label class="check-label"><input type="checkbox" name="approx" ${x.approx?"checked":""}> Approximate amount (shown with ~)</label></div>
    ${isSub?`<div class="field full"><label class="check-label"><input type="checkbox" name="isTrial" id="itTrial" ${x.status==="trial"?"checked":""}> This is a free trial</label></div>
    <div class="field trial-fields"><label for="itTrialEnd">Trial ends</label><input class="input" id="itTrialEnd" name="trialEndsAt" type="date" value="${x.trialEndsAt||""}"></div>
    <div class="field trial-fields"><label for="itConverts">Converts to ($/mo)</label><input class="input" id="itConverts" name="convertsTo" type="number" step="0.01" min="0" inputmode="decimal" value="${x.convertsTo||""}"></div>`:""}
    <div class="field full flex"><button class="btn primary" type="submit">${id?"Save changes":"Add"}</button>
    ${id?`<button class="btn danger" type="button" onclick="deleteItem('${kind}','${id}')">${icon("trash")}Delete</button>`:""}</div></form>`);
  const trialToggle=()=>{
    const on=$("#itTrial")?.checked;
    $$(".trial-fields").forEach(el=>el.style.display=on?"":"none");
  };
  if(isSub){$("#itTrial").onchange=trialToggle;trialToggle()}
  $("#itemForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const data={name:f.get("name"),amount:+f.get("amount"),cycle:f.get("cycle"),next:f.get("next"),
      category:f.get("category")||"Other",note:f.get("note"),approx:!!f.get("approx")||undefined,
      anchorDay:dparse(f.get("next")).getDate()};
    if(isSub){
      if(f.get("isTrial")){data.status="trial";data.trialEndsAt=f.get("trialEndsAt")||data.next;
        data.convertsTo=+f.get("convertsTo")||data.amount}
      else if(x.status==="trial"){data.status="active";data.trialEndsAt=undefined;data.convertsTo=undefined}
    }
    if(id)Object.assign(x,data);else arr.push({id:uid(),status:"active",...data});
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
function go(v){view=v;render();$(".topbar")?.classList.remove("topbar-hidden");
  window.scrollTo({top:0,behavior:reducedMotion?"auto":"smooth"})}
function updateBadges(){
  const sb=$("#navSubBadge"),ib=$("#navInsightBadge");
  if(sb)sb.textContent=state.subs.length;
  if(ib)ib.textContent=alerts().length;
}
function render(){
  $$(".view").forEach(el=>el.classList.toggle("active",el.id==="view-"+view));
  $$("#nav button,#bottomNav button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("#viewTitle").innerHTML=view==="dashboard"?'booper<i>.</i>money':TITLES[view];
  $("#topDate").textContent=TODAY.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
  RENDER[view]();
  updateBadges();
}
function applyTheme(){
  document.documentElement.dataset.theme=state.theme;
  document.querySelector('meta[name="theme-color"]').content=state.theme==="dark"?"#241a14":"#f6efe3";
}
function toggleTheme(){state.theme=state.theme==="dark"?"light":"dark";save(false);applyTheme();if(view==="settings")renderSettings()}
$$("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon).replace(/^<span class="ic " aria-hidden="true">|<\/span>$/g,""));
$$("#nav button,#bottomNav button").forEach(b=>b.onclick=()=>go(b.dataset.view));
/* Auto-hiding header: slides up out of view scrolling down, returns
   scrolling up, and always shows near the top of the page. The bottom
   nav stays fixed and visible at all times. */
(function initAutoHideHeader(){
  const bar=$(".topbar");if(!bar)return;
  let anchor=window.scrollY,ticking=false;
  const show=()=>bar.classList.remove("topbar-hidden");
  function update(){
    ticking=false;
    const y=Math.max(0,window.scrollY);
    const max=document.documentElement.scrollHeight-window.innerHeight;
    if(y<=72||max<=0){show();anchor=y;return}
    const dy=y-anchor;
    if(dy>10&&y>96){bar.classList.add("topbar-hidden");anchor=y}
    else if(dy<-10){show();anchor=y}
  }
  window.addEventListener("scroll",()=>{
    if(!ticking){ticking=true;requestAnimationFrame(update)}
  },{passive:true});
  bar.addEventListener("focusin",show);
  window.addEventListener("resize",()=>{anchor=window.scrollY;show()},{passive:true});
})();
$("#settingsBtn").onclick=()=>go("settings");
$("#quickAdd").onclick=()=>openModal("Add something",`<div class="quick-add">
  <button onclick="closeModal();editItem('sub')"><span class="qa-icon">${icon("refresh")}</span><span>Subscription<small>Recurring service you pay for</small></span><span class="chev">${icon("chevR")}</span></button>
  <button onclick="closeModal();editItem('bill')"><span class="qa-icon">${icon("calendar")}</span><span>Bill<small>Rent, utilities, loans, fees</small></span><span class="chev">${icon("chevR")}</span></button>
  <button onclick="closeModal();editTxn()"><span class="qa-icon">${icon("receipt")}</span><span>Transaction<small>One-off spending this month</small></span><span class="chev">${icon("chevR")}</span></button></div>`);
$("#sidePayday").textContent=dfmt(diso(payCycle().next));
$("#sidePaydaySub").innerHTML=`${esc(state.income.label)}<br>${money(state.income.amount)} ${state.income.frequency}`;
applyTheme();render();
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
