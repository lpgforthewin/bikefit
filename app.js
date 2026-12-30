import {IDX,DEF,MIN,angle,incl,calc,smooth,cycles,median,quality,segment,compact} from './core.js';
import {advise} from './coach.js';
import {initUi} from './ui.js';
import {gauge,trend} from './bikes.js';
import {initCamera} from './camera.js';
import {garage,update,belongs} from './garage.js';
import {initCompare} from './compare.js';
import {cockpit} from './cockpit.js';
const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const $=id=>document.getElementById(id),video=$('video'),cv=$('overlay'),ctx=cv.getContext('2d');
let lm,frames=[],ts=0,busy=false,result;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{alert('Speichern nicht möglich.');return false}};
// Profile: "Label" = Zahl, "Label:a|b" = Auswahl, "Label:" = Text
const FORMS={rider:['Körpergröße (cm)','Schrittlänge (cm)','Oberkörperlänge (cm)','Armlänge (cm)','Schulterbreite (cm)','Beweglichkeit:niedrig|mittel|hoch','Erfahrung:Anfänger|Fortgeschritten|Experte','Fahrposition:Komfort|Ausgewogen|Aerodynamisch|Wettkampf','Kniebeschwerden:nein|ja','Rückenbeschwerden:nein|ja','Nackenbeschwerden:nein|ja','Taubheit Hände/Füße:nein|ja','Sitzbeschwerden:nein|ja','Sonstige Beschwerden:'],
bike:['Marke und Modell:','Rahmengröße:','Stack (mm)','Reach (mm)','Kurbellänge (mm)','Sattelhöhe (mm)','Sattelversatz (mm)','Sattelneigung (Grad)','Sattelmodell:','Sitzrohr (mm)','Sitzrohrwinkel (Grad)','Lenkerhöhe (mm)','Lenkerbreite (mm)','Vorbaulänge (mm)','Spacer (mm)','Sattelspitze–Lenker (mm)','Sattelüberhöhung (mm)','Pedal-/Cleatsystem:']};
const MAIN=['Körpergröße (cm)','Erfahrung','Fahrposition','Kniebeschwerden','Rückenbeschwerden','Nackenbeschwerden','Taubheit Hände/Füße','Sitzbeschwerden','Marke und Modell','Rahmengröße','Sattelhöhe (mm)','Kurbellänge (mm)'];
for(const[id,fs] of Object.entries(FORMS)){const data=load(id,{}),el=$(id),more=document.createElement('details');more.innerHTML='<summary>Weitere Angaben (optional)</summary><div class=fields></div>';
for(const f of fs){const[name,o]=f.split(':'),l=document.createElement('label');l.textContent=name;let i;if(o){i=document.createElement('select');o.split('|').forEach(x=>i.add(new Option(x)))}else{i=document.createElement('input');if(o===undefined){i.type='number';i.step='0.5'}}i.name=name;if(data[name]!==undefined)i.value=data[name];l.append(i);(MAIN.includes(name)?el:more.lastChild).append(l)}
el.append(more);el.oninput=()=>{const d=Object.fromEntries(new FormData(el));id==='bike'?update(d):save(id,d)};}
const status=t=>$('status').textContent=t;
async function model(){if(lm)return lm;status('Lade Pose-Modell (beim ersten Mal ca. 10 MB) …');const{PoseLandmarker,FilesetResolver}=await import(V+'/vision_bundle.mjs');const fs=await FilesetResolver.forVisionTasks(V+'/wasm');
const make=d=>PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:'VIDEO',numPoses:1});
try{lm=await make('GPU')}catch{lm=await make('CPU')}return lm}
const wait=(ev,ms,msg)=>new Promise((res,rej)=>{const ok=()=>{clearTimeout(tm);res()},tm=setTimeout(()=>{video.removeEventListener(ev,ok);rej(Error(msg))},ms);video.addEventListener(ev,ok,{once:true})});
const seek=async t=>{if(Math.abs(video.currentTime-t)<.001&&video.readyState>=2&&!video.seeking)return;const p=wait('seeked',8000,`Video reagiert nicht (Sprung zu ${t.toFixed(1)} s, Status ${video.readyState}).`);video.currentTime=t;await p};
// iOS dekodiert Bilder erst nach einmaligem Abspielen
async function prime(){try{await Promise.race([video.play(),new Promise((_,j)=>setTimeout(j,4000))])}catch{}video.pause();if(video.readyState<2)await wait('loadeddata',8000,'Das iPhone liefert keine Videobilder. Tippe im Video auf Play und lade es dann erneut.')}
const detect=()=>lm.detectForVideo(video,ts+=33).landmarks[0];
function imageQuality(){const c=document.createElement('canvas');c.width=320;c.height=Math.round(320*video.videoHeight/video.videoWidth);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(video,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,g=[];for(let i=0;i<d.length;i+=4)g.push(.3*d[i]+.59*d[i+1]+.11*d[i+2]);
const W=c.width;let s=0,s2=0,n=0;for(let i=W;i<g.length-W;i++){const l=4*g[i]-g[i-1]-g[i+1]-g[i-W]-g[i+W];s+=l;s2+=l*l;n++}return{light:g.reduce((a,b)=>a+b)/g.length,sharp:s2/n-(s/n)**2}}
function nearSide(all){const score=s=>all.reduce((a,l)=>a+Object.values(IDX[s]).reduce((b,i)=>b+l[i].visibility,0),0);return score('L')>=score('R')?'L':'R'}
async function precheck(){const found=[],q=[];for(let i=1;i<=5;i++){status(`Prüfe Aufnahme: Bild ${i} von 5 …`);await seek(video.duration*i/6);q.push(imageQuality());const l=detect();if(l)found.push(l)}
const w=[];if(median(q.map(x=>x.light))<60)w.push('Beleuchtung zu dunkel.');if(median(q.map(x=>x.sharp))<40)w.push('Bild wirkt unscharf.');
if(found.length<4)w.push('Person wird nicht zuverlässig erkannt.');
if(found.length){const s=IDX[nearSide(found)];for(const[k,i] of Object.entries(s)){if(median(found.map(l=>l[i].visibility))<MIN)w.push(`Punkt "${k}" verdeckt oder unsicher.`)}
if(found.some(l=>Object.values(s).some(i=>l[i].x<.01||l[i].x>.99||l[i].y<.01||l[i].y>.99)))w.push('Körper teilweise außerhalb des Bildes.');
const W=video.videoWidth,H=video.videoHeight,d=(a,b)=>Math.hypot((a.x-b.x)*W,(a.y-b.y)*H);if(median(found.map(l=>d(l[11],l[12])/d(l[s.sh],l[s.hip])))>.35)w.push('Kamera steht vermutlich nicht exakt seitlich.')}
$('warn').innerHTML=w.map(x=>`<li>${x}</li>`).join('')||'<li class=ok>Stichprobe ohne Auffälligkeiten. Kamerahöhe und Waagerechte werden nicht geprüft.</li>'}
async function open(blob){if(busy)return;busy=true;$('go').disabled=true;frames=[];result=null;$('from').value=$('to').value='';$('chart').hidden=true;$('results').innerHTML='';ctx.clearRect(0,0,cv.width,cv.height);
try{$('setup').hidden=false;await new Promise((r,j)=>{video.onloadedmetadata=r;video.onerror=()=>j(Error('Videoformat wird nicht unterstützt. Bitte MP4 (H.264) verwenden.'));video.src=URL.createObjectURL(blob)});
if(!isFinite(video.duration)){await new Promise(r=>{video.ondurationchange=()=>isFinite(video.duration)&&r();video.currentTime=1e7})}
$('setup').hidden=false;cv.width=video.videoWidth;cv.height=video.videoHeight;await model();status('Starte Video …');await prime();await precheck();await seek(0);status('Bereit. Prüfe die Hinweise und starte die Analyse.');$('go').disabled=false}catch(e){status(e.message||'Fehler beim Laden. Internetverbindung beim ersten Start nötig.')}busy=false}
$('native').onchange=$('file').onchange=e=>{if(!e.target.files[0])return;$('dl').hidden=true;open(e.target.files[0])};
initCamera({getModel:model,detect:v=>lm.detectForVideo(v,ts+=33).landmarks[0],onVideo:open});initCompare();
$('go').onclick=async()=>{if(busy)return;busy=true;$('go').disabled=true;video.pause();frames=[];$('results').innerHTML='';$('chart').hidden=true;let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}try{const seg=segment($('from').value,$('to').value,video.duration);if(!seg)throw Error('Der Abschnitt muss mindestens 5 Sekunden lang sein und im Video liegen.');const[a,end]=seg,raw=[];for(let t=a;t<end;t+=1/30){await seek(t);const l=detect();raw.push({t,l});if(raw.length%15===0){$('bar').hidden=false;$('bar').value=(t-a)/(end-a)*100;status(`Analysiere … ${Math.round((t-a)/(end-a)*100)} %`)}}
const found=raw.filter(r=>r.l).map(r=>r.l);if(found.length<raw.length*.6)throw Error('In zu wenigen Bildern eine Person erkannt. Bitte neu aufnehmen.');
const side=nearSide(found),W=video.videoWidth,H=video.videoHeight;
frames=smooth(raw.map(r=>({t:r.t,p:Object.fromEntries(Object.entries(IDX[side]).map(([k,i])=>{const q=r.l?.[i];return[k,q?{x:q.x*W,y:q.y*H,v:q.visibility}:{v:0}]}))})));
await report(side,seg);status('Analyse fertig. Spiele das Video ab, um das Skelett zu sehen.');await seek(a);draw();$('results').scrollIntoView?.({behavior:'smooth'})}catch(e){status(e.message)}$('bar').hidden=true;lock?.release();busy=false;$('go').disabled=false};
const tableHtml=rows=>`<table><tr><th>Größe<th>Wert<th>Streuung (10–90 %)<th>Qualität</tr>${rows.map(r=>`<tr><td>${r.label}<td><b>${r.value===null?'–':r.value+'°'}</b><td>${r.range}<td>${r.q}</tr>`).join('')}</table>`;
const TILES=[['Knie unten (UT), von Hand','Knie unten'],['Knie unten (UT)','Knie unten'],['Knie oben (OT)','Knie oben'],['Hüfte oben (OT)','Hüfte oben'],['Oberkörper','Rumpf'],['Ellenbogen','Ellenbogen']];
function tiles(rows){const seen=new Set();return'<div class=tiles>'+TILES.map(([k,n])=>{const r=rows.find(r=>r.label.startsWith(k));if(!r||seen.has(n))return'';seen.add(n);const bad=r.value===null||r.q.startsWith('unsicher');return`<div class="tile${bad?' bad':''}"><small>${n}</small><b>${r.value===null?'–':r.value+'°'}</b><small>${r.q}</small></div>`}).join('')+'</div>'}
function copyButton(r){const b=document.createElement('button'),o=document.createElement('textarea'),d=document.createElement('div');b.textContent='Werte kopieren';o.rows=14;o.style.width='100%';o.readOnly=o.hidden=true;const text=compact(r,r.warnings??[]);
b.onclick=async()=>{try{await navigator.clipboard.writeText(text);b.textContent='Kopiert'}catch{o.value=text;o.hidden=false;o.select()}};d.append(b,o);return d}
async function report(side,[a,end]){const c=cycles(frames),ok=c.tdc.length>=3&&c.bdc.length>=3,rows=[];
const add=(label,key,idx)=>{const fs=idx?idx.map(i=>frames[i]):frames;const vals=fs.map(f=>calc(f.p,key)),good=vals.filter(Number.isFinite);const vis=median(fs.flatMap(f=>DEF[key][1].map(j=>f.p[j]?.v??0)));
const usable=good.length>=(idx?3:vals.length*.6)&&good.length>=vals.length*.6;const s=[...good].sort((a,b)=>a-b);
rows.push({label,value:usable?Math.round(median(good)):null,range:usable?`${Math.round(s[s.length*.1|0])}–${Math.round(s[s.length*.9|0])}°`:'',q:!usable?'nicht verfügbar':quality(key,!!idx,s[s.length*.9|0]-s[s.length*.1|0],vis)})};
if(ok){add('Knie unten (UT)','knee',c.bdc);add('Knie oben (OT)','knee',c.tdc);add('Hüfte oben (OT)','hip',c.tdc);add('Sprunggelenk unten (UT)','ankle',c.bdc)}
for(const k of Object.keys(DEF))add(DEF[k][0]+', Median',k);
const part=`${a.toFixed(0)}–${end.toFixed(0)} s`;result={date:new Date().toLocaleString('de-DE'),part,side,revs:c.bdc.length,rows};
const pain=hasPain();
const pose=$('pose').value;
$('results').innerHTML=`<div class=card><h2>${pose}, ${part}</h2><p>${side==='L'?'Linke':'Rechte'} Seite, ${c.bdc.length} Umdrehungen erkannt.</p>${ok?'':'<p>Weniger als 3 Umdrehungen: keine Werte am oberen und unteren Punkt. Wähle einen längeren Abschnitt.</p>'}${tiles(rows)}${pain?'<p>Du hast Beschwerden angegeben: Ändere nichts in großen Schritten und lass anhaltende Schmerzen ärztlich oder von einem Bikefitter abklären.</p>':''}<details><summary>Alle Werte</summary>${tableHtml(rows)}</details><p id=saved></p></div>`;
result.pose=pose;result.id=Date.now();result.warnings=[...document.querySelectorAll('#warn li:not(.ok)')].map(l=>l.textContent);
const card=$('results').firstElementChild;card.append(copyButton(result));
const h=load('history',[]);h.push({...result,bike:load('bike',{})});$('saved').textContent=save('history',h)?'Im Verlauf gespeichert.':'Nicht gespeichert.';history_();chart(ok?c.tdc:[]);
if(ok){const hint=document.createElement('div');hint.id='advice';hint.className='card hero';hint.innerHTML='<small>Deine Anweisung</small><h2>Erst Punkte prüfen</h2><p>Kontrolliere unten die Gelenkpunkte. Danach bekommst du eine klare Anweisung.</p>';$('results').prepend(hint);await fixer(c.bdc)}await cockpitCard()}
// Cockpit-Check: Oberkörperpunkte an einem Bild prüfen
async function cockpitCard(){const current=result;if(current.pose!=='Bremsgriffe')return note('Cockpit-Check','Er funktioniert mit den Händen an den Bremsgriffen. Wähle dafür diese Haltung und analysiere den Abschnitt.');
const ok=frames.map((f,i)=>i).filter(i=>['sh','el','wr','hip'].every(k=>frames[i].p[k]));if(!ok.length)return note('Cockpit-Check','Schulter, Ellenbogen oder Handgelenk sind nicht sicher erkennbar.');
const box=document.createElement('div');box.className='card fix';box.innerHTML='<h2>Cockpit-Check</h2><p>Schiebe die Punkte auf Schultergelenk, Ellenbogen, Handgelenk und Hüftgelenk.</p>';$('results').append(box);
const p=await editor(box,ok[ok.length>>1],['wr','el','sh','hip']),b=document.createElement('button'),out=document.createElement('div');b.className='primary wide';b.textContent='Cockpit prüfen';box.append(b,out);
b.onclick=()=>{const c=cockpit({elbow:Math.round(angle(p.sh,p.el,p.wr)),trunk:Math.round(incl(p.sh,p.hip)),goal:load('rider',{})['Fahrposition'],pain:hasPain(),saddleOpen:!!load('history',[]).find(x=>x.id===current.id)?.advice?.delta});
out.className='card hero';out.innerHTML='<h2></h2><p></p><p></p><p>Sicherheit: gering. Ein Bild, Richtwerte sind grob.</p>';out.querySelector('h2').textContent=c.title;const[x,y]=out.querySelectorAll('p');x.textContent=c.facts;y.textContent=c.tip;
const h=load('history',[]),e=h.find(q=>q.id===current.id);if(e){e.cockpit=c.title;save('history',h);history_()}}}
function note(title,text){const d=document.createElement('div');d.className='card';d.innerHTML='<h2></h2><p></p>';d.querySelector('h2').textContent=title;d.querySelector('p').textContent=text;$('results').append(d)}
// Ausschnitt eines Bildes mit verschiebbaren Punkten
async function editor(box,i,keys,onChange){await seek(frames[i].t);const p=Object.fromEntries(keys.map(k=>[k,{...frames[i].p[k]}])),q=Object.values(p);
const span=Math.max(Math.max(...q.map(v=>v.y))-Math.min(...q.map(v=>v.y)),Math.max(...q.map(v=>v.x))-Math.min(...q.map(v=>v.x))),pad=span*.3;
const x0=Math.max(0,Math.min(...q.map(v=>v.x))-pad),y0=Math.max(0,Math.min(...q.map(v=>v.y))-pad),w=Math.min(video.videoWidth,Math.max(...q.map(v=>v.x))+pad)-x0,hh=Math.min(video.videoHeight,Math.max(...q.map(v=>v.y))+pad)-y0;
const img=document.createElement('canvas'),c=document.createElement('canvas');img.width=c.width=Math.round(w);img.height=c.height=Math.round(hh);img.getContext('2d')?.drawImage(video,x0,y0,w,hh,0,0,img.width,img.height);
const paint=()=>{onChange?.(p);const x=c.getContext('2d');if(!x)return;x.drawImage(img,0,0);const u=c.width/350;x.strokeStyle='#c7b8f0';x.lineWidth=u*1.5;x.beginPath();q.forEach((v,n)=>x[n?'lineTo':'moveTo'](v.x-x0,v.y-y0));x.stroke();for(const v of q){x.strokeStyle='#a996e0';x.lineWidth=u*2;x.beginPath();x.arc(v.x-x0,v.y-y0,u*7,0,7);x.stroke()}};
let drag,last;const at=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width+x0,y:(e.clientY-r.top)*c.height/r.height+y0}};
c.onpointerdown=e=>{last=at(e);drag=q.reduce((m,v)=>Math.hypot(v.x-last.x,v.y-last.y)<Math.hypot(m.x-last.x,m.y-last.y)?v:m);c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(!drag)return;const n=at(e);drag.x+=n.x-last.x;drag.y+=n.y-last.y;last=n;paint()};c.onpointerup=c.onpointercancel=()=>drag=null;paint();box.append(c);return p}
const hasPain=()=>Object.entries(load('rider',{})).some(([k,v])=>(k.includes('eschwerden')||k.includes('Taubheit'))&&v&&v!=='nein');
function adviceCard(box,id){const h=load('history',[]),e=h.find(x=>x.id===id);if(!e?.advice)return;const a=e.advice;box.className='card hero';box.innerHTML='<small>Deine Anweisung</small><h2></h2>';box.querySelector('h2').textContent=a.title;const knee=e.rows.find(r=>r.q==='von Hand geprüft')?.value;if(Number.isFinite(knee))box.insertAdjacentHTML('beforeend',gauge(knee));
const add=t=>{if(!t)return;const p=document.createElement('p');p.textContent=t;box.append(p)};add(a.why);add(a.target);add(a.effect&&'Erwartung: '+a.effect);add(a.sure&&'Sicherheit: '+a.sure+'.');
if(hasPain())add('Du hast Beschwerden angegeben: Lass sie ärztlich oder von einem Bikefitter abklären, bevor du viel veränderst.');
if(!a.delta)return;if(e.done){add('Umgesetzt: '+(e.done>0?'+':'')+e.done+' mm. Filme jetzt erneut.');return}
add('Ändere nur diese eine Sache, fahre ein paar Minuten und filme neu. Bei Schmerzen zurückstellen.');
const l=document.createElement('label'),i=document.createElement('input'),b=document.createElement('button');l.textContent='Wirklich geändert um (mm, minus = tiefer)';i.type='number';i.value=a.delta;l.append(i);b.className='primary wide';b.textContent='Änderung eintragen';
b.onclick=()=>{const d=Math.round(parseFloat(i.value));if(!d||Math.abs(d)>30){alert('Bitte eine Änderung zwischen 1 und 30 mm eintragen.');return}const all=load('history',[]),x=all.find(q=>q.id===id);x.done=d;save('history',all);const{list,cur}=garage(),bike=list.find(b=>b._id===x.bike?._id)??cur,mm=parseFloat(bike['Sattelhöhe (mm)']);if(mm>0){bike['Sattelhöhe (mm)']=String(mm+d);if(bike._id===cur._id){update(bike);$('bike').elements['Sattelhöhe (mm)'].value=mm+d}else save('bikes',list.map(b=>b._id===bike._id?bike:b))}adviceCard(box,id);history_()};box.append(l,b)}
// Untere Totpunkte zeigen, Punkte von Hand verschiebbar
async function fixer(bdc){const pick=[...new Set([0,bdc.length>>1,bdc.length-1].map(i=>bdc[i]))].filter(i=>['hip','kn','an'].every(k=>frames[i].p[k]));if(!pick.length)return;
const box=document.createElement('div');box.className='card fix';box.innerHTML='<h2>Sitzen die Punkte richtig?</h2><p>Schiebe die Punkte auf Hüftgelenk, Kniemitte und Außenknöchel des <b>vorderen</b> Beins. Du kannst neben dem Punkt ziehen, damit der Finger nichts verdeckt.</p>';$('results').append(box);const items=[];
for(const i of pick){const label=document.createElement('h3');box.append(label);let cur;
const val=()=>angle(cur.hip,cur.kn,cur.an);await editor(box,i,['hip','kn','an'],p=>{cur=p;label.textContent=`Bei ${frames[i].t.toFixed(1)} s: Knie ${Math.round(val())}°`});items.push(val)}
const b=document.createElement('button');b.className='primary wide';b.textContent='Punkte geprüft, Werte übernehmen';box.append(b);const current=result;
b.onclick=()=>{const v=items.map(f=>f()),row={label:'Knie unten (UT), von Hand',value:Math.round(median(v)),range:`${Math.round(Math.min(...v))}–${Math.round(Math.max(...v))}°`,q:'von Hand geprüft'};
current.rows=[row,...current.rows.filter(r=>r.q!=='von Hand geprüft')];const h=load('history',[]),e=h.find(x=>x.id===current.id);if(e){e.rows=current.rows;e.advice=advise({knee:row.value,pain:hasPain(),saddle:e.bike?.['Sattelhöhe (mm)'],camera:e.warnings?.some(w=>w.includes('seitlich'))});delete e.done;save('history',h);history_();const box=$('advice');adviceCard(box,e.id);box.scrollIntoView?.({behavior:'smooth'})}b.textContent=`Gespeichert: Knie unten ${row.value}°`}}
const title=e=>`${e.pose??'Messung'}, ${e.date}${e.part?', '+e.part:''}`;
function history_(){const h=load('history',[]),box=$('history');box.innerHTML=h.length?'':'<div class=card><h2>Noch keine Messung</h2><p>Analysiere ein Video, dann erscheint es hier.</p></div>';
box.insertAdjacentHTML('beforeend',trend(h.filter(e=>belongs(e,load('bike',{})))));[...h.entries()].reverse().forEach(([i,e])=>{const d=document.createElement('details'),t=document.createElement('summary'),del=document.createElement('button');d.className='card';t.textContent=title(e)+(e.bike?.['Marke und Modell']?', '+e.bike['Marke und Modell']:'');
del.textContent='Messung löschen';del.onclick=()=>{if(!confirm('Diese Messung endgültig löschen?'))return;h.splice(i,1);save('history',h);history_()};d.append(t);d.insertAdjacentHTML('beforeend',tiles(e.rows)+tableHtml(e.rows));if(e.advice){const a=document.createElement('p');a.textContent=`Anweisung: ${e.advice.title}${e.done?` (umgesetzt: ${e.done>0?'+':''}${e.done} mm)`:''}`;d.append(a);if(!e.done&&i===h.length-1){const c=document.createElement('div');d.append(c);adviceCard(c,e.id)}}if(e.cockpit){const c=document.createElement('p');c.textContent='Cockpit: '+e.cockpit;d.append(c)}d.append(copyButton({...e,part:e.part??'ganzes Video'}),del);box.append(d)});compare(h)}
function compare(h){const box=$('compare');box.innerHTML='';if(h.length<2)return;box.className='card';box.innerHTML='<h2>Vergleichen</h2>';const sel=[h.length-2,h.length-1].map((n,k)=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=k?'Nachher':'Vorher';h.forEach((e,i)=>s.add(new Option(title(e),i)));s.value=n;l.append(s);box.append(l);return s}),out=document.createElement('div');box.append(out);
const show=()=>{const[x,y]=sel.map(s=>h[s.value].rows);out.innerHTML='<table><tr><th>Größe<th>Vorher<th>Nachher<th>Differenz</tr>'+y.map(r=>{const o=x.find(q=>q.label===r.label),both=o?.value!=null&&r.value!=null,unsure=[r.q,o?.q].includes('unsicher, schwankt');return`<tr><td>${r.label}<td>${o?.value??'–'}<td>${r.value??'–'}<td>${both?(r.value-o.value>0?'+':'')+(r.value-o.value)+'°'+(unsure?' (unsicher)':''):'–'}</tr>`}).join('')+'</table>'};sel.forEach(s=>s.onchange=show);show()}
// Mittlerer Kniewinkel über eine Umdrehung, OT bis OT
function chart(tdc){const c=$('chart');c.hidden=tdc.length<2;if(c.hidden)return;const bins=Array.from({length:36},()=>[]);for(let n=1;n<tdc.length;n++)for(let i=tdc[n-1];i<tdc[n];i++)bins[(i-tdc[n-1])/(tdc[n]-tdc[n-1])*36|0].push(calc(frames[i].p,'knee'));
const x=c.getContext('2d');x.clearRect(0,0,720,260);x.font='14px sans-serif';x.fillStyle=x.strokeStyle='#8fa3ad';for(let a=60;a<=180;a+=30){const y=230-(a-60)*1.75;x.fillText(a+'°',4,y);x.fillRect(40,y,670,.5)}x.fillText('Kniewinkel: OT → UT → OT',270,254);x.strokeStyle='#c7b8f0';x.lineWidth=3;x.beginPath();let pen=false;bins.forEach((b,i)=>{const m=median(b);if(!isFinite(m)){pen=false;return}x[pen?'lineTo':'moveTo'](40+i*670/35,230-(m-60)*1.75);pen=true});x.stroke()}
function draw(){ctx.clearRect(0,0,cv.width,cv.height);if(!frames.length)return;const n=Math.round((video.currentTime-frames[0].t)*30);if(n<0||n>=frames.length)return;const p=frames[n].p,u=cv.width/400;
ctx.lineWidth=u*1.5;ctx.strokeStyle='#c7b8f0';for(const[a,b] of [['sh','el'],['el','wr'],['sh','hip'],['hip','kn'],['kn','an'],['an','he'],['he','toe'],['an','toe']])if(p[a]&&p[b]){ctx.beginPath();ctx.moveTo(p[a].x,p[a].y);ctx.lineTo(p[b].x,p[b].y);ctx.stroke()}
ctx.fillStyle='#fff';for(const q of Object.values(p))if(q){ctx.beginPath();ctx.arc(q.x,q.y,u*2.5,0,7);ctx.fill()}
ctx.font=`bold ${u*11}px sans-serif`;ctx.lineWidth=u*2;ctx.strokeStyle='#000';ctx.fillStyle='#c7b8f0';for(const[k,j] of [['knee','kn'],['hip','hip'],['elbow','el'],['ankle','an'],['trunk','sh']]){const v=calc(p,k);if(isFinite(v)){const s=Math.round(v)+'°';ctx.strokeText(s,p[j].x+u*5,p[j].y);ctx.fillText(s,p[j].x+u*5,p[j].y)}}}
const loop=()=>{draw();if(!video.paused)requestAnimationFrame(loop)};video.onplay=loop;video.ontimeupdate=()=>{if(video.paused&&!busy)draw()};
history_();if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

