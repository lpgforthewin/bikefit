// Rad antippen: Marke → Modell → Baujahr → Größe. Ergebnis liegt in box.pick
import {BIKES,NAMES,specs,drawBike} from './bikes.js';
export const CATALOG={};
for(const full of [...Object.keys(BIKES),...NAMES]){const m=full.match(/^(Van Rysel|\S+) (.*?)(?: \((\d{4})[^)]*\))?$/);const[,brand,model,year]=m;const e=(CATALOG[brand]??={})[model]??={};if(year)e.year=year}
const YEARS=['2026','2025','2024','2023','2022','2021','2020','2019'];
export function picker(box,current={}){const s={brand:'',model:'',year:'',size:'',own:false};box.pick=null;
const draw=()=>{box.innerHTML='';
const group=(title,items,active,choose)=>{const h=document.createElement('h3');h.textContent=title;const g=document.createElement('div');g.className='sizes';for(const[value,label] of items){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',value===active);b.onclick=()=>{choose(value);draw()};g.append(b)}box.append(h,g)};
const link=(text,fn)=>{const b=document.createElement('button');b.type='button';b.className='ghost';b.textContent=text;b.onclick=()=>{fn();draw()};box.append(b)};
if(s.own){const field=(label,key,hint)=>{const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.value=s[key];i.placeholder=hint;i.oninput=()=>{s[key]=i.value;result()};l.append(i);box.append(l)};field('Marke und Modell','model','z. B. Ghost Road Rage');field('Rahmengröße','size','z. B. 56 oder L');link('Zurück zur Auswahl',()=>{s.own=false;s.model=s.size=''})}
else if(!s.brand){group('Marke',Object.keys(CATALOG).map(x=>[x,x]),s.brand,v=>s.brand=v);link('Nicht dabei? Selbst eintippen',()=>s.own=true)}
else{link(`← ${s.brand} ändern`,()=>Object.assign(s,{brand:'',model:'',year:'',size:''}));const models=CATALOG[s.brand];
group('Modell',Object.keys(models).map(x=>[x,x]),s.model,v=>Object.assign(s,{model:v,year:'',size:''}));
if(s.model){const y=models[s.model].year;group('Baujahr',[...YEARS.map(x=>[x,x===y?x+' · mit Maßen':x]),['?','Weiß nicht']],s.year,v=>Object.assign(s,{year:v,size:''}))}
const g=BIKES[full()];if(g)group('Größe',Object.keys(g).map(x=>[x,x]),s.size,v=>s.size=v);
else if(s.year){const y=models[s.model].year,l=document.createElement('label'),i=document.createElement('input');l.textContent=y?`Rahmengröße (Maße nur für ${y} hinterlegt)`:'Rahmengröße';i.value=s.size;i.placeholder='z. B. 56 oder L';i.oninput=()=>{s.size=i.value;result()};l.append(i);box.append(l)}
link('Nicht dabei? Selbst eintippen',()=>Object.assign(s,{own:true,model:'',size:''}))}
const pre=document.createElement('div');pre.className='preview';box.append(pre);result()};
const full=()=>s.own?s.model.trim():s.model&&s.year?`${s.brand} ${s.model}${s.year==='?'?'':` (${s.year})`}`:'';
const result=()=>{const name=full(),sp=specs(name,s.size),ready=sp||(name&&!BIKES[name]);
box.pick=ready?sp??{'Marke und Modell':name,'Rahmengröße':s.size,'Stack (mm)':'','Reach (mm)':'','Sitzrohr (mm)':'','Sitzrohrwinkel (Grad)':''}:null;
const pre=box.querySelector('.preview');pre.innerHTML=name?drawBike(sp??{'Marke und Modell':name})+'<p></p>':'';if(name)pre.querySelector('p').textContent=sp?`Sitzrohr ${sp['Sitzrohr (mm)']} mm, Stack ${sp['Stack (mm)']} mm, Reach ${sp['Reach (mm)']} mm. Zeichnung aus den Maßen.`:BIKES[name]?'Tippe auf deine Größe.':'Keine Maße hinterlegt. Die Zeichnung ist ein Beispiel.'};
draw()}
