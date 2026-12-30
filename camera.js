// Kamera-Assistent: Wasserwaage, Live-Prüfung mit Pose-Erkennung, Countdown, automatische Aufnahme
const $=id=>document.getElementById(id);
// Neigung aus der Schwerkraft: Abweichung von der nächsten Viertel-Drehung und Kippen nach vorn/hinten
export function tilt(x,y,z){const r=Math.atan2(x,y)*180/Math.PI,roll=Math.abs(r-90*Math.round(r/90)),pitch=Math.abs(Math.atan2(z,Math.hypot(x,y))*180/Math.PI);const dx=r-90*Math.round(r/90),dy=Math.atan2(z,Math.hypot(x,y))*180/Math.PI;return{roll,pitch,dx,dy}}
// l: Pose-Punkte (0..1), aspect: Breite/Höhe des Bildes
export function frameCheck(l,aspect,light){if(light<60)return'Mehr Licht';if(!l)return'Keine Person erkannt';
const pts=[0,11,12,15,16,23,24,29,30,31,32].map(i=>l[i]).filter(p=>p.visibility>.5);
if(pts.some(p=>p.y<.07))return'Weiter weg: oben ist es zu knapp';if(pts.some(p=>p.y>.95))return'Weiter weg: unten ist es zu knapp';if(pts.some(p=>p.x<.04||p.x>.96))return'Rad und Körper mittig stellen';
const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y),torso=d(l[11],l[23]);if(d(l[11],l[12])/torso>.35)return'Nicht genau von der Seite';if(torso<.12)return'Näher heran';return''}
export function initCamera({getModel,detect,onVideo}){const box=$('camera'),live=$('live');let stream,facing='environment',timer,run=0,motion,level=null,rec;
const say=t=>{$('camhint').textContent=t};
// Ansagen sind fertige Tondateien über EINEN AudioContext: keine Systemstimme, kein Umschalten des Audiomodus
let audio,current,playing=false;const clips={};
const NAMES=['start','licht','niemand','oben','unten','mittig','seite','naeher','passt','countdown','drei','zwei','eins','los','zehn','gleich','fertig'];
const unlock=()=>{try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{return}
for(const n of NAMES)clips[n]??=fetch(`voice/${n}.mp3`).then(r=>r.arrayBuffer()).then(d=>new Promise((ok,no)=>audio.decodeAudioData(d,ok,no))).catch(()=>null)};
let wanted;const hush=()=>{wanted=null;try{current?.stop()}catch{}playing=false};
async function speak(n){hush();wanted=n;const buf=await clips[n];if(!buf||wanted!==n)return;try{if(audio.state!=='running')audio.resume();const src=audio.createBufferSource();src.buffer=buf;src.connect(audio.destination);src.onended=()=>{if(current===src)playing=false};current=src;playing=true;src.start()}catch{}}
const HINTS={'Mehr Licht':'licht','Keine Person erkannt':'niemand','Weiter weg: oben ist es zu knapp':'oben','Weiter weg: unten ist es zu knapp':'unten','Rad und Körper mittig stellen':'mittig','Nicht genau von der Seite':'seite','Näher heran':'naeher','Bildausschnitt passt ✓':'passt'};
// iOS meldet die Schwerkraft mit umgekehrtem Vorzeichen
const flip=typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission?-1:1;
const onMotion=e=>{const g=e.accelerationIncludingGravity;if(!g||g.x===null)return;level=tilt(g.x,g.y,g.z);const ok=level.roll<3&&level.pitch<6;$('level').textContent=ok?'Gerade ✓':`Schief ${Math.round(level.roll)}°, gekippt ${Math.round(level.pitch)}°`;$('level').className=ok?'ok':'';const w=$('bubble');w.hidden=false;w.className=ok?'ok':'';w.querySelector('i').style.transform=`rotate(${level.dx}deg)`;w.querySelector('b').style.transform=`translateY(${Math.max(-44,Math.min(44,level.dy*flip*3))}px)`};
function stop(){hush();run++;clearInterval(timer);if(rec?.state==='recording'){rec.onstop=null;rec.stop()}stream?.getTracks().forEach(t=>t.stop());stream=null;removeEventListener('devicemotion',onMotion);box.hidden=true}
function fail(){clearInterval(timer);if(rec?.state==='recording'){rec.onstop=null;rec.stop()}delete live.dataset.count;hush();run++;say('Das Kamerabild ist stehen geblieben. Schließe den Assistenten und nutze „Mit iPhone-Kamera filmen“.');$('camrec').disabled=true}
// iOS hält die Vorschau manchmal an
$('live').onpause=()=>{if(stream&&!box.hidden)live.play().catch(()=>{})};
async function start(){const mine=++run;stream?.getTracks().forEach(t=>t.stop());$('camrec').textContent='Countdown und Aufnahme';$('camrec').disabled=false;
try{stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30},facingMode:facing}})}catch{say('Kein Zugriff auf die Kamera. Erlaube ihn in den Einstellungen oder lade ein Video hoch.');$('camrec').disabled=true;return}
if(mine!==run){stream.getTracks().forEach(t=>t.stop());return}live.srcObject=stream;live.classList.toggle('mirror',facing==='user');await live.play().catch(()=>{});
const track=stream.getVideoTracks()[0];track.onmute=track.onended=()=>{if(mine===run)fail()};say('Lade Erkennung …');
try{await getModel()}catch{say('Live-Prüfung nicht verfügbar. Du kannst trotzdem aufnehmen.');return}
let last='';const cv=document.createElement('canvas');cv.width=80;cv.height=45;clearInterval(timer);timer=setInterval(()=>{if(mine!==run||rec?.state==='recording'||!live.videoWidth||live.dataset.count)return;
const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(live,0,0,80,45);const d=x.getImageData(0,0,80,45).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.3*d[i]+.59*d[i+1]+.11*d[i+2];
const msg=frameCheck(detect(live),live.videoWidth/live.videoHeight,s/3600)||'Bildausschnitt passt ✓';say(msg);$('guide').className=msg.endsWith('✓')?'ok':'';if(msg!==last&&!playing){speak(HINTS[msg]);last=msg}},900)}
$('cam').onclick=async()=>{unlock();box.hidden=false;level=null;$('bubble').hidden=true;$('level').textContent='Wasserwaage nicht verfügbar';speak('start');
try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission();addEventListener('devicemotion',onMotion)}catch{}
if(!box.hidden)start()};
$('camclose').onclick=stop;$('camflip').onclick=()=>{if(rec?.state==='recording')return;facing=facing==='user'?'environment':'user';start()};
$('camrec').onclick=async()=>{if(!stream)return;const b=$('camrec'),mine=run;if(rec?.state==='recording'){rec.stop();return}b.disabled=true;unlock();clearInterval(timer);live.dataset.count=1;speak('countdown');
for(let i=10;i>0;i--){say(`Aufnahme in ${i} … steig auf und tritt locker`);if(i<=3)speak(['eins','zwei','drei'][i-1]);await new Promise(r=>setTimeout(r,1000));if(mine!==run){delete live.dataset.count;return}}
const parts=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>parts.push(e.data);rec.onstop=()=>{delete live.dataset.count;const blob=new Blob(parts,{type:rec.mimeType});stop();const a=$('dl');a.href=URL.createObjectURL(blob);a.download='bikefit.'+(blob.type.includes('mp4')?'mp4':'webm');a.hidden=false;speak('fertig');onVideo(blob)};
rec.start();b.disabled=false;b.textContent='Aufnahme stoppen';speak('los');let seen=-1,stuck=0;for(let i=20;i>0;i--){if(mine!==run||rec.state!=='recording')return;say(`Aufnahme läuft, noch ${i} s`);if(i===10)speak('zehn');if(i===3)speak('gleich');stuck=live.currentTime===seen?stuck+1:0;seen=live.currentTime;if(stuck>=2){fail();return}await new Promise(r=>setTimeout(r,1000))}if(mine===run&&rec.state==='recording')rec.stop()}}
