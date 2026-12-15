"use strict";
/* Booper Money — original personal-finance dashboard. All data is local. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"$"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const money0=n=>{const v=Math.round(Number(n||0));return(v<0?"−$":"$")+Math.abs(v).toLocaleString("en-US")};
/* Dimmed-cents rendering for display amounts. Plain money() stays for toasts/sentences.
   Approximate amounts get a ~ prefix everywhere via amtHTML()/amtText(). */
const moneyHTML=(n,approx)=>{const v=Number(n||0),neg=v<0,[d,c]=Math.abs(v).toFixed(2).split(".");
  return `${approx?"~":""}${neg?"−":""}$${Number(d).toLocaleString("en-US")}<span class="cents">.${c}</span>`};
const amtHTML=x=>moneyHTML(x.amount,x.approx);
const amtText=x=>(x.approx?"~":"")+money(x.amount);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const TODAY=new Date(); TODAY.setHours(0,0,0,0);
const dparse=s=>{const[y,m,d]=String(s).slice(0,10).split("-").map(Number);return new Date(y,m-1,d)}; /* slice: accept full ISO timestamps (accounts.updatedAt) */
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
const SCHEMA_VERSION=3;
function seed(){return{
  schemaVersion:SCHEMA_VERSION,
  theme:"light",
  budget:{investing:25,emergency:15,essentials:50,fun:10},
  income:{amount:3193.14,frequency:"biweekly",next:"2026-12-25",label:"Capital One payroll"},
  meta:{lastBackupAt:null,lastEditAt:null,icsGeneratedAt:null,icsStale:false,f2Theme:true},
  categories:defaultCategories(),rules:[],goals:[],snapshots:[],dismissed:[],
  accounts:[
    {"institution": "Chase", "name": "College Checking", "type": "checking", "last4": "2387", "balance": 307.2, "available": 289.14, "limit": null, "updatedAt": "2026-12-14"},
    {"institution": "Chase", "name": "Savings", "type": "savings", "last4": "9847", "balance": 195.02, "available": 0.02, "limit": null, "updatedAt": "2026-12-14"},
    {"institution": "Marcus by Goldman Sachs", "name": "Online Savings", "type": "savings", "last4": "3368", "balance": 10677.75, "available": 10677.75, "limit": null, "updatedAt": "2026-12-14"},
    {"institution": "Chase", "name": "Ultimate Rewards", "type": "credit", "last4": "4957", "balance": 308.42, "available": 13361.91, "limit": 13800, "updatedAt": "2026-12-14"},
    {"institution": "Chase", "name": "Ultimate Rewards", "type": "credit", "last4": "7179", "balance": 30.23, "available": 3369.77, "limit": 3400, "updatedAt": "2026-12-14"},
    {"institution": "Capital One", "name": "Venture X", "type": "credit", "last4": "2705", "balance": 123.35, "available": null, "limit": null, "updatedAt": "2026-12-14"},
    {"institution": "Capital One", "name": "Quicksilver", "type": "credit", "last4": "3054", "balance": 0, "available": null, "limit": null, "updatedAt": "2026-12-14"},
    {"institution": "Capital One", "name": "Auto Loan", "type": "loan", "last4": "0115", "balance": 42747.1, "available": null, "limit": null, "updatedAt": "2026-12-14"}
  ],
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
  /* Auto-fixed matching: name alone is too loose with 2 years of imports —
     every "Amazon" purchase and "Apple" charge matched the $7.37/$15.81
     subs and vanished from variable spending. Bills keep name-only
     (distinctive names, varying amounts); subs also need a near-tracked
     amount (incl. price history) or the same amount repeated >=3x (old
     prices). Recomputed for name-matched txns so already-saved misfires
     heal on load; manual flags on other names are untouched. */
  const billNames=new Set(out.bills.map(x=>x.name));
  const subAmounts={};
  out.subs.forEach(x=>{(subAmounts[x.name]=subAmounts[x.name]||[]).push(x.amount,
    ...((x.priceHistory||[]).map(p=>p.amount)))});
  const nameAmounts={};
  (s.txns||[]).forEach(t=>{if(subAmounts[t.name])
    (nameAmounts[t.name]=nameAmounts[t.name]||[]).push(t.amount)});
  const nearAmt=(a,b)=>Math.abs(a-b)<=Math.max(.5,Math.abs(b)*.03);
  const autoFixed=t=>{
    if(billNames.has(t.name))return true;
    const tracked=subAmounts[t.name];if(!tracked)return null;
    return tracked.some(a=>nearAmt(t.amount,a))
      ||(nameAmounts[t.name]||[]).filter(a=>nearAmt(a,t.amount)).length>=3;
  };
  out.txns=(s.txns||[]).map(t=>{
    const txn={...t};
    const af=autoFixed(txn);
    if(af===true)txn.fixedCost=true;else if(af===false)delete txn.fixedCost;
    if(/Food & drink \(Dec 1/.test(txn.name)&&!txn.periodStart)txn.periodStart="2026-12-01";
    return txn;
  });
  out.categories=Array.isArray(s.categories)&&s.categories.length?s.categories:defaultCategories();
  out.rules=Array.isArray(s.rules)?s.rules:[];
  out.goals=Array.isArray(s.goals)?s.goals:[];
  out.accounts=Array.isArray(s.accounts)&&s.accounts.length?s.accounts:seed().accounts;
  out.snapshots=Array.isArray(s.snapshots)?s.snapshots:[];
  out.dismissed=Array.isArray(s.dismissed)?s.dismissed:[];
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
  if(window.BooperSync)BooperSync.onSave(isEdit);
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
    comingExpanded=false,
    dashCalCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);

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
  return state.txns.filter(t=>!t.fixedCost&&!t.transfer).reduce((a,t)=>a+txnAmountIn(t,start,end),0);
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
  const uncat=state.txns.filter(t=>t.category==="Uncategorized"&&!t.transfer).length;
  if(uncat)a.push({icon:"help",cls:"",title:`${uncat} transaction${uncat===1?"":"s"} need a category`,body:"File them in Spending so budgets and charts stay honest."});
  return a;
}
function categoryTotals(monthDate){
  const start=new Date(monthDate.getFullYear(),monthDate.getMonth(),1);
  const end=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0);
  const map={};
  state.txns.filter(t=>!t.fixedCost&&!t.transfer).forEach(t=>{
    const amt=txnAmountIn(t,start,end);
    if(amt)map[t.category]=(map[t.category]||0)+amt; /* refunds net against their category */
  });
  return Object.entries(map).filter(([,v])=>v!==0).sort((a,b)=>b[1]-a[1]);
}
function topCats(cats){
  if(cats.length<=6)return cats;
  const rest=cats.slice(5).reduce((a,[,v])=>a+v,0);
  /* "Other" is also a real category — don't show two legend rows with it */
  const label=cats.some(([n])=>n==="Other")?"Everything else":"Other";
  return [...cats.slice(0,5),[label,rest]];
}
function stackedBar(cats){
  const total=cats.reduce((a,[,v])=>a+v,0)||1;
  return `<div class="stacked" role="img" aria-label="Spending share by category">${cats.map(([n,v],i)=>
    `<i style="--c:${COLORS[i%COLORS.length]};width:${v/total*100}%" title="${esc(n)} ${money0(v)}"></i>`).join("")}</div>`;
}
function donut(entries,label="THIS MONTH",totalOverride){
  const total=entries.reduce((a,[,v])=>a+v,0)||1;let acc=0;const R=72,C=2*Math.PI*R;
  const segs=entries.map(([name,v],i)=>{
    const frac=v/total,off=acc;acc+=frac;
    return `<circle class="seg" cx="90" cy="90" r="${R}" fill="none" stroke="${COLORS[i%COLORS.length]}" stroke-width="17"
      stroke-dasharray="${Math.max(frac*C-2.5,0)} ${C}" stroke-dashoffset="${-off*C}" transform="rotate(-90 90 90)" stroke-linecap="butt"/>`;
  }).join("");
  return `<svg class="donut-svg" width="176" height="176" viewBox="0 0 180 180" role="img" aria-label="Spending by category">
    <circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--border-strong)" stroke-width="17" opacity=".55"/>${segs}
    <text x="90" y="85" text-anchor="middle" fill="var(--text-3)" font-size="10.5" font-weight="650" letter-spacing="1.2">${esc(label)}</text>
    <text x="90" y="112" text-anchor="middle" fill="var(--text)" font-family="Georgia,serif" font-size="27" font-weight="700" letter-spacing="-.5">${money0(totalOverride??total)}</text></svg>`;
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
  const allowance=s.paycheck-s.savings-s.fixed;
  openModal("Safe to spend",`
    ${gaugeArc(allowance>0?s.variable/allowance:1,"of allowance spent")}
    <p class="sub" style="margin-bottom:14px">Until payday on <b>${dfmtY(s.nextPayday)}</b> (${s.daysLeft} days).</p>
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
function moveDashCal(n){dashCalCursor=new Date(dashCalCursor.getFullYear(),dashCalCursor.getMonth()+n,1);renderDashboard()}
function monthCalendarHtml(food){
  const y=dashCalCursor.getFullYear(),m=dashCalCursor.getMonth();
  const mStart=new Date(y,m,1),mEnd=new Date(y,m+1,0),dim=mEnd.getDate();
  const daily={};
  state.txns.filter(t=>!t.fixedCost&&!t.transfer&&!t.periodStart).forEach(t=>{
    const d=dparse(t.date);
    if(d>=mStart&&d<=mEnd)daily[t.date]=(daily[t.date]||0)+t.amount;
  });
  const maxDay=Math.max(0,...Object.values(daily));
  const due=new Set(),deadline=new Set();
  const mark=(x)=>occurrencesBetween(x,mStart,mEnd).forEach(iso=>due.add(iso));
  state.bills.forEach(mark);activeSubs().forEach(mark);
  cancellingSubs().forEach(s=>{const d=s.cancel?.deadline;if(d&&dparse(d)>=mStart&&dparse(d)<=mEnd)deadline.add(d)});
  let cells="";
  for(let i=0;i<mStart.getDay();i++)cells+='<div class="mday blank"></div>';
  for(let d=1;d<=dim;d++){
    const iso=diso(new Date(y,m,d)),amt=daily[iso]||0;
    let cls="";
    if(iso===diso(TODAY))cls="today";
    else if(amt>0&&maxDay>0){const r=amt/maxDay;cls=r<=.33?"s1":r<=.66?"s2":r<=.85?"s3":"s4"}
    else if(dparse(iso)>TODAY)cls="future";
    cells+=`<button type="button" class="mday ${cls}" onclick="openDaySheet('${iso}')"
      aria-label="${dfmtY(iso)}${due.has(iso)?", bill due":""}${amt?`, ${money(amt)} spent`:""} — view day">
      <span>${d}</span><span class="dots">${deadline.has(iso)?'<i style="background:var(--neg)"></i>':due.has(iso)?"<i></i>":""}</span></button>`;
  }
  const monthName=dashCalCursor.toLocaleDateString("en-US",{month:"long"});
  const isCur=y===TODAY.getFullYear()&&m===TODAY.getMonth();
  return `<h2 class="sec">Calendar</h2>
  <div class="sub2 cal-hint">Tap any day to see what's due and what you spent</div>
  <div class="calcard">
    <div class="calhead"><div class="cal-nav">
      <button class="icon-btn plain" onclick="moveDashCal(-1)" aria-label="Previous month">${icon("chevL")}</button>
      <b>${monthName} ${y}</b>
      <button class="icon-btn plain" onclick="moveDashCal(1)" aria-label="Next month">${icon("chevR")}</button>
      ${isCur?"":'<button class="btn small ghost" onclick="dashCalCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);renderDashboard()">Today</button>'}
    </div><span class="num">${money0(variableSpent(mStart,isCur?TODAY:mEnd))} spent</span></div>
    <div class="dow-row">${["S","M","T","W","T","F","S"].map(d=>`<div>${d}</div>`).join("")}</div>
    <div class="month-cal">${cells}</div>
    <div class="cal-legend2">
      <span><i style="background:var(--clay)"></i>today</span>
      <span><i style="background:var(--ink)"></i>bill due</span>
      <span><i style="background:var(--neg)"></i>cancel deadline</span>
      ${maxDay>0?`<span><i style="background:var(--olive-soft)"></i>light spend</span>
      <span><i style="background:var(--clay-soft)"></i>heavy spend</span>`
      :`<span>spending shades in as daily transactions are added</span>`}</div>
  </div>`;
}

/* ---------- Accounts snapshot (synced balances) ---------- */
const ACCT_GROUPS=[
  ["Cash",["checking","asset"],"#7d8560"],
  ["Savings",["savings"],"#a9b183"],
  ["Cards",["credit"],"#c4704f"],
  ["Loans",["loan","debt"],"#d9a441"]];
const acctIsDebt=a=>["credit","loan","debt"].includes(a.type);
function acctTotals(){
  const accts=state.accounts||[];
  const cash=accts.filter(a=>["checking","savings","asset"].includes(a.type)).reduce((s,a)=>s+(+a.balance||0),0);
  const cards=accts.filter(a=>a.type==="credit").reduce((s,a)=>s+(+a.balance||0),0);
  const loans=accts.filter(a=>["loan","debt"].includes(a.type)).reduce((s,a)=>s+(+a.balance||0),0);
  return{cash,cards,loans,netCash:cash-cards,net:cash-cards-loans};
}
function acctMeta(a){
  const bits=[(a.institution||"").replace(" by Goldman Sachs",""),a.last4?"••"+a.last4:null].filter(Boolean);
  if(a.type==="credit"&&a.limit)bits.push(Math.round(a.balance/a.limit*100)+"% of $"+(a.limit>=1000?(a.limit/1000).toFixed(a.limit%1000?1:0)+"k":a.limit)+" limit");
  else if(a.available!=null&&Math.abs(a.available-a.balance)>0.005)bits.push(money(a.available)+" available");
  return bits.join(" · ");
}
/* Concept B (chosen Dec 14, 2026): swipe carousel of mini-cards,
   one per account, color-coded by type. Net cash lives in the header. */
const ACCT_TONES={savings:["olive","rose","sage"],checking:["ochre","sage"],
  asset:["sage","olive"],credit:["clay","claydeep","rose"],loan:["ink"],debt:["ink"]};
function acctCardMeta(a,t){
  if(a.type==="credit"&&a.limit)return Math.round(a.balance/a.limit*100)+"% of $"+(a.limit>=1000?(a.limit/1000).toFixed(a.limit%1000?1:0)+"k":a.limit)+" limit";
  if(a.type==="credit")return a.balance?"owed":"paid off";
  if(a.type==="loan"||a.type==="debt")return "loan balance";
  if(a.available!=null&&Math.abs(a.available-a.balance)>0.005)return money(a.available)+" available";
  if(t.cash>0)return Math.round(a.balance/t.cash*100)+"% of cash";
  return "";
}
function accountsHtml(){
  const accts=state.accounts||[];
  if(!accts.length)return "";
  const t=acctTotals();
  const updated=accts.map(a=>a.updatedAt).filter(Boolean).sort().pop();
  const rank=a=>acctIsDebt(a)?(a.type==="credit"?1:2):0;
  const ordered=[...accts].sort((x,y)=>rank(x)-rank(y)||Math.abs(y.balance)-Math.abs(x.balance));
  const seen={};
  const cards=ordered.map(a=>{
    const tones=ACCT_TONES[a.type]||["sage"];
    const tone=tones[(seen[a.type]=(seen[a.type]||0)+1)-1]||tones[tones.length-1];
    const inst=(a.institution||"").replace(" by Goldman Sachs","");
    return `<article class="acct-mini tone-${tone}">
      <span class="acct-mini-inst"><span>${esc(inst||a.name)}</span>${a.last4?`<span>··${esc(a.last4)}</span>`:""}</span>
      <span class="acct-mini-name">${esc(a.name.replace(/^(Online|College) /,""))}</span>
      <span class="acct-mini-amt">${acctIsDebt(a)&&a.balance?"−":""}${money(Math.abs(+a.balance||0))}</span>
      <span class="acct-mini-meta">${esc(acctCardMeta(a,t))}</span>
    </article>`;
  }).join("");
  const dots=ordered.map((a,i)=>`<button type="button" class="acct-dot${i===0?" active":""}" data-i="${i}" aria-label="Show ${esc(a.name)}${a.last4?" ending "+esc(a.last4):""}"${i===0?' aria-current="true"':""}></button>`).join("");
  return `<h2 class="sec acct-head">Accounts <small>net cash <b>${t.netCash<0?"−":""}${money(Math.abs(t.netCash))}</b></small></h2>
  <div class="sub2 acct-sub">Swipe through balances${updated?" · snapshot "+dfmt(updated):""} · refreshed each morning</div>
  <div class="acct-carousel">
    <div class="acct-track" role="region" aria-label="Account balances, swipe to scroll" tabindex="0">${cards}</div>
    <div class="acct-dots">${dots}</div>
  </div>`;
}
/* Dot indicators follow the carousel; tapping a dot scrolls to its card. */
function initAcctCarousel(){
  const track=document.querySelector(".acct-track");
  if(!track)return;
  const dots=[...document.querySelectorAll(".acct-dot")];
  const cards=[...track.children];
  if(!cards.length)return;
  const step=()=>cards[0].offsetWidth+10;
  const setActive=i=>{
    dots.forEach((d,j)=>{d.classList.toggle("active",j===i);
      if(j===i)d.setAttribute("aria-current","true");else d.removeAttribute("aria-current")});
  };
  let ticking=false;
  track.addEventListener("scroll",()=>{
    if(ticking)return;ticking=true;
    requestAnimationFrame(()=>{ticking=false;
      const max=track.scrollWidth-track.clientWidth;
      setActive(track.scrollLeft>=max-2?cards.length-1
        :Math.max(0,Math.min(cards.length-1,Math.round(track.scrollLeft/step()))))});
  },{passive:true});
  dots.forEach(d=>d.addEventListener("click",()=>{
    track.scrollTo({left:+d.dataset.i*step(),behavior:reducedMotion?"auto":"smooth"});
  }));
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
  ${accountsHtml()}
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
      <small>${Math.round(foodPct)}% of ${money0(funBudget)} fun budget · ${daysLeftMonth} days left</small></div></div>
    <div class="tile"><div class="t">Subscriptions</div>
      <div><div class="big num">${money(subs)}</div>
      <div class="subdots">${activeSubs().map((x,i)=>`<i style="background:${COLORS[i%COLORS.length]}"></i>`).join("")}</div>
      <small>${activeSubs().length} services · ${money0(subs*12)}/yr</small></div></div>
  </div>
  <h2 class="sec">Spending trend</h2>
  <div class="sub2">Variable spending, last 6 months — tap a bar</div>
  <div class="card">${barChart(trendData(6))}
    <div class="chart-note">${spent>0?`${money0(spent)} so far in ${TODAY.toLocaleDateString("en-US",{month:"long"})}. Fixed bills excluded.`:"Import a bank CSV in Spending and this chart comes alive."}
    <button class="see-all" onclick="go('spending')">Open Spending ${icon("chevR")}</button></div>
  </div>
  <div class="plan-strip">
    <button type="button" class="plan-btn" onclick="go('insights')">
      ${(state.goals||[]).length?ring(Math.min(...state.goals.map(g=>g.target?g.saved/g.target:0)),"#7d8560",62):ring(0,"#7d8560",62)}
      <span><strong>Goals</strong><span>${(state.goals||[]).length?`${state.goals.length} sinking fund${state.goals.length===1?"":"s"} in progress`:"Annual fees, a little per paycheck"}</span></span>
    </button>
    <button type="button" class="plan-btn" onclick="go('insights')">
      <span class="avatar" style="--c:#c4704f">${icon("wallet")}</span>
      <span><strong>Net worth</strong><span>${(state.accounts||[]).length?money0(nwTotals().net)+" across "+state.accounts.length+" accounts":"Add balances, watch the line grow"}</span></span>
    </button>
  </div>
  ${al.length?`<div class="card mt"><div class="card-head"><div class="flex"><h2>Needs a look</h2><span class="pill amber">${al.length}</span></div>
    <button class="btn small right" onclick="go('insights')">All insights</button></div>
    ${alertHtml(al[0])}</div>`:""}`;
  initAcctCarousel();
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
      <span class="sub-amt"><strong>${amtHTML(s)}</strong><span>/${s.cycle==="yearly"?"yr":s.cycle==="weekly"?"wk":"mo"}</span></span>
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
    <div class="card kpi"><span class="label">Subscriptions</span><div class="value">${state.subs.length}</div><span class="delta">${activeSubs().length} keeping/unsure · ${cancelling.length} cancelling</span></div>
    <div class="card kpi savings"><span class="label">Saved (verified)</span><div class="value pos">${moneyHTML(savedSaveM())}<small>/mo</small></div><span class="delta">${money(pendingSaveM())}/mo pending · ${money0((savedSaveM()+pendingSaveM())*12)}/yr total</span></div>
    <div class="card kpi"><span class="label">Biggest</span><div class="value">${biggest?amtHTML(biggest):"—"}</div><span class="delta">${biggest?esc(biggest.name):""}</span></div>
  </div>
  ${suggestionsHtml()}
  <div class="card mb"><h2>Where subs money goes</h2><p class="sub">Monthly cost by service — tap a slice</p>
    <div class="donut-wrap">${donut(topCats(activeSubs().map(s=>[s.name,monthlyOf(s)]).sort((a,b)=>b[1]-a[1])),"PER MONTH")}
    <div class="legend">${topCats(activeSubs().map(s=>[s.name,monthlyOf(s)]).sort((a,b)=>b[1]-a[1]))
      .map(([n,v],i)=>`<div><span class="dot" style="--c:${COLORS[i%COLORS.length]}"></span><span class="legend-name">${esc(n)}</span><b>${money0(v)}/mo</b></div>`).join("")}</div></div>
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
    cells+=`<button type="button" class="day ${d.getMonth()!==m?"out":""} ${iso===diso(TODAY)?"today":""}"
      onclick="openDaySheet('${iso}')" aria-label="${dfmtY(iso)}${ev.length?": "+ev.map(e=>e.label).join(", "):""} — view day"><b>${d.getDate()}</b>
      ${ev.slice(0,3).map(e=>`<span class="cal-item ${e.cls}" title="${esc(e.label)}">${esc(e.label.split(" ")[0])}</span>`).join("")}
      ${ev.length>3?`<span class="cal-more">+${ev.length-3} more</span>`:""}</button>`}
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
  <div class="card mb"><h2>Next 6 months due</h2><p class="sub">Bills + subscriptions stacked — tap a bar</p>
    ${stackedChart(billsAheadData(6))}
    <div class="chart-legend"><span><i style="background:#c4704f"></i>Bills</span><span><i style="background:#d9a441"></i>Subscriptions</span></div>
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
      <p class="chart-note">Tap any day for details. ${calCursor.toLocaleDateString("en-US",{month:"long"})} total due: <b>${money0(monthTotal)}</b>.</p>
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
  const monthLabel=spendCursor.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const donutCats=topCats(cats.filter(([,v])=>v>0));
  const posTotal=donutCats.reduce((a,[,v])=>a+v,0);
  const negCats=cats.filter(([,v])=>v<0);
  $("#view-spending").innerHTML=`
  <div class="spend-head">
    <div class="month-switcher">
      <button class="icon-btn plain" onclick="moveSpend(-1)" aria-label="Previous month">${icon("chevL")}</button>
      <strong>${monthLabel}</strong>
      <button class="icon-btn plain" onclick="moveSpend(1)" aria-label="Next month" ${isCurrent?"disabled":""}>${icon("chevR")}</button>
      ${isCurrent?"":'<button class="btn small ghost" onclick="spendCursor=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);renderSpending()">This month</button>'}
    </div>
    <button class="btn small primary spend-import" onclick="document.getElementById('csvFile').click()">${icon("upload")}Import bank CSV</button>
    <input type="file" id="csvFile" accept=".csv,text/csv" hidden onchange="importCSV(this)">
  </div>
  ${queueHtml()}
  <div class="grid two-even mb">
    <div class="card"><h2>Where it went</h2><p class="sub">${monthLabel} · ${money0(total)} variable</p>
      ${donutCats.length?`<div class="donut-wrap">${donut(donutCats,spendCursor.toLocaleDateString("en-US",{month:"short",year:"numeric"}).toUpperCase(),total)}<div class="legend">
        ${donutCats.map(([n,v],i)=>`<div><span class="dot" style="--c:${COLORS[i%COLORS.length]}"></span><span class="legend-name">${esc(n)}</span><span class="pct">${posTotal?Math.round(v/posTotal*100):0}%</span><b>${money0(v)}</b></div>`).join("")}
      </div></div>${negCats.length?`<p class="chart-note">Refunds netted in the total: ${negCats.map(([n,v])=>`${esc(n)} ${money0(v)}`).join(" · ")}</p>`:""}`:emptyState("receipt","No spending this month","Import a Capital One or Chase CSV, or add a transaction below.")}
    </div>
    <div class="card"><h2>6-month trend</h2><p class="sub">Pacing to ${money0(pace)}${isCurrent?` · budget ${money0(essentials+fun)}`:""}</p>
      ${barChart(trendData(6,spendCursor))}
      <div class="chart-note">Tap a bar for its total. Fixed bills excluded.</div>
    </div>
  </div>
  <div class="grid two">
    <div class="card"><h2>Budgets</h2><p class="sub">Tap a category to set its limit. Tick = month pace.</p>
      ${budgetsHtml(spendCursor)}
    </div>
    <div class="card"><div class="card-head"><h2>Transactions</h2>
      <button class="btn small primary right" onclick="editTxn()">${icon("plus")}Add</button></div>
      <div class="search-wrap" style="max-width:none;margin:8px 0 4px">${icon("search")}
        <input class="input" placeholder="Search transactions" value="${esc(txnQuery)}"
          oninput="txnQuery=this.value;refreshTxnList()"></div>
      <div class="list" id="txnList">${txnListHtml()}</div>
    </div>
  </div>`;
  wireRuleForm();
}
function txnListHtml(){
  const mStart=new Date(spendCursor.getFullYear(),spendCursor.getMonth(),1);
  const mEnd=new Date(spendCursor.getFullYear(),spendCursor.getMonth()+1,0);
  let txns=[...state.txns].filter(t=>txnAmountIn(t,mStart,mEnd)!==0) /* refunds stay visible/editable */
    .sort((a,b)=>b.date.localeCompare(a.date));
  if(txnQuery)txns=txns.filter(t=>(t.name+t.category).toLowerCase().includes(txnQuery.toLowerCase()));
  if(!txns.length)return emptyState("receipt","No transactions","Nothing in this month matches.");
  return txns.map(t=>`<div class="row">
        <div class="avatar" style="--c:${colorFor(t.category)}">${initials(t.category)}</div>
        <button type="button" class="row-main" style="text-align:left" onclick="editTxn('${t.id}')" aria-label="Edit ${esc(t.name)}">
          <strong>${esc(t.name)}</strong><span>${esc(t.category)} · ${dfmt(t.date)}${t.fixedCost?' · <span class="pill fixed-pill">Fixed</span>':""}${t.transfer?' · <span class="pill fixed-pill">Transfer</span>':""}${t.periodStart?' · period total':""}</span></button>
        <div class="row-amt"><strong>${t.amount<0?"+":"−"}${moneyHTML(Math.abs(t.amount))}</strong></div>
        <button class="icon-btn plain" aria-label="Delete transaction" onclick="delTxn('${t.id}')">${icon("trash")}</button></div>`).join("");
}
function refreshTxnList(){const el=$("#txnList");if(el)el.innerHTML=txnListHtml()}
function delTxn(id){
  const i=state.txns.findIndex(t=>t.id===id),[gone]=state.txns.splice(i,1);
  /* Tombstone so union-merge sync doesn't resurrect it from the cloud. */
  state.meta.deletedTxns=[...(state.meta.deletedTxns||[]),{id:gone.id,at:new Date().toISOString()}];
  save();renderSpending();
  toast("Transaction removed",()=>{
    state.meta.deletedTxns=(state.meta.deletedTxns||[]).filter(d=>d.id!==gone.id);
    state.txns.splice(i,0,gone);save();renderSpending()});
}
function editTxn(id,presetDate){
  const t=id?state.txns.find(x=>x.id===id):null;
  const catOptions=[...(state.categories||[]).map(c=>c.name),"Transfer"];
  openModal(t?"Edit transaction":"Add transaction",`<form class="form" id="txnForm">
    <div class="field full"><label for="txName">Name</label><input class="input" id="txName" name="name" required placeholder="e.g. Groceries at Kroger" value="${t?esc(t.name):""}"></div>
    <div class="field"><label for="txAmt">Amount ($)</label><input class="input" id="txAmt" name="amount" type="number" step="0.01" inputmode="decimal" required value="${t?t.amount:""}">
      <p class="sub">Negative = refund.</p></div>
    <div class="field"><label for="txDate">Date</label><input class="input" id="txDate" name="date" type="date" value="${t?t.date:(presetDate||diso(TODAY))}" required></div>
    <div class="field full"><label for="txCat">Category</label><select class="input" id="txCat" name="category">
      ${catOptions.map(c=>`<option ${t&&t.category===c?"selected":""}>${esc(c)}</option>`).join("")}
    </select></div>
    <div class="field full"><label class="check-label"><input type="checkbox" name="fixedCost" ${t&&t.fixedCost?"checked":""}> Fixed cost (already counted as a bill/subscription)</label></div>
    <div class="field full flex"><button class="btn primary" type="submit">${t?"Save changes":"Add transaction"}</button>
    ${t?`<button class="btn danger" type="button" onclick="closeModal();delTxn('${t.id}')">${icon("trash")}Delete</button>`:""}</div></form>`);
  $("#txnForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const data={name:f.get("name"),amount:+f.get("amount"),date:f.get("date"),
      category:f.get("category"),fixedCost:!!f.get("fixedCost")||undefined,
      transfer:f.get("category")==="Transfer"||undefined};
    if(t){Object.assign(t,data);t.hash=txnHash(t.date,t.amount,t.name)}
    else state.txns.push({id:uid(),...data,hash:txnHash(data.date,data.amount,data.name)});
    save();closeModal();
    if(view==="spending")renderSpending();else if(view==="dashboard")renderDashboard();
    toast(t?"Transaction saved":"Transaction added")};
}

