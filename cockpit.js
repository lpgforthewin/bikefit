// Richtwerte mit Händen an den Bremsgriffen: Ellenbogen 20–30° gebeugt (Burt 2014),
// Rumpf je nach Ziel (Burt 2014; Pruitt & Matheny 2006)
export const TRUNK={Komfort:[45,55],Ausgewogen:[40,50],Aerodynamisch:[30,45],Wettkampf:[30,45]};
export function cockpit({elbow,trunk,goal,pain,saddleOpen}){const[lo,hi]=TRUNK[goal]??TRUNK.Ausgewogen;
const facts=`Ellenbogen ${elbow}° (Richtwert 150–160°), Rumpf ${trunk}° (Richtwert ${lo}–${hi}° für „${TRUNK[goal]?goal:'Ausgewogen'}“).`;
let title='Cockpit so lassen',tip='Kein klarer Anlass für eine Änderung.';
const low=trunk<lo-4,locked=elbow>168;
if(locked&&low){title='Test: Vorbau 10 mm kürzer';tip='Gestreckte Arme und ein tieferer Rumpf als gewünscht sprechen für ein langes Cockpit. Versuche zuerst, die Ellenbogen locker zu beugen. Geht das nicht bequem, teste den kürzeren Vorbau.'}
else if(low){title='Test: Lenker 5 mm höher';tip='Dein Rumpf ist tiefer als für dein Ziel üblich. Ein Spacer mehr unter dem Vorbau, falls der Gabelschaft es zulässt.'}
else if(locked){title='Ellenbogen locker beugen';tip='Erst an der Haltung arbeiten, noch nichts umbauen.'}
else if(elbow<140)tip='Deine Arme sind stark gebeugt. Das ist auf kurzen Abschnitten normal; ändere deshalb nichts.';
if(saddleOpen&&title.startsWith('Test'))return{title:'Erst den Sattel einstellen',tip:`Danach neu filmen. Mögliche nächste Änderung: ${title.slice(6)}.`,facts};
if(pain&&title.startsWith('Test'))tip+=' Du hast Beschwerden angegeben: Sprich vorher mit einem Bikefitter.';return{title,tip,facts}}
