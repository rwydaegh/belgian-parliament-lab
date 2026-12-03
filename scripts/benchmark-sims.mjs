// Independent audit harness. Runs Ouaisfieu's original engine from a separate checkout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const revision = '90057e57364c87034d753115b39c99b1c71bc278';
const upstream = resolve(process.argv[2] ?? '.research/bench-sims/upstream');
const git = args => execFileSync('git',['-C',upstream,...args],{encoding:'utf8'});
assert.equal(git(['rev-parse','HEAD']).trim(),revision);
const original = file => git(['show',revision+':'+file]);
const json = file => JSON.parse(original(file));
const enginePath = resolve(upstream,'assets/js/moteur.js');
assert.equal(readFileSync(enginePath,'utf8'),original('assets/js/moteur.js'));
const engine = await import(pathToFileURL(enginePath));
const game = json('assets/data/jeu.json');
const {combinaisons} = json('assets/data/combinaisons.json');
const ledger = JSON.parse(readFileSync(new URL('../data/options-2026.json',import.meta.url)));
const dated = game.cartes.filter(card=>card.provenance==='bfp');
assert.equal(dated.length,39);
for (const card of dated) {
  const number=Number(card.id.split('-')[1]);
  assert.equal(card.montant,ledger.rows.find(row=>row.row===number).historicalImpulse2029MillionEUR,card.id);
}

console.log('recipe,announced_m,expected_m,engine_median_m,engine_min_m,engine_max_m,min_cohesion');
for (const [name,recipe] of Object.entries(combinaisons)) {
  const results=[];
  for (let seed=1;seed<=60;seed++) {
    const state=engine.nouvellePartie(game,{mode:recipe.mode,graine:seed});
    for (const party of recipe.bilaterales) engine.bilaterale(state,party,game);
    for (const card of recipe.cartes) engine.adopter(state,card.id,game);
    const balance=engine.bilan(state,game);
    assert.equal(balance.affiche,recipe.affiche,name);
    results.push(balance.reel);
  }
  results.sort((a,b)=>a-b);
  const observed=[results[30],results[0],results[59]].map(Math.round);
  const {reelMedian,reelMin,reelMax}=recipe.validation;
  assert.deepEqual(observed,[reelMedian,reelMin,reelMax],name);
  console.log([name,recipe.affiche,recipe.reel,...observed,recipe.cohesionMin].join(','));
}

const alternatives=new Set(['BFP-012','BFP-015','BFP-021']);
const sales=new Set(['BFP-033','BFP-038']);
const contested=combinaisons['vingt-trois-sans-ligne-rouge'];
const gains=contested.cartes.filter(card=>alternatives.has(card.id));
assert.deepEqual(gains.map(card=>card.montantHorizon),[2022,2022,2022]);
const oneDesign=contested.affiche-gains.slice(1).reduce((sum,card)=>sum+card.montantHorizon,0);
const recurring=oneDesign-contested.cartes.filter(card=>sales.has(card.id)).reduce((sum,card)=>sum+card.montantHorizon,0);
console.log('23bn recipe: after one capital-gains design =',oneDesign,'EUR m; after also excluding sale proceeds =',recurring,'EUR m. Other adjustments still outstanding.');

const {analyze} = await import('../model.mjs');
const readLab = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const parties = readLab('parties');
const options = readLab('options');
const settings = {compromise:true};
const originalArizona = analyze(parties,options,settings).government;
const health = game.cartes.find(card=>card.id==='BFP-028');
const signed = health.montantHorizon*health.sens;
const alternateOptions = options.map(option=>option.id==='GROEN-401'
  ? {...option,low:signed,million:signed,high:signed} : option);
const witness=originalArizona.examples.find(example=>example.total===originalArizona.max);
const sameSelection = alternateOptions.filter(option=>witness.ids.includes(option.id)).reduce((sum,option)=>sum+option.million,0);
const reselected = analyze(parties,alternateOptions,settings).government.max;
assert.deepEqual([originalArizona.max,sameSelection,reselected],[2892,404,1648]);
console.log('Arizona matched sign check (€m): original',originalArizona.max,'same package',sameSelection,'reselected maximum',reselected);
