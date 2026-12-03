const stateByHost = new WeakMap();
let dataPromise;

const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const safeHref = url => /^https:\/\//.test(url) ? html(url) : '#';
const day = value => new Date(value + 'T12:00:00Z').toLocaleDateString('en-GB', {
  day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
});
const labelForTarget = target => '€' + target / 1000 + 'bn';

function getData() {
  if (!dataPromise) {
    const urls = ['./research/political-judgment.json','./data/negotiations.json'];
    dataPromise = Promise.all(urls.map(async path => {
      const result = await fetch(new URL(path, import.meta.url));
      if (!result.ok) throw new Error('Could not load ' + path);
      return result.json();
    })).catch(error => { dataPromise = undefined; throw error; });
  }
  return dataPromise;
}

function sourceLinks(ids, research) {
  return ids.map(id => research.sources[id]).filter(Boolean).map(source =>
    `<a href="${safeHref(source.url)}">${html(source.label)}</a>`).join(' · ');
}

const modelCases = [
  {
    question:'Can an opposition vote for nuclear legislation deliver the budget?',
    observed:'The nuclear bill passed 102–8, with 31 abstentions. Vincent Van Quickenborne voted for it, then against amended finance articles the next month.',
    sources:['ROLL','COM'],
    gates:[
      ['Issue vote','Assume a majority accepts the new bill','The new issue bill lacks a majority under this assumption.','An earlier nuclear vote leaves support for this new text open.'],
      ['Financing','Assume the revenue bill also passes','The issue can pass while the proposed funding fails.','The same members can reject the revenue measure.'],
      ['Annual budget','Assume a majority grants supply','Issue victories leave the executive without an approved budget.','The federal budget needs a separate vote.']
    ],
    cleared:'The issue, financing and annual budget pass in this scenario. Future confidence still requires its own evidence.'
  },
  {
    question:'Can a floor majority bypass a cabinet objection?',
    observed:'The five governing parties backed the amended finance articles in committee in June 2025. A joint vote on that text left each party free to reopen the bargain in 2026.',
    sources:['COM','KING'],
    gates:[
      ['Agenda','Assume the five parties clear the cabinet text','Under cabinet unanimity, an objection keeps this package off the floor.','An alternative floor majority cannot put a cabinet package on the agenda here.'],
      ['Concessions','Assume all five accept the written trade','The proposed index and tax terms fail a cabinet party’s condition.','A public demand leaves the acceptable design open.'],
      ['Annual budget','Assume a majority grants supply','Cabinet consent alone leaves the budget without supply.','The Chamber still has to approve the budget.']
    ],
    cleared:'Under these assumptions the cabinet tables its compromise and secures annual supply. Its fresh fiscal yield still needs a costing.'
  },
  {
    question:'What if the index concession comes before the tax receipts?',
    observed:'Vooruit linked index protection to a contribution from wealthy households. The 2025 bargain already produced a higher securities-account levy. Repeating that increase adds no new receipts.',
    sources:['V26','MR25','FIN'],
    gates:[
      ['Index guarantee','Assume a targeted supplement satisfies the demand','The supplement fails the assumed acceptance test. For a party seeking restoration of the indexed wage base, a one-year transfer cannot deliver it.','The public demand leaves open whether a supplement would suffice.'],
      ['Funding link','Assume the supplement starts only after new revenue arrives','If the benefit is paid first, the later tax can fail and leave the benefit unfunded.','A joint announcement gives neither side an enforceable payment schedule.'],
      ['Annual budget','Assume a majority grants supply','The trade has no annual budget majority under this assumption.','Even an enforceable exchange leaves supply unresolved.']
    ],
    cleared:'The exchange holds on the assumed terms. Waiting for receipts puts the risk of delay on beneficiaries. The additional tax base and take-up remain uncosted.'
  },
  {
    question:'Would an outside party support one bill or keep the government funded?',
    observed:'On the 2024 list totals, removing Vooruit leaves 69 of the five governing lists’ 82 seats. The seven Open Vld list seats would make 76. The nuclear and finance votes show why those seven cannot be assigned automatically.',
    sources:['LIST','ROLL','COM'],
    gates:[
      ['Terms','Assume an outside party accepts a written, time-limited deal','Without an outside agreement, the seat example supplies no commitment.','A shared policy preference leaves the terms of supply open.'],
      ['Budget vote','Assume sufficient yes votes on the named budget','The assumed outside arrangement does not deliver the named budget.','A deal to abstain differs from a yes vote. The actual division and quorum matter.'],
      ['Renewal','Assume outside support is renewed','The initial agreement expires. A later budget needs a new majority.','Support for the first budget leaves renewal open.']
    ],
    cleared:'Funding continues over the assumed renewal period. Confidence votes and support beyond that period remain separate.'
  },
  {
    question:'Can a federal vote deliver a regional employment guarantee?',
    observed:'The coalition agreed to limit unemployment benefits. Committee scrutiny identified a final job offer envisaged in the agreement and absent from the bill.',
    sources:['AC','AMEND'],
    gates:[
      ['Partners','Assume regional employment services agree to deliver places','A federal vote alone cannot make regional services deliver the proposed places.','Regional consent and delivery capacity remain open.'],
      ['Funding','Assume funded places and enforceable service terms','Without funded places, the promised job offer can fail in practice.','A transfer between governments does not establish a saving for Belgium as a whole.'],
      ['Annual budget','Assume a majority grants supply','The service agreement still lacks the assumed federal budget vote.','An implementation agreement leaves annual supply open.']
    ],
    cleared:'The pilot can proceed under the assumed delivery agreement and budget. Its net employment and fiscal effects require follow-up.'
  }
];

