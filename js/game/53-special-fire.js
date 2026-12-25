const SLSpecialFire = (() => {
  const fires = new Map();
  const each = (hook, arg) => fires.forEach((f) => f[hook] && f[hook](arg));
  return {
    register: (name, handlers) => fires.set(name, handlers),
    fire: (name, shot) => fires.get(name).fire(shot),
    update: (dt) => each("update", dt),
    clear: () => each("clear"),
  };
})();
