/* Marcador Mus: reglas independientes de la interfaz. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Mus=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const RULES={chinos:30,puntos:3,vacas:2,games:6,tiebreak:7,sets:2};
  const copy=x=>JSON.parse(JSON.stringify(x));
  const pair=()=>[0,0];
  const fresh=(names=['Agus & Marce','Miguel & Tito'])=>({version:4,names:[...names],chinos:pair(),points:pair(),vacas:pair(),games:pair(),tb:pair(),inTiebreak:false,sets:[],winner:null,history:[]});
  const setCount=s=>[s.sets.filter(x=>x.winner===0).length,s.sets.filter(x=>x.winner===1).length];
  function log(s,type,team,score){s.history.unshift({type,team,score,at:new Date().toISOString()});if(s.history.length>240)s.history.pop()}
  function closeSet(s,t,fromTB){
    const games=s.games.slice(); if(fromTB)games[t]++;
    const result={games,winner:t,tiebreak:fromTB?s.tb.slice():null};s.sets.push(result);
    log(s,'Set',t,games.join('–')+(fromTB?' (TB '+s.tb.join('–')+')':''));
    s.games=pair();s.tb=pair();s.inTiebreak=false;
    if(setCount(s)[t]>=RULES.sets){s.winner=t;log(s,'Partido',t,setCount(s).join('–'))}
  }
  function game(s,t){
    if(s.inTiebreak){
      s.tb[t]++;log(s,'Desempate',t,s.tb.join('–'));
      if(s.tb[t]>=RULES.tiebreak&&s.tb[t]-s.tb[1-t]>=2)closeSet(s,t,true);
      return;
    }
    s.games[t]++;log(s,'Juego del set',t,s.games.join('–'));
    if(s.games[t]>=RULES.games&&s.games[t]-s.games[1-t]>=2)closeSet(s,t,false);
    else if(s.games[0]===RULES.games&&s.games[1]===RULES.games){s.inTiebreak=true;s.tb=pair();log(s,'Inicio del desempate',null,'6–6')}
  }
  function point(s,t){
    s.chinos=pair();s.points[t]++;log(s,'Punto',t,s.points.join('–'));
    if(s.points[t]===RULES.puntos){
      s.points=pair();s.vacas[t]++;log(s,'Vaca',t,s.vacas.join('–'));
      if(s.vacas[t]===RULES.vacas){s.vacas=pair();game(s,t)}
    }
  }
  function apply(s,action){
    if(!s||s.winner!==null||![0,1].includes(action.team))return s;
    const t=action.team,n=action.delta;
    if(action.type==='chinos'){
      if(!Number.isInteger(n)||n===0||Math.abs(n)>30||s.chinos[t]+n<0)return s;
      const next=copy(s);next.chinos[t]=Math.min(RULES.chinos,next.chinos[t]+n);
      log(next,(n>0?'+':'')+n+' chinos',t,next.chinos.join('–'));
      if(next.chinos[t]>=RULES.chinos)point(next,t);
      return next;
    }
    if(action.type==='point'){const next=copy(s);point(next,t);return next}
    return s;
  }
  const cleanMatch=o=>o&&o.version===4&&Array.isArray(o.names)&&[o.chinos,o.points,o.vacas,o.games,o.tb,o.sets,o.history].every(Array.isArray);
  function reducer(current,action){
    if(action.type==='undo'){
      if(!current.undo.length)return current;
      return {state:current.undo.at(-1),undo:current.undo.slice(0,-1)};
    }
    if(action.type==='names'){
      const names=action.names.map(x=>String(x).trim().slice(0,40));if(names.some(x=>!x))return current;
      return {state:{...current.state,names},undo:current.undo.map(s=>({...s,names}))}
    }
    const next=action.type==='new'?fresh(current.state.names):apply(current.state,action);
    if(next===current.state)return current;
    // Snapshot one pre-action state only; no recursive history or nested stacks.
    return {state:next,undo:[...current.undo,current.state].slice(-80)};
  }
  return {RULES,fresh,setCount,apply,reducer,cleanMatch};
});