/* ---------- Insights ---------- */
function renderInsights(){
  const al=alerts();
  const yearlySubs=subsMonthly()*12;
  const claude=state.subs.find(s=>s.name.includes("Claude"));
  $("#view-insights").innerHTML=`
  <div class="grid three mb">
    <div class="card kpi"><span class="label">Subscription burn</span><div class="value">${money0(yearlySubs)}<small>/yr</small></div><span class="delta">${Math.round(subsMonthly()/incomeMonthly()*100)}% of take-home pay</span></div>
    <div class="card kpi"><span class="label">Biggest sub</span><div class="value">${claude?money0(yearlyOf(claude))+"<small>/yr</small>":"—"}</div><span class="delta">${claude?esc(claude.name):""}</span></div>
    <div class="card kpi savings"><span class="label">Cancel savings</span><div class="value pos">${moneyHTML(savedSaveM())}<small>/mo saved</small></div><span class="delta">${money(pendingSaveM())}/mo pending verification</span></div>
  </div>
  <div class="card"><h2>What Booper noticed</h2><p class="sub">Duplicates, price hikes, unknown charges, deadlines.</p>
    ${al.map(alertHtml).join("")||emptyState("party","All clean","Nothing suspicious. Your subscriptions are in good shape.")}
  </div>
  ${goalsHtml()}
  ${netWorthHtml()}`;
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
    <div class="card"><h2>Appearance &amp; data</h2><p class="sub" style="margin-bottom:16px">Everything is stored in this browser (localStorage), schema v${state.schemaVersion} — and in your Supabase copy when Sync below is signed in.
      ${meta.lastBackupAt?`Last backup ${dfmtY(meta.lastBackupAt.slice(0,10))}.`:"No backup exported yet."}</p>
      <div class="flex">
        <button class="btn" onclick="toggleTheme()">${icon(state.theme==="dark"?"sun":"moon")}${state.theme==="dark"?"Light theme":"Dark theme"}</button>
        <button class="btn" onclick="exportData()">${icon("download")}Export backup</button>
        <button class="btn" onclick="document.getElementById('importFile').click()">${icon("upload")}Import backup</button>
        <input type="file" id="importFile" accept="application/json,.json" hidden onchange="importData(this)">
        <button class="btn danger" onclick="resetData()">${icon("rotate")}Reset data</button>
      </div>
      <div class="alert"><div class="alert-icon green">${icon("lock")}</div><div class="alert-body"><strong>Private by design</strong>
      <p>No bank credentials, no account numbers, no analytics. Sync is opt-in and goes only to your own Supabase project.</p></div></div>
    </div>
  </div>
  <div class="card mt"><h2>Calendar reminders</h2>
    <p class="sub">Download an .ics with bills, renewals, cancel deadlines and trial ends for the next year — each with reminders 3 days and 1 day before. Import it into Apple/Google Calendar.
    ${meta.icsGeneratedAt?`Last generated ${dfmtY(meta.icsGeneratedAt.slice(0,10))}.${meta.icsStale?' <b class="warn">Your data changed since — regenerate to update your calendar.</b>':""}`:""}</p>
    <div class="flex" style="margin-top:14px">
      <button class="btn ${meta.icsStale?"primary":""}" onclick="downloadICS()">${icon("calendar")}Add reminders to Calendar${meta.icsStale?" (stale)":""}</button>
    </div>
  </div>
  ${window.BooperSync?BooperSync.cardHTML():""}
  <div class="card mt"><h2>Bank data</h2>
    <p class="sub">No bank login, by design. Export a CSV from Capital One or Chase and import it — parsing, dedupe and categorization happen on this device, and recurring charges get detected automatically. Automatic bank sync (Plaid) would need a server to hold secrets, so it's a deliberate later step, not a missing button.</p>
    <div class="flex" style="margin-top:14px">
      <button class="btn primary" onclick="document.getElementById('csvFile2').click()">${icon("upload")}Import bank CSV</button>
      <input type="file" id="csvFile2" accept=".csv,text/csv" hidden onchange="importCSV(this)">
    </div>
  </div>
  <div class="card mt"><h2>Income</h2><p class="sub">${esc(state.income.label)} · ${money(state.income.amount)} ${state.income.frequency} · next payday ${dfmtY(diso(payCycle().next))} · ≈ ${money0(incomeMonthly())}/month</p></div>`;
  $("#budgetForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const vals={};["investing","emergency","essentials","fun"].forEach(k=>vals[k]=+f.get(k)||0);
    const sum=Object.values(vals).reduce((a,v)=>a+v,0);
    if(sum!==100){toast(`Budget must total 100% — yours is ${sum}%. Nothing saved.`);return}
    Object.assign(state.budget,vals);
    save();renderSettings();toast("Budget rule saved")};
  if(window.BooperSync)BooperSync.bindCard();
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

/* ===== Charts (hand-drawn SVG, data-driven, honest empty states) ===== */
function chartTip(label){toast(label)}
function barChart(data,{h=132,fmt=money0,empty="No data yet"}={}){
  const max=Math.max(0,...data.map(d=>Math.abs(d.value)));
  if(!max)return emptyState("chart",empty,"Add transactions and this chart fills in.");
  const W=340,bw=W/data.length;
  const bars=data.map((d,i)=>{
    const bh=Math.max(3,Math.abs(d.value)/max*(h-44));
    const x=i*bw+bw*.18,y=h-24-bh,w=bw*.64;
    return `<g class="chart-bar" onclick="chartTip('${esc(d.label)}: ${fmt(d.value)}')" role="button" aria-label="${esc(d.label)} ${fmt(d.value)}">
      <title>${esc(d.label)}: ${fmt(d.value)}</title>
      <rect class="chart-track" x="${x}" y="${h-24-(h-44)}" width="${w}" height="${h-44}" rx="7"/>
      ${d.value?`<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="7" fill="${d.color||COLORS[i%COLORS.length]}" style="transform-origin:${x+w/2}px ${h-24}px"/>`:""}
      <text x="${x+w/2}" y="${d.value?y-6:h-30}" text-anchor="middle" class="${d.value?"chart-val":"chart-lab"}">${fmt(d.value)}</text>
      <text x="${x+w/2}" y="${h-6}" text-anchor="middle" class="chart-lab">${esc(d.label)}</text></g>`;
  }).join("");
  const grid=[.25,.5,.75,1].map(f=>`<line class="chart-grid" x1="0" y1="${h-24-f*(h-44)}" x2="${W}" y2="${h-24-f*(h-44)}"/>`).join("");
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${h}" role="img" aria-label="Bar chart">${grid}${bars}
    <line x1="0" y1="${h-24}" x2="${W}" y2="${h-24}" stroke="var(--border-strong)" stroke-width="1.5"/></svg>`;
}
function stackedChart(data,{h=140}={}){ /* data: {label, parts:[{value,color,name}]} */
  const totals=data.map(d=>d.parts.reduce((a,p)=>a+p.value,0));
  const max=Math.max(0,...totals);
  if(!max)return emptyState("chart","Nothing scheduled","Add bills or subscriptions to see the months ahead.");
  const W=340,bw=W/data.length;
  const bars=data.map((d,i)=>{
    let y=h-24;const x=i*bw+bw*.18,w=bw*.64;
    const segs=d.parts.map(p=>{
      const sh=p.value/max*(h-48);y-=sh;
      return `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(sh-2,0)}" rx="5" fill="${p.color}"><title>${esc(d.label)} ${esc(p.name)}: ${money0(p.value)}</title></rect>`;
    }).join("");
    return `<g class="chart-bar" onclick="chartTip('${esc(d.label)}: ${money0(totals[i])} due')" role="button" aria-label="${esc(d.label)} ${money0(totals[i])}">
      <rect class="chart-track" x="${x}" y="${h-24-(h-48)}" width="${w}" height="${h-48}" rx="7"/>${segs}<text x="${x+w/2}" y="${y-6}" text-anchor="middle" class="chart-val">${money0(totals[i])}</text>
      <text x="${x+w/2}" y="${h-6}" text-anchor="middle" class="chart-lab">${esc(d.label)}</text></g>`;
  }).join("");
  const grid=[.25,.5,.75,1].map(f=>`<line class="chart-grid" x1="0" y1="${h-24-f*(h-48)}" x2="${W}" y2="${h-24-f*(h-48)}"/>`).join("");
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${h}" role="img" aria-label="Stacked bar chart">${grid}${bars}
    <line x1="0" y1="${h-24}" x2="${W}" y2="${h-24}" stroke="var(--border-strong)" stroke-width="1.5"/></svg>`;
}
function gaugeArc(pct,label){
  const p=Math.max(0,Math.min(pct,1)),R=64,C=Math.PI*R;
  return `<svg class="gauge-svg" viewBox="0 0 160 92" role="img" aria-label="${esc(label)} ${Math.round(pct*100)}%">
    <path d="M16 84 A64 64 0 0 1 144 84" fill="none" stroke="var(--border-strong)" stroke-width="15" stroke-linecap="round" opacity=".65"/>
    ${p>0?`<path class="gauge-arc" d="M16 84 A64 64 0 0 1 144 84" fill="none" stroke="${pct>1?"var(--neg)":"var(--olive)"}" stroke-width="15" stroke-linecap="round"
      stroke-dasharray="${Math.max(p*C,1)} ${C}"/>`:""}
    <text x="80" y="66" text-anchor="middle" class="gauge-val">${Math.round(pct*100)}%</text>
    <text x="80" y="84" text-anchor="middle" class="chart-lab">${esc(label)}</text></svg>`;
}
function ring(pct,color="#c4704f",size=76){
  const p=Math.max(0,Math.min(pct,1)),R=30,C=2*Math.PI*R;
  return `<svg class="ring-svg" width="${size}" height="${size}" viewBox="0 0 76 76" role="img" aria-label="${Math.round(pct*100)}% funded">
    <circle cx="38" cy="38" r="${R}" fill="none" stroke="var(--border-strong)" stroke-width="9" opacity=".65"/>
    ${p>0?`<circle class="ring-arc" cx="38" cy="38" r="${R}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${Math.max(p*C,1)} ${C}" transform="rotate(-90 38 38)"/>`:""}
    <text x="38" y="38" text-anchor="middle" dominant-baseline="central" class="ring-val">${Math.round(pct*100)}%</text></svg>`;
}
function lineChart(points,{h=150}={}){ /* points: {label,value} */
  if(points.length<2)return emptyState("trending","One snapshot so far","Tap “Save snapshot” monthly and your net-worth line grows here.");
  const W=340,pad=14,vals=points.map(p=>p.value);
  const min=Math.min(...vals),max=Math.max(...vals),span=(max-min)||1;
  const X=i=>pad+i*(W-2*pad)/(points.length-1);
  const Y=v=>h-30-((v-min)/span)*(h-58);
  const path=points.map((p,i)=>`${i?"L":"M"}${X(i).toFixed(1)} ${Y(p.value).toFixed(1)}`).join(" ");
  const area=`${path} L${X(points.length-1)} ${h-24} L${X(0)} ${h-24} Z`;
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${h}" role="img" aria-label="Net worth over time">
    <path d="${area}" fill="var(--olive-soft)" opacity=".65"/>
    <path class="line-path" d="${path}" fill="none" stroke="var(--olive)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map((p,i)=>`<g class="chart-bar" onclick="chartTip('${esc(p.label)}: ${money0(p.value)}')" role="button" aria-label="${esc(p.label)} ${money0(p.value)}">
      <title>${esc(p.label)}: ${money0(p.value)}</title><circle cx="${X(i)}" cy="${Y(p.value)}" r="4.5" fill="var(--paper)" stroke="var(--olive)" stroke-width="2.5"/>
      ${(i===0||i===points.length-1)?`<text x="${X(i)}" y="${h-6}" text-anchor="${i===0?"start":"end"}" class="chart-lab">${esc(p.label)}</text>
      <text x="${X(i)}" y="${Y(p.value)-10}" text-anchor="${i===0?"start":"end"}" class="chart-val">${money0(p.value)}</text>`:""}</g>`).join("")}
  </svg>`;
}
function trendData(n=6,endCursor){
  const end=endCursor||new Date(TODAY.getFullYear(),TODAY.getMonth(),1),out=[];
  for(let i=n-1;i>=0;i--){
    const d=new Date(end.getFullYear(),end.getMonth()-i,1);
    const mEnd=new Date(d.getFullYear(),d.getMonth()+1,0);
    const cap=d.getFullYear()===TODAY.getFullYear()&&d.getMonth()===TODAY.getMonth()?TODAY:mEnd;
    out.push({label:d.toLocaleDateString("en-US",{month:"short"}),
      value:Math.round(variableSpent(d,cap)),color:i===0?"#c4704f":"#d9c3a5"});
  }
  return out;
}
function billsAheadData(n=6){
  const out=[];
  for(let i=0;i<n;i++){
    const d=new Date(TODAY.getFullYear(),TODAY.getMonth()+i,1);
    const mEnd=new Date(d.getFullYear(),d.getMonth()+1,0);
    const start=i===0?TODAY:d;
    const sum=(arr)=>arr.reduce((a,x)=>a+occurrencesBetween(x,start,mEnd).length*x.amount,0);
    out.push({label:d.toLocaleDateString("en-US",{month:"short"}),parts:[
      {name:"Bills",value:Math.round(sum(state.bills)),color:"#c4704f"},
      {name:"Subs",value:Math.round(sum(activeSubs())),color:"#d9a441"}]});
  }
  return out;
}

