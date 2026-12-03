const profiles = {
  reference: ['Reference bargain', 'Cabinet partners place more weight on avoiding failure. On a separate bill, a party credits 35% of the gains promised elsewhere. MR and N-VA veto the PS wealth-tax design.'],
  same_incentives: ['Equal incentives', 'Both arrangements receive equal failure costs and full credit for linked gains. The extra cost of endorsing a shifting budget falls to zero.'],
  credible_linkage: ['More credible exchanges', 'Parties credit 85% of gains on other bills, face equal costs of failure, and have a weaker outside option. Supply still carries the full policy loss.'],
  continuity_supply: ['Time-limited supply deal', 'Use the credible exchange assumptions and halve the political loss of providing supply after opposing a clause. The agreement is hypothetical.'],
  protected_claimants: ['Hard conditions on claimants and wealth', 'Use the credible exchange assumptions. Les Engagés, PS and PTB veto the limit on existing claimants. Vooruit requires a wealth-stock measure for final supply.'],
  wealth_negotiable: ['Lift the wealth-tax veto', 'Retain the reference assumptions and let N-VA and MR trade away their objection to the specific PS wealth-tax design.'],
  no_external_credit: ['No credit for other bills', 'A party considers only the gains on the issue before it when voting on that bill. Otherwise use the reference bargain.'],
  no_supply_premium: ['Remove extra supply cost', 'Retain the reference assumptions and remove the additional cost of endorsing the annual budget under shifting majorities.'],
  low_failure_fixed: ['Lower cabinet failure cost', 'The cost of a failed cabinet bargain falls from 1.5 to 0.5 points. Other reference assumptions stay in place.'],
  better_outside: ['More attractive outside option', 'A party values waiting at 1.5 points under both regimes, twice the reference value.'],
  easy_exit: ['Easy exit and costly supply', 'Lower failure costs, limited credit for linked bills and an attractive outside option make separate final endorsement more costly.'],
  optimistic_both: ['More credible exchanges, no wealth veto', 'Use the credible exchange assumptions with full responsibility on supply, and allow N-VA and MR to negotiate the PS wealth-tax text.']
};
const labels = {arizona:'Arizona', any_fixed:'Any fixed bloc', shifting:'Shifting majorities'};
const get = id => document.getElementById(id);
const money = million => (million < 0 ? '−' : '') + '€' + (Math.abs(million)/1000).toLocaleString('en-GB',{maximumFractionDigits:3}) + 'bn';

function node(tag,text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

async function start(){
  const read = async url => {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.statusText);
    return response.json();
  };
  const [data,parties] = await Promise.all([read('./research/flexibility-experiment.json'), read('./data/parties.json')]);
  const names = Object.fromEntries(parties.map(p=>[p.code,p.name]));
  for (const [id,[label]] of Object.entries(profiles)) get('scenario').add(new Option(label,id));
  if (new URL(location.href).searchParams.get('target')==='13') get('goal').value='13000';

  function draw(){
    const profile = get('scenario').value;
    const basis = get('basis').value;
    const goal = Number(get('goal').value);
    get('explain').textContent = profiles[profile][1];
    const indexes = {};
    for (const input of ['fixed','shifting']){
      indexes[input]=get(input).valueAsNumber;
      const f = data.grid[indexes[input]].toFixed(2);
      get(input+'-output').value=f;
      get(input).setAttribute('aria-valuetext', f + ' flexibility points');
    }
    const totals = get('totals');
    const packages = get('packages');
    totals.replaceChildren();
    packages.replaceChildren();
    const ceilings = {};
    for (const [mode,label] of Object.entries(labels)){
      const frontier = data.results[profile][mode];
      const row = frontier.grid[basis][indexes[mode === 'shifting' ? 'shifting' : 'fixed']];
      ceilings[mode] = row.total;
      const cells = node('tr','');
      const heading = node('th',label);
      heading.scope='row';
      cells.append(heading, node('td',money(row.bills_only)), node('td',money(row.total)), node('td',money(Math.max(0,goal-row.total))));
      totals.append(cells);
      packages.append(node('h3',label));
      if (!row.best.length) {
        packages.append(node('p','Keeping the reference policy gives the highest balance under these conditions.'));
        continue;
      }
      const list = node('ul','');
      let low=0, central=0;
      for (const id of row.best){
        const option = data.options[id];
        const link=node('a',option.title);
        link.href=option.source;
        const item=node('li','');
        item.append(link, ' · ' + money(option[basis]));
        list.append(item);
        low+=option.low;
        central+=option.million;
      }
      packages.append(list,node('p','For this selection, the adverse input yields '+money(low)+' and the central input yields '+money(central)+'.'));
      // The published witnesses give votes at threshold, which can differ from votes higher on the slider.
      const witness=frontier.changes.find(w=>w.measures.join('|')===row.best.join('|'));
      if (witness) {
        const supporters=witness.supply.parties.map(p=>names[p]).join(', ');
        packages.append(node('p','At this package’s minimum flexibility of '+Number(witness.minimum_flex.toFixed(3))+
          ', '+witness.supply.seats+' seats endorse the budget ('+supporters+').'));
      }
    }
    const difference = ceilings.shifting-ceilings.arizona;
    get('finding').textContent = difference === 0 ? 'Arizona and shifting majorities reach the same ceiling here.' :
      (difference > 0 ? 'Shifting majorities exceed Arizona' : 'Arizona exceeds shifting majorities')+
      ' by '+money(Math.abs(difference))+' after the budget vote.';
  }
  get('experiment').addEventListener('input',draw);
  draw();
  get('experiment').hidden=false;
  get('loading').hidden=true;
}
start().catch(()=>{get('loading').textContent='The experiment data could not load. The research and full results are linked below.';});
