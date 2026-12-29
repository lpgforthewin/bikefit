// Sattelhöhe: statisch 25–35° Beugung (Holmes), dynamisch ca. 8° mehr => eingeschlossener Winkel 137–147°
export const LOW=137,HIGH=147,TOL=2;
export function advise({knee,pain,saddle,camera}){
 if(!Number.isFinite(knee)||knee<100||knee>175)return{delta:null,title:'Keine verlässliche Empfehlung',why:'Der Kniewinkel ist nicht plausibel. Prüfe die Punkte oder filme neu.'};
 const step=pain?3:5,delta=knee<LOW-TOL?step:knee>HIGH+TOL?-step:0,mm=parseFloat(saddle);
 const sure=camera?'gering bis mittel (Kamera vermutlich nicht genau seitlich)':'mittel (2D-Video, ein Bein)';
 if(!delta)return{delta,title:'Sattelhöhe so lassen',why:`Dein Knie ist unten ${knee}°. Richtwert ${LOW}–${HIGH}°, ${TOL}° Messtoleranz. Kein Anlass zur Änderung.`,sure};
 return{delta,title:`Sattel ${Math.abs(delta)} mm ${delta>0?'höher':'tiefer'}`,
 why:delta>0?`Dein Knie ist unten ${knee}° und damit stärker gebeugt als der Richtwert (${LOW}–${HIGH}°).`:`Dein Knie ist unten ${knee}° und damit gestreckter als der Richtwert (${LOW}–${HIGH}°).`,
 effect:delta>0?'Das Knie wird unten etwas gestreckter.':'Das Knie bleibt unten etwas stärker gebeugt, das Becken kann ruhiger werden.',
 target:mm>0?`Neue Sattelhöhe: ${mm+delta} mm (bisher ${mm} mm).`:'Markiere vorher die alte Position an der Sattelstütze.',sure}}
