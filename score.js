/* Marcador Mus: motor de tanteo y serie acumulativa. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Mus=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const RULES={chinos:30,puntos:3,vacas:2,games:6,tiebreak:7,sets:2};
const copy=x=>JSON.parse(JSON.stringify(x)),pair=()=>[0,0];
const fresh=(names=['Agustín & Marce','Miguel & Tito'])=>({version:5,names:[...names],chinos:pair(),points:pair(),vacas:pair(),games:pair(),tb:pair(),inTiebreak:false,sets:[],matches:[],history:[]});
const counts=sets=>[sets.filter(x=>x.winner===0).length,sets.filter(x=>x.winner===1).length];
const setCount=s=>counts(s.sets);
const matchCount=s=>counts(s.matches);
const currentMatchCounts=s=>counts(s.sets.slice(s.matches.at(-1)?.end||0));
function log(s,type,team,score){s.history.unshift({type,team,score,at:new Date().toISOString()});if(s.history.length>240)s.history.pop()}
function closeSet(s,t,fromTB){
 const games=s.games.slice();if(fromTB)games[t]++;
 s.sets.push({games,winner:t,tiebreak:fromTB?s.tb.slice():null});log(s,'Set',t,games.join('–')+(fromTB?' (TB '+s.tb.join('–')+')':''));
 s.games=pair();s.tb=pair();s.inTiebreak=false;
 const c=currentMatchCounts(s);if(c[t]>=RULES.sets){s.matches.push({winner:t,score:c,end:s.sets.length});log(s,'Partido',t,c.join('–'))}
}
function game(s,t){
 if(s.inTiebreak){s.tb[t]++;log(s,'Desempate',t,s.tb.join('–'));if(s.tb[t]>=RULES.tiebreak&&s.tb[t]-s.tb[1-t]>=2)closeSet(s,t,true);return}
 s.games[t]++;log(s,'Juego del set',t,s.games.join('–'));
 if(s.games[t]>=RULES.games&&s.games[t]-s.games[1-t]>=2)closeSet(s,t,false);
 else if(s.games[0]===6&&s.games[1]===6){s.inTiebreak=true;s.tb=pair();log(s,'Inicio del desempate',null,'6–6')}
}
function point(s,t){s.chinos=pair();s.points[t]++;log(s,'Punto',t,s.points.join('–'));if(s.points[t]===3){s.points=pair();s.vacas[t]++;log(s,'Vaca',t,s.vacas.join('–'));if(s.vacas[t]===2){s.vacas=pair();game(s,t)}}}
function seed(names){const s=fresh(names);s.sets=[{games:[0,6],winner:1,tiebreak:null},{games:[6,2],winner:0,tiebreak:null},{games:[6,4],winner:0,tiebreak:null}];s.matches=[{winner:0,score:[2,1],end:3}];s.games=[1,5];return s}
function apply(s,a){if(!s||![0,1].includes(a.team))return s;const t=a.team,n=a.delta;
 if(a.type==='chinos'){if(!Number.isInteger(n)||n===0||Math.abs(n)>30||s.chinos[t]+n<0)return s;const r=copy(s);r.chinos[t]=Math.min(30,r.chinos[t]+n);log(r,(n>0?'+':'')+n+' chinos',t,r.chinos.join('–'));if(r.chinos[t]>=30)point(r,t);return r}
 if(a.type==='point'){const r=copy(s);point(r,t);return r}return s
}
const cleanMatch=o=>o&&o.version===5&&Array.isArray(o.names)&&[o.chinos,o.points,o.vacas,o.games,o.tb,o.sets,o.matches,o.history].every(Array.isArray);
function reducer(current,a){
 if(a.type==='undo')return current.undo.length?{state:current.undo.at(-1),undo:current.undo.slice(0,-1)}:current;
 if(a.type==='names'){const names=a.names.map(x=>String(x).trim().slice(0,40));if(names.some(x=>!x))return current;return {state:{...current.state,names},undo:current.undo.map(s=>({...s,names}))}}
 const s=current.state;let next;
 if(a.type==='resetChinos'){next={...s,chinos:pair()};log(next=copy(next),'Chinos reiniciados',null,'0–0')}
 else if(a.type==='resetAll')next=fresh(s.names);
 else next=apply(s,a);
 if(next===s)return current;
 return {state:next,undo:[...current.undo,s].slice(-80)}
}
return {RULES,fresh,seed,setCount,matchCount,currentMatchCounts,apply,reducer,cleanMatch};
});
