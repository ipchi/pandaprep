const memory = new Map();
const shuffle = ids => {
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export function nextLogicSession(level, items, count = 8) {
  const key = 'pandaprep-logic-cycle-v1:' + level;
  const byId = new Map(items.map(item => [item.id, item]));
  let bag = memory.get(key);
  if (!bag) {
    try { bag = JSON.parse(globalThis.localStorage?.getItem(key) || 'null'); } catch {}
  }
  const remaining = Array.isArray(bag?.remaining) ? [...new Set(bag.remaining.filter(id => byId.has(id)))] : [];
  const previous = new Set(Array.isArray(bag?.last) ? bag.last : []);
  const selected = [];
  while (selected.length < Math.min(count, items.length)) {
    if (!remaining.length) {
      const available = shuffle([...byId.keys()].filter(id => !selected.includes(id)));
      remaining.push(...available.filter(id => !previous.has(id)), ...available.filter(id => previous.has(id)));
    }
    const id = remaining.shift();
    if (!selected.includes(id)) selected.push(id);
  }
  const next = {remaining, last: selected};
  memory.set(key, next);
  try { globalThis.localStorage?.setItem(key, JSON.stringify(next)); } catch {}
  return selected.map(id => byId.get(id));
}
