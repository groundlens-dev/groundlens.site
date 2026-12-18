// Run with Node 22.16+ using node --experimental-strip-types scripts/test-assessment.mjs
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { parseData, normalize, counts, unpack, log, example, csv, pick, summary } from '../src/assessment/model.ts';
import init from '../public/engine/v7.0.1/groundlens.js?chain=1';

const fixture = parseData(readFileSync('public/assessment-template.csv','utf8'),'template.csv');
const normalizeRows = data => normalize(data,'source','answer','id','auto');
assert.equal(fixture.length,4);
assert.deepEqual(parseData(JSON.stringify(fixture),'test.json'),fixture);
assert.deepEqual(parseData(fixture.map(x=>JSON.stringify(x)).join('\n'),'test.jsonl'),fixture);
assert.throws(()=>normalizeRows([fixture[0],fixture[0]]));
assert.throws(()=>normalizeRows([{...fixture[0],source:'{'}]));
assert.throws(()=>normalizeRows([{...fixture[0],answer:''}]));
assert.throws(()=>normalizeRows([{...fixture[0],source:['wrong']}]));
assert.throws(()=>parseData('a,b\n1,2,3','test.csv'));
assert.throws(()=>parseData(JSON.stringify(Array(2001).fill(fixture[0])),'too-many.json'));
assert.ok(csv([['=12+3']]).includes("'="));
await init({module_or_path:readFileSync('public/engine/v7.0.1/groundlens_bg.wasm')});
let messages=[];
globalThis.self=globalThis;globalThis.postMessage=m=>messages.push(m);
await import('../public/engine/v7.0.1/batch.js');
async function batch(rows,policy){
  messages=[];
  await self.onmessage({data:{rows,policy}});
  assert.equal(messages.pop().done,true);
  assert.equal(messages.length,rows.length);
  const items=messages.map(({raw,fields},i)=>unpack(rows[i],raw,fields));
  let prev;
  for(const item of items){
    const record=JSON.parse(item.raw);
    assert.ok(record.signature);
    assert.equal(record.previous_record_hash??undefined,prev);
    prev=record.record_hash;
  }
  return items;
}
const demo=await batch(example(),'auto');
assert.deepEqual(counts(demo),[32,5,11,12]);
const other=await batch(example(),'numeric');
assert.equal(demo.filter((x,i)=>x.decision!==other[i].decision).length,14);
assert.equal(new Set(pick(demo,50)).size,50);
assert.deepEqual(counts(await batch(normalizeRows(fixture),'auto')),[1,1,1,1]);
const full=await batch(normalizeRows(Array.from({length:2000},(_,i)=>({...fixture[i%4],id:i}))),'auto');
assert.deepEqual(counts(full),[500,500,500,500]);
assert.equal(summary({results:full,labels:{},sample:[]}).total,2000);
if(process.argv[2])writeFileSync(process.argv[2],log(full));
console.log('CSV, JSON, JSONL, validation, policy comparison, sampling and 2,000 chained checks passed.');
