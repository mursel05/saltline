const SLUpgrades = (() => {
  const LIST = [
    { id: "armor", name: "Plate carrier", costs: [2, 3, 4], step: 15, text: (l) => `+${15 * l} max health` },
    { id: "hands", name: "Quick hands", costs: [2, 3], step: 0.25, text: (l) => `${25 * l}% faster cutting, freeing, planting and defusing` },
    { id: "mags", name: "Extended magazines", costs: [2, 4], step: 0.2, text: (l) => `+${20 * l}% rounds in every magazine` },
    { id: "pouch", name: "Grenade pouch", costs: [3, 3], step: 1, text: (l) => (l > 1 ? "+1 frag and +1 smoke grenade" : "+1 frag grenade") },
  ];
  const BASE_HEALTH = 100;
  const byId = Object.fromEntries(LIST.map((u) => [u.id, u]));

  const owned = () => SLCampaign.state.upgrades;
  const level = (id) => Math.max(0, Math.min(byId[id].costs.length, Math.floor(owned()[id]) || 0));
  const spent = () => LIST.reduce((sum, u) => sum + u.costs.slice(0, level(u.id)).reduce((a, b) => a + b, 0), 0);
  const free = () => SLCampaign.starTotal() - spent();
  const nextCost = (id) => byId[id].costs[level(id)] ?? null;
  const canBuy = (id) => nextCost(id) !== null && nextCost(id) <= free();

  function buy(id) {
    if (!byId[id] || !canBuy(id)) return !1;
    SLCampaign.remember("upgrades", { ...owned(), [id]: level(id) + 1 });
    return !0;
  }

  function refund() {
    SLCampaign.remember("upgrades", {});
  }

  function applyTo(player) {
    player.maxHealth = BASE_HEALTH + byId.armor.step * level("armor");
  }

  const handSpeed = () => 1 + byId.hands.step * level("hands");
  const magSize = (size) => Math.round(size * (1 + byId.mags.step * level("mags")));
  const grenades = (kind) => (level("pouch") > (kind === "frag" ? 0 : 1) ? 1 : 0);

  return { LIST, level, spent, free, nextCost, canBuy, buy, refund, applyTo, handSpeed, magSize, grenades };
})();
