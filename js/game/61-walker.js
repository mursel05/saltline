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
    stairs: { speed: 2.8, reached: 0.02, step: 0.6 },
  };

  function create(n, pos) {
    const body = pos.clone();
    const ride = SLFloors.rider(body);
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
      const { nav } = n.physics;
      if (ride.stair || nav.floor(body) !== nav.floor(target) || nav.stairAt(body).stair || nav.stairAt(target).stair) return false;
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
      stayOnStairs();
    }

    function stayOnStairs() {
      if (!way.length) return;
      const on = n.physics.nav.stairAt(body);
      if (on.stair && on.stair === way[0].stair) ride.stair || ride.board(on.stair, on.s, 1);
      else ride.leave();
    }

    function useStairs() {
      if (!way.length) return;
      const [stop, next] = way;
      if (ride.stair) {
        if (Math.abs(stop.s - ride.s) > SPEC.stairs.reached || !next) return;
        way.shift();
        if (next.stair !== ride.stair) ride.leave();
      } else if (stop.stair && next?.stair === stop.stair && flat(stop, body) < SPEC.corner) {
        way.shift();
        ride.board(stop.stair, stop.s, Math.sign(next.s - stop.s) || 1);
      }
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
      ride.leave();
      ride.leave();
    }

    function aim(target, dt) {
      follow();
      wait -= dt;
      if (aside > 0) (aside -= dt) <= 0 && plan(target);
      else if (goal !== target || (!way.length && wait <= 0)) plan(target);
      useStairs();
      if (ride.stair) {
        unreachable = !way.length || Math.abs(way[0].s - ride.s) < SPEC.stairs.reached;
        return unreachable ? null : way[0];
      }
      while (way.length > 1 && !way[0].stair && flat(way[0], body) < SPEC.corner) way.shift();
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
      settle(dt);
    }

    function climb(stop, speed, dt) {
      ride.dir = Math.sign(stop.s - ride.s) || ride.dir;
      ride.move(stop.s, Math.min(speed, SPEC.stairs.speed) * dt, dt);
      body.y = n.physics.groundHeight(body.x, body.z, body.y + SPEC.stairs.step);
      settle(dt);
    }

    function settle(dt) {
      pos.set(body.x, pos.y + (body.y - pos.y) * Math.min(1, dt * SPEC.settle), body.z);
    }

    function step(point, speed, dt) {
      if (ride.stair) return climb(point, speed, dt);
      const x = body.x;
      const z = body.z;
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
      if (ride.stair) return settle(dt);
      velocity.x = velocity.z = 0;
      slide(dt);
    }

    return {
      clear,
      aim,
      step,
      rest,
      yawTo: (point) => (ride.stair ? ride.yaw : Math.atan2(point.x - body.x, point.z - body.z)),
      get riding() {
        return !!ride.stair;
      },
      get steep() {
        return !!ride.stair && ride.stair.steep(ride.s);
      },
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
