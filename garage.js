// Mehrere Räder: 'bikes' = alle, 'bike' = das gerade gewählte (wie bisher)
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const uid=()=>'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export function garage(){const list=load('bikes',[]),cur=load('bike',{});
if(Object.keys(cur).length){if(!cur._id){cur._id=list[0]?._id??uid();save('bike',cur)}const i=list.findIndex(b=>b._id===cur._id);if(i<0)list.push(cur);else list[i]=cur;save('bikes',list)}return{list,cur}}
export function select(id){const{list}=garage(),b=list.find(x=>x._id===id);if(b)save('bike',b)}
export function add(data){garage();save('bike',{...data,_id:uid()});garage()}
export function update(data){save('bike',{...load('bike',{}),...data});garage()}
export function remove(id){const list=garage().list.filter(b=>b._id!==id);save('bikes',list);save('bike',list[0]??{})}
// Gehört eine Messung zum gewählten Rad? Alte Messungen ohne Kennung zählen mit.
export const belongs=(entry,bike)=>!entry.bike?._id||!bike._id||entry.bike._id===bike._id;