const designTitles = {
  capital:['Tax large securities accounts and share receipts','Audit ownership before a rate vote'],
  index:['Protect future indexation and add a supplement','Compensate pensioners affected by the cap'],
  employment:['Offer regionally delivered paid placements','Reimburse municipal transitions'],
  pensions:['Cover specified gaps for carers','Compensate certified heavy-work cohorts'],
  health:['Retender medicines and share savings','Finance direct billing for more providers'],
  energy:['Require a second vote on a nuclear contract','Tender a peak-demand pilot'],
  mobility:['Trim the preference on new high-price leases','Give low-paid commuters a travel credit'],
  asylum:['Buy standby reception capacity','Add casework and appeals staff'],
  defence:['Fund recurrent defence commitments','Reserve procurement funds and fund humanitarian aid'],
  federalism:['Fund a bilingual Brussels referral office','Offer regions a delivery choice']
};

function newsItem(item) {
  const event = item.eventDate ?? item.date;
  const published = item.sourceDate ?? event;
  const timing = published === event ? '' : ' · reported ' + day(published);
  return `<article class="cj-story"><div class="cj-meta"><time datetime="${html(event)}">${day(event)}</time> · ${html(item.kind)}</div><h4><a href="${safeHref(item.url)}">${html(item.title)}</a></h4><p>${html(item.text)}</p><p class="cj-cites">${html(item.source ?? 'Source')}${html(timing)}${item.sourceTime ? ' · ' + html(item.sourceTime) : ''}</p></article>`;
}

function newsPanel(news) {
  const [lead, ...archive] = news;
  if (!lead) return '<p>No dated negotiation report is available.</p>';
  return `<div class="cj-news" id="negotiation-record"><h3>Negotiation record</h3>${newsItem(lead)}
    ${archive.length ? `<details class="cj-news-archive"><summary>Earlier reports and decisions (${archive.length})</summary>${archive.map(newsItem).join('')}</details>` : ''}</div>`;
}

function bargainingPanel(research) {
  const options = research.bargaining_models.map((model, i) =>
    `<option value="${i}" ${i === 2 ? 'selected' : ''}>${html(model.model)}</option>`).join('');
  return `<section class="cj-block"><div class="cj-heading"><h3>Test a bargain</h3>
    <label>How a deal is made <select data-cj="model">${options}</select></label></div>
    <div data-cj="case"></div></section>`;
}

