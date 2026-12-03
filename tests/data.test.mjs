import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const load = key => JSON.parse(readFileSync(new URL('../data/' + key + '.json', import.meta.url)));
test('official Chamber list totals', () => {
  const seats = Object.fromEntries(load('parties').map(p => [p.code,p.seats]));
  assert.deepEqual(seats,{NVA:24,VB:20,MR:20,PS:16,PTB:15,LE:14,VOORUIT:13,CDV:11,VLD:7,GROEN:6,ECOLO:3,DEFI:1});
});
test('curated options use known parties, compatible ranges and unambiguous ids', () => {
  const parties = new Set(load('parties').map(p=>p.code));
  const options = load('options');
  const ids = new Set(options.map(o=>o.id));
  assert.equal(ids.size, options.length);
  for (const o of options) {
    for (const p of [o.party,...o.extra]) assert.ok(parties.has(p), o.id+' '+p);
    for (const id of o.conflicts) assert.ok(ids.has(id) && o.id !== id, o.id+' conflicts with '+id);
    assert.ok(o.low <= o.million && o.million <= o.high, o.id);
    assert.ok(o.source.startsWith('https://'),o.id);
  }
});
test('programme archive preserves missing impulses and reference examples', () => {
  const measures = load('measures');
  assert.equal(measures.length,342);
  assert.equal(new Set(measures.map(m=>m.party+'-'+m.id)).size,342);
  assert.equal(measures.filter(m=>m.annual?.length === 5).length,301);
  const known = [['NVA',401,4537],['VLD',402,3253],['GROEN',401,1244],['NVA',203,2490],
    ['VLD',201,757],['VB',201,1426],['VOORUIT',105,2889]];
  for (const [party,id,value] of known) {
    assert.equal(measures.find(m=>m.party === party && m.id === id).annual[4],value);
  }
  assert.ok(measures.every(m=>m.source.includes('.pdf#page=')));
});
test('each selected design has a matching party fiche, annual value and scope', () => {
  const measures = load('measures');
  for (const o of load('options')) {
    const m = measures.find(m=>m.party===o.party && m.id===o.measure);
    assert.ok(m,o.id);
    assert.equal(o.million,m.annual[4],o.id);
    assert.equal(o.source,m.source,o.id);
    assert.equal(m.level,'federal',o.id);
  }
});
test('June 2026 workbook preserves unpriced proposals', () => {
  const {rows} = load('options-2026');
  assert.equal(rows.length,263);
  assert.equal(rows.filter(row=>Number.isFinite(row.historicalImpulse2029MillionEUR)).length,39);
});
test('the default gain depends on every assumed supporter of the capital gains design', async () => {
  const {analyze} = await import('../model.mjs');
  const parties = load('parties'), options = load('options');
  const result = analyze(parties,options,{compromise:true});
  assert.equal(result.fixed.max,2892);
  assert.equal(result.shifting.max,5781);
  const design = options.find(o=>o.id==='VOORUIT-105');
  const supporters=[design.party,...design.extra];
  assert.equal(result.options.find(o=>o.id===design.id).seats,78);
  for (const removed of design.extra) {
    const supportOverrides = {[design.id]:supporters.filter(code=>code!==removed)};
    const changed = analyze(parties,options,{compromise:true,supportOverrides});
    assert.equal(changed.shifting.max,changed.fixed.max,removed);
  }
});
