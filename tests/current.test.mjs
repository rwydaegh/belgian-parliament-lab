import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const research = read('../research/political-judgment.json');
const news = read('../data/negotiations.json');

test('contemporary alternatives retain the proposal, evidence, uncertainty and fiscal basis', () => {
  assert.equal(research.domains.length, 10);
  assert.equal(research.bargaining_models.length, 5);
  const ids = new Set();
  for (const domain of research.domains) {
    for (const key of ['recorded_evidence', 'hypothetical_conditions', 'rival_or_limit', 'judgment_confidence']) {
      assert.ok(domain[key]?.length,domain.id+' '+key);
    }
    assert.equal(domain.alternatives.length, 2);
    for (const option of domain.alternatives) {
      assert.ok(!ids.has(option.id));
      ids.add(option.id);
      assert.ok(option.design && option.basis);
      const [low,high] = option.balance_million;
      assert.ok(Number.isFinite(low) && Number.isFinite(high) && low<=high);
    }
  }
  assert.equal(ids.size,20);
  for (const item of [...research.domains,...research.party_evidence,...research.evidence,...research.institutional_tests]) {
    for (const source of item.sources) assert.ok(research.sources[source]?.url.startsWith('https://'),source);
  }
});

test('illustrative package endpoints reconcile to the stated partial cash flows', () => {
  const designs = new Map(research.domains.flatMap(d => d.alternatives.map(a => [a.id,a])));
  for (const example of research.illustrative_packages) {
    const limits = [0,0];
    assert.equal(new Set(example.options.map(id=>id.split('.')[0])).size,example.options.length);
    for (const id of example.options) {
      const o=designs.get(id);
      assert.ok(o,id);
      for (const i of [0,1]) limits[i]+=o.balance_million[i];
    }
    assert.deepEqual(example.balance_million,limits,example.name);
  }
});

test('news events have dated attribution separate from the original political assessment', () => {
  assert.equal(research.evidence_through,'2026-12-02');
  assert.ok(news[0].date >= research.evidence_through);
  for (const n of news) {
    assert.match(n.sourceDate,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(n.eventDate && n.kind && n.source && n.title && n.text);
    assert.ok(n.url.startsWith('https://'));
  }
  assert.deepEqual(news.map(n=>n.date),news.map(n=>n.date).sort().reverse());
});

test('historical sensitivity export re-evaluates both targets on the same packages', () => {
  const csv = readFileSync(new URL('../data/sensitivity.csv', import.meta.url),'utf8').trim().split('\n');
  const keys = csv.shift().split(',');
  const pairs = new Map();
  for (const line of csv) {
    const values = line.split(',');
    const row = Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
    const key = row.label+' '+row.mode;
    if (!pairs.has(key)) pairs.set(key,new Map());
    pairs.get(key).set(row.target,row);
  }
  for (const pair of pairs.values()) {
    const ten = pair.get('10000'), thirteen = pair.get('13000');
    assert.ok(ten && thirteen);
    for (const field of ['count','max','lowMax','highMax']) assert.equal(ten[field],thirteen[field]);
    for (const field of ['targetCount','robustCount','possibleCount']) assert.ok(+ten[field] >= +thirteen[field]);
  }
  const ceiling = pairs.get('all-designs-accepted/menu-ceiling shifting');
  assert.ok(+ceiling.get('10000').targetCount > +ceiling.get('13000').targetCount);
});
