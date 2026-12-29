// Reine Rechenlogik (ohne DOM), damit sie testbar ist
export const IDX={L:{sh:11,el:13,wr:15,hip:23,kn:25,an:27,he:29,toe:31},R:{sh:12,el:14,wr:16,hip:24,kn:26,an:28,he:30,toe:32}};
export const angle=(a,b,c)=>{const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];const d=Math.hypot(...u)*Math.hypot(...v);return d?Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/d)))*180/Math.PI:NaN};
export const incl=(a,b)=>Math.atan2(b.y-a.y,Math.abs(b.x-a.x))*180/Math.PI;
export const median=a=>{const s=a.filter(Number.isFinite).sort((x,y)=>x-y);if(!s.length)return NaN;const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
export const MIN=0.5;
// Gleitender Median über 5 Frames, nur sichere Punkte
export function smooth(frames){return frames.map((f,i)=>{const w=frames.slice(Math.max(0,i-2),i+3);const p={};for(const k in f.p){if(f.p[k].v<MIN){p[k]=null;continue}const g=w.map(x=>x.p[k]).filter(q=>q.v>=MIN);p[k]={x:median(g.map(q=>q.x)),y:median(g.map(q=>q.y)),v:f.p[k].v}}return{t:f.t,p}})}
export const DEF={knee:['Kniewinkel (Hüfte–Knie–Knöchel)',['hip','kn','an'],p=>angle(p.hip,p.kn,p.an)],
hip:['Hüftwinkel (Schulter–Hüfte–Knie)',['sh','hip','kn'],p=>angle(p.sh,p.hip,p.kn)],
ankle:['Sprunggelenk (Knie–Knöchel–Zehe)',['kn','an','toe'],p=>angle(p.kn,p.an,p.toe)],
foot:['Fußneigung (+ = Ferse höher)',['he','toe'],p=>incl(p.he,p.toe)],
trunk:['Oberkörper zur Horizontalen',['sh','hip'],p=>incl(p.sh,p.hip)],
elbow:['Ellenbogen (180° = gestreckt)',['sh','el','wr'],p=>angle(p.sh,p.el,p.wr)],
arm:['Arm zum Rumpf',['hip','sh','el'],p=>angle(p.hip,p.sh,p.el)]};
export const calc=(p,k)=>DEF[k][1].every(j=>p[j])?DEF[k][2](p):NaN;
// Qualität: an OT/UT und bei ruhigen Größen dürfen die Werte kaum schwanken
export const STEADY=['trunk','elbow','arm'];
export function quality(key,atPhase,spread,vis){if(!atPhase&&!STEADY.includes(key))return'Bewegungswert';if(spread>10)return'unsicher, schwankt';return vis>=.7&&!atPhase?'gemessen':'geschätzt'}
// Zeitabschnitt prüfen: Ende leer = Videoende, höchstens 30 s
export function segment(from,to,dur){const a=Math.max(0,parseFloat(from)||0),e=Math.min(parseFloat(to)||dur,dur,a+30);return e-a>=5?[a,e]:null}
// Kompakter Text zum Kopieren
export function compact(r,warnings){const q={'gemessen':'g','geschätzt':'s','unsicher, schwankt':'U','Bewegungswert':'B','nicht verfügbar':'-','von Hand geprüft':'H'};
return[`BikeFit ${r.side}${r.pose?' '+r.pose:''} ${r.part}, ${r.revs} Umdr. (g=gemessen s=geschätzt U=unsicher B=Bewegung H=von Hand)`,...r.rows.map(x=>`${x.label.replace(/ \(.*?\)(?=, Median)/,'').replace(', Median',' Med')}: ${x.value??'-'}${x.range?' ['+x.range.replace('°','')+']':''} ${q[x.q]}`),...(warnings.length?['Warnungen: '+warnings.join(' ')]:[])].join('\n')}
// Pedalumdrehungen aus der Knöchelhöhe (y wächst nach unten)
export function cycles(f){const y=f.map(x=>x.p.an?x.p.an.y:NaN),s=y.filter(Number.isFinite).sort((a,b)=>a-b);if(s.length<20)return{tdc:[],bdc:[]};
const lo=s[s.length*.05|0],hi=s[s.length*.95|0],mid=(lo+hi)/2,h=(hi-lo)*.25;
const shank=median(f.map(x=>x.p.an&&x.p.kn?Math.hypot(x.p.an.x-x.p.kn.x,x.p.an.y-x.p.kn.y):NaN));
if(!(hi-lo>shank*.3))return{tdc:[],bdc:[]};
const seg=[];let cur=null;y.forEach((v,i)=>{if(!Number.isFinite(v))return;const z=v>mid+h?'bdc':v<mid-h?'tdc':null;if(!z)return;if(!cur||cur.z!==z){cur={z,i,v};seg.push(cur)}else if(z==='bdc'?v>cur.v:v<cur.v){cur.i=i;cur.v=v}});
const inner=seg.slice(1,-1);return{tdc:inner.filter(x=>x.z==='tdc').map(x=>x.i),bdc:inner.filter(x=>x.z==='bdc').map(x=>x.i)}}
