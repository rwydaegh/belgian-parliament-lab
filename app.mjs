import {analyze} from './model.mjs';

const axes = {
  pensions:'Pensions', health:'Healthcare', employment:'Employment and unemployment',
  administration:'Public administration', capital:'Capital and wealth tax', labour:'Labour tax',
  consumption:'VAT and excise', corporate:'Corporate tax', defence:'Defence and security',
  international:'Migration and international spending', other:'Other federal measures'
};
const names={NVA:'N-VA',VB:'VB',MR:'MR',PS:'PS',PTB:'PTB/PVDA',LE:'Les Engagés',VOORUIT:'Vooruit',CDV:'CD&V',VLD:'Open Vld',GROEN:'Groen',ECOLO:'Ecolo',DEFI:'DéFI'};
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=url=>/^https?:\/\//i.test(String(url))?esc(url):'#';
const link=(url,title)=>`<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`;
const count=n=>Number(n).toLocaleString('en-GB');
const bn=n=>n==null?'—':`${n<0?'−':''}€${(Math.abs(n)/1000).toLocaleString('en-GB',{maximumFractionDigits:3})}bn`;
const compact=n=>n==null?'—':(n<0?'−':'')+'€'+(Math.abs(n)/1000).toLocaleString('en-GB',{maximumFractionDigits:2})+'bn';
const fetchData=async file=>{const r=await fetch('./data/'+file+'.json');if(!r.ok)throw Error('Missing '+file);return r.json()};
let parties,sourceOptions,options,measures,context,institutions,result;
let partyBy,optionBy,voteBy;
let overrides={},pack=[],matrixSelection=null;
let target = new URL(location.href).searchParams.get('target') === '13' ? 13000 : 10000;
let activeView;
let historyLoad;
let currentUpdate = Promise.resolve();
let requestedRender = 0;
const state=()=>({compromise:$('support-mode').value==='conditional',cordon:$('cordon').checked,special:$('vote-mode').value==='special',packageRule:$('gate').checked?'gate':'separate',packageSupport:pack,supportOverrides:overrides,target,interactionPct:Number($('interaction').value)});
const fixedMode=()=>$('fixed-mode').value;
const partyName=c=>names[c]??c;
const bloc=list=>(list??[]).map(partyName).join(', ');
function pill(c){let p=partyBy.get(c);return `<span class="party-pill" title="${esc(p?.name)} · ${p?.seats} seats"><i class="swatch" style="--party:${esc(p?.color)}"></i>${esc(partyName(c))}</span>`;}
function chamber(){
  const ringCounts=[14,19,23,27,31,36];
  const dots=ringCounts.flatMap((size,ring)=>Array.from({length:size},(_,i)=>{
    const a=Math.PI*(1-(i+.42)/(size-.16));
    const r=54+ring*20;
    return {x:164+r*Math.cos(a),y:158-r*Math.sin(a),a};
  })).sort((a,b)=>b.a-a.a);
  let i=0;
  $('seats').innerHTML=`<svg viewBox="0 0 328 165" role="img" aria-label="All 150 Chamber seats, grouped by party"><title>Chamber seats by party</title>${parties.map(p=>`<g fill="${esc(p.color)}"><title>${esc(p.name)} · ${p.seats} seats</title>${Array.from({length:p.seats},()=>{const d=dots[i++];return `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="4.65" stroke="#1b3337" stroke-width=".4"/>`}).join('')}</g>`).join('')}<text x="164" y="146" text-anchor="middle" fill="#172e31" font-family="Georgia, serif" font-size="24">150</text></svg>`;
}
function metric(m,title,shift){
  const progress=m.max==null?0:Math.min(100,Math.max(0,100 * m.max / target));
  const fields=[['Feasible selections',count(m.count)],['Reach target at central input',count(m.targetCount)],['Reach target at low input',count(m.robustCount)],['Reach target at high input',count(m.possibleCount)],['Central feasible envelope',m.min==null?'None':bn(m.min)+' – '+bn(m.max)],['Maximum at low input',bn(m.lowMax)],['Maximum at high input',bn(m.highMax)]];
  return `<article class="metric ${shift?'shift':''}"><div class="metric-head"><h3>${esc(title)}</h3><span class="signal" aria-hidden="true"></span></div><div class="big">${compact(m.max)} <span class="unit">maximum</span></div><div class="track" role="meter" aria-label="${esc(title)}: share of ${bn(target)} target" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div><div class="metric-foot"><span>${Math.round(progress)}% of target</span><strong>${bn(target)}</strong></div><details id="stats-${shift?'shift':'fixed'}"><summary>Package counts</summary><dl>${fields.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details></article>`;
}
function answer(){
  const f=result[fixedMode()],s=result.shifting;
  if(s.max==null)return 'No package meets the selected rules. Check the parties assumed to approve the final budget.';
  const threshold=bn(target);
  const verdict=s.targetCount?(f.targetCount?`Both voting rules can reach ${threshold}.`:`Only shifting majorities can reach ${threshold}.`):`Neither voting rule reaches ${threshold}.`;
  if(!s.max&&!f.max)return verdict+' Under these assumptions, no combination delivers a positive improvement.';
  const diff=s.max-(f.max??0);
  return verdict+' '+(f.max==null?'The selected fixed bloc has no feasible package.':diff>0?`Changing blocs raises the modelled ceiling by ${bn(diff)}.`:'Changing blocs adds no fiscal headroom at the central input.');
}
function checkboxes(group,id,selected){
  return parties.map(p=>`<label><input id="${group}-${esc(id)}-${esc(p.code)}" type="checkbox" data-group="${group}" data-option="${esc(id)}" value="${esc(p.code)}" ${selected.includes(p.code)?'checked':''}>${esc(partyName(p.code))} (${p.seats})</label>`).join('');
}
function optionCard(o){
  const v=voteBy.get(o.id);
  const designSources=Array.isArray(o.extraSources)?o.extraSources:[];
  let origin=sourceOptions.find(p=>p.id===o.id);
  return `<article class="article"><div class="opt-head"><h3>${esc(o.title)}</h3><strong>${bn(o.million)}</strong></div><p>${esc(o.detail)}</p><p class="opt-meta">${esc(partyName(o.party))} · ${link(o.source,'Costing and design')} · 2029 direct effect</p>
  <div class="pills">${v.support.map(pill).join('')||'No eligible supporters'}</div><p class="opt-meta">${count(v.seats)} seats · ${count(v.nl)} Dutch group · ${count(v.fr)} French group · <strong>${v.pass?'passes':'falls short'} under selected rules</strong></p>
  <details id="edit-${esc(o.id)}"><summary>Evidence and editable assumptions</summary><div class="edits"><p>${esc(o.rationale)}</p>${designSources.length?`<p>${designSources.map((s,i)=>link(typeof s==='string'?s:s.url,typeof s==='string'?'Source '+(i+1):(s.label??s.title??'Source '+(i+1)))).join(' · ')}</p>`:''}
  <p class="mini">Assumed yes votes · change any party to override this design’s support mask.</p><div class="checklist">${checkboxes('support',o.id,overrides[o.id]??[o.party,...(o.documented??[]),...(state().compromise?o.extra??[]:[])])}</div>
  <div class="numgrid">${[['low','Low'],['million','Central'],['high','High']].map(([key,title])=>`<label>${title} (€m)<input id="amount-${esc(o.id)}-${key}" type="number" step="1" data-amount="${key}" data-option="${esc(o.id)}" value="${esc(o[key])}"></label>`).join('')}</div>
  <p class="mini">Original low / central / high inputs: ${bn(origin.low)} / ${bn(origin.million)} / ${bn(origin.high)}. Keep low ≤ central ≤ high.${o.conflicts?.length?' Excludes '+esc(o.conflicts.map(id=>optionBy.get(id)?.title??id).join(', '))+'.':''}</p>
  <button type="button" class="plain-btn" data-restore="${esc(o.id)}">Restore this design</button></div></details></article>`;
}
function issues(){
  $('issue-count').textContent=options.length+' designs · '+Object.keys(axes).length+' issues';
  $('axes').innerHTML=Object.entries(axes).map(([axis,label])=>{
    const os=options.filter(o=>o.axis===axis),o=os.find(o=>voteBy.get(o.id).pass)??os[0],v=o&&voteBy.get(o.id);
    return `<details class="axis" id="axis-${axis}"><summary><span class="axis-title">${esc(label)}${o?`<small class="row-design">${esc(o.title)} · ${os.length} ${os.length===1?"design":"designs"}</small>`:""}</span><span class="pills">${v?v.support.slice(0,4).map(pill).join('')+(v.support.length>4?`<span class="mini">+${v.support.length-4}</span>`:''):''}</span><span class="sum-seats">${v?v.seats+' seats':'No design'}</span><span class="sum-cash">${o?bn(o.million):'—'}</span></summary><div class="axis-body">${os.length?os.map(optionCard).join(''):'<p class="article">No comparable design enters the calculation for this issue. See the evidence table for party submissions.</p>'}</div></details>`;
  }).join('');
}
function showExamples(){
  const m=result[$('example-mode').value==='fixed'?fixedMode():'shifting'];
  const ex=m.examples.filter(e=>e.ids.length>0);
  $('examples').innerHTML=ex.length?ex.map((e,i)=>`<details class="example" id="ex-${i}"><summary>${bn(e.total)} · ${e.ids.length} ${e.ids.length===1?'design':'designs'}</summary><div class="example-body"><dl class="fiscal-bridge">
    <div><dt>Positive direct effects</dt><dd>${bn(e.fiscal.positiveInputs)}</dd></div>
    <div><dt>Costs and revenue losses</dt><dd>${bn(e.fiscal.negativeInputs)}</dd></div>
    <div><dt>Interaction deduction</dt><dd>${bn(-e.fiscal.adjustment)}</dd></div>
    <div><dt>Historical scenario total</dt><dd>${bn(e.total)}</dd></div>
  </dl><p class="mini">The entries use the selected central inputs for 2029. Fresh revenue under current law is unknown.</p><p>Low to high input: ${bn(e.low)} to ${bn(e.high)}.${e.fixedBloc?' Common bloc: '+esc(bloc(e.fixedBloc))+'.':''}</p><ul>${e.ids.map((id,j)=>`<li>${esc(optionBy.get(id)?.title??id)} · ${bn(optionBy.get(id)?.million)}${e.fixedBloc?'':' · '+esc(bloc(e.blocs[j]))}</li>`).join('')}</ul></div></details>`).join(''):'<p class="section-note">There is no non-empty example under these assumptions.</p>';
}
function render(){
  const opened=[...document.querySelectorAll('details[id][open]')].map(e=>e.id),focus=document.activeElement?.id;
  result=analyze(parties,options,state());voteBy=new Map(result.options.map(v=>[v.id,v]));optionBy=new Map(options.map(o=>[o.id,o]));
  const f=fixedMode(), fm=result[f],s=result.shifting;
  $('results').innerHTML=metric(fm,f==='fixed'?'One fixed bloc':'2025 governing coalition',false)+metric(s,'Shifting majorities',true);
  $('answer').textContent=answer();
  $('countnote').textContent=`${count(fm.count)} fixed and ${count(s.count)} shifting selections meet the vote rules, including the empty selection where eligible.`;
  const gains=optionBy.get('VOORUIT-105'),vote=gains&&voteBy.get(gains.id);
  if(gains&&state().compromise&&!state().special&&vote.pass&&gains.extra.length&&
    gains.extra.every(c=>vote.support.includes(c)&&vote.seats-partyBy.get(c).seats<76)&&s.max>fm.max&&fm.max!==null){
    const noGains=analyze(parties,options,{...state(),supportOverrides:{...overrides,[gains.id]:[]}});
    if(noGains.shifting.max===noGains[f].max)
      $('countnote').textContent+=` The Vooruit capital-gains design has ${vote.seats} assumed yes seats. If any one of its additional parties withdraws, the ${bn(s.max-fm.max)} gain disappears.`;
  }
  $('ballot-info').textContent=`${count(result.winningSubsets)} of ${count(result.subsets)} party subsets meet the selected vote rules. The 2025 coalition parties won ${result.governmentSeats} seats on the 2024 lists. Full attendance and party discipline are assumed.`;
  $('pack-edit').hidden=!$('gate').checked;$('pack-support').innerHTML=checkboxes('pack','all',pack);
  $('pack-vote').textContent=`Assumed final vote: ${result.packageVote.seats} yes seats. The package ${result.packageVote.pass?'passes':'falls short'} under the selected threshold.`;
  issues();showExamples();
  for(const id of opened)if($(id))$(id).open=true;
  if(focus&&$(focus)&&document.activeElement?.id!==focus)$(focus).focus({preventScroll:true});
}
function evidenceMatrix(){
  const cell=(axis,p)=>measures.filter(m=>m.party===p&&m.axis===axis);
  const rows=Object.entries(axes).map(([axis,label])=>`<tr><th scope="row">${esc(label)}</th>${parties.map(p=>{
    const n=cell(axis,p.code).length;
    return `<td>${n?`<button type="button" aria-pressed="false" aria-label="${esc(partyName(p.code))}, ${esc(label)}, ${n} submissions" data-axis="${esc(axis)}" data-party="${esc(p.code)}">${n}</button>`:'<span aria-label="No submission">—</span>'}</td>`;
  }).join('')}</tr>`).join('');
  $('matrix').innerHTML=`<table><caption class="sr">Party submissions by issue</caption><thead><tr><th scope="col">Issue</th>${parties.map(p=>`<th scope="col">${esc(partyName(p.code))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  const filled=new Set(measures.map(m=>m.axis+'-'+m.party)).size;
  $('matrix-result').innerHTML=`<p class="mini">${count(measures.length)} submissions · ${count(measures.filter(m=>m.annual).length)} annual series · ${filled} of ${Object.keys(axes).length*parties.length} cells with evidence. Select a count above.</p>`;
}
function showCell(button){
  if(matrixSelection)matrixSelection.setAttribute('aria-pressed','false');
  matrixSelection=button;button.setAttribute('aria-pressed','true');
  const {axis,party}=button.dataset,ms=measures.filter(m=>m.party===party&&m.axis===axis);
  $('matrix-result').innerHTML=`<h3>${esc(partyName(party))} · ${esc(axes[axis])}</h3><div class="scroll"><table><thead><tr><th scope="col">Proposal and source</th><th scope="col">Level</th>${[2025,2026,2027,2028,2029].map(y=>'<th scope="col">'+y+'</th>').join('')}</tr></thead><tbody>${ms.map(m=>`<tr><th scope="row">${link(m.source,m.id+' · '+m.title)}</th><td>${esc(m.level)}</td>${m.annual?m.annual.map(v=>'<td>'+count(v)+'</td>').join(''):'<td colspan="5">No published direct amount</td>'}</tr>`).join('')}</tbody></table></div><p class="mini">Annual direct budget effects in €m, at 2024 prices subject to fiche-specific exceptions. Positive improves the public balance. Mixed and subnational measures appear here.</p>`;
}
const articles=rows=>rows.map(c=>`<article class="context-item"><h3>${esc(c.title)}</h3><p>${esc(c.text)} ${link(c.url,'Source')}</p></article>`).join('');
function notes(){
  $('context').innerHTML=articles(context);
  $('institutions').innerHTML=articles(institutions);
  $('method-text').innerHTML=`<article class="context-item"><h3>One year and one reference projection</h3><p>The selected target represents an annual improvement in 2029 against the February 2024 projection, on the FPB’s 2024-price basis. The model uses direct impulses before economy-wide feedback. Some fiches include direct behavioural responses. Summing years would give a different target.</p></article>
  <article class="context-item"><h3>What each party accepts</h3><p>The documented setting counts the proposer and any explicit co-support identified for that design. The compromise setting adds the parties named in each design’s assumptions. Similar targets can hide different tax bases, eligibility rules or transition dates. An assumption of support is a condition to test, not a forecast of a vote.</p></article>
  <article class="context-item"><h3>Counting votes and packages</h3><p>All 4,096 subsets of the twelve elected lists are tested. With 150 present and voting yes or no, an ordinary majority is 76. The special-majority sensitivity requires 100 yes seats overall, 46 of 90 Dutch-group seats and 31 of 60 French-group seats. Special-majority laws can also require the Senate. The 2024 seats reflect constituency-level D’Hondt allocations.</p></article>
  <article class="context-item"><h3>Why shifting blocs can expand the envelope</h3><p>A fixed bloc must accept every design in a package. A shifting bloc needs a majority for each design. Under matched rules any package that passes the fixed test also passes the shifting test. The gap measures how much the selected support assumptions matter. If every list accepted every design, both rules would have the same maximum. The scenario sweep includes that limiting case. A separate final-budget vote and confidence in the executive are additional conditions.</p></article>
  <article class="context-item"><h3>Interpreting the range</h3><p>Each distinct selection is counted once, including the empty selection where eligible. The envelope gives the lowest and highest feasible total. Attainable values between them are discrete. Low and high inputs are sensitivity cases. The low-input count tests all low values at once. The interaction discount reduces positive amounts in packages spanning two or more issues and retains spending costs in full. It is an assumption, separate from the published costings.</p></article>
  <article class="context-item"><h3>What the calculation leaves open</h3><p>One design per issue and explicit cross-issue exclusions reduce overlap. Other tax-base and spending interactions, indirect feedback, implementation costs and political commitments may affect the result. Executive survival, a current-law fiscal reconciliation and the distribution of gains and losses require separate evidence.</p></article>`;
  $('downloads').innerHTML=`<p class="data-links">${link('https://elections2024.belgium.be/en/results-figures?el=CK&id=CKR00000','Election results')}${link('https://www.dc2024.be/results/results_nl.html','2024 costing archive')}${link('https://www.plan.be/en/our-themes/costing-election-programmes','FPB method')}</p><p class="data-links"><a href="./data/measures.json">All party submissions (JSON)</a><a href="./data/options.json">Model inputs (JSON)</a><a href="./data/options-2026.json">June 2026 options workbook (JSON)</a><a href="./data/parties.json">Seats (JSON)</a><a href="./data/evidence-notes.md">Extraction notes</a><a href="./data/baseline.md">Fiscal baseline</a><a href="./data/party-statements.md">Party statements</a><a href="./data/institutions.md">Institutional sources</a><a href="./data/parliament.md">Seat sources</a><a href="https://github.com/rwydaegh/belgian-parliament-lab">Public source repository</a><a href="./README.md">Reproduction instructions</a><a href="./model.mjs">Model code</a><a href="./data/sensitivity.csv">Scenario sweep for both targets (CSV)</a></p>`;
}
function reset(){
  overrides={};options=structuredClone(sourceOptions);pack=[];
  $('cordon').checked=false;$('gate').checked=false;$('support-mode').value='conditional';
  $('fixed-mode').value='fixed';$('vote-mode').value='ordinary';$('interaction').value='0';render();
}
function handleChange(e){
  const el=e.target;
  if(el.id==='example-mode'){showExamples();return}
  if(el.dataset.group==='pack'){
    pack=[...$('pack-support').querySelectorAll('input:checked')].map(i=>i.value);
  }else if(el.dataset.group==='support'){
    overrides[el.dataset.option]=[...el.closest('.checklist').querySelectorAll('input:checked')].map(i=>i.value);
  }else if(el.dataset.amount){
    const row=optionBy.get(el.dataset.option),proposed={...row,[el.dataset.amount]:el.valueAsNumber};
    if(!Number.isFinite(el.valueAsNumber)||el.validity.stepMismatch||proposed.low>proposed.million||proposed.million>proposed.high){
      el.setCustomValidity('Enter a whole number in €m. Keep low ≤ central ≤ high.');el.reportValidity();return;
    }
    el.setCustomValidity('');row[el.dataset.amount]=el.valueAsNumber;
  }else if(!['cordon','gate','interaction','support-mode','fixed-mode','vote-mode'].includes(el.id)){return}
  render();
}
async function loadHistory(){
  [parties,sourceOptions,measures,context,institutions]=await Promise.all(['parties','options','measures','context','institutions'].map(fetchData));
  partyBy=new Map(parties.map(p=>[p.code,p]));chamber();
  $('seat-key').innerHTML=parties.map(p=>`<span class="party-pill"><i class="swatch" style="--party:${esc(p.color)}"></i>${esc(partyName(p.code))} ${p.seats}</span>`).join('');
  evidenceMatrix();notes();reset();
  $('lab').addEventListener('change',handleChange);
  $('lab').addEventListener('input',e=>{if(e.target.dataset.amount)e.target.setCustomValidity('')});
  $('lab').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.id==='reset'){reset();return}
    if(b.dataset.party&&b.dataset.axis){showCell(b);return}
    if(b.dataset.restore){const id=b.dataset.restore;delete overrides[id];Object.assign(optionBy.get(id),structuredClone(sourceOptions.find(o=>o.id===id)));render()}
  });
  $('lab').hidden=false;$('load').hidden=true;
}
function updateCurrent() {
  const host = $('current-host');
  const revision = ++requestedRender;
  host.setAttribute('aria-busy', 'true');
  currentUpdate = currentUpdate.then(async () => {
    if (revision !== requestedRender) return;
    try {
      const {renderCurrent} = await import('./current.mjs');
      if (revision === requestedRender) await renderCurrent(host, target);
    } catch (error) {
      console.error(error);
      if (revision === requestedRender) host.innerHTML = '<p>The negotiation view could not load. <a href="./research/political-judgment.md">Read the political research</a> or reload the page.</p>';
    } finally {
      if (revision === requestedRender) host.removeAttribute('aria-busy');
    }
  });
}

