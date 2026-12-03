import {readFileSync} from 'node:fs';
import {analyze} from '../model.mjs';

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)));
const parties = load('parties');
const options = load('options');
const rows = [];
function record(label, menu, settings) {
  for (const target of [10000, 13000]) {
    const result = analyze(parties, menu, {...settings,target});
    for (const mode of ['government', 'fixed', 'shifting']) {
      const {count, targetCount, robustCount, possibleCount, max, lowMax, highMax} = result[mode];
      rows.push({label, mode, count, targetCount, robustCount, possibleCount, max, lowMax, highMax, target});
    }
  }
}
for (const compromise of [false, true]) {
  for (const special of [false, true]) {
    for (const cordon of [false, true]) {
      record([compromise ? 'conditional' : 'documented', special ? 'special' : 'ordinary',
        cordon ? 'exclude-VB' : 'all-eligible'].join('/'), options, {compromise, special, cordon});
    }
  }
}
const everyList = parties.map(party => party.code);
record('all-designs-accepted/menu-ceiling', options, {
  supportOverrides:Object.fromEntries(options.map(option => [option.id, everyList])),
});
record('conditional/ordinary/20pct-interaction', options, {compromise:true, interactionPct:20});
record('conditional/ordinary/no-final-support', options, {compromise:true, packageRule:'gate', packageSupport:[]});
record('conditional/ordinary/five-lists-final-support', options, {
  compromise:true, packageRule:'gate', packageSupport:parties.filter(p => p.government).map(p => p.code),
});
for (const axis of new Set(options.map(option => option.axis))) {
  const retained = options.filter(option => option.axis !== axis);
  const ids = new Set(retained.map(option => option.id));
  const menu = retained.map(option => ({...option, conflicts:option.conflicts.filter(id => ids.has(id))}));
  record('conditional/ordinary/omit-' + axis, menu, {compromise:true});
}
const columns = Object.keys(rows[0]);
console.log(columns.join(','));
for (const row of rows) console.log(columns.map(key => row[key]).join(','));
