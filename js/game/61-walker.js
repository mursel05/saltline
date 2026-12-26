const SLWalker = (() => {
  const SPEC = {
    radius: 0.3,
    height: 1.7,
    knee: 0.55,
    direct: 1.5,
    corner: 0.3,
    retry: 0.5,
    stuck: 1,
    slow: 0.3,
    aside: { reach: 1, seconds: 0.7 },
    freed: 1.2,
    gravity: 14,
    settle: 10,
  };

  function create(n, pos) {
    const body = pos.clone();
    const velocity = new n.THREE.Vector3();
    const from = pos.clone();
    const to = pos.clone();
    const stuckAt = pos.clone();
    let grounded = true;
    let goal = null;
    let way = [];
    let wait = 0;
    let still = 0;
    let attempts = 0;
    let aside = 0;
    let unreachable = false;
    let around = null;

    const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

    function clear(target) {
      if (flat(body, target) > SPEC.direct) return n.physics.nav.clearLine(body, target);
      from.set(body.x, body.y + SPEC.knee, body.z);
      to.set(target.x, target.y + SPEC.knee, target.z);
      return n.physics.lineOfSight(from, to);
    }

    function plan(target) {
      goal = target;
      still = aside = 0;
      wait = SPEC.retry;
      const direct = attempts === 0 && clear(target);
      around = direct ? null : around || body.clone();
      way = direct ? [target] : n.physics.nav.findPath(body, target) || [];
      unreachable = !way.length;
    }

    function finishWay() {
      if (way[0] === goal || flat(way[0], body) > SPEC.corner || flat(goal, body) < SPEC.corner) return;
      unreachable = !clear(goal);
      way = unreachable ? [] : [goal];
    }

    function follow() {
      if (pos.x === body.x && pos.z === body.z) return;
      body.set(pos.x, n.physics.groundHeight(pos.x, pos.z, pos.y + 1.2), pos.z);
      goal = null;
    }

    function aim(target, dt) {
      follow();
      wait -= dt;
      if (aside > 0) (aside -= dt) <= 0 && plan(target);
      else if (goal !== target || (!way.length && wait <= 0)) plan(target);
      while (way.length > 1 && flat(way[0], body) < SPEC.corner) way.shift();
      if (way.length === 1 && !aside) finishWay();
      return way[0] || null;
    }

    function dodge(point) {
      const length = flat(point, body) || 1;
      const side = (attempts % 4 ? 1 : -1) * SPEC.aside.reach;
      way = [body.clone()];
      way[0].x -= ((point.z - body.z) / length) * side;
      way[0].z += ((point.x - body.x) / length) * side;
      aside = SPEC.aside.seconds;
      still = 0;
    }

    function noteProgress(point, moved, wanted, dt) {
      if (attempts && flat(body, stuckAt) > SPEC.freed) attempts = 0;
      if (aside > 0) return;
      still = moved < wanted * SPEC.slow ? still + dt : 0;
      if (still < SPEC.stuck) return;
      attempts++;
      stuckAt.copy(body);
      attempts % 2 ? plan(goal) : dodge(point);
    }

    function slide(dt) {
      velocity.y = grounded ? 0 : velocity.y - SPEC.gravity * dt;
      grounded = n.physics.moveCapsule(body, velocity, dt, SPEC.radius, SPEC.height, grounded).onGround;
      pos.set(body.x, pos.y + (body.y - pos.y) * Math.min(1, dt * SPEC.settle), body.z);
    }

    function step(point, speed, dt) {
      const [x, z] = [body.x, body.z];
      const length = flat(point, body);
      const wanted = Math.min(length, speed * dt);
      const pace = length ? wanted / length / dt : 0;
      velocity.x = (point.x - x) * pace;
      velocity.z = (point.z - z) * pace;
      slide(dt);
      noteProgress(point, Math.hypot(body.x - x, body.z - z), wanted, dt);
    }

    function rest(dt) {
      follow();
      velocity.x = velocity.z = 0;
      slide(dt);
    }

    return {
      clear,
      aim,
      step,
      rest,
      get start() {
        return around || body;
      },
      get lost() {
        return unreachable || attempts > 1;
      },
    };
  }

  return { SPEC, create };
})();
