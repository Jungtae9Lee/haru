// The immutable, published tournament is represented by one roster and compact
// index triples. Replay records are separate so viewing the bracket never loads
// the battle timeline. The legacy compressed snapshot stays intact for rollback.
import {firstRoundPlayers,normalizeVirtualRoundNames} from './virtual.mjs';

export function makeResultParts(code,actual,storedRounds) {
  const rounds=normalizeVirtualRoundNames(storedRounds);
  const virtuals=firstRoundPlayers(rounds).filter(p=>p.virtual===true||(p.testOpponent===true&&p.id==='test-'+code))
    .sort((a,b)=>(a.virtualIndex??0)-(b.virtualIndex??0));
  const players=[...actual,...virtuals];
  const indexes=new Map(players.map((p,i)=>[p.id,i]));
  const index=p=>p==null?-1:indexes.get(p.id);
  const bracket=rounds.map(round=>round.map(m=>[index(m.a),index(m.b),index(m.winner)]));
  if(bracket.some(round=>round.some(m=>m.some(i=>i===undefined))))throw Error('Published roster and bracket do not match');
  const summary=JSON.stringify({count:actual.length,virtualCount:virtuals.length,players,bracket});
  const parts=[['summary',summary]];
  rounds.forEach((round,r)=>round.forEach((m,i)=>{
    if(m.b)parts.push([r+':'+i,JSON.stringify({
      aId:m.a.id,bId:m.b.id,winnerId:m.winner.id,rulesVersion:m.rulesVersion,log:m.log,frames:m.frames
    })]);
  }));
  return {summary,parts};
}
// Keep statements small and below the SQLite/D1 maximum bound value. JSON
// inserts let us store hundreds of matches without hundreds of statements.
export function resultPartBatches(parts) {
  const chunks=[];let chunk=[],bytes=2;
  for(const part of parts){
    const size=new TextEncoder().encode(JSON.stringify(part)).length+1;
    if(chunk.length&&bytes+size>350000){chunks.push(JSON.stringify(chunk));chunk=[];bytes=2}
    chunk.push(part);bytes+=size;
  }
  if(chunk.length)chunks.push(JSON.stringify(chunk));
  return chunks;
}

export function expandBracket(players,bracket){
  return bracket.map(round=>round.map(([a,b,winner])=>({a:players[a],b:b<0?null:players[b],winner:players[winner]})));
}
