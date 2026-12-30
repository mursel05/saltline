const SLFloors = (() => {
  const SPEC = { below: 0.6, above: 2.2, grip: 0.7, end: 0.05, ahead: 0.25, settle: 6 };

  const within = (r, x, z) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3];

  function inAny(rects, x, z) {
    for (let i = 0; i < rects.length; i++) if (within(rects[i], x, z)) return true;
    return false;
  }

  function stair({ floors, room, line }, id) {
    const points = line.map((p) => new K(...p));
    const marks = [0];
    for (let i = 1; i < points.length; i++) marks.push(marks[i - 1] + points[i].distanceTo(points[i - 1]));
    const length = marks.at(-1);
    const share = new K();
    const leg = (s) => {
      let i = 1;
      while (i < marks.length - 1 && s > marks[i]) i++;
      return i;
    };
    return {
      id,
      floors,
      length,
      at(s, out) {
        const i = leg(s);
        const t = Math.max(0, Math.min(1, (s - marks[i - 1]) / (marks[i] - marks[i - 1])));
        return out.lerpVectors(points[i - 1], points[i], t);
      },
      heading(s) {
        const i = leg(s);
        return Math.atan2(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
      },
      steep(s) {
        const i = leg(s);
        return points[i].y !== points[i - 1].y;
      },
      find(x, y, z) {
        if (!within(room, x, z)) return -1;
        let best = -1;
        let reach = SPEC.grip;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1];
          share.subVectors(points[i], a);
          const t = Math.max(0, Math.min(1, ((x - a.x) * share.x + (z - a.z) * share.z) / (share.x ** 2 + share.z ** 2)));
          const away = Math.max(Math.hypot(a.x + share.x * t - x, a.z + share.z * t - z), Math.abs(a.y + share.y * t - y));
          if (away >= reach) continue;
          reach = away;
          best = marks[i - 1] + (marks[i] - marks[i - 1]) * t;
        }
        return best;
      },
      endAt(s) {
        return s < SPEC.end ? 0 : s > length - SPEC.end ? 1 : -1;
      },
    };
  }

  function create(area) {
    const floors = area.floors || [];
    const stairs = (area.stairs || []).map(stair);
    const ends = stairs.flatMap((s) => [0, 1].map((end) => ({ stair: s, end, s: end * s.length, floor: s.floors[end] })));
    const spot = { stair: null, s: 0 };

    function stairAt(pos) {
      spot.stair = null;
      for (const one of stairs) {
        const s = one.find(pos.x, pos.y, pos.z);
        if (s >= 0 && one.endAt(s) < 0) {
          spot.stair = one;
          spot.s = s;
          break;
        }
      }
      return spot;
    }

    return {
      floors,
      stairs,
      ends,
      stairAt,
      heightOf: (level) => (level ? floors[level - 1].y : 0),
      at(x, z, y = 0) {
        for (let i = 0; i < floors.length; i++) {
          const floor = floors[i];
          if (y > floor.y - SPEC.below && y < floor.y + SPEC.above && inAny(floor.rects, x, z)) return i + 1;
        }
        return 0;
      },
      surrounds(level, x, z, margin) {
        const { rects, holes } = floors[level - 1];
        const holds = (px, pz) => inAny(rects, px, pz) && !inAny(holes, px, pz);
        return holds(x - margin, z) && holds(x + margin, z) && holds(x, z - margin) && holds(x, z + margin);
      },
    };
  }

  function route(floors, tools, from, to) {
    const { ends } = floors;
    const { cellOf, distance, corners } = tools;
    const place = (pos) => {
      const { stair: on, s } = floors.stairAt(pos);
      if (on) return { stair: on, s };
      const floor = floors.at(pos.x, pos.z, pos.y);
      return { floor, cell: cellOf(floor, pos) };
    };
    const [start, goal] = [place(from), place(to)];
    if (start.cell < 0 || goal.cell < 0) return null;
    const stop = (on, s) => Object.assign(on.at(s, new K()), { stair: on, s });
    if (start.stair && start.stair === goal.stair) return [stop(goal.stair, goal.s)];
    const gap = (end, at) => {
      if (at.stair) return at.stair === ends[end].stair ? Math.abs(at.s - ends[end].s) : 1 / 0;
      return at.floor === ends[end].floor ? distance(end, at.cell) : 1 / 0;
    };
    const cost = ends.map((_, i) => gap(i, start));
    const before = ends.map(() => -1);
    for (let round = 0; round < ends.length; round++)
      ends.forEach((a, i) => {
        ends.forEach((b, j) => {
          const step = a.stair === b.stair ? a.stair.length : a.floor === b.floor ? distance(j, tools.endCell(i)) : 1 / 0;
          if (i !== j && cost[i] + step < cost[j]) [cost[j], before[j]] = [cost[i] + step, i];
        });
      });
    let last = -1;
    let least = 1 / 0;
    ends.forEach((_, i) => {
      const total = cost[i] + gap(i, goal);
      if (total < least) [least, last] = [total, i];
    });
    if (last < 0) return null;
    const order = [];
    for (let i = last; i >= 0; i = before[i]) order.unshift(i);
    const way = [];
    const walk = (floor, a, b) => {
      const leg = corners(floor, a, b);
      leg && way.push(...leg);
      return !!leg;
    };
    for (let k = 0; k < order.length; k++) {
      const { stair: on, s, floor } = ends[order[k]];
      const back = k ? ends[order[k - 1]] : start;
      if (back.stair !== on) {
        if (!walk(floor, k ? tools.endCell(order[k - 1]) : start.cell, tools.endCell(order[k]))) return null;
        way.pop();
      }
      way.push(stop(on, s));
    }
    if (goal.stair) way.push(stop(goal.stair, goal.s));
    else {
      if (!walk(goal.floor, tools.endCell(last), goal.cell)) return null;
      if (tools.cellAt(to) === goal.cell) way.at(-1).set(to.x, floors.heightOf(goal.floor), to.z);
    }
    return way;
  }

  function rider(pos) {
    const line = new K();
    const off = new K();
    return {
      stair: null,
      s: 0,
      dir: 1,
      board(stair, s, dir) {
        this.stair = stair;
        this.s = s;
        this.dir = dir;
        off.subVectors(pos, stair.at(s, line));
      },
      leave() {
        this.stair = null;
      },
      get nearEnd() {
        return this.s < this.stair.length / 2 ? 0 : this.stair.length;
      },
      get yaw() {
        return this.stair.heading(this.s + this.dir * SPEC.ahead) + (this.dir < 0 ? Math.PI : 0);
      },
      move(target, step, dt) {
        const left = target - this.s;
        this.s += Math.sign(left) * Math.min(Math.abs(left), step);
        off.multiplyScalar(Math.exp(-SPEC.settle * dt));
        this.stair.at(this.s, line);
        pos.x = line.x + off.x;
        pos.z = line.z + off.z;
      },
    };
  }

  return { SPEC, create, route, rider };
})();