/* ===== Day sheet: what happens on one calendar day ===== */
function dayEvents(iso){
  const d=dparse(iso),ev=[];
  state.bills.forEach(b=>{if(occurrencesBetween(b,d,d).length)ev.push({label:b.name,amt:-b.amount,approx:b.approx,kind:"Bill"})});
  activeSubs().forEach(s=>{if(occurrencesBetween(s,d,d).length)ev.push({label:s.name,amt:-s.amount,approx:s.approx,kind:"Subscription"})});
  cancellingSubs().forEach(s=>{if((s.cancel?.deadline||"")===iso)ev.push({label:`Cancel ${s.name} by today`,amt:0,kind:"Deadline"})});
  state.subs.filter(s=>s.status==="trial"&&s.trialEndsAt===iso)
    .forEach(s=>ev.push({label:`${s.name} trial ends`,amt:-(s.convertsTo||s.amount),kind:"Trial"}));
  let pay=payCycle().last;
  while(pay<d)pay=addDays(pay,14);
  if(diso(pay)===iso)ev.push({label:"Payday — "+state.income.label,amt:state.income.amount,kind:"Income"});
  const txns=state.txns.filter(t=>t.date===iso&&!t.periodStart);
  const agg=state.txns.filter(t=>t.periodStart&&dparse(t.periodStart)<=d&&d<=dparse(t.date));
  return{ev,txns,agg};
}
function openDaySheet(iso){
  const d=dparse(iso),{ev,txns,agg}=dayEvents(iso);
  const title=d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
  const due=ev.filter(e=>e.amt<0).reduce((a,e)=>a-e.amt,0);
  const spent=txns.filter(t=>!t.transfer).reduce((a,t)=>a+t.amount,0);
  const row=(label,sub,amt,cls="")=>`<div class="row"><div class="row-main"><strong>${esc(label)}</strong><span>${esc(sub)}</span></div>
    <div class="row-amt"><strong class="${cls}">${amt}</strong></div></div>`;
  openModal(title,`
    <div class="day-summary">
      <div><span>Due</span><strong>${due?money0(due):"—"}</strong></div>
      <div><span>Spent</span><strong>${spent?money0(spent):"—"}</strong></div>
      <div><span>${iso===diso(TODAY)?"Today":relDay(iso)}</span><strong>${ev.length+txns.length} item${ev.length+txns.length===1?"":"s"}</strong></div>
    </div>
    <div class="list">
    ${ev.map(e=>row(e.label,e.kind,e.amt===0?"":(e.amt>0?"+":"−")+moneyHTML(Math.abs(e.amt),e.approx),e.amt>0?"pos":"")).join("")}
    ${txns.map(t=>row(t.name,t.category+(t.transfer?" · transfer":""),(t.amount<0?"+":"−")+moneyHTML(Math.abs(t.amount)))).join("")}
    ${!ev.length&&!txns.length?emptyState("calendar","Nothing on this day","No bills, renewals, paydays or spending tracked here."):""}
    </div>
    ${agg.length?`<p class="sub" style="margin-top:12px">Includes part of: ${agg.map(t=>`${esc(t.name)} (${money(t.amount)})`).join(", ")} — tracked as a period total, not daily.</p>`:""}
    <div class="flex" style="margin-top:16px"><button class="btn" onclick="closeModal();editTxn(null,'${iso}')">${icon("plus")}Add spending this day</button></div>`);
}

