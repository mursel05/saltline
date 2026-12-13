const SLInstall = (() => {
  let offer = null;
  let installed = false;
  let help = null;

  const touch = () => (navigator.maxTouchPoints || 0) > 0 && matchMedia("(pointer: coarse)").matches;
  const standalone = () =>
    navigator.standalone === true || ["fullscreen", "standalone", "minimal-ui"].some((m) => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement);
  const hosted = () => location.protocol === "https:" && !!document.querySelector('link[rel="manifest"]');
  const available = () => !installed && !standalone() && (!!offer || (hosted() && touch()));
  const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function paint() {
    for (const el of document.querySelectorAll("[data-install]")) el.hidden = !available();
  }

  function steps() {
    return isApple()
      ? "In Safari, tap Share, then Add to Home Screen."
      : "Open your browser's menu (⋮ or ≡), then tap Install app or Add to Home screen.";
  }

  function showHelp() {
    if (!help) {
      help = document.createElement("div");
      help.className = "sl-install";
      help.setAttribute("role", "dialog");
      help.setAttribute("aria-label", "Install Saltline");
      help.innerHTML = '<div><b>Install Saltline</b><p></p><button type="button" class="btn small">Got it</button></div>';
      help.addEventListener("click", (e) => (e.target === help || e.target.closest("button")) && (help.hidden = true));
      (document.getElementById("ui") || document.body).appendChild(help);
    }
    help.querySelector("p").textContent = steps();
    help.hidden = false;
    help.querySelector("button").focus({ preventScroll: true });
  }

  async function install() {
    if (!offer) return showHelp();
    const current = offer;
    offer = null;
    try {
      await current.prompt();
      const choice = await current.userChoice;
      installed = !!choice && choice.outcome === "accepted";
    } catch {
      showHelp();
    }
    paint();
  }

  function mount() {
    const home = document.querySelector(".sl-home-actions");
    if (home && !home.querySelector("[data-install]")) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn sl-install-btn";
      b.dataset.act = "install";
      b.dataset.install = "";
      b.textContent = "Install app";
      home.appendChild(b);
    }
    const fs = document.querySelector('[data-row="fs"]');
    if (fs && !document.querySelector('[data-row="install"]')) {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.row = "install";
      row.dataset.install = "";
      row.innerHTML = '<label id="l-install">Install on this device</label><button type="button" class="btn small" data-act="install" aria-labelledby="l-install">Install app</button>';
      fs.before(row);
    }
    paint();
  }

  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    paint();
  });
  addEventListener("appinstalled", () => {
    installed = true;
    offer = null;
    paint();
  });
  document.addEventListener("fullscreenchange", paint);
  document.addEventListener("click", (e) => e.target.closest && e.target.closest('[data-act="install"]') && install());

  return { mount, available };
})();