function renderCase(host, research, state) {
  const example = modelCases[state.model];
  const model = research.bargaining_models[state.model];
  const chosen = state.gates[state.model];
  host.querySelector('[data-cj="case"]').innerHTML = `
    <h4 class="cj-question">${html(example.question)}</h4><p>${html(example.observed)}</p>
    <p class="cj-cites">${sourceLinks(example.sources,research)}</p>
    <details class="cj-conditions" ${state.conditionsOpen ? 'open' : ''}><summary>Change the bargaining assumptions</summary>
      <p>Each choice is hypothetical. Unconfirmed conditions start as unknown.</p>
      <div class="cj-gates">${example.gates.map(([label,assumption],i) =>
        `<label>${html(label)}<span>${html(assumption)}</span>
        <select data-cj-gate="${i}" aria-label="${html(label)}">
          ${[['unknown','Unknown'],['yes','Assume yes'],['no','Assume no']].map(([value,label]) =>
            `<option value="${value}" ${chosen[i]===value?'selected':''}>${label}</option>`).join('')}
        </select></label>`).join('')}</div>
      <p class="cj-model-note">${html(model.rule)}</p>
    </details><div class="cj-outcome" aria-live="polite" data-cj="outcome"></div>`;
  renderOutcome(host,state);
}

function renderOutcome(host,state) {
  const gates = state.gates[state.model];
  const example = modelCases[state.model];
  const blocked = gates.indexOf('no');
  const unknown = gates.indexOf('unknown');
  let label = 'Conditions assumed', text = example.cleared;
  if (blocked !== -1) {
    label = 'Blocked under this assumption';
    text = example.gates[blocked][2];
  } else if (unknown !== -1) {
    label = 'Unresolved';
    text = example.gates[unknown][3];
  }
  const output = host.querySelector('[data-cj="outcome"]');
  output.innerHTML = `<strong>${label}</strong> ${html(text)}`;
}

function researchPanel(research) {
  return `<details class="cj-fold"><summary>Compare 20 policy alternatives in 10 areas</summary>
    <div class="cj-inside"><p>Each pair changes a specific term of the bargain. The evidence supports different inferences about who would accept it.</p>
    <label class="cj-picker">Policy area <select data-cj="domain">${research.domains.map(d=>
      `<option value="${html(d.id)}">${html(d.title)}</option>`).join('')}</select></label>
    <div data-cj="domain-card"></div></div></details>`;
}

function renderDomain(host,research,id) {
  const d = research.domains.find(domain => domain.id === id);
  const links = sourceLinks(d.sources, research);
  host.querySelector('[data-cj="domain-card"]').innerHTML = `
    <h4>Recorded decision or policy</h4><p>${html(d.recorded_evidence)}</p>
    <div class="cj-alternatives">${d.alternatives.map((a,i)=>`<article><h4>${html(designTitles[id][i])}</h4>
      <p>${html(a.design)}</p><details><summary>Illustrative fiscal assumptions</summary>
      <p>${html(a.basis)} Scope: ${html(a.scored_flow)}. The scenario has no official incremental costing.</p></details></article>`).join('')}</div>
    <h4>What could secure consent?</h4><p>${html(d.hypothetical_conditions)}</p>
    <h4>Rival interpretation</h4><p>${html(d.rival_or_limit)} Confidence in the inference: ${html(d.judgment_confidence)}.</p>
    <details class="cj-subfold"><summary>Public positions and sources</summary><p>${html(d.public_positions)}</p><p class="cj-cites">${links}</p></details>`;
}