/* ===== Categories, budgets, rules ===== */
const BUCKETS={essentials:"Essentials",fun:"Fun",savings:"Savings"};
function defaultCategories(){return[
  {id:uid(),name:"Food & drink",bucket:"fun",limit:700},
  {id:uid(),name:"Groceries",bucket:"essentials",limit:600},
  {id:uid(),name:"Transport",bucket:"essentials",limit:250},
  {id:uid(),name:"Shopping",bucket:"fun",limit:300},
  {id:uid(),name:"Entertainment",bucket:"fun",limit:200},
  {id:uid(),name:"Health",bucket:"essentials",limit:200},
  {id:uid(),name:"Auto",bucket:"essentials",limit:null},
  {id:uid(),name:"Utilities",bucket:"essentials",limit:null},
  {id:uid(),name:"Subscriptions",bucket:"fun",limit:null},
  {id:uid(),name:"Other",bucket:"fun",limit:null},
  {id:uid(),name:"Uncategorized",bucket:"fun",limit:null}
]}
const catDef=name=>(state.categories||[]).find(c=>c.name===name);
function budgetsHtml(cursor){
  const cats=categoryTotals(cursor),map=Object.fromEntries(cats);
  const isCur=cursor.getFullYear()===TODAY.getFullYear()&&cursor.getMonth()===TODAY.getMonth();
  const dim=new Date(cursor.getFullYear(),cursor.getMonth()+1,0).getDate();
  const pacePct=isCur?TODAY.getDate()/dim:1;
  const rows=(state.categories||[]).filter(c=>c.limit||map[c.name])
    .sort((a,b)=>(map[b.name]||0)-(map[a.name]||0));
  const bucketTotals={essentials:0,fun:0,savings:0};
  cats.forEach(([n,v])=>{const b=catDef(n)?.bucket||"fun";bucketTotals[b]+=v});
  const planned={essentials:incomeMonthly()*state.budget.essentials/100,
    fun:incomeMonthly()*state.budget.fun/100,
    savings:incomeMonthly()*(state.budget.investing+state.budget.emergency)/100};
  return `<div class="bucket-chips">${["essentials","fun"].map(b=>`
    <button type="button" class="bucket-chip" onclick="chartTip('${BUCKETS[b]}: ${money0(bucketTotals[b])} of ${money0(planned[b])} planned (${state.budget[b]}% rule)')">
      <span>${BUCKETS[b]}</span><strong>${money0(bucketTotals[b])}</strong><small>of ${money0(planned[b])}</small>
      <span class="bar"><i style="--c:${b==="fun"?"#d9a441":"#c4704f"};--w:${Math.min(planned[b]?bucketTotals[b]/planned[b]*100:0,100)}%"></i></span>
    </button>`).join("")}</div>
  ${rows.map(c=>{
    const spent=map[c.name]||0,lim=c.limit;
    const pct=lim?spent/lim:0,over=lim&&spent>lim,hot=lim&&!over&&pct>pacePct+.15;
    return `<button type="button" class="budget-row budget-btn" onclick="editCategory('${esc(c.name)}')" aria-label="Edit ${esc(c.name)} budget">
      <span class="budget-head"><strong>${esc(c.name)} <small class="bucket-tag">${BUCKETS[c.bucket]||c.bucket}</small></strong>
      <span>${money0(spent)}${lim?` / ${money0(lim)}`:""}</span></span>
      <span class="bar pace-bar"><i style="--c:${over?"var(--neg)":hot?"#d9a441":"#7d8560"};--w:${lim?Math.min(pct*100,100):0}%"></i>
      ${isCur&&lim?`<em class="pace-mark" style="left:${pacePct*100}%" title="Month pace"></em>`:""}</span>
      ${lim?`<small class="budget-note ${over?"neg":""}">${over?`${money0(spent-lim)} over`:`${money0(lim-spent)} left`}${isCur?` · day ${TODAY.getDate()} of ${dim}`:""}</small>`
        :`<small class="budget-note">No limit — tap to set one</small>`}
    </button>`}).join("")||emptyState("chart","No budgets yet","Set a limit on a category to track pace.")}
  <details class="rules-box"><summary>Auto-categorize rules (${(state.rules||[]).length})</summary>
    <p class="sub">If a transaction name contains the text, file it under that category. Applies to imports and existing transactions.</p>
    <div class="list">${(state.rules||[]).map(r=>`<div class="row"><div class="row-main">
      <strong>“${esc(r.match)}”</strong><span>→ ${esc(r.category)}</span></div>
      <button class="icon-btn plain" aria-label="Delete rule" onclick="deleteRule('${r.id}')">${icon("trash")}</button></div>`).join("")
      ||'<p class="sub">No rules yet — try DOORDASH → Food &amp; drink.</p>'}</div>
    <form class="form" id="ruleForm" style="margin-top:10px">
      <div class="field"><label for="ruleMatch">Name contains</label><input class="input" id="ruleMatch" required placeholder="DOORDASH"></div>
      <div class="field"><label for="ruleCat">Category</label><select class="input" id="ruleCat">
        ${(state.categories||[]).map(c=>`<option>${esc(c.name)}</option>`).join("")}</select></div>
      <div class="field full"><button class="btn small primary" type="submit">Add rule &amp; apply</button></div>
    </form></details>`;
}
function wireRuleForm(){
  const f=$("#ruleForm");if(!f)return;
  f.onsubmit=e=>{e.preventDefault();
    const match=$("#ruleMatch").value.trim(),category=$("#ruleCat").value;
    if(!match)return;
    state.rules=state.rules||[];state.rules.push({id:uid(),match,category});
    const n=applyRules();save();renderSpending();
    toast(`Rule added — ${n} transaction${n===1?"":"s"} refiled`)};
}
function applyRules(){
  let n=0;
  state.txns.forEach(t=>{
    if(t.transfer)return;
    const r=(state.rules||[]).find(r=>t.name.toLowerCase().includes(r.match.toLowerCase()));
    if(r&&t.category!==r.category){t.category=r.category;n++}
  });
  return n;
}
function deleteRule(id){state.rules=(state.rules||[]).filter(r=>r.id!==id);save();renderSpending();toast("Rule deleted")}
function editCategory(name){
  let c=catDef(name);
  if(!c){c={id:uid(),name,bucket:"fun",limit:null};state.categories.push(c)}
  openModal(name+" budget",`<form class="form" id="catForm">
    <div class="field"><label for="catLimit">Monthly limit ($)</label>
      <input class="input" id="catLimit" type="number" min="0" step="1" inputmode="numeric" value="${c.limit??""}" placeholder="No limit"></div>
    <div class="field"><label for="catBucket">Counts toward</label><select class="input" id="catBucket">
      ${Object.entries(BUCKETS).map(([v,l])=>`<option value="${v}" ${c.bucket===v?"selected":""}>${l}</option>`).join("")}</select></div>
    <p class="sub field full">Bucket maps to your paycheck rule: Essentials ${state.budget.essentials}% · Fun ${state.budget.fun}% · Savings ${state.budget.investing+state.budget.emergency}%.</p>
    <div class="field full"><button class="btn primary" type="submit">Save budget</button></div></form>`);
  $("#catForm").onsubmit=e=>{e.preventDefault();
    const v=$("#catLimit").value;c.limit=v===""?null:+v;c.bucket=$("#catBucket").value;
    save();closeModal();renderSpending();toast(name+" budget saved")};
}

