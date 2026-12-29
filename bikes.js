// Geometrie laut bikeinsights.com, abgerufen 12/2026. Größe: [Stack, Reach, Sitzrohr, Sitzrohrwinkel]
export const BIKES={
'Triban RC 500 (2022)':{XS:[524,375,450,75],S:[542,380,480,74.5],M:[569,379,500,73.5],L:[603,385,520,73.5],XL:[633,386,530,73]},
'Canyon Endurace AL (2025)':{'3XS':[510,350,402,73.5],'2XS':[529,354,432,73.5],XS:[548,370,462,73.5],S:[568,375,492,73.5],M:[590,378,522,73.5],L:[611,387,552,73.5],XL:[637,405,582,73.5],'2XL':[656,414,612,73.5]},
'Cube Attain (2025)':{'47':[525,375,410,74.6],'50':[538,378,440,74.6],'53':[561,384,470,74],'56':[591,391,500,73.5],'58':[610,394,520,73],'60':[630,396,540,72.5],'62':[648,393,560,72.5]},
'Specialized Allez (2025)':{'44':[519,356,430,75.25],'49':[536,359,460,75.25],'52':[552,364,490,73.25],'54':[569,370,510,73.25],'56':[590,378,530,73.25],'58':[610,386,550,73.25],'61':[643,392,580,73.25]}};
export const specs=(model,size)=>{const g=BIKES[model]?.[size];return g?{'Marke und Modell':model,'Rahmengröße':size,'Stack (mm)':String(g[0]),'Reach (mm)':String(g[1]),'Sitzrohr (mm)':String(g[2]),'Sitzrohrwinkel (Grad)':String(g[3])}:null};
// Zeichnung aus den Maßen (mm). Radstand, Kettenstrebe und Gabel sind angenommen.
export function drawBike(b){const num=(k,d)=>{const v=parseFloat(b[k]);return v>0?v:d};
const stack=num('Stack (mm)',570),reach=num('Reach (mm)',380),st=num('Sitzrohr (mm)',510),a=num('Sitzrohrwinkel (Grad)',73.5)*Math.PI/180,sh=num('Sattelhöhe (mm)',st+200);
const P=(x,y)=>`${x.toFixed(0)} ${(-y).toFixed(0)}`,along=l=>[-Math.cos(a)*l,Math.sin(a)*l],[tx,ty]=along(st),[sx,sy]=along(sh);
const rear=[-405,70],head=[reach+40,stack-140],front=[head[0]+(head[1]-70)*.31+45,70];
const l=(...p)=>'M'+p.map(q=>P(...q)).join('L');
return`<svg viewBox="-760 ${-Math.max(sy,stack)-130} ${(front[0]+1110).toFixed(0)} ${Math.max(sy,stack)+490}" role="img" aria-label="Zeichnung des Rads"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
<g stroke="#57536a" stroke-width="34"><circle cx="${rear[0]}" cy="-70" r="335"/><circle cx="${front[0].toFixed(0)}" cy="-70" r="335"/></g>
<path stroke="#c7b8f0" stroke-width="26" d="${l(rear,[0,0],[tx,ty],rear)}${l([tx,ty],[reach,stack-20],[0,0])}${l([reach,stack],head,front)}"/>
<path stroke="#e9e6f2" stroke-width="22" d="${l([tx,ty],[sx,sy])}${l([sx-110,sy],[sx+110,sy+8])}${l([reach,stack],[reach+90,stack+15])}q90 0 70 80q-15 50 -80 40"/>
<circle cx="0" cy="0" r="65" stroke="#8b8796" stroke-width="18"/></g></svg>`}
// Kniewinkel als Skala mit Zielbereich
export function gauge(v){const x=n=>(Math.min(170,Math.max(110,n))-110)*5;return`<svg viewBox="0 0 300 46" role="img" aria-label="Kniewinkel ${v} Grad, Ziel 137 bis 147 Grad"><rect y="8" width="300" height="12" rx="6" fill="#ffffff22"/><rect x="${x(137)}" y="8" width="${x(147)-x(137)}" height="12" fill="#c7b8f0"/><circle cx="${x(v)}" cy="14" r="10" fill="#fff" stroke="#141318" stroke-width="3"/><g fill="#d8d3e8" font-size="11"><text y="40">gebeugter</text><text x="${x(137)-4}" y="40">137°</text><text x="${x(147)-12}" y="40">147°</text><text x="300" y="40" text-anchor="end">gestreckter</text></g></svg>`}
// Verlauf des Kniewinkels unten
export function trend(history){const pts=history.map(e=>(e.rows.find(r=>r.q==='von Hand geprüft')??e.rows.find(r=>r.label==='Knie unten (UT)'))?.value).filter(Number.isFinite).slice(-12);
if(pts.length<2)return'';const X=i=>30+i*260/(pts.length-1),Y=v=>105-(Math.min(160,Math.max(120,v))-120)*2.3;
return`<div class="card"><h2>Knie unten im Verlauf</h2><svg viewBox="0 0 300 120" role="img" aria-label="Verlauf des Kniewinkels"><rect x="30" y="${Y(147)}" width="260" height="${Y(137)-Y(147)}" fill="#6e559f66"/><polyline fill="none" stroke="#c7b8f0" stroke-width="3" points="${pts.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>${pts.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="#fff"/><text x="${X(i)}" y="${Y(v)-8}" font-size="10" fill="#efedf5" text-anchor="middle">${v}</text>`).join('')}</svg><p>Das lila Band ist der Zielbereich. Nicht geprüfte Werte können falsch sein.</p></div>`}
