const KEY='daybook-v1';
const blank=()=>({habits:[],work:[],cash:0,expenses:[],savings:[],notes:[],goals:[]});
let db=blank(),broken=false;
try{const s=localStorage.getItem(KEY);if(s)db={...blank(),...JSON.parse(s)}}catch(e){broken=true}
const pad=n=>String(n).padStart(2,'0');
const day=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
let tab='habits',editing=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=n=>'₹'+(+n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const sum=a=>a.reduce((t,x)=>t+Math.round((+x.amount||0)*100),0)/100;
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function save(){if(broken)return alert('Saved data could not be read, so nothing is being overwritten. Import a backup in Settings.');try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Phone storage may be full.')}}
const btns=(list,i)=>`<button data-a="edit" data-l="${list}" data-v="${i}">Edit</button><button data-a="del" data-l="${list}" data-v="${i}">Delete</button>`;
const none=t=>`<p class="empty">${t}</p>`;
const field=(n,ph,v='',type='text')=>`<input name="${n}" type="${type}" placeholder="${ph}" aria-label="${ph}" value="${esc(v)}" ${type==='number'?'step="0.01" min="0" inputmode="decimal"':''} required>`;
function form(list,fields,label){const e=editing&&editing.l===list?db[list].find(x=>x.id===editing.id):null;
return `<form data-l="${list}">${fields(e||{})}<button class="go">${e?'Save changes':label}</button>${e?'<button type="button" data-a="cancel">Cancel</button>':''}</form>`}
const total=(label,v)=>`<div class="total">${label}<b>${rs(v)}</b></div>`;

let sel=null,open=null;
const picked=()=>sel||day();
const nice=k=>new Date(k+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const start=h=>[h.date||day(),...Object.keys(h.done)].sort()[0];
const active=k=>db.habits.filter(h=>start(h)<=k&&(!h.end||k<h.end));
const row=(h,k,extra='')=>`<div class="item"><input type="checkbox" data-a="tick" data-v="${h.id}" data-d="${k}" ${h.done[k]?'checked':''} aria-label="${esc(h.name)} done"><span class="grow">${esc(h.name)}</span>${extra}</div>`;
function sheet(){const el=$('#sheet');if(!open)return el.open&&el.close();const a=active(open),part=(title,v)=>{const l=a.filter(h=>!!h.done[open]===v);return `<h2>${title} (${l.length})</h2>`+l.map(h=>row(h,open)).join('')};
el.innerHTML=`<b>${nice(open)}</b>`+part('Done',true)+part(open<day()?'Missed':'Still to do',false)+'<button class="go" data-a="close">Close</button>';if(!el.open)el.showModal()}

const views={
habits(){const t=day(),d=picked(),m=d.slice(0,7),[y,mo]=m.split('-').map(Number),n=new Date(y,mo,0).getDate();
let done=0,miss=0,g=[...'SMTWTFS'].map(x=>`<span class="h">${x}</span>`).join('')+'<i></i>'.repeat(new Date(y,mo-1,1).getDay());
for(let i=1;i<=n;i++){const k=`${m}-${pad(i)}`,a=active(k),c=a.filter(h=>h.done[k]).length,x=k<t?a.length-c:0;
if(k<=t){done+=c;miss+=x}
g+=`<button class="${k===d?'sel ':''}${x?(c?'part':'bad'):a.length&&c===a.length?'full':''}" data-a="day" data-v="${k}" ${k>t?'disabled':''}>${i}${k<=t&&a.length?`<b>${c}/${a.length}</b>`:''}${x?`<small>−${x}</small>`:''}</button>`}
return `<label>Date<input type="date" id="date" value="${d}" max="${t}"></label>`+form('habits',e=>field('name','New habit',e.name),'Add habit')+
`<h2>${d===t?'Today':nice(d)}</h2>`+(active(d).map(h=>row(h,d,btns('habits',h.id))).join('')||none('No habits on this date. Add one above.'))+
`<h2>Monthly calendar</h2><input type="month" id="month" value="${m}" max="${t.slice(0,7)}" aria-label="Month">
<div class="stats"><span><b>${done}</b>completed</span><span><b>${miss}</b>missed</span><span><b>${done+miss?Math.round(done*100/(done+miss)):0}%</b>done</span></div>
<div class="cal">${g}</div><p class="empty">Green: all done. Amber: some missed. Red: all missed. Tap a day for details.</p>`},
freelance(){return total('Total payment received',sum(db.work))+form('work',e=>field('client','Client name',e.client)+field('name','Work / project name',e.name)+field('amount','Amount received (₹)',e.amount,'number'),'Add payment')+
(db.work.map((w,i)=>`<div class="item"><b>${i+1}.</b><span class="grow">${esc(w.client)}<small>${esc(w.name)}</small></span><b>${rs(w.amount)}</b>${btns('work',w.id)}</div>`).join('')||none('No payments yet.'))},
money(){return '<h2>Wallet</h2>'+total('Remaining balance',(Math.round(db.cash*100)-Math.round(sum(db.expenses)*100))/100)+
`<p>Cash in hand ${rs(db.cash)} − spent ${rs(sum(db.expenses))}</p><form data-l="cash"><label>Cash in hand (₹)${field('amount','e.g. 580',db.cash||'','number').replace(' required','')}</label><button class="go">Save cash in hand</button></form>`+
form('expenses',e=>field('name','Item (e.g. Chaya, Manthi)',e.name)+field('amount','Amount spent (₹)',e.amount,'number'),'Add expense')+
list('expenses','No expenses yet.')+'<h2>Savings</h2><p class="empty">Money you set aside daily (piggy bank / separate from wallet expenses)</p>'+total('Total saved',sum(db.savings))+
form('savings',e=>`<label>Date${field('date','Date',e.date||day(),'date')}</label><label>Amount (₹)${field('amount','e.g. 50',e.amount,'number')}</label>`,'Add saving')+list('savings','No savings logged yet.')},
notes(){const e=editing&&editing.l==='notes'?1:0;
return '<h2>Notes</h2>'+form('notes',n=>`<textarea name="name" placeholder="Write a note" aria-label="Note" required>${esc(n.name)}</textarea>`,'Save note')+
(db.notes.map(n=>`<div class="item"><span class="grow">${esc(n.name)}<small>${n.date}</small></span>${btns('notes',n.id)}</div>`).reverse().join('')||none('No notes yet.'))+
'<h2>Goals and achievements</h2>'+form('goals',g=>field('name','Something to do or achieve',g.name),'Add goal')+
goals(false,'Planned')+goals(true,'Achieved')},
settings(){return `<p>Your data stays on this phone. Export a backup often, because clearing browser data erases it.</p><form><button type="button" class="go" data-a="export">Export JSON</button><button type="button" data-a="import">Import JSON</button></form>`}};
function list(l,empty){return db[l].slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div class="item"><span class="grow">${esc(x.name||'Saved')}<small>${esc(x.date)}</small></span><b>${rs(x.amount)}</b>${btns(l,x.id)}</div>`).join('')||none(empty)}
function goals(done,title){const a=db.goals.filter(g=>!!g.done===done);return a.length?`<p><b>${title} (${a.length})</b></p>`+a.map(g=>`<div class="item"><input type="checkbox" data-a="goal" data-v="${g.id}" ${done?'checked':''} aria-label="Achieved"><span class="grow ${done?'done':''}">${esc(g.name)}</span>${btns('goals',g.id)}</div>`).join(''):''}

function render(){sheet();$('#title').textContent=tab[0].toUpperCase()+tab.slice(1);$('#view').innerHTML=views[tab]();
$('#nav').innerHTML=['habits','freelance','money','notes'].map(t=>`<button data-a="tab" data-v="${t}" class="${t===tab?'on':''}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}
document.addEventListener('submit',ev=>{ev.preventDefault();const f=ev.target,l=f.dataset.l;if(!l)return;const v=Object.fromEntries(new FormData(f));
for(const k in v)v[k]=v[k].trim();if(Object.values(v).some(x=>!x))return;if('amount'in v)v.amount=+v.amount;
if(l==='cash')db.cash=v.amount;else if(editing&&editing.l===l){Object.assign(db[l].find(x=>x.id===editing.id),v);editing=null}
else db[l].push({id:id(),date:l==='habits'?picked():day(),...v,...(l==='habits'?{done:{}}:{})});save();render()});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const{a,v,l}=b.dataset;
if(a==='tab'){tab=v;editing=null}
else if(a==='day'){sel=v;open=v}
else if(a==='close')open=null;
else if(a==='cancel')editing=null;
else if(a==='edit'){editing={l,id:v};render();$(`form[data-l="${l}"]`).scrollIntoView({block:'center'});return}
else if(a==='del'){const h=l==='habits'&&db.habits.find(x=>x.id===v),d=picked();
if(!confirm(h?`Remove this habit from ${nice(d)} onwards? Earlier days keep their record.`:'Delete this item?'))return;
if(h&&start(h)<d){h.end=d;for(const k in h.done)if(k>=d)delete h.done[k]}else db[l]=db[l].filter(x=>x.id!==v);editing=null;save()}
else if(a==='tick'){const h=db.habits.find(x=>x.id===v),t=b.dataset.d;b.checked?h.done[t]=1:delete h.done[t];save()}
else if(a==='goal'){db.goals.find(x=>x.id===v).done=b.checked;save()}
else if(a==='export'){const u=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})),x=document.createElement('a');x.href=u;x.download=`daybook-backup-${day()}.json`;x.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return}
else if(a==='import')return $('#file').click();
render()});
document.addEventListener('change',async ev=>{const t=ev.target;
if(t.id==='date'){sel=t.value&&t.value<day()?t.value:null;editing=null;render()}
if(t.id==='month'){const m=t.value,now=day();if(!m||m>=now.slice(0,7))sel=null;else{const[y,n]=m.split('-');sel=`${m}-${new Date(+y,+n,0).getDate()}`}render()}
if(t.form&&t.form.dataset.l==='cash'){db.cash=Math.max(0,+t.value||0);save();render()}
if(t.id==='file'&&t.files[0]){try{const d=JSON.parse(await t.files[0].text());
const lists=['habits','work','expenses','savings','notes','goals'];
if(!lists.every(k=>Array.isArray(d[k])&&d[k].every(x=>x&&/^[a-z0-9]+$/.test(x.id)))||!d.habits.every(h=>h.done))throw 0;
if(confirm('Replace all current data with this backup?')){db={...blank(),...d,cash:+d.cash||0};broken=false;save();render()}}catch(e){alert('That file is not a valid Daybook backup.')}t.value=''}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!editing&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))render()});
$('#sheet').addEventListener('close',()=>open=null);
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