/* ===== Needs-categorization queue ===== */
function queueHtml(){
  const q=state.txns.filter(t=>t.category==="Uncategorized"&&!t.transfer)
    .sort((a,b)=>b.date.localeCompare(a.date));
  if(!q.length)return"";
  return `<div class="card queue-card mb"><div class="card-head"><h2>Needs a category</h2>
    <span class="pill amber">${q.length}</span></div>
    <p class="sub">Imported transactions Booper couldn't file. Pick a category — add a rule below and it sticks next import.</p>
    <div class="list">${q.slice(0,12).map(t=>`<div class="row">
      <div class="row-main"><strong>${esc(t.name)}</strong><span>${dfmt(t.date)} · ${money(t.amount)}</span></div>
      <select class="input queue-select" aria-label="Category for ${esc(t.name)}" onchange="assignCategory('${t.id}',this.value)">
        <option value="">Pick…</option>
        ${(state.categories||[]).filter(c=>c.name!=="Uncategorized").map(c=>`<option>${esc(c.name)}</option>`).join("")}
      </select></div>`).join("")}</div>
    ${q.length>12?`<p class="sub">…and ${q.length-12} more in Transactions below.</p>`:""}</div>`;
}
function assignCategory(id,cat){
  if(!cat)return;
  const t=state.txns.find(x=>x.id===id);if(!t)return;
  t.category=cat;save();renderSpending();toast(`Filed under ${cat}`);
}

