import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const d = JSON.parse(readFileSync(new URL('../research/flexibility-experiment.json',import.meta.url)));
test('every displayed flexibility ceiling reconciles with eligible package inputs and the supply condition',()=>{
  for (const profile of Object.values(d.results)) {
    for (const mode of ['arizona','any_fixed','shifting']) {
      for (const basis of ['low','million']) {
        const grid=profile[mode].grid[basis];
        assert.deepEqual(grid.map(row=>row.f),d.grid);
        for (const [i,row] of grid.entries()) {
          assert.equal(row.total,row.best.reduce((sum,id)=>sum+d.options[id][basis],0));
          assert.ok(row.bills_only>=row.total);
          if(mode!=='shifting')assert.equal(row.bills_only,row.total);
          if(i>0)assert.ok(row.total>=grid[i-1].total);
          assert.ok(profile.any_fixed.grid[basis][i].total>=profile.arizona.grid[basis][i].total);
        }
      }
    }
  }
});
test('equal incentives yield matching ceilings for any fixed and shifting after supply',()=>{
  const result=d.results.same_incentives;
  for (const basis of ['low','million'])
    assert.deepEqual(result.any_fixed.grid[basis].map(row=>row.total),result.shifting.grid[basis].map(row=>row.total));
  const reference=d.results.reference;
  const diff=f=>{
    const i=d.grid.indexOf(f);
    return reference.arizona.grid.million[i].total-reference.shifting.grid.million[i].total;
  };
  assert.ok(diff(1.25)>0 && diff(2)<0);
});