function updateTarget() {
  $('open-flex').href = target === 13000 ? './flex.html?target=13' : './flex.html';
  document.querySelectorAll('input[name="target"]').forEach(input => {
    input.checked = Number(input.value) === target;
  });
  $('historical-target').textContent = '€' + target / 1000 + ' billion?';
  if (activeView === 'current') updateCurrent();
  if (activeView === 'historical' && result) render();
}

function showRoute() {
  const hash = location.hash.slice(1);
  const legacyAnchor = ['issues','evidence','methods','packages','lab','result-title'].includes(hash) || hash.startsWith('axis-') || hash.startsWith('edit-');
  if (hash === 'historical' || legacyAnchor) activeView = 'historical';
  else if (hash !== 'main' || !activeView) activeView = 'current';
  else return;
  const historic = activeView === 'historical';
  $('historical').hidden = !historic;
  $('contemporary').hidden = historic;
  for (const view of ['current','historical']) {
    const link = $('link-' + view);
    if (view === activeView) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  updateTarget();
  if (!historic) return;
  historyLoad ??= loadHistory().catch(error => {
    console.error(error);
    $('load').innerHTML = 'The calculation could not load. <a href="./data/measures.json">Open the party submissions</a> or reload the page.';
  });
  if (legacyAnchor) historyLoad.then(() => {
    if (location.hash.slice(1) !== hash) return;
    let section = $(hash);
    if (!section) return;
    for (let node=section; node; node=node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
    }
    section.scrollIntoView();
  });
}

$('target-control').addEventListener('change', event => {
  target = Number(event.target.value);
  const url = new URL(location.href);
  if (target === 13000) url.searchParams.set('target','13');
  else url.searchParams.delete('target');
  history.replaceState(null, '', url);
  updateTarget();
});
document.querySelector('.view-nav').addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  showRoute();
});
window.addEventListener('hashchange', () => {
  target = new URL(location.href).searchParams.get('target') === '13' ? 13000 : 10000;
  showRoute();
});
showRoute();
