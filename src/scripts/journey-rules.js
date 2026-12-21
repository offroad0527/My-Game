/* Exploration rules are independent of the scene and browser storage. */
(() => {
  const CAP = 30, RECOVERY_MS = 5 * 60 * 1000, REST_MS = 2 * 60 * 1000;
  const dayKey = (now) => {
    const date = new Date(now);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  };
  function normalizeEnergy(saved, now = Date.now()) {
    if (!saved || saved.day !== dayKey(now)) return { day: dayKey(now), value: CAP, updatedAt: now, rolls: 0, claimed: [] };
    const value = Number.isFinite(saved.value) ? Math.max(0, Math.min(CAP, Math.floor(saved.value))) : CAP;
    const previous = Number.isFinite(saved.updatedAt) ? Math.min(now, saved.updatedAt) : now;
    const recovered = Math.floor(Math.max(0, now - previous) / RECOVERY_MS);
    const next = Math.min(CAP, value + recovered);
    return { day: saved.day, value: next, updatedAt: next === CAP ? now : previous + recovered * RECOVERY_MS,
      rolls: Number.isInteger(saved.rolls) ? Math.max(0, saved.rolls) : 0,
      claimed: Array.isArray(saved.claimed) ? saved.claimed.filter(id => id === 'walk-5' || id === 'walk-10') : [] };
  }
  function spendEnergy(saved, now = Date.now()) {
    const state = normalizeEnergy(saved, now);
    if (!state.value) return { ok: false, state };
    if (state.value === CAP) state.updatedAt = now;
    state.value--;
    return { ok: true, state };
  }
  function recordDailyAction(saved, now = Date.now()) {
    const state = normalizeEnergy(saved, now);
    state.rolls++;
    return state;
  }
  function addEnergy(saved, amount, now = Date.now()) {
    const state = normalizeEnergy(saved, now);
    state.value = Math.min(CAP, state.value + Math.max(0, Math.floor(amount)));
    if (state.value === CAP) state.updatedAt = now;
    return state;
  }
  const remaining = (state, now = Date.now()) => state.value >= CAP ? 0 : Math.max(0, RECOVERY_MS - (now - state.updatedAt));
  const landingWeight = kind => kind === '悠闲格' || kind === '回退格' ? 0.1 : 1;
  function chooseDie(position, kinds, penalty = 0, random = Math.random, avoidRare = false) {
    const weights = Array.from({length: 6}, (_, index) => {
      const kind = kinds[(position + Math.max(1, index + 1 - penalty)) % kinds.length];
      return avoidRare && (kind === '悠闲格' || kind === '回退格') ? 0 : landingWeight(kind);
    });
    let draw = random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (let index = 0; index < weights.length; index++) { draw -= weights[index]; if (draw < 0) return index + 1; }
    return 6;
  }
  window.JOURNEY_RULES = Object.freeze({ CAP, RECOVERY_MS, REST_MS, dayKey, normalizeEnergy, spendEnergy, recordDailyAction, addEnergy, remaining, landingWeight, chooseDie });
})();
