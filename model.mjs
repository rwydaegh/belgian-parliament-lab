// Inputs are historical electoral lists, not present-day parliamentary groups.
// Money is expressed in millions of euros per year.
const defaultSettings = {
  compromise: false, cordon: false, special: false, packageRule: 'separate',
  packageSupport: [], supportOverrides: {}, target: 10000, interactionPct: 0,
};

function buildChamber(parties, settings) {
  if (parties.length !== 12 || new Set(parties.map(p => p.code)).size !== 12) {
    throw new Error('Expected the twelve distinct 2024 electoral lists.');
  }
  for (const p of parties) {
    if (p.seats !== p.nl + p.fr || ![p.nl, p.fr].every(x => Number.isInteger(x) && x >= 0)) {
      throw new Error('Invalid language-group seat count for ' + p.code);
    }
  }
  const bit = new Map(parties.map((p, index) => [p.code, 1 << index]));
  function maskFor(codes) {
    let mask = 0;
    for (const code of codes) {
      if (!bit.has(code)) throw new Error('Unknown electoral list ' + code);
      mask |= bit.get(code);
    }
    return mask;
  }
  const size = 2 ** parties.length;
  const full = size - 1;
  const permitted = settings.cordon ? full & ~maskFor(['VB']) : full;
  const seats = new Uint16Array(size), nl = new Uint16Array(size), fr = new Uint16Array(size);
  const win = new Uint8Array(size);
  let winningSubsets = 0;
  for (let mask = 1; mask < size; mask++) {
    const rest = mask & (mask - 1);
    const p = parties[31 - Math.clz32(rest ^ mask)];
    seats[mask] = seats[rest] + p.seats;
    nl[mask] = nl[rest] + p.nl;
    fr[mask] = fr[rest] + p.fr;
    const majority = settings.special
      ? seats[mask] >= 100 && nl[mask] >= 46 && fr[mask] >= 31
      : seats[mask] >= 76;
    win[mask] = Number(majority && (mask & permitted) === mask);
    winningSubsets += win[mask];
  }
  if (nl[full] !== 90 || fr[full] !== 60) throw new Error('Expected the July 2024 language groups.');
  const codesFor = mask => parties.filter(p => mask & bit.get(p.code)).map(p => p.code);
  function vote(mask) {
    return {support: codesFor(mask), seats: seats[mask], nl: nl[mask], fr: fr[mask], pass: Boolean(win[mask])};
  }
  return {size, permitted, maskFor, codesFor, win, seats, vote, winningSubsets};
}

function prepareOptions(options, settings, chamber) {
  const ids = new Set(options.map(o => o.id));
  if (ids.size !== options.length) throw new Error('Duplicate policy option ID.');
  const rows = new Map();
  for (const o of options) {
    const {id, low, million, high} = o;
    if (![low, million, high].every(Number.isFinite) || low > million || million > high) {
      throw new Error('Invalid fiscal range for ' + id);
    }
    const codes = settings.supportOverrides[id] ??
      [o.party, ...(o.documented ?? []), ...(settings.compromise ? o.extra ?? [] : [])];
    const mask = chamber.maskFor(codes) & chamber.permitted;
    rows.set(id, {...o, mask, excludes: new Set(o.conflicts ?? [])});
  }
  const axes = new Map();
  for (const o of rows.values()) {
    for (const other of o.excludes) {
      if (!ids.has(other) || other === o.id) throw new Error('Invalid conflict for ' + o.id);
      rows.get(other).excludes.add(o.id);
    }
    if (!axes.has(o.axis)) axes.set(o.axis, []);
    if (chamber.win[o.mask]) axes.get(o.axis).push(o);
  }
  return {rows, axes: [...axes.values()]};
}

function emptySummary() {
  return {
    count: 0, targetCount: 0, possibleCount: 0, robustCount: 0,
    min: null, max: null, lowMax: null, highMax: null, examples: [],
  };
}

