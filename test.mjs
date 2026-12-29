import {angle,incl,cycles,smooth,quality,segment,compact} from './core.js';import assert from 'node:assert';
const P=(x,y)=>({x,y,v:1});
assert(Math.abs(angle(P(0,0),P(0,1),P(1,1))-90)<1e-6);assert(Math.abs(incl(P(1,0),P(0,1))-45)<1e-6);
const f=Array.from({length:300},(_,i)=>({t:i/30,p:{kn:P(0,0),an:P(0,200+60*Math.sin(i/30*2*Math.PI*1.4))}}));
const c=cycles(smooth(f));console.log('Umdrehungen',c.tdc.length,c.bdc.length);assert(c.bdc.length>=11&&c.bdc.length<=14);
assert.equal(quality('trunk',false,21,.9),'unsicher, schwankt');assert.equal(quality('trunk',false,4,.9),'gemessen');assert.equal(quality('knee',true,24,.9),'unsicher, schwankt');assert.equal(quality('knee',false,60,.9),'Bewegungswert');
assert.deepEqual(segment('','',20),[0,20]);assert.deepEqual(segment('8','15',20),[8,15]);assert.equal(segment('8','10',20),null);assert.equal(segment('25','',20),null);assert.deepEqual(segment('','',90),[0,30]);
const txt=compact({side:'R',part:'2–9 s',revs:8,rows:[{label:'Knie unten (UT)',value:140,range:'137–143°',q:'geschätzt'},{label:'Ellenbogen (180° = gestreckt), Median',value:null,range:'',q:'nicht verfügbar'}]},[]);console.log(txt);assert(txt.includes('Knie unten (UT): 140 [137–143] s'));assert(txt.includes('Ellenbogen Med: - -'));
console.log('Tests ok')
const {advise}=await import('./coach.js');
assert.equal(advise({knee:124,saddle:'720'}).title,'Sattel 5 mm höher');assert(advise({knee:124,saddle:'720'}).target.includes('725'));assert.equal(advise({knee:124,pain:true}).delta,3);
assert.equal(advise({knee:155}).delta,-5);assert.equal(advise({knee:142}).delta,0);assert.equal(advise({knee:136}).delta,0);assert.equal(advise({knee:NaN}).delta,null);console.log('Coach ok')
const {specs,drawBike,trend}=await import('./bikes.js');
assert.equal(specs('Triban RC 500 (2022)','L')['Stack (mm)'],'603');assert.equal(specs('x','L'),null);assert(!drawBike({}).includes('NaN'));assert(!drawBike(specs('Cube Attain (2025)','56')).includes('NaN'));assert.equal(trend([]),'');console.log('Rad ok')
const {tilt,frameCheck}=await import('./camera.js'),{rate}=await import('./compare.js'),{cockpit}=await import('./cockpit.js'),{search}=await import('./bikes.js');
assert(tilt(0,9.8,0).roll<1&&tilt(9.8,0,0).roll<1&&tilt(-9.8,0,0).roll<1);assert(tilt(1.7,9.6,0).roll>9);assert.equal(frameCheck(null,1.7,100),'Keine Person erkannt');assert.equal(frameCheck(null,1.7,10),'Mehr Licht');
assert.equal(rate(1,.5),.5);assert.equal(rate(0,1),1);assert.equal(cockpit({elbow:175,trunk:30,goal:'Komfort'}).title,'Test: Vorbau 10 mm kürzer');assert.equal(cockpit({elbow:155,trunk:45}).title,'Cockpit so lassen');assert.equal(cockpit({elbow:175,trunk:30,goal:'Komfort',saddleOpen:true}).title,'Erst den Sattel einstellen');
assert(search('canyon').length>=5);assert(search('tri rc').includes('Triban RC 500 (2022)'));assert.equal(search('').length,0);console.log('4.0 ok')