/* ===== CSV import (the static Plaid stand-in) ===== */
function parseCSV(text){
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}
      else cell+=ch;
    }else if(ch==='"')quoted=true;
    else if(ch===","){row.push(cell);cell=""}
    else if(ch==="\n"||ch==="\r"){
      if(ch==="\r"&&text[i+1]==="\n")i++;
      row.push(cell);cell="";
      if(row.some(c=>c.trim()!==""))rows.push(row);
      row=[];
    }else cell+=ch;
  }
  row.push(cell);if(row.some(c=>c.trim()!==""))rows.push(row);
  return rows;
}
const normMerchant=s=>String(s).toUpperCase().replace(/[*#].*$/,"").replace(/\d+/g," ")
  .replace(/[^A-Z ]/g," ").replace(/\s+/g," ").trim();
function txnHash(date,amount,name){
  const s=`${date}|${amount.toFixed(2)}|${normMerchant(name)}`;let h=0;
  for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
  return "h"+(h>>>0).toString(36);
}
const CSV_CAT_MAP={"food & drink":"Food & drink","food and drink":"Food & drink","groceries":"Groceries",
  "gas":"Transport","gas/automotive":"Transport","travel":"Transport","entertainment":"Entertainment",
  "shopping":"Shopping","merchandise":"Shopping","health & wellness":"Health","healthcare":"Health",
  "bills & utilities":"Utilities","utilities":"Utilities","automotive":"Auto","other services":"Subscriptions",
  "professional services":"Other","personal":"Other","education":"Other","gifts & donations":"Other"};
const MERCHANT_HINTS=[["DOORDASH","Food & drink"],["UBER EATS","Food & drink"],["GRUBHUB","Food & drink"],
  ["KROGER","Groceries"],["WALMART","Groceries"],["TARGET","Shopping"],["AMAZON","Shopping"],
  ["SHELL","Transport"],["CHEVRON","Transport"],["UBER","Transport"],["LYFT","Transport"],
  ["NETFLIX","Entertainment"],["SPOTIFY","Subscriptions"],["CLAUDE","Subscriptions"],["ANTHROPIC","Subscriptions"],
  ["APPLE.COM","Subscriptions"],["SPLICE","Subscriptions"],["ROCKET MONEY","Subscriptions"]];
function categorizeTxn(name,csvCat){
  const r=(state.rules||[]).find(r=>name.toLowerCase().includes(r.match.toLowerCase()));
  if(r)return r.category;
  const hint=MERCHANT_HINTS.find(([k])=>name.toUpperCase().includes(k));
  if(hint)return hint[1];
  if(csvCat&&CSV_CAT_MAP[csvCat.toLowerCase()])return CSV_CAT_MAP[csvCat.toLowerCase()];
  return "Uncategorized";
}
function parseTxnCSV(text){
  const rows=parseCSV(text);
  if(rows.length<2)throw new Error("empty");
  const head=rows[0].map(h=>h.trim().toLowerCase());
  const col=(...names)=>{for(const n of names){const i=head.indexOf(n);if(i>=0)return i}return -1};
  const iDate=col("transaction date","date","posted date","post date");
  const iDesc=col("description","merchant","name","payee");
  const iCat=col("category");
  const iDebit=col("debit"),iCredit=col("credit"),iAmt=col("amount");
  if(iDate<0||iDesc<0||(iAmt<0&&iDebit<0))throw new Error("headers");
  const bank=iDebit>=0?"Capital One":head.includes("memo")||head.includes("type")?"Chase":"Generic CSV";
  const parseDate=s=>{
    s=String(s).trim();
    let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return`${m[1]}-${m[2]}-${m[3]}`;
    m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m)return`${m[3]}-${m[1].padStart(2,"0")}-${m[2].padStart(2,"0")}`;
    const d=new Date(s);return isNaN(d)?null:diso(d);
  };
  const num=s=>{const v=parseFloat(String(s||"").replace(/[$,()]/g,""));return isNaN(v)?0:v};
  const out=[];
  rows.slice(1).forEach(r=>{
    const date=parseDate(r[iDate]),name=String(r[iDesc]||"").trim();
    if(!date||!name)return;
    let amount; /* positive = money spent, negative = refund/credit */
    if(iDebit>=0){amount=num(r[iDebit])-num(r[iCredit])}
    else{amount=-num(r[iAmt])} /* Chase: purchases negative, payments positive */
    if(amount===0)return;
    const transfer=/autopay|payment thank you|online payment|card payment|transfer/i.test(name)&&amount<0;
    out.push({id:uid(),name,date,amount:Math.round(amount*100)/100,
      category:transfer?"Transfer":categorizeTxn(name,iCat>=0?r[iCat]:""),
      transfer:transfer||undefined,raw:name,hash:txnHash(date,amount,name),imported:true});
  });
  return{bank,txns:out};
}
function importCSV(input){
  const file=input.files&&input.files[0];input.value="";
  if(!file)return;
  file.text().then(text=>{
    let parsed;
    try{parsed=parseTxnCSV(text)}catch(e){
      toast("Couldn't read that CSV — expected Capital One/Chase export columns (date, description, amount).");return}
    const existing=new Set(state.txns.map(t=>t.hash||txnHash(t.date,t.amount,t.name)));
    const fresh=parsed.txns.filter(t=>!existing.has(t.hash));
    const dupes=parsed.txns.length-fresh.length;
    const uncat=fresh.filter(t=>t.category==="Uncategorized").length;
    const transfers=fresh.filter(t=>t.transfer).length;
    window.__pendingCSV=fresh;
    openModal(`Import ${parsed.bank} CSV?`,`
      <div class="day-summary">
        <div><span>New</span><strong>${fresh.length}</strong></div>
        <div><span>Duplicates skipped</span><strong>${dupes}</strong></div>
        <div><span>Need category</span><strong>${uncat}</strong></div>
      </div>
      <p class="sub">${transfers?`${transfers} card-payment row${transfers===1?"":"s"} marked as transfer (not counted as spending). `:""}
      Refunds net against their category. Nothing is uploaded — parsing happens on this device.</p>
      <div class="list csv-preview">${fresh.slice(0,8).map(t=>`<div class="row">
        <div class="row-main"><strong>${esc(t.name)}</strong><span>${dfmt(t.date)} · ${esc(t.category)}</span></div>
        <div class="row-amt"><strong>${t.amount<0?"+":"−"}${moneyHTML(Math.abs(t.amount))}</strong></div></div>`).join("")
        ||emptyState("receipt","Nothing new","Every row is already in Booper.")}</div>
      ${fresh.length>8?`<p class="sub">…and ${fresh.length-8} more.</p>`:""}
      <div class="flex" style="margin-top:16px">
        <button class="btn primary" ${fresh.length?"":"disabled"} onclick="confirmCSVImport()">Import ${fresh.length} transaction${fresh.length===1?"":"s"}</button>
        <button class="btn" onclick="window.__pendingCSV=null;closeModal()">Cancel</button>
      </div>`);
  }).catch(()=>toast("Couldn't read that file."));
}
function confirmCSVImport(){
  const fresh=window.__pendingCSV||[];window.__pendingCSV=null;
  state.txns.push(...fresh);save();closeModal();
  if(view!=="spending")go("spending");else renderSpending();
  const uncat=fresh.filter(t=>t.category==="Uncategorized").length;
  toast(`Imported ${fresh.length} transactions${uncat?` — ${uncat} need a category`:""}`);
}

/* ===== Recurring detection =====
   Strict on purpose (Dec 14, 2026): with 2 years / ~2,000 imported txns the
   loose median-gap version suggested 50 junk rows (restaurants, rideshares,
   one-off travel at "$467/wk"). A candidate now needs ALL of:
   - same merchant AND near-identical amount (cluster within max($0.50, 3%))
   - >=3 charges at that amount (>=2 for yearly), on distinct dates
   - regular interval: median gap in cycle range AND >=70% of gaps in range
   - recent: last charge within ~2.5 cycles (weekly 21d, biweekly 45d,
     monthly 75d, yearly 430d)
   - not mostly Food & drink / Groceries / Transport / Shopping, and not a
     known non-subscription merchant (rideshare, delivery, gas, transit…)
   - not already tracked as a sub/bill (token match, so Anthropic charges
     don't resurface next to tracked "Claude (Anthropic)", EDC layaway
     charges don't resurface next to the EDC bill, etc.)
   Ranked by confidence; UI shows top 8, rest behind "Show more". */
const SUGGEST_EXCL_CATS=new Set(["Food & drink","Groceries","Transport","Shopping"]);
const SUGGEST_BLOCK=/^(UBER|LYFT|DOORDASH|GRUBHUB|TARGET|WALMART|WALGREENS|CVS|MTA|VENTRA|SHELL|CHEVRON|SPEEDWAY|KWIK TRIP|FOREIGN TRANSACTION FEE|CANTEEN)\b|\b(CAFE|COFFEE|RESTAURANT|PARKING|TOLL|AIRLINES|AIR LINES|VENDING)\b/;
const SUGGEST_GENERIC=new Set(["CAPITAL","ANNUAL","LAYAWAY","INSURANCE","ENERGY","FITNESS","PRIME","MONEY","SERVICES","ONLINE","PAYMENT"]);
const SUGGEST_CYCLES=[
  {cycle:"weekly",  lo:5,  hi:9,   step:7,   maxAge:21,  min:3, per:"wk"},
  {cycle:"biweekly",lo:12, hi:16,  step:14,  maxAge:45,  min:3, per:"2wk"},
  {cycle:"monthly", lo:25, hi:35,  step:30,  maxAge:75,  min:3, per:"mo"},
  {cycle:"yearly",  lo:330,hi:400, step:365, maxAge:430, min:2, per:"yr"}];
function detectRecurring(){
  const groups={};
  state.txns.filter(t=>!t.transfer&&!t.periodStart&&t.amount>=1).forEach(t=>{
    const key=normMerchant(t.name);if(!key)return;
    (groups[key]=groups[key]||[]).push(t);
  });
  const known=[...state.subs,...state.bills].map(x=>normMerchant(x.name)).filter(Boolean);
  const knownTokens=known.map(k=>new Set(k.split(" ").filter(t=>t.length>=3&&!SUGGEST_GENERIC.has(t))));
  const isKnown=key=>{
    const toks=new Set(key.split(" ").filter(t=>t.length>=3&&!SUGGEST_GENERIC.has(t)));
    return known.some((k,i)=>key===k||key.startsWith(k+" ")||k.startsWith(key+" ")
      ||[...toks].some(t=>knownTokens[i].has(t)));
  };
  const dismissed=new Set(state.dismissed||[]);
  const out=[];
  Object.entries(groups).forEach(([key,list])=>{
    if(dismissed.has(key)||isKnown(key)||SUGGEST_BLOCK.test(key))return;
    const sorted=[...list].sort((a,b)=>a.date.localeCompare(b.date));
    /* cluster charges by near-identical amount */
    const clusters=[];
    [...sorted].sort((a,b)=>a.amount-b.amount).forEach(t=>{
      const c=clusters[clusters.length-1];
      if(c&&t.amount-c[0].amount<=Math.max(.5,c[0].amount*.03))c.push(t);
      else clusters.push([t]);
    });
    let best=null;
    clusters.forEach(cluster=>{
      const byDate=[...new Map(cluster.map(t=>[t.date,t])).values()]
        .sort((a,b)=>a.date.localeCompare(b.date));
      const cats={};byDate.forEach(t=>cats[t.category]=(cats[t.category]||0)+1);
      const topCat=Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
      if(topCat&&SUGGEST_EXCL_CATS.has(topCat[0])&&topCat[1]/byDate.length>=.5)return;
      const gaps=[];
      for(let i=1;i<byDate.length;i++)
        gaps.push(Math.round((dparse(byDate[i].date)-dparse(byDate[i-1].date))/864e5));
      if(!gaps.length)return;
      const med=[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length/2)];
      const spec=SUGGEST_CYCLES.find(s=>med>=s.lo&&med<=s.hi);
      if(!spec||byDate.length<spec.min)return;
      const regularity=gaps.filter(g=>g>=spec.lo&&g<=spec.hi).length/gaps.length;
      if(regularity<.7)return;
      const last=byDate[byDate.length-1];
      const age=Math.round((TODAY-dparse(last.date))/864e5);
      if(age>spec.maxAge)return;
      const amount=Math.round(byDate.reduce((s,t)=>s+t.amount,0)/byDate.length*100)/100;
      if(dismissed.has(key+"|"+amount.toFixed(2)))return;
      const spread=(Math.max(...byDate.map(t=>t.amount))-Math.min(...byDate.map(t=>t.amount)))/amount;
      const confidence=regularity*2+Math.min(byDate.length,8)/4
        +(1-Math.max(age,0)/spec.maxAge)+Math.max(0,1-spread*10);
      /* price change: a different, repeated amount right before this cluster */
      let priceChange=null;
      const before=sorted.filter(t=>t.date<byDate[0].date
        &&Math.abs(t.amount-amount)/amount>.03);
      if(before.length>=2){
        const prev=before[before.length-1];
        const gapDays=Math.round((dparse(byDate[0].date)-dparse(prev.date))/864e5);
        if(gapDays>=spec.lo&&gapDays<=spec.hi*1.6
          &&before.filter(t=>Math.abs(t.amount-prev.amount)<=Math.max(.5,prev.amount*.03)).length>=2)
          priceChange={from:prev.amount,to:amount};
      }
      let next=addDays(dparse(last.date),spec.step);
      while(next<TODAY)next=addDays(next,spec.step);
      const cand={key:key+"|"+amount.toFixed(2),merchantKey:key,
        name:last.name.replace(/\s+/g," ").trim(),amount,cycle:spec.cycle,per:spec.per,
        count:byDate.length,lastDate:last.date,next:diso(next),priceChange,confidence,
        category:topCat&&topCat[0]!=="Uncategorized"?topCat[0]:"Subscriptions"};
      if(!best||cand.confidence>best.confidence)best=cand;
    });
    if(best)out.push(best);
  });
  return out.sort((a,b)=>b.confidence-a.confidence||b.amount-a.amount);
}
let suggestExpanded=false;
function suggestionsHtml(){
  const sug=detectRecurring();
  if(!sug.length)return"";
  const shown=suggestExpanded?sug:sug.slice(0,8);
  return `<div class="card suggest-card mb"><div class="card-head"><h2>Found ${sug.length} possible subscription${sug.length===1?"":"s"}</h2></div>
    <p class="sub">Same amount, regular cycle, charged recently — and not tracked yet.</p>
    <div class="list">${shown.map(s=>`<div class="suggest-row">
      <span class="avatar" style="--c:${colorFor(s.name)}">${initials(s.name)}</span>
      <div class="suggest-main"><strong>${esc(s.name)}</strong>
      <span>${s.cycle} · seen ${s.count}× · last ${dfmt(s.lastDate)}${s.priceChange?` · <b class="warn">price ${money(s.priceChange.from)} → ${money(s.priceChange.to)}</b>`:""}</span></div>
      <div class="row-amt"><strong>${moneyHTML(s.amount)}</strong><span>/${s.per}</span></div>
      <div class="suggest-actions">
        <button class="btn small primary" onclick="confirmSuggestion('${esc(s.key)}')">Track</button>
        <button class="btn small ghost" onclick="dismissSuggestion('${esc(s.key)}')">Not recurring</button>
      </div>
    </div>`).join("")}</div>
    ${sug.length>8?`<button class="btn small ghost suggest-more" onclick="suggestExpanded=!suggestExpanded;renderSubs()">${suggestExpanded?"Show fewer":`Show ${sug.length-8} more`}</button>`:""}
    </div>`;
}
function confirmSuggestion(key){
  const s=detectRecurring().find(x=>x.key===key);if(!s)return;
  state.subs.push({id:uid(),name:s.name,amount:s.amount,cycle:s.cycle,next:s.next,
    category:s.category,status:"active",note:"Detected from imported transactions",
    anchorDay:dparse(s.next).getDate(),lastCharged:s.lastDate,
    priceHistory:s.priceChange?[{date:s.lastDate,amount:s.priceChange.from},{date:s.lastDate,amount:s.priceChange.to}]:undefined});
  save();updateBadges();renderSubs();toast(`Tracking ${s.name} — ${money(s.amount)}/${s.per}`);
}
function dismissSuggestion(key){
  state.dismissed=state.dismissed||[];state.dismissed.push(key);
  save();renderSubs();toast("Dismissed — won't suggest that again");
}

