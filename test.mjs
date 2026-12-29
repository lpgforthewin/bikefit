import {angle,incl,cycles,smooth} from './core.js';import assert from 'node:assert';
const P=(x,y)=>({x,y,v:1});
assert(Math.abs(angle(P(0,0),P(0,1),P(1,1))-90)<1e-6);assert(Math.abs(incl(P(1,0),P(0,1))-45)<1e-6);
const f=Array.from({length:300},(_,i)=>({t:i/30,p:{kn:P(0,0),an:P(0,200+60*Math.sin(i/30*2*Math.PI*1.4))}}));
const c=cycles(smooth(f));console.log('Umdrehungen',c.tdc.length,c.bdc.length);assert(c.bdc.length>=11&&c.bdc.length<=14);
console.log('Tests ok')
