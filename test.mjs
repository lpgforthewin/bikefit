import {angle,incl,cycles,smooth,quality,segment} from './core.js';import assert from 'node:assert';
const P=(x,y)=>({x,y,v:1});
assert(Math.abs(angle(P(0,0),P(0,1),P(1,1))-90)<1e-6);assert(Math.abs(incl(P(1,0),P(0,1))-45)<1e-6);
const f=Array.from({length:300},(_,i)=>({t:i/30,p:{kn:P(0,0),an:P(0,200+60*Math.sin(i/30*2*Math.PI*1.4))}}));
const c=cycles(smooth(f));console.log('Umdrehungen',c.tdc.length,c.bdc.length);assert(c.bdc.length>=11&&c.bdc.length<=14);
assert.equal(quality('trunk',false,21,.9),'unsicher, schwankt');assert.equal(quality('trunk',false,4,.9),'gemessen');assert.equal(quality('knee',true,24,.9),'unsicher, schwankt');assert.equal(quality('knee',false,60,.9),'Bewegungswert');
assert.deepEqual(segment('','',20),[0,20]);assert.deepEqual(segment('8','15',20),[8,15]);assert.equal(segment('8','10',20),null);assert.equal(segment('25','',20),null);assert.deepEqual(segment('','',90),[0,30]);
console.log('Tests ok')