/* ===== Sinking-fund goals ===== */
function paychecksUntil(iso){
  const{next}=payCycle();let n=0,d=new Date(next);
  while(d<=dparse(iso)&&n<200){n++;d=addDays(d,14)}
  return Math.max(n,1);
}
function goalSuggestions(){
  const have=new Set((state.goals||[]).map(g=>g.name.toLowerCase()));
  const out=[];
  state.bills.filter(b=>b.cycle==="yearly").forEach(b=>{
    const name=b.name.replace(/ annual fee/i,"")+" fee fund";
    if(!have.has(name.toLowerCase()))
      out.push({name,target:b.amount,due:nextOccurrence(b),saved:0,linkedBillId:b.id});
  });
  const edc=state.bills.find(b=>/EDC/i.test(b.name));
  if(edc&&!have.has("edc remainder"))
    out.push({name:"EDC remainder",target:437.73,due:"2027-02-19",saved:0,linkedBillId:edc.id});
  return out;
}
function goalsHtml(){
  const goals=state.goals||[],sug=goalSuggestions();
  return `<div class="card mt"><div class="card-head"><div><h2>Goals</h2>
    <p class="sub">A little per paycheck, so annual fees never surprise you.</p></div>
    <button class="btn small primary right" onclick="editGoal()">${icon("plus")}Add goal</button></div>
    ${goals.length?`<div class="goal-grid">${goals.map(g=>{
      const pct=g.target?g.saved/g.target:0,left=Math.max(g.target-g.saved,0);
      const per=left/paychecksUntil(g.due);
      return `<div class="goal-card">${ring(pct,colorFor(g.name))}
        <div class="goal-main"><strong>${esc(g.name)}</strong>
        <span>${money0(g.saved)} of ${money0(g.target)} · due ${dfmt(g.due)}</span>
        <span class="${left?"":"pos"}">${left?`${money(per)} / paycheck`:"Funded ✓"}</span>
        <span class="flex" style="margin-top:8px">
          <button class="btn small" onclick="contributeGoal('${g.id}')">Add money</button>
          <button class="btn small ghost" onclick="editGoal('${g.id}')">Edit</button>
        </span></div></div>`}).join("")}</div>`
      :emptyState("party","No goals yet","Start with an annual fee below — small per-paycheck amounts add up.")}
    ${sug.length?`<h3 class="detail-h">Suggested from your bills</h3><div class="list">
      ${sug.map((s,i)=>`<div class="row"><div class="row-main"><strong>${esc(s.name)}</strong>
        <span>${money0(s.target)} by ${dfmtY(s.due)} · ${money(s.target/paychecksUntil(s.due))}/paycheck</span></div>
        <button class="btn small primary" onclick="addSuggestedGoal(${i})">Start</button></div>`).join("")}</div>`:""}
  </div>`;
}
function addSuggestedGoal(i){
  const s=goalSuggestions()[i];if(!s)return;
  state.goals=state.goals||[];state.goals.push({id:uid(),...s,contributions:[]});
  save();renderInsights();toast(`${s.name} started — ${money(s.target/paychecksUntil(s.due))}/paycheck`);
}
function editGoal(id){
  const g=id?(state.goals||[]).find(x=>x.id===id):{name:"",target:"",due:diso(addDays(TODAY,90)),saved:0};
  openModal(id?"Edit goal":"Add goal",`<form class="form" id="goalForm">
    <div class="field full"><label for="gName">Name</label><input class="input" id="gName" required value="${esc(g.name)}" placeholder="e.g. Japan trip"></div>
    <div class="field"><label for="gTarget">Target ($)</label><input class="input" id="gTarget" type="number" min="0" step="0.01" inputmode="decimal" required value="${g.target}"></div>
    <div class="field"><label for="gDue">Due date</label><input class="input" id="gDue" type="date" required value="${g.due}"></div>
    <div class="field"><label for="gSaved">Saved so far ($)</label><input class="input" id="gSaved" type="number" min="0" step="0.01" inputmode="decimal" value="${g.saved||0}"></div>
    <div class="field full flex"><button class="btn primary" type="submit">${id?"Save":"Add goal"}</button>
    ${id?`<button class="btn danger" type="button" onclick="deleteGoal('${id}')">${icon("trash")}Delete</button>`:""}</div></form>`);
  $("#goalForm").onsubmit=e=>{e.preventDefault();
    const data={name:$("#gName").value,target:+$("#gTarget").value,due:$("#gDue").value,saved:+$("#gSaved").value||0};
    if(id)Object.assign(g,data);
    else{state.goals=state.goals||[];state.goals.push({id:uid(),...data,contributions:[]})}
    save();closeModal();renderInsights();toast("Goal saved")};
}
function contributeGoal(id){
  const g=(state.goals||[]).find(x=>x.id===id);if(!g)return;
  const suggested=Math.max(g.target-g.saved,0)/paychecksUntil(g.due);
  openModal("Add to "+g.name,`<form class="form" id="contribForm">
    <div class="field full"><label for="cAmt">Amount ($)</label>
    <input class="input" id="cAmt" type="number" min="0" step="0.01" inputmode="decimal" value="${suggested.toFixed(2)}">
    <p class="sub">Suggested per-paycheck amount: ${money(suggested)}. This records money you moved yourself — Booper can't transfer.</p></div>
    <div class="field full"><button class="btn primary" type="submit">Record contribution</button></div></form>`);
  $("#contribForm").onsubmit=e=>{e.preventDefault();
    const amt=+$("#cAmt").value||0;
    g.saved+=amt;g.contributions=g.contributions||[];
    g.contributions.push({date:diso(TODAY),amount:amt});
    save();closeModal();renderInsights();
    toast(g.saved>=g.target?`${g.name} fully funded ✓`:`${money(amt)} added to ${g.name}`)};
}
function deleteGoal(id){
  const i=state.goals.findIndex(g=>g.id===id),[gone]=state.goals.splice(i,1);
  save();closeModal();renderInsights();
  toast(`${gone.name} deleted`,()=>{state.goals.splice(i,0,gone);save();renderInsights()});
}

