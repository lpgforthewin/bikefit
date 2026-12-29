// Fragenkatalog, Menü, Navigation und Startseite
import {drawBike} from './bikes.js';
import {picker} from './picker.js';
import {garage,select,add,update,remove,belongs} from './garage.js';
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
const fill=()=>{const b=load('bike',{}),f=$('bike');for(const i of f.elements)if(i.name)i.value=b[i.name]??(i.tagName==='SELECT'?i.options[0].value:'')};
// Rad-Tab: gespeicherte Räder, Auswahl nur bei Bedarf
export function bikeCard(mode){const box=$('picker'),{list,cur}=garage();mode??=list.length?null:'new';box.innerHTML='';
const chips=document.createElement('div');chips.className='sizes';for(const b of list){const x=document.createElement('button');x.type='button';x.textContent=b['Marke und Modell']||'Rad ohne Namen';x.setAttribute('aria-pressed',b._id===cur._id);x.onclick=()=>{select(b._id);fill();bikeCard()};chips.append(x)}box.append(chips);
const button=(text,cls,fn)=>{const x=document.createElement('button');x.type='button';x.className=cls;x.textContent=text;x.onclick=fn;box.append(x);return x};
if(!mode){button('+ Weiteres Rad hinzufügen','wide',()=>bikeCard('new'));if(list.length>1)button('Gewähltes Rad löschen','ghost',()=>{if(confirm('Dieses Rad löschen? Gespeicherte Messungen bleiben erhalten.')){remove(cur._id);fill();bikeCard()}});return}
const area=document.createElement('div');box.append(area);picker(area);
const ok=button('Dieses Rad übernehmen','primary wide',()=>{if(!area.pick){ok.textContent='Erst alles auswählen';return}mode==='new'?add(area.pick):update(area.pick);fill();bikeCard();document.querySelector('main').scrollTo?.(0,0)});
if(list.length)button('Abbrechen','ghost',()=>bikeCard())}
let n=0;
function step(){const w=$('wizard'),c=STEPS[n],data=load(c.s,{});let value=c.k?data[c.k]:undefined;
w.innerHTML=`<div class=dots>${STEPS.map((_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div><h2>${c.q}</h2><p>${c.help??''}</p><div id=answer></div><div class=wizbtns><button id=next class="primary wide">${n===STEPS.length-1?'Fertig':'Weiter'}</button><button id=back class=ghost>${n?'Zurück':'Schließen'}</button><button id=skip class=ghost>Überspringen</button></div>`;
const a=$('answer'),picked=new Set();
if(c.picker){value=undefined;picker(a)}
else if(c.range){const[min,max,st,def]=c.range,start=parseFloat(value)>=min&&parseFloat(value)<=max?parseFloat(value):def;value=start;
a.innerHTML=`<output>${start}<small> ${c.unit}</small></output><div class=slider><button aria-label="weniger">−</button><input type=range min=${min} max=${max} step=${st} value=${start} aria-label="${c.q}"><button aria-label="mehr">+</button></div>`;
const r=a.querySelector('input'),o=a.querySelector('output'),set=v=>{r.value=v;value=+r.value;o.firstChild.textContent=value};r.oninput=()=>set(r.value);const[m,p]=a.querySelectorAll('button');m.onclick=()=>set(+r.value-st);p.onclick=()=>set(+r.value+st)}
else if(c.text){const i=document.createElement('input');i.value=value??'';i.placeholder='z. B. Canyon Endurace';i.oninput=()=>value=i.value;a.append(i)}
else{const items=c.multi?Object.entries(c.multi):c.choice.map(x=>[x,x]);for(const[key,label] of items){const b=document.createElement('button');b.className='option';b.textContent=label;const on=c.multi?data[key]==='ja':value===key;if(on&&c.multi)picked.add(key);b.setAttribute('aria-pressed',on);
b.onclick=()=>{if(c.multi){picked.has(key)?picked.delete(key):picked.add(key);b.setAttribute('aria-pressed',picked.has(key))}else{value=key;a.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}};a.append(b)}}
const go=()=>{if(c.s==='bike')garage();if(++n<STEPS.length)step();else close()};
$('next').onclick=()=>{const d=load(c.s,{});if(c.picker){if(a.pick)Object.assign(d,a.pick)}else if(c.multi)for(const k in c.multi)d[k]=picked.has(k)?'ja':'nein';else if(value!==undefined)d[c.k]=String(value);save(c.s,d);const f=$(c.s);for(const[k,v] of Object.entries(d))if(f.elements[k])f.elements[k].value=v;go()};
$('skip').onclick=go;$('back').onclick=()=>{if(n){n--;step()}else close()}}
export function wizard(){n=0;$('wizard').hidden=false;document.body.classList.add('locked');step()}
function close(){$('wizard').hidden=true;document.body.classList.remove('locked');show('start')}
export function show(tab){for(const s of document.querySelectorAll('main>section'))s.hidden=s.id!=='tab-'+tab;
for(const b of document.querySelectorAll('nav button'))b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
$('menu').hidden=true;$('burger').setAttribute('aria-expanded','false');if(tab==='start')home();document.querySelector('main').scrollTo?.(0,0);if(tab==='bike'){fill();bikeCard()}}
export function home(){const bike=load('bike',{}),h=load('history',[]).filter(e=>belongs(e,bike)),last=h.at(-1),adv=[...h].reverse().find(e=>e.advice),box=$('home');
box.innerHTML=`<div class="card hero"><small>Deine nächste Anpassung</small><h2></h2><p></p><button class="primary wide"></button></div><div class="card todo" hidden></div><div class=card><h3></h3><div class=pic></div><p class=facts></p></div><div class=stats><div><b>${h.length}</b>Messungen</div><div><b>${h.filter(e=>e.done).length}</b>Änderungen</div></div>`;
const hero=box.querySelector('.hero'),title=hero.querySelector('h2'),text=hero.querySelector('p'),btn=hero.querySelector('button');
if(adv&&!adv.done){title.textContent=adv.advice.title;text.textContent=`${adv.advice.why} Aus ${adv.pose??'deiner Messung'} vom ${adv.date}.`;btn.textContent='Im Verlauf ansehen';btn.onclick=()=>show('history')}
else{title.textContent=adv?.done?'Neu filmen':last?'Punkte prüfen':'Erstes Video aufnehmen';text.textContent=adv?.done?'Du hast etwas geändert. Filme erneut, um die Wirkung zu messen.':last?'Eine Anweisung gibt es, sobald du nach einer Analyse die Punkte geprüft hast.':'Wähle ein Seitenvideo von dir auf dem Rollentrainer.';btn.textContent='Zur Analyse';btn.onclick=()=>show('analyse')}
const card=box.querySelector('.pic').parentElement;card.querySelector('h3').textContent=(bike['Marke und Modell']||'Dein Rad')+(bike['Rahmengröße']?', '+bike['Rahmengröße']:'');card.querySelector('.pic').innerHTML=drawBike(bike);
card.querySelector('.facts').textContent=`Sattelhöhe ${bike['Sattelhöhe (mm)']||'fehlt'}, Kurbel ${bike['Kurbellänge (mm)']||'fehlt'} (mm)`;
const steps=[['Körpergröße angeben',!!load('rider',{})['Körpergröße (cm)'],wizard],['Rad und Sattelhöhe eintragen',!!bike['Sattelhöhe (mm)'],()=>show('bike')],['Video analysieren',h.length>0,()=>show('analyse')],['Gelenkpunkte prüfen',h.some(e=>e.advice),()=>show('analyse')]];
const todo=box.querySelector('.todo');todo.hidden=steps.every(x=>x[1]);todo.innerHTML='<h3>So kommst du zur Anweisung</h3>';for(const[t,ok,go] of steps){const b=document.createElement('button');b.className=ok?'done':'';b.textContent=(ok?'✓ ':'○ ')+t;b.onclick=go;todo.append(b)}}
export function initUi(){document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
$('burger').onclick=()=>{const m=$('menu');m.hidden=!m.hidden;$('burger').setAttribute('aria-expanded',!m.hidden)};const name=$('bike').elements['Marke und Modell'];name.readOnly=true;name.placeholder='Antippen zum Auswählen';name.onclick=()=>{bikeCard('edit');$('picker').scrollIntoView?.({behavior:'smooth'})};garage();$('ask').onclick=()=>{$('menu').hidden=true;wizard()};
show('start');if(!Object.keys(load('rider',{})).length&&!Object.keys(load('bike',{})).length)wizard()}
