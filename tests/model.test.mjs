import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from '../model.mjs';

const parties = JSON.parse(readFileSync(new URL('../data/parties.json', import.meta.url)));
const all = parties.map(p => p.code);
const gov = parties.filter(p => p.government).map(p => p.code);
const left = ['PS', 'PTB', 'LE', 'VOORUIT', 'GROEN', 'ECOLO', 'CDV'];
function option(id, axis, codes, million, low = million, high = million) {
  return {id, axis, party: codes[0], extra: codes.slice(1), million, low, high, conflicts: []};
}
const a = option('a', 'pensions', gov, 6200, 5000, 6700);
const b = option('b', 'capital', left, 4200, 3900, 4500);
const c = option('c', 'pensions', all, 5000);
const d = option('d', 'defence', all, -2000, -2500, -1500);
const run = (options, settings = {}) => analyze(parties, options, {compromise: true, ...settings});

test('election-list totals and exact qualifying subsets', () => {
  assert.deepEqual(parties.map(p => p.seats), [24,20,20,16,15,14,13,11,7,6,3,1]);
  assert.equal(parties.reduce((n,p) => n+p.nl, 0), 90);
  assert.equal(parties.reduce((n,p) => n+p.fr, 0), 60);
  assert.equal(run([]).governmentSeats, 82);
  for (const [cordon,special,winning] of [[false,false,2015],[true,false,671],[false,true,577],[true,true,120]]) {
    const result = run([], {cordon,special});
    assert.equal(result.subsets, 4096);
    assert.equal(result.winningSubsets, winning);
  }
});

test('changing issue majority can reach a target even if no common majority exists', () => {
  const {fixed,shifting,government} = run([a,b]);
  assert.equal(shifting.count, 4);
  assert.equal(shifting.max, 10400);
  assert.equal(shifting.targetCount, 1);
  assert.equal(shifting.robustCount, 0);
  assert.equal(shifting.possibleCount, 1);
  assert.equal(fixed.count, 3);
  assert.equal(fixed.max, 6200);
  assert.equal(government.count, 2);
  assert.equal(fixed.targetCount, 0);
  assert.deepEqual(shifting.examples[0].ids, ['a','b']);
  assert.equal(shifting.examples[0].fixedBloc, null);
  const strict = run([a,b], {compromise: false});
  assert.equal(strict.shifting.count, 1);
  assert.equal(strict.shifting.max, 0);
});

test('mutual exclusion, signed costs, symmetric conflicts and interaction haircut', () => {
  const budget = [{...a, conflicts:['d']}, b, c, d];
  const r = run(budget);
  assert.equal(r.shifting.count, 10); // 3 × 2 × 2 alternatives, minus a+d and a+b+d
  assert.equal(r.shifting.min, -2000);
  assert.equal(r.shifting.max, 10400);
  assert.equal(run([...budget].reverse()).shifting.count, 10);
  const h = run([a,b], {interactionPct: 10}).shifting;
  assert.equal(h.max, 9360);
  assert.equal(h.lowMax, 8010);
  assert.equal(h.highMax, 10080);
  const cost = run([a,d], {interactionPct: 20}).shifting;
  assert.equal(cost.max, 6200);
  assert.equal(cost.min, -2000);
});

test('final approval can require a different majority; custom support replaces defaults', () => {
  const blocked = run([a,b], {packageRule:'gate', packageSupport:[]});
  assert.equal(blocked.shifting.max, null);
  assert.equal(blocked.fixed.count, 0);
  const passed = run([a,b], {packageRule:'gate', packageSupport:left});
  assert.equal(passed.shifting.count, 4);
  assert.equal(passed.fixed.count, 2);
  assert.equal(passed.government.count, 0);
  assert.equal(passed.packageVote.seats, 78);
  const edited = run([a,b], {supportOverrides:{a: [], b: gov}});
  assert.equal(edited.shifting.count, 2);
  assert.equal(edited.government.max, 4200);
});

test('majority threshold includes 100 overall and both language majorities', () => {
  for (let k=0; k<4096; k++) {
    // Derive test fixtures by direct filtering rather than relying on bitmask iteration in the model.
    const group=parties.filter((_,i) => Math.floor(k / (2 ** i)) % 2);
    const total = group.reduce((n,p) => n+p.seats,0);
    const nl = group.reduce((n,p) => n+p.nl,0);
    const fr = total-nl;
    if (total !== 100 || ![45,46,69,70].includes(nl)) continue;
    const r=run([option('test','any',group.map(p=>p.code),1)],{special:true});
    assert.equal(r.options[0].pass, nl>=46 && fr>=31);
  }
});

test('direct package/subset enumeration agrees with the intersection shortcut', () => {
  const rows = [a,b,{...c,conflicts:['d']},d];
  const blocs = Array.from({length:4096},(_,k) => parties.filter((_,i) => Math.floor(k/(2**i))%2));
  for (const special of [false,true]) for (const cordon of [false,true]) for (const gated of [false,true]) {
    const settings = {special,cordon,packageRule:gated?'gate':'separate',packageSupport:gov};
    const result = run(rows, settings);
    const eligible = blocs.filter(group => {
      const total=group.reduce((n,p) => n+p.seats,0), nl=group.reduce((n,p) => n+p.nl,0);
      if (cordon && group.some(p=>p.code==='VB')) return false;
      return special ? total>=100 && nl>=46 && total-nl>=31 : total>=76;
    });
    function backs(group,row) { return group.every(p => [row.party,...row.extra].includes(p.code)); }
    const finalOk = group => !gated || group.every(p => gov.includes(p.code));
    const feasible = {fixed:[],shifting:[],government:[]};
    for (let set=0; set<16; set++) {
      const bundle=rows.filter((_,i) => Math.floor(set/(2**i))%2);
      if (new Set(bundle.map(o=>o.axis)).size !== bundle.length) continue;
      if (bundle.some(o=>o.conflicts.some(id=>bundle.some(m=>m.id===id)))) continue;
      const total=bundle.reduce((n,o)=>n+o.million,0);
      if (eligible.some(finalOk) && bundle.every(o=>eligible.some(g=>backs(g,o)))) feasible.shifting.push(total);
      const common=eligible.filter(g=>finalOk(g) && bundle.every(o=>backs(g,o)));
      if (common.length) feasible.fixed.push(total);
      if (common.some(g=>g.length===gov.length && g.every(p=>gov.includes(p.code)))) feasible.government.push(total);
    }
    for (const [key,totals] of Object.entries(feasible)) {
      assert.equal(result[key].count, totals.length);
      assert.equal(result[key].max, totals.length?Math.max(...totals):null);
    }
  }
});

test('example totals expose positive effects, costs and the interaction deduction', () => {
  const result = run([a,d],{target:2960,interactionPct:20});
  const combined = result.shifting.examples.find(x=>x.ids.length===2);
  assert.deepEqual(combined.fiscal,{positiveInputs:6200,negativeInputs:-2000,adjustment:1240});
  assert.equal(combined.total,2960);
  for (const mode of ['government','fixed','shifting']) {
    for (const e of result[mode].examples) {
      assert.equal(e.total,e.fiscal.positiveInputs+e.fiscal.negativeInputs-e.fiscal.adjustment);
      if (e.ids.length===1) assert.equal(e.fiscal.adjustment,0);
    }
  }
});
