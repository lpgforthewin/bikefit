// Zwei Videos an der Pedalstellung ausrichten und gleich schnell pro Umdrehung abspielen
const $=id=>document.getElementById(id);
export const rate=(periodA,periodB)=>periodA>0&&periodB>0?Math.min(2,Math.max(.5,periodB/periodA)):1;
export function initCompare(){const sides=['Vorher','Nachher'].map((name,i)=>{const s={marks:[]},card=document.createElement('div');card.className='card';
card.innerHTML=`<h2>${name}</h2><label class="btn">Video wählen<input type="file" accept="video/*" hidden></label><video muted playsinline controls hidden></video><div class=pair hidden><button>Pedal unten: 1. Mal</button><button>Pedal unten: nächstes Mal</button></div><p></p>`;
const v=card.querySelector('video'),p=card.querySelector('p'),pair=card.querySelector('.pair');card.querySelector('input').onchange=e=>{const f=e.target.files[0];if(!f)return;URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(f);v.hidden=pair.hidden=false;s.marks=[];p.textContent='Spule, bis das vordere Pedal ganz unten ist, und tippe auf „1. Mal“.'};
pair.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{v.pause();s.marks[k]=v.currentTime;const period=s.marks[1]-s.marks[0];p.textContent=`Startpunkt ${s.marks[0]?.toFixed(2)??'fehlt'} s`+(period>0?`, eine Umdrehung ${period.toFixed(2)} s`:'')});
$('sides').append(card);s.v=v;s.p=p;return s});const[a,b]=sides;
const ready=()=>{const ok=sides.every(s=>s.v.src&&s.marks[0]!==undefined);$('syncmsg').textContent=ok?'':'Wähle beide Videos und markiere bei jedem mindestens das 1. Mal.';return ok};
const pause=()=>sides.forEach(s=>s.v.pause());
$('syncplay').onclick=()=>{if(!ready())return;const per=s=>s.marks[1]-s.marks[0];pause();a.v.currentTime=a.marks[0];b.v.currentTime=b.marks[0];a.v.playbackRate=1;b.v.playbackRate=rate(per(a),per(b));sides.forEach(s=>s.v.play().catch(()=>{}))};
$('syncstop').onclick=pause;for(const[id,d] of [['stepback',-1],['stepfwd',1]])$(id).onclick=()=>{pause();sides.forEach(s=>s.v.currentTime+=d/30*(s===b?b.v.playbackRate:1))}}
