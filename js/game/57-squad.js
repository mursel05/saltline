const SLSquad = (() => {
  const SPEC = {
    checks: 12,
    gap: 2,
    flank: 70,
    hidden: 0.9,
    eye: 1.5,
    lean: 0.7,
    moved: 2,
    retry: 1,
    silent: 2,
    pause: 0.5,
    crowd: { within: 6, cost: 8 },
    cost: { exposedSide: 40, closed: 20 },
    probe: { beside: 1.8, ahead: 4.2, padding: 0.5 },
  };
  const WIDEST = Math.cos((SPEC.flank * Math.PI) / 180);
  const SHIELD_AT = [0.8, 1.2, 1.6, 2.2, 2.8];

  const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const above = ({ x, y, z }, h) => ({ x, y: y + h, z });

  function direction(from, to) {
    const far = apart(from, to) || 1;
    return { x: (to.x - from.x) / far, z: (to.z - from.z) / far };
  }

  function beside(spot, target, side, by) {
    const { x, z } = direction(spot, target.pos);
    return { x: spot.x - z * side * by, y: spot.y, z: spot.z + x * side * by };
  }

  function create({ nav, sees, cover, time = __G.time }) {
    const known = new Map();
    const failed = new Map();
    let turn = null;
    let retryAt = -Infinity;
    let lastCall = time.t;

    const expire = (entry, id) => time.t - entry.heard > SPEC.silent && known.delete(id);

    const eyeMoved = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) >= SPEC.moved;
    const failedAt = (spot, { eye }) => {
      const last = failed.get(spot);
      return last && !eyeMoved(last, eye) ? last.t : null;
    };

    function dropSilent() {
      const gap = time.t - lastCall;
      lastCall = time.t;
      if (gap > SPEC.pause) for (const entry of known.values()) entry.heard += gap;
      known.forEach(expire);
    }

    function mayRetry(entry) {
      entry.waiting = true;
      const longerWithout = [...known.values()].some((e) => e.waiting && e.retried < entry.retried);
      if (time.t < retryAt || longerWithout) return false;
      retryAt = time.t + SPEC.retry;
      entry.retried = time.t;
      entry.waiting = false;
      return true;
    }

    const others = (id) => [...known.values()].filter((e) => e.id !== id && e.point);

    const ahead = (spot, target, by) => {
      const { x, z } = direction(spot, target.pos);
      return { x: spot.x + x * by, z: spot.z + z * by };
    };
    const blocked = (from, target) => SHIELD_AT.map((by) => ahead(from, target, by)).some(({ x, z }) => !nav.isWalkable(x, z));
    const exposedSides = (spot, target) => [-1, 1].filter((side) => !blocked(beside(spot, target, side, SPEC.probe.padding), target)).length;
    const openSide = (spot, target, side) => nav.clearLine(beside(spot, target, side, SPEC.probe.beside), target.pos);
    const openAhead = (spot, target) => nav.clearLine(ahead(spot, target, SPEC.probe.ahead), target.pos);

    function inspect(spot, target, budget) {
      const check = (from, to) => budget.left > 0 && (budget.left--, sees(from, to));
      if (check(target.eye, above(spot, SPEC.hidden))) return null;
      const sides = [1, -1].sort((a, b) => openSide(spot, target, b) - openSide(spot, target, a));
      if (check(above(spot, SPEC.eye), target.eye)) return { spot, side: sides[0], low: true };
      for (const side of sides) {
        const at = beside(spot, target, side, SPEC.lean);
        if (nav.isWalkable(at.x, at.z) && check(above(at, SPEC.eye), target.eye)) return { spot, side, low: false };
      }
      return budget.left > 0 ? null : undefined;
    }

    function cost(spot, member, target, taken) {
      const { exposedSide, closed } = SPEC.cost;
      const open = openSide(spot, target, 1) || openSide(spot, target, -1) || openAhead(spot, target);
      const near = taken.filter((e) => apart(e.point.spot, spot) < SPEC.crowd.within).length;
      return (
        apart(member.pos, spot) +
        exposedSides(spot, target) * exposedSide +
        (open ? 0 : closed) +
        near * SPEC.crowd.cost
      );
    }

    function mainWay(member, target, taken) {
      const group = taken.filter((e) => !e.flanking).map((e) => direction(target.pos, e.point.spot));
      const sum = group.reduce((a, b) => ({ x: a.x + b.x, z: a.z + b.z }), { x: 0, z: 0 });
      return Math.hypot(sum.x, sum.z) > 0.01 ? direction({ x: 0, z: 0 }, sum) : direction(target.pos, member.pos);
    }

    function search(entry, member, target, flanking) {
      const budget = { left: SPEC.checks };
      entry.waiting = false;
      const taken = others(member.id);
      const main = flanking && mainWay(member, target, taken);
      const [min, max] = member.range;
      const allowed = (spot) => {
        const far = apart(spot, target.pos);
        if (far < min || far > max || taken.some((e) => apart(e.point.spot, spot) < SPEC.gap)) return false;
        const way = direction(target.pos, spot);
        return !flanking || way.x * main.x + way.z * main.z <= WIDEST;
      };
      const held = entry.point && entry.point.spot;
      if (held && allowed(held)) {
        const point = inspect(held, target, budget);
        if (point) return point;
      }
      const open = cover.filter((spot) => spot !== held && nav.isWalkable(spot.x, spot.z) && allowed(spot));
      const untried = open.filter((spot) => failedAt(spot, target) === null);
      if (!open.length || (!untried.length && !mayRetry(entry))) return null;
      const ranked = untried.length
        ? untried.map((spot) => ({ spot, cost: cost(spot, member, target, taken) }))
        : open.map((spot) => ({ spot, cost: failedAt(spot, target) }));
      for (const { spot } of ranked.sort((a, b) => a.cost - b.cost)) {
        if (!budget.left) break;
        const point = inspect(spot, target, budget);
        if (point) {
          failed.delete(spot);
          return point;
        }
        if (point === null) failed.set(spot, { x: target.eye.x, y: target.eye.y, z: target.eye.z, t: time.t });
      }
      return null;
    }

    function someoneWaitsLonger(entry, now) {
      for (const other of known.values()) if (other.served < entry.served && other.asked >= now - 1) return true;
      return false;
    }

    function ask(member, target, flanking) {
      const now = time.frame;
      dropSilent();
      const entry = known.get(member.id) || { id: member.id, point: null, served: -Infinity, retried: -Infinity, waiting: false, flanking: false };
      known.set(member.id, entry);
      entry.asked = now;
      entry.heard = time.t;
      if (turn !== now && !someoneWaitsLonger(entry, now)) {
        turn = now;
        entry.served = now;
        const before = entry.point && entry.point.spot;
        entry.point = search(entry, member, target, flanking);
        const kept = entry.point && entry.point.spot === before;
        entry.flanking = flanking || (kept && entry.flanking);
      }
      return shown(entry);
    }

    const shown = ({ point }) => point && (point.view ||= { pos: point.spot.clone(), side: point.side, low: point.low });

    return {
      pick: (member, target) => ask(member, target, false),
      flank: (member, target) => ask(member, target, true),
      leave: (member) => known.delete(member.id),
      members() {
        dropSilent();
        return [...known.values()].map((e) => ({ id: e.id, point: shown(e) }));
      },
    };
  }

  return { create };
})();