/* ===== Net worth (manual accounts + snapshots) ===== */
function nwTotals(){
  const assets=(state.accounts||[]).filter(a=>["asset","checking","savings"].includes(a.type)).reduce((s,a)=>s+(+a.balance||0),0);
  const debts=(state.accounts||[]).filter(a=>["debt","credit","loan"].includes(a.type)).reduce((s,a)=>s+(+a.balance||0),0);
  return{assets,debts,net:assets-debts};
}
function netWorthHtml(){
  const{assets,debts,net}=nwTotals();
  const snaps=[...(state.snapshots||[])].sort((a,b)=>a.date.localeCompare(b.date));
  const max=Math.max(assets,debts,1);
  return `<div class="card mt"><div class="card-head"><div><h2>Net worth</h2>
    <p class="sub">Synced balances, refreshed each morning — save a snapshot monthly and watch the line.</p></div>
    <span class="flex right"><button class="btn small" onclick="snapshotNW()">Save snapshot</button>
    <button class="btn small primary" onclick="editAccount()">${icon("plus")}Account</button></span></div>
    ${(state.accounts||[]).length?`
    <div class="nw-hero"><span>Net worth</span><strong class="${net<0?"neg":""}">${net<0?"−":""}${moneyHTML(Math.abs(net))}</strong></div>
    <div class="nw-bars">
      <div class="budget-row"><div class="budget-head"><strong>Assets</strong><span>${money0(assets)}</span></div>
        <div class="bar"><i style="--c:#7d8560;--w:${assets/max*100}%"></i></div></div>
      <div class="budget-row"><div class="budget-head"><strong>Debts</strong><span>${money0(debts)}</span></div>
        <div class="bar"><i style="--c:#c4704f;--w:${debts/max*100}%"></i></div></div>
    </div>
    ${lineChart(snaps.map(s=>({label:dfmt(s.date),value:s.net})))}
    <div class="list">${(state.accounts||[]).map(a=>`
      <button type="button" class="row row-btn" onclick="editAccount('${a.id}')" aria-label="Edit ${esc(a.name)}">
        <span class="avatar" style="--c:${acctIsDebt(a)?"#c4704f":"#7d8560"}">${esc((a.institution||a.name||"?").trim()[0])}</span>
        <span class="row-main"><strong>${esc(a.name)}</strong><span>${esc(acctMeta(a)||(acctIsDebt(a)?"Debt":"Asset"))}${(a.updatedAt||a.asOf)?` · as of ${dfmt(a.updatedAt||a.asOf)}`:""}</span></span>
        <span class="row-amt"><strong class="${acctIsDebt(a)?"neg":""}">${acctIsDebt(a)&&a.balance?"−":""}${moneyHTML(Math.abs(+a.balance||0))}</strong></span>
        <span class="row-chev">${icon("chevR")}</span></button>`).join("")}</div>`
    :emptyState("wallet","No accounts yet","Add checking, savings, investments and debts — balances only, no account numbers, no bank login.")}
  </div>`;
}
function editAccount(id){
  const a=id?(state.accounts||[]).find(x=>x.id===id):{name:"",type:"asset",balance:""};
  openModal(id?"Edit account":"Add account",`<form class="form" id="acctForm">
    <div class="field full"><label for="aName">Name</label><input class="input" id="aName" required value="${esc(a.name)}" placeholder="e.g. Marcus savings"></div>
    <div class="field"><label for="aType">Type</label><select class="input" id="aType">
      ${[["checking","Checking"],["savings","Savings"],["credit","Credit card"],["loan","Loan"],["asset","Other asset"],["debt","Other debt"]].map(([v,l])=>`<option value="${v}" ${a.type===v?"selected":""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="aBal">Balance ($)</label><input class="input" id="aBal" type="number" min="0" step="0.01" inputmode="decimal" required value="${a.balance}"></div>
    <div class="field full flex"><button class="btn primary" type="submit">${id?"Save":"Add account"}</button>
    ${id?`<button class="btn danger" type="button" onclick="deleteAccount('${id}')">${icon("trash")}Delete</button>`:""}</div></form>`);
  $("#acctForm").onsubmit=e=>{e.preventDefault();
    const data={name:$("#aName").value,type:$("#aType").value,balance:+$("#aBal").value||0,asOf:diso(TODAY)};
    if(id)Object.assign(a,data);
    else{state.accounts=state.accounts||[];state.accounts.push({id:uid(),...data})}
    save();closeModal();renderInsights();toast("Account saved")};
}
function deleteAccount(id){
  const i=state.accounts.findIndex(a=>a.id===id),[gone]=state.accounts.splice(i,1);
  save();closeModal();renderInsights();
  toast(`${gone.name} deleted`,()=>{state.accounts.splice(i,0,gone);save();renderInsights()});
}
function snapshotNW(){
  if(!(state.accounts||[]).length){toast("Add an account first");return}
  const{assets,debts,net}=nwTotals();
  state.snapshots=state.snapshots||[];
  const today=diso(TODAY),existing=state.snapshots.find(s=>s.date===today);
  if(existing)Object.assign(existing,{assets,debts,net});
  else state.snapshots.push({id:uid(),date:today,assets,debts,net});
  save();renderInsights();toast(`Snapshot saved — net worth ${money0(net)}`);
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
  <button onclick="closeModal();editTxn()"><span class="qa-icon">${icon("receipt")}</span><span>Transaction<small>One-off spending this month</small></span><span class="chev">${icon("chevR")}</span></button>
  <button onclick="closeModal();go('spending');setTimeout(()=>document.getElementById('csvFile')?.click(),60)"><span class="qa-icon">${icon("upload")}</span><span>Import bank CSV<small>Capital One / Chase export — auto-categorized</small></span><span class="chev">${icon("chevR")}</span></button></div>`);
$("#sidePayday").textContent=dfmt(diso(payCycle().next));
$("#sidePaydaySub").innerHTML=`${esc(state.income.label)}<br>${money(state.income.amount)} ${state.income.frequency}`;
/* ---------- Pull to refresh ----------
   Swipe down at the very top: clay-arc pill follows the finger with a
   resistance curve; releasing past the threshold pulls the newest state
   from Supabase (syncNow adopt/push) instead of reloading the page.
   Offline or signed out, it re-reads local state and says so. Only
   engages at scroll-top, never inside modals/inputs/horizontal scrollers,
   so normal scrolling, the auto-hide header and the nav are untouched. */
(function initPullToRefresh(){
  const ptr=$("#ptr"),label=$("#ptrLabel"),arc=$("#ptrArc"),wrap=$(".main-wrap");
  if(!ptr||!wrap||!("ontouchstart" in window))return;
  const THRESHOLD=195;                /* damped px needed to trigger (~305px raw — wayyy longer pull, per Kinhkha) */
  const HOLD=58;                      /* indicator rest offset while refreshing */
  let startX=0,startY=0,tracking=false,pulling=false,refreshing=false,wasReady=false,pull=0;
  const vibrate=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
  function paint(){
    const y=pull-58;
    ptr.style.transform=`translate(-50%,${y}px)`;
    ptr.style.opacity=Math.min(1,pull/48);
    if(!reducedMotion)wrap.style.transform=pull?`translateY(${pull*.55}px)`:"";
    let p=0;
    if(!refreshing){
      p=Math.min(1,pull/THRESHOLD);
      arc.style.strokeDashoffset=88*(1-p);
      ptr.querySelector("svg").style.transform=`rotate(${-90+pull*2}deg)`;
    }
    const ready=pull>=THRESHOLD;
    ptr.classList.toggle("is-ready",ready&&!refreshing);
    if(!refreshing)label.textContent=ready?"Release to refresh":(p>.45?"Keep pulling…":"Pull to refresh");
    if(ready&&!wasReady)vibrate(10);
    wasReady=ready;
  }
  function settle(toPull,done){
    ptr.classList.add("ptr-animating");wrap.classList.add("ptr-animating");
    pull=toPull;paint();
    setTimeout(()=>{ptr.classList.remove("ptr-animating");wrap.classList.remove("ptr-animating");
      if(!toPull){wrap.style.transform="";ptr.classList.remove("is-ready","is-done")}done&&done()},
      reducedMotion?30:390);
  }
  function reloadLocal(){
    try{
      const saved=JSON.parse(localStorage.getItem("booperMoneyV1"));
      if(saved){state=migrate(saved);applyTheme()}
    }catch(e){/* keep in-memory state */}
    render();
  }
  async function refresh(){
    refreshing=true;
    ptr.classList.remove("is-ready");ptr.classList.add("is-refreshing");
    label.textContent="Refreshing…";
    arc.style.strokeDashoffset="";
    ptr.querySelector("svg").style.transform="";
    settle(HOLD);
    const started=Date.now();
    let outcome="local";
    try{
      if(window.BooperSync&&BooperSync.enabled&&BooperSync.signedIn)
        outcome=await BooperSync.syncNow();
      else reloadLocal();
    }catch(e){outcome="error";reloadLocal()}
    const wait=Math.max(0,650-(Date.now()-started));
    await new Promise(r=>setTimeout(r,wait));
    ptr.classList.remove("is-refreshing");ptr.classList.add("is-done");
    label.textContent="Updated";
    vibrate(15);
    if(outcome==="none"||outcome==="push")toast("Up to date — everything's synced");
    else if(outcome==="offline")toast("You're offline — showing saved data");
    else if(outcome==="error")toast("Couldn't reach the cloud — showing saved data");
    else if(outcome==="signed-out"||outcome==="local")
      toast("Refreshed on this device — sign in to sync");
    /* "adopt" already toasted from syncNow */
    setTimeout(()=>{refreshing=false;wasReady=false;settle(0)},reducedMotion?120:480);
  }
  document.addEventListener("touchstart",e=>{
    if(refreshing||e.touches.length!==1||window.scrollY>0)return;
    if(modalDlg.open)return;
    if(e.target.closest("input,textarea,select,.modal,.acct-track,.segmented,[data-no-ptr]"))return;
    startX=e.touches[0].clientX;startY=e.touches[0].clientY;
    tracking=true;pulling=false;pull=0;wasReady=false;
  },{passive:true});
  document.addEventListener("touchmove",e=>{
    if(!tracking||refreshing)return;
    const dx=e.touches[0].clientX-startX,dy=e.touches[0].clientY-startY;
    if(!pulling){
      if(dy<12)return;                      /* not a downward pull yet */
      if(Math.abs(dx)>dy||window.scrollY>0){tracking=false;return}
      pulling=true;
      $(".topbar")?.classList.remove("topbar-hidden");
    }
    if(dy<=0){pull=0;paint();return}
    e.preventDefault();                     /* own the gesture: no native PTR/rubber-band */
    pull=260*(1-Math.exp(-dy/220));         /* heavy resistance, caps ~260px so indicator keeps following; 150px raw ≈129 damped, 220≈164 (both cancel), ~305px raw arms, 340≈205 */
    paint();
  },{passive:false});
  const end=()=>{
    if(!tracking)return;
    tracking=false;
    if(!pulling)return;
    pulling=false;
    if(pull>=THRESHOLD)refresh();
    else settle(0);
  };
  document.addEventListener("touchend",end,{passive:true});
  document.addEventListener("touchcancel",end,{passive:true});
})();
applyTheme();render();
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
