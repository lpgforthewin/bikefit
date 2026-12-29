// Fragenkatalog, Menü, Navigation und Startseite
import {BIKES,search,specs,drawBike} from './bikes.js';
const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const COMPLAINTS={'Kniebeschwerden':'Knie','Rückenbeschwerden':'Rücken','Nackenbeschwerden':'Nacken','Taubheit Hände/Füße':'Taube Hände oder Füße','Sitzbeschwerden':'Sitzbereich'};
const STEPS=[
{s:'rider',k:'Körpergröße (cm)',q:'Wie groß bist du?',range:[140,215,1,180],unit:'cm'},
{s:'rider',k:'Erfahrung',q:'Wie viel Rennrad-Erfahrung hast du?',choice:['Anfänger','Fortgeschritten','Experte']},
{s:'rider',k:'Fahrposition',q:'Wie möchtest du sitzen?',choice:['Komfort','Ausgewogen','Aerodynamisch','Wettkampf']},
{s:'rider',multi:COMPLAINTS,q:'Hast du Beschwerden beim Fahren?',help:'Tippe alles an, was zutrifft. Nichts antippen heißt: keine.'},
{s:'bike',picker:true,q:'Welches Rad fährst du?',help:'Wähle Modell und Größe. Ist dein Rad nicht dabei, tippe den Namen ein.'},
{s:'bike',k:'Sattelhöhe (mm)',q:'Wie hoch ist dein Sattel?',help:'Von der Mitte des Tretlagers entlang des Sitzrohrs bis zur Sattel-Oberkante.',range:[550,900,1,730],unit:'mm'},
{s:'bike',k:'Kurbellänge (mm)',q:'Wie lang sind deine Kurbeln?',help:'Steht meist innen auf der Kurbel.',choice:['165','170','172.5','175']}];
// Modell und Größe wählen; Ergebnis liegt in box.pick
function picker(box,current){box.innerHTML='<label>Dein Rad<input autocomplete="off" placeholder="Tippe z. B. Canyon"></label><div class=suggest></div><div class=sizes></div><label class=own>Rahmengröße<input placeholder="z. B. 56 oder L"></label><div class=preview></div>';
const[inp,size]=box.querySelectorAll('input'),sug=box.querySelector('.suggest'),sizes=box.querySelector('.sizes'),own=box.querySelector('.own'),pre=box.querySelector('.preview');
let model=current['Marke und Modell']??'',chosen=current['Rahmengröße']??'';inp.value=model;size.value=chosen;
const draw=()=>{const g=BIKES[model];own.hidden=!!g||!model;sizes.innerHTML='';for(const k of Object.keys(g??{})){const b=document.createElement('button');b.type='button';b.textContent=k;b.setAttribute('aria-pressed',k===chosen);b.onclick=()=>{chosen=k;draw()};sizes.append(b)}
const sp=specs(model,chosen),changed=model!==(current['Marke und Modell']??'');
// Bei anderem Rad die Maße des vorherigen Modells entfernen
box.pick=sp??(g||!model?null:{'Marke und Modell':model,'Rahmengröße':size.value,...(changed&&BIKES[current['Marke und Modell']]?{'Stack (mm)':'','Reach (mm)':'','Sitzrohr (mm)':'','Sitzrohrwinkel (Grad)':''}:{})});
const shown=sp??(model?{'Marke und Modell':model}:null);pre.innerHTML=shown?drawBike(sp?{...current,...sp}:shown)+'<p></p>':'';
if(shown)pre.querySelector('p').textContent=sp?`Größe ${chosen}: Sitzrohr ${sp['Sitzrohr (mm)']} mm, Stack ${sp['Stack (mm)']} mm, Reach ${sp['Reach (mm)']} mm. Zeichnung aus den Maßen.`:g?'Tippe auf deine Größe.':'Für dieses Rad sind keine Maße hinterlegt. Die Zeichnung ist ein Beispiel.';if(sug.children.length){own.hidden=true;pre.innerHTML=''}};
const suggest=()=>{sug.innerHTML='';for(const n of search(inp.value)){if(n===inp.value)continue;const b=document.createElement('button');b.type='button';b.textContent=n+(BIKES[n]?' · mit Maßen':'');b.onclick=()=>{model=inp.value=n;chosen=size.value='';sug.innerHTML='';inp.blur();draw()};sug.append(b)}};
inp.oninput=()=>{model=inp.value.trim();chosen=size.value='';suggest();draw()};size.oninput=()=>{chosen=size.value;draw()};draw()}
export function bikeCard(){const box=$('picker');picker(box,load('bike',{}));const b=document.createElement('button');b.type='button';b.className='primary wide';b.textContent='Dieses Rad übernehmen';
b.onclick=()=>{if(!box.pick){b.textContent='Erst Modell und Größe wählen';return}const d={...load('bike',{}),...box.pick};save('bike',d);const f=$('bike');for(const[k,v] of Object.entries(box.pick))if(f.elements[k])f.elements[k].value=v;b.textContent='Übernommen'};box.after(b)}
let n=0;
function step(){const w=$('wizard'),c=STEPS[n],data=load(c.s,{});let value=c.k?data[c.k]:undefined;
w.innerHTML=`<div class=dots>${STEPS.map((_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div><h2>${c.q}</h2><p>${c.help??''}</p><div id=answer></div><div class=wizbtns><button id=next class="primary wide">${n===STEPS.length-1?'Fertig':'Weiter'}</button><button id=back class=ghost>${n?'Zurück':'Schließen'}</button><button id=skip class=ghost>Überspringen</button></div>`;
const a=$('answer'),picked=new Set();
if(c.picker){value=undefined;picker(a,data)}
else if(c.range){const[min,max,st,def]=c.range,start=parseFloat(value)>=min&&parseFloat(value)<=max?parseFloat(value):def;value=start;
a.innerHTML=`<output>${start}<small> ${c.unit}</small></output><div class=slider><button aria-label="weniger">−</button><input type=range min=${min} max=${max} step=${st} value=${start} aria-label="${c.q}"><button aria-label="mehr">+</button></div>`;
const r=a.querySelector('input'),o=a.querySelector('output'),set=v=>{r.value=v;value=+r.value;o.firstChild.textContent=value};r.oninput=()=>set(r.value);const[m,p]=a.querySelectorAll('button');m.onclick=()=>set(+r.value-st);p.onclick=()=>set(+r.value+st)}
else if(c.text){const i=document.createElement('input');i.value=value??'';i.placeholder='z. B. Canyon Endurace';i.oninput=()=>value=i.value;a.append(i)}
else{const items=c.multi?Object.entries(c.multi):c.choice.map(x=>[x,x]);for(const[key,label] of items){const b=document.createElement('button');b.className='option';b.textContent=label;const on=c.multi?data[key]==='ja':value===key;if(on&&c.multi)picked.add(key);b.setAttribute('aria-pressed',on);
b.onclick=()=>{if(c.multi){picked.has(key)?picked.delete(key):picked.add(key);b.setAttribute('aria-pressed',picked.has(key))}else{value=key;a.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}};a.append(b)}}
const go=()=>{if(++n<STEPS.length)step();else close()};
$('next').onclick=()=>{const d=load(c.s,{});if(c.picker)Object.assign(d,a.pick??{});else if(c.multi)for(const k in c.multi)d[k]=picked.has(k)?'ja':'nein';else if(value!==undefined)d[c.k]=String(value);save(c.s,d);const f=$(c.s);for(const[k,v] of Object.entries(d))if(f.elements[k])f.elements[k].value=v;go()};
$('skip').onclick=go;$('back').onclick=()=>{if(n){n--;step()}else close()}}
export function wizard(){n=0;$('wizard').hidden=false;document.body.classList.add('locked');step()}
function close(){$('wizard').hidden=true;document.body.classList.remove('locked');show('start')}
export function show(tab){for(const s of document.querySelectorAll('main>section'))s.hidden=s.id!=='tab-'+tab;
for(const b of document.querySelectorAll('nav button'))b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
$('menu').hidden=true;$('burger').setAttribute('aria-expanded','false');if(tab==='start')home();document.querySelector('main').scrollTo?.(0,0);if(tab==='bike'){document.querySelector('#picker + button')?.remove();bikeCard()}}
export function home(){const bike=load('bike',{}),h=load('history',[]),last=h.at(-1),adv=[...h].reverse().find(e=>e.advice),box=$('home');
box.innerHTML=`<div class="card hero"><small>Deine nächste Anpassung</small><h2></h2><p></p><button class="primary wide"></button></div><div class="card todo" hidden></div><div class=card><h3></h3><div class=pic></div><p class=facts></p></div><div class=stats><div><b>${h.length}</b>Messungen</div><div><b>${h.filter(e=>e.done).length}</b>Änderungen</div></div>`;
const hero=box.querySelector('.hero'),title=hero.querySelector('h2'),text=hero.querySelector('p'),btn=hero.querySelector('button');
if(adv&&!adv.done){title.textContent=adv.advice.title;text.textContent=`${adv.advice.why} Aus ${adv.pose??'deiner Messung'} vom ${adv.date}.`;btn.textContent='Im Verlauf ansehen';btn.onclick=()=>show('history')}
else{title.textContent=adv?.done?'Neu filmen':last?'Punkte prüfen':'Erstes Video aufnehmen';text.textContent=adv?.done?'Du hast etwas geändert. Filme erneut, um die Wirkung zu messen.':last?'Eine Anweisung gibt es, sobald du nach einer Analyse die Punkte geprüft hast.':'Wähle ein Seitenvideo von dir auf dem Rollentrainer.';btn.textContent='Zur Analyse';btn.onclick=()=>show('analyse')}
const card=box.querySelector('.pic').parentElement;card.querySelector('h3').textContent=(bike['Marke und Modell']||'Dein Rad')+(bike['Rahmengröße']?', '+bike['Rahmengröße']:'');card.querySelector('.pic').innerHTML=drawBike(bike);
card.querySelector('.facts').textContent=`Sattelhöhe ${bike['Sattelhöhe (mm)']||'fehlt'}, Kurbel ${bike['Kurbellänge (mm)']||'fehlt'} (mm)`;
const steps=[['Körpergröße angeben',!!load('rider',{})['Körpergröße (cm)'],wizard],['Rad und Sattelhöhe eintragen',!!bike['Sattelhöhe (mm)'],()=>show('bike')],['Video analysieren',h.length>0,()=>show('analyse')],['Gelenkpunkte prüfen',h.some(e=>e.advice),()=>show('analyse')]];
const todo=box.querySelector('.todo');todo.hidden=steps.every(x=>x[1]);todo.innerHTML='<h3>So kommst du zur Anweisung</h3>';for(const[t,ok,go] of steps){const b=document.createElement('button');b.className=ok?'done':'';b.textContent=(ok?'✓ ':'○ ')+t;b.onclick=go;todo.append(b)}}
export function initUi(){document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
$('burger').onclick=()=>{const m=$('menu');m.hidden=!m.hidden;$('burger').setAttribute('aria-expanded',!m.hidden)};$('ask').onclick=()=>{$('menu').hidden=true;wizard()};
show('start');if(!Object.keys(load('rider',{})).length&&!Object.keys(load('bike',{})).length)wizard()}