function methods(research) {
  return `<details class="cj-fold"><summary>How to read the political evidence</summary><div class="cj-inside">
    <p>The AI analysis of 2 December starts with enacted changes, roll calls and dated negotiating demands. The news record above extends it. Manifestos provide background on preferences. A committee vote, an individual MP’s vote and a cabinet commitment each answer a different question.</p>
    <p>The ten case studies are a single analyst’s interpretation of selected public records. Each includes a rival reading. No party has validated these scenarios. Private offers, acceptable thresholds and future budget votes remain unknown.</p>
    <p>The fiscal examples specify hypothetical bases, costs or headcounts. Timing, enforcement and transfers between governments can change the balance. A current-law estimate needs an agreed text and a new joint costing.</p>
    <details class="cj-subfold"><summary>Three fiscal stress cases</summary>
    <p>These examples combine only the cash flows named in each design. They use assumed take-up and receipts in an illustrative implementation year for the federal government and social security.</p>
    <ul><li>A securities-account surcharge, extra municipal assistance and medicine procurement can together produce either a surplus or a shortfall.</li>
    <li>Adding recurrent defence funding leaves a shortfall even at the favourable endpoint. A temporary financing source cannot cover an annual commitment indefinitely.</li>
    <li>Linking an index supplement to actual tax receipts limits the deficit, but beneficiaries then bear the collection risk. An unconditional supplement needs another backstop.</li></ul></details>
    <p><a href="./research/political-judgment.md">Full political analysis</a> · <a href="./research/political-judgment.json">Underlying scenarios (JSON)</a> · <a href="./data/negotiations.json">Dated news record (JSON)</a></p>
    <details class="cj-subfold"><summary>Evidence by party and stage</summary>${research.party_evidence.map(row=>
      `<article class="cj-party"><h4>${html(row.party)}</h4><p>${html(row.interpretation)}</p><p class="cj-cites">${sourceLinks(row.sources,research)}</p></article>`).join('')}</details>
    </div></details>`;
}

export async function renderCurrent(host, target) {
  const [research,news] = await getData();
  const prior = stateByHost.get(host);
  if (prior) {
    host.querySelector('[data-cj="target"]').textContent = labelForTarget(target);
    return;
  }
  const state = {model:2,gates:modelCases.map(item => item.gates.map(()=>'unknown')),conditionsOpen:false};
  stateByHost.set(host,state);
  const indexOffer = news.find(item => item.date === '2026-11-30');
  host.innerHTML = `<div class="cj"><div class="cj-lead"><div class="cj-verdict">
    <p class="eyebrow">Current-law assessment</p>
    ${news[0] ? `<p class="cj-mobile-news"><a href="${safeHref(news[0].url)}">${day(news[0].date)} · ${html(news[0].title)}</a></p>` : ''}
    <h2>One bill can pass. Who pays for the bargain?</h2>
    <p>Shifting majorities have passed individual laws. A cabinet deal can tie a concession to its funding, but the five parties still need a text they will table and a majority for the annual budget.</p>
    <p><strong>The opening on indexation.</strong> Vooruit left room for employers and unions to agree on changes while resisting further government intervention. It still sought a contribution from wealthy households. The parties have yet to settle who pays or whose income is protected.</p>
    <p class="cj-cites">${sourceLinks(['ROLL'],research)}${indexOffer ? ` · <a href="${safeHref(indexOffer.url)}">Vooruit’s terms, 30 Nov 2026</a>` : ''}</p>
    <div class="cj-target"><strong data-cj="target">${labelForTarget(target)}</strong><span>benchmark<br><b>Verified new savings unknown</b></span></div>
    </div>${newsPanel(news)}</div>${bargainingPanel(research)}${researchPanel(research)}${methods(research)}</div>`;
  renderCase(host,research,state);
  renderDomain(host,research,research.domains[0].id);
  host.addEventListener('change', event => {
    const el = event.target;
    if (el.dataset.cj === 'model') {
      state.conditionsOpen = host.querySelector('.cj-conditions').open;
      state.model = Number(el.value);
      renderCase(host,research,state);
    } else if (el.dataset.cj === 'domain') {
      renderDomain(host,research,el.value);
    } else if (el.dataset.cjGate !== undefined) {
      state.gates[state.model][Number(el.dataset.cjGate)] = el.value;
      renderOutcome(host,state);
    }
  });
}