initUi();
$('setfrom').onclick=()=>$('from').value=(Math.floor(video.currentTime*2)/2).toString();$('setto').onclick=()=>$('to').value=(Math.ceil(video.currentTime*2)/2).toString();
$('export').onclick=async()=>{const data=JSON.stringify({rider:load('rider',{}),bike:load('bike',{}),bikes:load('bikes',[]),history:load('history',[])}),file=new File([data],'bikefit-sicherung.json',{type:'application/json'});
if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]})}catch{}return}const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()};
$('import').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.history))throw 0;if(!confirm('Vorhandene Profile und Messungen durch die Sicherung ersetzen?'))return;for(const k of ['rider','bike','history'])save(k,d[k]);save('bikes',d.bikes??[]);location.reload()}catch{alert('Diese Datei ist keine BikeFit-Sicherung.')}};
$('retake').onclick=()=>{if(!busy)$('cam').click()};
$('discard').onclick=()=>{if(busy||!confirm('Video aus der App entfernen? Gespeicherte Messungen bleiben. Nicht gesicherte Aufnahmen sind dann weg.'))return;video.pause();video.removeAttribute('src');video.load();frames=[];result=null;ctx.clearRect(0,0,cv.width,cv.height);$('setup').hidden=true;$('results').innerHTML='';$('warn').innerHTML='';$('chart').hidden=true;$('dl').hidden=true;$('dl').removeAttribute('href');$('file').value=$('native').value='';status('Video entfernt. Wähle ein neues oder nimm eines auf.')};