// A winning support intersection is equivalent to existence of a winning subset:
// all thresholds are monotone on permitted seats. Each package is counted once.
export function analyze(parties, options, inputs = {}) {
  const settings = {...defaultSettings, ...inputs};
  const {target, interactionPct} = settings;
  if (!Number.isFinite(target) || target <= 0 ||
      !Number.isFinite(interactionPct) || interactionPct < 0 || interactionPct > 100 ||
      !['separate', 'gate'].includes(settings.packageRule)) throw new Error('Invalid scenario settings.');
  const chamber = buildChamber(parties, settings);
  const {rows, axes} = prepareOptions(options, settings, chamber);
  const government = chamber.maskFor(parties.filter(p => p.government).map(p => p.code));
  const packageMask = chamber.maskFor(settings.packageSupport) & chamber.permitted;
  const gated = settings.packageRule === 'gate';
  const base = gated ? packageMask : chamber.permitted;
  const summaries = {government: emptySummary(), fixed: emptySummary(), shifting: emptySummary()};
  const candidates = {government: {}, fixed: {}, shifting: {}};
  const selected = [];
  const selectedIds = new Set();
  const epsilon = 1e-8;

  function record(mode, common, total, low, high) {
    const s = summaries[mode], examples = candidates[mode];
    s.count++;
    if (total + epsilon >= target) s.targetCount++;
    if (low + epsilon >= target) s.robustCount++;
    if (high + epsilon >= target) s.possibleCount++;
    s.min = s.min === null ? total : Math.min(s.min, total);
    s.max = s.max === null ? total : Math.max(s.max, total);
    s.lowMax = s.lowMax === null ? low : Math.max(s.lowMax, low);
    s.highMax = s.highMax === null ? high : Math.max(s.highMax, high);
    if (!selected.length) return;
    const criteria = [];
    if (!examples.small || total < examples.small.total) criteria.push('small');
    if (!examples.near || Math.abs(target-total) < Math.abs(target-examples.near.total)) criteria.push('near');
    if (!examples.large || total > examples.large.total) criteria.push('large');
    if (!examples.second && examples.first) criteria.push('second');
    if (!examples.first) criteria.push('first');
    if (!criteria.length) return;
    const fixedMask = mode === 'government' ? government : common;
    const fixedBloc = mode === 'shifting' ? null : chamber.codesFor(fixedMask);
    const positiveInputs = selected.reduce((sum, o) => sum + Math.max(o.million, 0), 0);
    const negativeInputs = selected.reduce((sum, o) => sum + Math.min(o.million, 0), 0);
    const adjustment = positiveInputs + negativeInputs - total;
    const example = {
      ids: selected.map(o => o.id), total, low, high, fixedBloc,
      fiscal: {positiveInputs, negativeInputs, adjustment},
      blocs: selected.map(o => fixedBloc ?? chamber.codesFor(o.mask)),
    };
    for (const key of criteria) examples[key] = example;
  }

  function visit(index, common, central, low, high, positive, positiveLow, positiveHigh) {
    if (index === axes.length) {
      const rate = selected.length >= 2 ? interactionPct / 100 : 0;
      const amounts = [central - positive * rate, low - positiveLow * rate, high - positiveHigh * rate];
      record('shifting', common, ...amounts);
      if (chamber.win[common]) record('fixed', common, ...amounts);
      if (chamber.win[government] && (common & government) === government) record('government', common, ...amounts);
      return;
    }
    visit(index + 1, common, central, low, high, positive, positiveLow, positiveHigh);
    for (const o of axes[index]) {
      if ([...o.excludes].some(id => selectedIds.has(id))) continue;
      selected.push(o);
      selectedIds.add(o.id);
      visit(index + 1, common & o.mask, central + o.million, low + o.low, high + o.high,
        positive + Math.max(0, o.million), positiveLow + Math.max(0, o.low), positiveHigh + Math.max(0, o.high));
      selected.pop();
      selectedIds.delete(o.id);
    }
  }
  if (!gated || chamber.win[base]) visit(0, base, 0, 0, 0, 0, 0, 0);
  for (const [mode, summary] of Object.entries(summaries)) {
    const picks = candidates[mode];
    summary.examples = [...new Set([picks.near, picks.large, picks.small, picks.first, picks.second].filter(Boolean))].slice(0, 3);
  }
  return {
    subsets: chamber.size, winningSubsets: chamber.winningSubsets,
    governmentSeats: chamber.seats[government], packageVote: chamber.vote(packageMask),
    options: [...rows.values()].map(o => ({id: o.id, ...chamber.vote(o.mask)})),
    ...summaries,
  };
}
