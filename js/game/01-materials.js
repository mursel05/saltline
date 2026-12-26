function d_(n, e = 4) {
  let t = new Map(),
    i = [],
    s = 0;
  function o(m, x = {}) {
    let v = new Rs(m);
    ((v.colorSpace = In),
      (v.anisotropy = e),
      (v.generateMipmaps = !0),
      (v.minFilter = yn),
      (s += m.width * m.height * 4 * 1.34));
    let y = new L0({
      map: v,
      transparent: !0,
      depthWrite: !1,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      roughness: x.rough !== void 0 ? x.rough : 0.7,
      metalness: x.metal || 0,
      opacity: x.opacity !== void 0 ? x.opacity : 1,
    });
    return ((y.name = "decal"), x.doubleSide && (y.side = ln), { material: y, aspect: m.width / m.height, texture: v });
  }
  function r(m, x, v, y, b = {}) {
    let g = av(x, v),
      E = g.getContext("2d"),
      M = () => {
        (E.setTransform(1, 0, 0, 1, 0, 0),
          E.clearRect(0, 0, x, v),
          (E.globalAlpha = 1),
          (E.globalCompositeOperation = "source-over"),
          b.bleed && ((E.fillStyle = un(b.bleed, 0.012)), E.fillRect(0, 0, x, v)),
          y(E, x, v, rk(ak(m) + 17)));
      };
    M();
    let _ = o(g, b);
    return (
      b.text &&
        i.push(() => {
          (M(), (_.texture.needsUpdate = !0));
        }),
      _
    );
  }
  function a(m, x, v, y) {
    ((m.lineJoin = "round"),
      m.beginPath(),
      m.moveTo(x / 2, v * 0.12),
      m.lineTo(x * 0.9, v * 0.84),
      m.lineTo(x * 0.1, v * 0.84),
      m.closePath(),
      (m.lineWidth = x * 0.11),
      (m.strokeStyle = un(i0.black)),
      m.stroke(),
      (m.fillStyle = y),
      m.fill(),
      (m.lineWidth = x * 0.035),
      (m.strokeStyle = un(i0.black)),
      m.stroke());
  }
  function l(m, x, v, y, b, g, E, M) {
    m.fillStyle = m.strokeStyle = un(y);
    let _ = v;
    (m.save(),
      m.translate(_ * 0.5, _ * 0.5),
      b(m, _ * 0.38, un(M || y)),
      m.restore(),
      zl(m, g, _ * 1, v * 0.6, v * 0.42, un(y), { weight: 900, bridges: !1, maxW: x - _ * 1.05, spacing: v * 0.012 }),
      (m.fillStyle = un(M || y)),
      m.fillRect(_ * 1, v * 0.67, x - _ * 1.12, v * 0.022),
      zl(m, E, _ * 1, v * 0.84, v * 0.115, un(y), {
        font: "sans",
        weight: 600,
        spacing: v * 0.035,
        maxW: x - _ * 1.1,
      }));
  }
  let c = {
      hazard_flammable: () =>
        r(
          "hazard_flammable",
          256,
          256,
          (m, x, v, y) => {
            (m.save(),
              m.translate(x / 2, v / 2),
              m.rotate(Math.PI / 4),
              (m.fillStyle = un(i0.red)),
              m.fillRect(-86, -86, 172, 172),
              (m.strokeStyle = un(i0.white)),
              (m.lineWidth = 5),
              m.strokeRect(-76, -76, 152, 152),
              m.restore(),
              m.save(),
              m.translate(x / 2, v / 2 - 8),
              (m.fillStyle = un(i0.white)),
              m.beginPath(),
              m.moveTo(2, -64),
              m.bezierCurveTo(34, -28, 40, 6, 24, 28),
              m.bezierCurveTo(12, 44, -12, 44, -24, 28),
              m.bezierCurveTo(-40, 6, -20, -12, -15, -34),
              m.bezierCurveTo(-6, -28, 0, -44, 2, -64),
              m.fill(),
              (m.fillStyle = un(i0.red)),
              m.beginPath(),
              m.moveTo(1, -10),
              m.bezierCurveTo(15, 6, 15, 24, 0, 31),
              m.bezierCurveTo(-15, 24, -13, 8, 1, -10),
              m.fill(),
              (m.fillStyle = un(i0.white)),
              m.fillRect(-34, 50, 68, 6),
              m.restore(),
              zl(m, "3", x / 2, v * 0.9, 34, un(i0.white), { align: "center", weight: 900, bridges: !1 }),
              lo(m, x, v, 0.3, y));
          },
          { bleed: i0.red, text: !0 },
        ),
      hazard_voltage: () =>
        r(
          "hazard_voltage",
          256,
          256,
          (m, x, v, y) => {
            (a(m, x, v, un(i0.yellow)),
              (m.fillStyle = un(i0.black)),
              m.save(),
              m.translate(x / 2, v * 0.56),
              m.beginPath(),
              [
                [12, -58],
                [-24, 4],
                [-3, 4],
                [-16, 50],
                [26, -14],
                [5, -14],
                [22, -58],
              ].forEach((b, g) => (g ? m.lineTo(b[0], b[1]) : m.moveTo(b[0], b[1]))),
              m.closePath(),
              m.fill(),
              m.restore(),
              lo(m, x, v, 0.3, y));
          },
          { bleed: i0.yellow },
        ),
      hazard_general: () =>
        r(
          "hazard_general",
          256,
          256,
          (m, x, v, y) => {
            (a(m, x, v, un(i0.yellow)),
              (m.fillStyle = un(i0.black)),
              m.beginPath(),
              m.moveTo(x / 2 - 13, v * 0.34),
              m.lineTo(x / 2 + 13, v * 0.34),
              m.lineTo(x / 2 + 7, v * 0.62),
              m.lineTo(x / 2 - 7, v * 0.62),
              m.closePath(),
              m.fill(),
              m.beginPath(),
              m.arc(x / 2, v * 0.715, 11, 0, 7),
              m.fill(),
              lo(m, x, v, 0.3, y));
          },
          { bleed: i0.yellow },
        ),
      arrow: () =>
        r(
          "arrow",
          384,
          192,
          (m, x, v, y) => {
            ((m.fillStyle = un(i0.white)),
              m.beginPath(),
              [
                [20, 68],
                [226, 68],
                [226, 22],
                [364, 96],
                [226, 170],
                [226, 124],
                [20, 124],
              ].forEach((b, g) => (g ? m.lineTo(b[0], b[1]) : m.moveTo(b[0], b[1]))),
              m.closePath(),
              m.fill(),
              (m.globalCompositeOperation = "destination-out"),
              m.fillRect(118, 0, 9, v),
              m.fillRect(232, 0, 7, v),
              (m.globalCompositeOperation = "source-over"),
              lo(m, x, v, 0.5, y));
          },
          { bleed: i0.white },
        ),
      no_entry: () =>
        r(
          "no_entry",
          256,
          256,
          (m, x, v, y) => {
            ((m.fillStyle = un(i0.white)),
              m.beginPath(),
              m.arc(128, 128, 112, 0, 7),
              m.fill(),
              (m.fillStyle = un(i0.red)),
              m.beginPath(),
              m.arc(128, 128, 102, 0, 7),
              m.fill(),
              (m.fillStyle = un(i0.white)),
              m.fillRect(52, 106, 152, 44),
              lo(m, x, v, 0.3, y));
          },
          { bleed: i0.red },
        ),
      logo_a: () =>
        r(
          "logo_a",
          640,
          192,
          (m, x, v, y) => {
            (l(
              m,
              x,
              v,
              i0.white,
              (b, g, E) => {
                ((b.lineWidth = g * 0.13),
                  b.beginPath(),
                  b.arc(0, 0, g * 0.92, 0.25 * Math.PI, 1.75 * Math.PI),
                  b.stroke(),
                  b.beginPath(),
                  b.moveTo(0, -g * 1.08),
                  b.lineTo(g * 0.26, 0),
                  b.lineTo(0, g * 0.62),
                  b.lineTo(-g * 0.26, 0),
                  b.closePath(),
                  b.fill(),
                  b.beginPath(),
                  b.moveTo(g * 0.5, 0),
                  b.lineTo(g * 1.12, -g * 0.1),
                  b.lineTo(g * 1.12, g * 0.1),
                  b.closePath(),
                  b.fill());
              },
              "NORDKAP LINE",
              "ARCTIC  \xB7  ATLANTIC  \xB7  FEEDER",
            ),
              lo(m, x, v, 0.35, y));
          },
          { bleed: i0.white, text: !0 },
        ),
      logo_b: () =>
        r(
          "logo_b",
          640,
          192,
          (m, x, v, y) => {
            (l(
              m,
              x,
              v,
              i0.white,
              (b, g, E) => {
                b.fillStyle = E;
                for (let M = 0; M < 2; M++) {
                  let _ = -g * 0.35 + M * g * 0.55,
                    T = g * (0.3 - M * 0.06);
                  (b.beginPath(),
                    b.moveTo(-g * 1.05, _ - g * 0.25),
                    b.quadraticCurveTo(-g * 0.3, _ - g * 0.2, 0, _ + g * 0.35),
                    b.quadraticCurveTo(g * 0.3, _ - g * 0.2, g * 1.05, _ - g * 0.25),
                    b.quadraticCurveTo(g * 0.35, _ + T * 0.2, 0, _ + g * 0.35 + T),
                    b.quadraticCurveTo(-g * 0.35, _ + T * 0.2, -g * 1.05, _ - g * 0.25),
                    b.fill());
                }
              },
              "TERN OCEANIC",
              "CONTAINER SERVICES",
              i0.orange,
            ),
              lo(m, x, v, 0.35, y));
          },
          { bleed: i0.white, text: !0 },
        ),
      logo_c: () =>
        r(
          "logo_c",
          640,
          192,
          (m, x, v, y) => {
            (l(
              m,
              x,
              v,
              i0.navy,
              (b, g, E) => {
                (b.beginPath(),
                  b.arc(0, g * 0.25, g * 0.55, Math.PI, 0),
                  b.closePath(),
                  b.fill(),
                  (b.lineWidth = g * 0.1),
                  (b.lineCap = "butt"));
                for (let M = 0; M < 7; M++) {
                  let _ = Math.PI + ((M + 0.5) / 7) * Math.PI;
                  (b.beginPath(),
                    b.moveTo(Math.cos(_) * g * 0.7, g * 0.25 + Math.sin(_) * g * 0.7),
                    b.lineTo(Math.cos(_) * g * 1.05, g * 0.25 + Math.sin(_) * g * 1.05),
                    b.stroke());
                }
                (b.fillRect(-g * 1.05, g * 0.42, g * 2.1, g * 0.13), b.fillRect(-g * 0.8, g * 0.68, g * 1.6, g * 0.1));
              },
              "AUREL PACIFIC",
              "DEEP SEA  \xB7  REEFER  \xB7  BULK",
            ),
              lo(m, x, v, 0.35, y));
          },
          { bleed: i0.navy, text: !0 },
        ),
      logo_d: () =>
        r(
          "logo_d",
          640,
          192,
          (m, x, v, y) => {
            (l(
              m,
              x,
              v,
              i0.white,
              (b, g, E) => {
                (b.fillRect(-g, -g, g * 0.5, g * 2),
                  b.fillRect(g * 0.5, -g, g * 0.5, g * 2),
                  b.fillRect(-g, -g * 0.2, g * 2, g * 0.4),
                  (b.fillStyle = E),
                  b.fillRect(-g * 0.32, -g, g * 0.64, g * 0.5),
                  b.fillRect(-g * 0.32, g * 0.5, g * 0.64, g * 0.5));
              },
              "HOLMGARD",
              "INTERMODAL  FREIGHT",
              i0.yellow,
            ),
              lo(m, x, v, 0.35, y));
          },
          { bleed: i0.white, text: !0 },
        ),
      berth4: () =>
        r(
          "berth4",
          640,
          224,
          (m, x, v, y) => {
            ((m.strokeStyle = un(i0.yellow)),
              (m.lineWidth = 12),
              m.strokeRect(14, 14, x - 28, v - 28),
              (m.globalCompositeOperation = "destination-out"));
            for (let b of [x * 0.25, x * 0.75]) m.fillRect(b - 6, 0, 12, v);
            ((m.globalCompositeOperation = "source-over"),
              zl(m, "BERTH 4", x / 2, v * 0.76, v * 0.66, un(i0.yellow), {
                align: "center",
                weight: 900,
                maxW: x - 80,
              }),
              lo(m, x, v, 0.55, y));
          },
          { bleed: i0.yellow, text: !0 },
        ),
      caution_stripes: () =>
        r(
          "caution_stripes",
          512,
          128,
          (m, x, v, y) => {
            ((m.fillStyle = un(i0.black)),
              m.fillRect(0, 8, x, v - 16),
              m.save(),
              m.beginPath(),
              m.rect(0, 8, x, v - 16),
              m.clip(),
              (m.fillStyle = un(i0.yellow)));
            for (let b = -v; b < x + v; b += 64)
              (m.beginPath(),
                m.moveTo(b, v),
                m.lineTo(b + 32, v),
                m.lineTo(b + 32 + v, 0),
                m.lineTo(b + v, 0),
                m.closePath(),
                m.fill());
            (m.restore(), lo(m, x, v, 0.5, y));
          },
          { bleed: i0.black },
        ),
      grime_streak: () =>
        r(
          "grime_streak",
          128,
          256,
          (m, x, v, y) => {
            for (let b = 0; b < 46; b++) {
              let g = x * (0.12 + 0.76 * (y() * 0.5 + y() * 0.5)),
                E = v * (0.25 + y() * 0.7),
                M = 1.5 + y() * y() * 12,
                _ = 0.05 + y() * 0.16,
                T = m.createLinearGradient(0, 0, 0, E);
              (T.addColorStop(0, `rgba(26,23,19,${_})`),
                T.addColorStop(0.15, `rgba(26,23,19,${_ * 1.3})`),
                T.addColorStop(1, "rgba(26,23,19,0)"),
                (m.fillStyle = T),
                m.fillRect(g - M / 2 + (y() - 0.5) * 2, 0, M, E));
            }
          },
          { rough: 0.85, bleed: [26, 23, 19] },
        ),
      rust_run: () =>
        r(
          "rust_run",
          128,
          256,
          (m, x, v, y) => {
            for (let b = 0; b < 40; b++) {
              let g = x * (0.2 + 0.6 * (y() * 0.5 + y() * 0.5)),
                E = v * (0.2 + y() * 0.75),
                M = 1.2 + y() * y() * 9,
                _ = 0.08 + y() * 0.22,
                T = y() < 0.5 ? "118,52,18" : "150,78,26",
                w = m.createLinearGradient(0, 8, 0, E);
              (w.addColorStop(0, `rgba(${T},${_ * 1.4})`),
                w.addColorStop(0.3, `rgba(${T},${_})`),
                w.addColorStop(1, `rgba(${T},0)`),
                (m.fillStyle = w),
                m.fillRect(g - M / 2, 8, M, E));
            }
            for (let b = 0; b < 9; b++)
              ((m.fillStyle = `rgba(${y() < 0.5 ? "70,30,14" : "104,44,16"},${0.5 + y() * 0.4})`),
                Da(m, x * (0.3 + y() * 0.4), 6 + y() * 12, 3 + y() * 8, y, 0.5, 7),
                m.fill());
          },
          { rough: 0.9, bleed: [118, 52, 18] },
        ),
      oil_stain: () =>
        r(
          "oil_stain",
          256,
          256,
          (m, x, v, y) => {
            for (let b = 0; b < 26; b++) {
              let g = y() * 7,
                E = Math.pow(y(), 1.5) * x * 0.26,
                M = x / 2 + Math.cos(g) * E,
                _ = v / 2 + Math.sin(g) * E * 0.8,
                T = x * (0.06 + y() * 0.16),
                w = m.createRadialGradient(M, _, T * 0.2, M, _, T);
              (w.addColorStop(0, `rgba(10,10,11,${0.35 + y() * 0.3})`),
                w.addColorStop(0.75, "rgba(12,11,10,0.22)"),
                w.addColorStop(1, "rgba(12,11,10,0)"),
                (m.fillStyle = w),
                m.fillRect(M - T, _ - T, T * 2, T * 2));
            }
            for (let b = 0; b < 30; b++) {
              m.fillStyle = `rgba(10,10,11,${0.3 + y() * 0.4})`;
              let g = y() * 7,
                E = x * (0.25 + y() * 0.2);
              (m.beginPath(), m.arc(x / 2 + Math.cos(g) * E, v / 2 + Math.sin(g) * E, 1 + y() * 4, 0, 7), m.fill());
            }
          },
          { rough: 0.12, bleed: [10, 10, 11] },
        ),
      leak_stain: () =>
        r(
          "leak_stain",
          192,
          256,
          (m, x, v, y) => {
            for (let b = 0; b < 18; b++) {
              let g = x * (0.3 + y() * 0.4),
                E = v * (0.12 + y() * 0.2),
                M = x * (0.1 + y() * 0.2),
                _ = m.createRadialGradient(g, E, M * 0.5, g, E, M);
              (_.addColorStop(0, "rgba(150,146,130,0.0)"),
                _.addColorStop(0.8, `rgba(168,162,140,${0.18 + y() * 0.2})`),
                _.addColorStop(1, "rgba(168,162,140,0)"),
                (m.fillStyle = _),
                m.fillRect(g - M, E - M, M * 2, M * 2));
            }
            for (let b = 0; b < 22; b++) {
              let g = x * (0.25 + 0.5 * y()),
                E = v * (0.3 + y() * 0.6),
                M = 2 + y() * 9,
                _ = 0.08 + y() * 0.16,
                T = y() < 0.6 ? "160,154,132" : "60,66,52",
                w = m.createLinearGradient(0, v * 0.2, 0, v * 0.2 + E);
              (w.addColorStop(0, `rgba(${T},${_})`),
                w.addColorStop(1, `rgba(${T},0)`),
                (m.fillStyle = w),
                m.fillRect(g, v * 0.2, M, E));
            }
          },
          { rough: 0.8, bleed: [160, 154, 132] },
        ),
      bullet_metal: () =>
        r(
          "bullet_metal",
          128,
          128,
          (m, x, v, y) => {
            ((m.fillStyle = "rgba(96,52,40,0.9)"),
              Da(m, 64, 64, 30, y, 0.4, 11),
              m.fill(),
              (m.fillStyle = "rgba(150,152,156,0.95)"),
              Da(m, 64, 64, 22, y, 0.3, 12),
              m.fill(),
              (m.strokeStyle = "rgba(205,207,210,0.9)"),
              (m.lineWidth = 1));
            for (let g = 0; g < 14; g++) {
              let E = y() * 7;
              (m.beginPath(),
                m.moveTo(64 + Math.cos(E) * 9, 64 + Math.sin(E) * 9),
                m.lineTo(64 + Math.cos(E) * (16 + y() * 10), 64 + Math.sin(E) * (16 + y() * 10)),
                m.stroke());
            }
            let b = m.createRadialGradient(64, 64, 2, 64, 64, 12);
            (b.addColorStop(0, "rgba(4,4,5,1)"),
              b.addColorStop(0.75, "rgba(10,10,12,1)"),
              b.addColorStop(1, "rgba(70,72,76,0.9)"),
              (m.fillStyle = b),
              Da(m, 64, 64, 12, y, 0.15, 12),
              m.fill(),
              (m.strokeStyle = "rgba(230,232,235,0.85)"),
              (m.lineWidth = 1.5),
              m.beginPath(),
              m.arc(64, 64, 12.5, 3.6, 5.6),
              m.stroke());
          },
          { rough: 0.4, metal: 0.8, bleed: [96, 52, 40] },
        ),
      bullet_concrete: () =>
        r(
          "bullet_concrete",
          128,
          128,
          (m, x, v, y) => {
            let b = m.createRadialGradient(64, 64, 20, 64, 64, 60);
            (b.addColorStop(0, "rgba(176,172,162,0.5)"),
              b.addColorStop(1, "rgba(176,172,162,0)"),
              (m.fillStyle = b),
              m.fillRect(0, 0, x, v),
              (m.fillStyle = "rgba(168,164,154,0.95)"),
              Da(m, 64, 64, 32, y, 0.35, 13),
              m.fill(),
              (m.fillStyle = "rgba(120,116,108,0.95)"),
              Da(m, 65, 66, 20, y, 0.35, 11),
              m.fill(),
              (m.strokeStyle = "rgba(40,38,36,0.8)"),
              (m.lineWidth = 1));
            for (let E = 0; E < 6; E++) {
              let M = y() * 7,
                _ = 64 + Math.cos(M) * 14,
                T = 64 + Math.sin(M) * 14;
              (m.beginPath(), m.moveTo(_, T));
              for (let w = 0; w < 5; w++)
                ((M += (y() - 0.5) * 0.9), (_ += Math.cos(M) * 8), (T += Math.sin(M) * 8), m.lineTo(_, T));
              m.stroke();
            }
            let g = m.createRadialGradient(64, 64, 1, 64, 64, 11);
            (g.addColorStop(0, "rgba(18,17,16,1)"),
              g.addColorStop(1, "rgba(60,58,54,0.95)"),
              (m.fillStyle = g),
              Da(m, 64, 64, 10, y, 0.3, 9),
              m.fill());
            for (let E = 0; E < 40; E++) {
              m.fillStyle = `rgba(${y() < 0.5 ? "90,86,80" : "190,186,176"},0.8)`;
              let M = y() * 7,
                _ = 10 + y() * 24;
              m.fillRect(64 + Math.cos(M) * _, 64 + Math.sin(M) * _, 1 + y() * 2, 1 + y() * 2);
            }
          },
          { rough: 0.95, bleed: [168, 164, 154] },
        ),
      scorch: () =>
        r(
          "scorch",
          256,
          256,
          (m, x, v, y) => {
            for (let b = 0; b < 40; b++) {
              let g = y() * 7,
                E = Math.pow(y(), 1.2) * x * 0.3,
                M = x / 2 + Math.cos(g) * E,
                _ = v / 2 + Math.sin(g) * E,
                T = x * (0.07 + y() * 0.15) * (1.2 - E / (x * 0.4)),
                w = m.createRadialGradient(M, _, 0, M, _, Math.max(4, T));
              (w.addColorStop(0, `rgba(8,7,6,${0.3 + y() * 0.3})`),
                w.addColorStop(1, "rgba(8,7,6,0)"),
                (m.fillStyle = w),
                m.fillRect(0, 0, x, v));
            }
            m.strokeStyle = "rgba(8,7,6,0.25)";
            for (let b = 0; b < 50; b++) {
              let g = y() * 7,
                E = x * 0.1,
                M = x * (0.25 + y() * 0.22);
              ((m.lineWidth = 1 + y() * 3),
                m.beginPath(),
                m.moveTo(x / 2 + Math.cos(g) * E, v / 2 + Math.sin(g) * E),
                m.lineTo(x / 2 + Math.cos(g) * M, v / 2 + Math.sin(g) * M),
                m.stroke());
            }
          },
          { rough: 0.95, bleed: [8, 7, 6] },
        ),
      crack: () =>
        r(
          "crack",
          256,
          256,
          (m, x, v, y) => {
            ((m.lineCap = "round"), (m.lineJoin = "round"));
            let b = (g, E, M, _, T, w) => {
              ((m.strokeStyle = `rgba(20,19,18,${0.6 + 0.35 * Math.min(1, T / 2.5)})`),
                (m.lineWidth = T),
                m.beginPath(),
                m.moveTo(g, E));
              let S = Math.floor(_ / 9);
              for (let R = 0; R < S; R++)
                ((M += (y() - 0.5) * 0.8),
                  (g += Math.cos(M) * 9),
                  (E += Math.sin(M) * 9),
                  m.lineTo(g, E),
                  w > 0 &&
                    y() < 0.22 &&
                    (m.stroke(),
                    b(g, E, M + (y() < 0.5 ? 1 : -1) * (0.5 + y() * 0.7), _ * (0.3 + y() * 0.3), T * 0.6, w - 1),
                    (m.strokeStyle = `rgba(20,19,18,${0.6 + 0.35 * Math.min(1, T / 2.5)})`),
                    (m.lineWidth = T),
                    m.beginPath(),
                    m.moveTo(g, E)));
              m.stroke();
            };
            (b(x * 0.5, v * 0.5, y() * 7, x * 0.42, 2.6, 3),
              b(x * 0.5, v * 0.5, y() * 7 + 2, x * 0.4, 2.2, 3),
              b(x * 0.5, v * 0.5, y() * 7 + 4, x * 0.36, 1.8, 2));
          },
          { rough: 0.95, bleed: [20, 19, 18] },
        ),
      graffiti_tag: () =>
        r(
          "graffiti_tag",
          384,
          256,
          (m, x, v, y) => {
            ((m.lineCap = "round"), (m.lineJoin = "round"));
            let b = (M, _, T) => {
                ((m.strokeStyle = T), (m.lineWidth = _), m.beginPath(), m.moveTo(M[0][0], M[0][1]));
                for (let w = 1; w < M.length - 1; w += 2)
                  m.quadraticCurveTo(M[w][0], M[w][1], M[w + 1][0], M[w + 1][1]);
                m.stroke();
              },
              g = "rgba(206,214,208,0.92)",
              E = [
                [
                  [40, 60],
                  [36, 130],
                  [48, 200],
                  [70, 150],
                  [44, 128],
                  [80, 110],
                  [104, 70],
                ],
                [
                  [104, 70],
                  [76, 140],
                  [108, 190],
                  [150, 200],
                  [150, 110],
                  [140, 60],
                  [112, 84],
                ],
                [
                  [168, 196],
                  [172, 120],
                  [186, 62],
                  [200, 110],
                  [226, 92],
                  [214, 150],
                  [236, 196],
                ],
                [
                  [250, 76],
                  [300, 60],
                  [318, 66],
                  [282, 110],
                  [262, 178],
                  [300, 200],
                  [334, 176],
                ],
              ];
            for (let M of E) (b(M, 12, "rgba(206,214,208,0.25)"), b(M, 7, g));
            (b(
              [
                [30, 222],
                [180, 236],
                [352, 206],
              ],
              5,
              g,
            ),
              b(
                [
                  [330, 40],
                  [344, 30],
                  [356, 44],
                ],
                5,
                g,
              ));
            for (let M = 0; M < 7; M++) {
              let _ = 50 + y() * 290,
                T = 150 + y() * 50,
                w = 12 + y() * 46,
                S = m.createLinearGradient(0, T, 0, T + w);
              (S.addColorStop(0, g),
                S.addColorStop(1, "rgba(206,214,208,0)"),
                (m.fillStyle = S),
                m.fillRect(_, T, 2 + y() * 2, w));
            }
            for (let M = 0; M < 260; M++)
              ((m.fillStyle = `rgba(206,214,208,${y() * 0.5})`), m.fillRect(30 + y() * 330, 40 + y() * 190, 1.2, 1.2));
            lo(m, x, v, 0.25, y);
          },
          { rough: 0.6, bleed: [206, 214, 208] },
        ),
      csc_plate: () =>
        r(
          "csc_plate",
          288,
          200,
          (m, x, v, y) => {
            let b = m.createLinearGradient(0, 0, x, v);
            (b.addColorStop(0, "rgb(150,152,150)"),
              b.addColorStop(0.5, "rgb(176,178,176)"),
              b.addColorStop(1, "rgb(138,140,138)"),
              (m.fillStyle = b),
              m.beginPath(),
              m.roundRect ? m.roundRect(3, 3, x - 6, v - 6, 8) : m.rect(3, 3, x - 6, v - 6),
              m.fill(),
              (m.strokeStyle = "rgba(40,42,44,0.8)"),
              (m.lineWidth = 2),
              m.strokeRect(11, 11, x - 22, v - 22));
            for (let [M, _] of [
              [20, 20],
              [x - 20, 20],
              [20, v - 20],
              [x - 20, v - 20],
            ])
              ((m.fillStyle = "rgb(96,98,98)"),
                m.beginPath(),
                m.arc(M, _, 5, 0, 7),
                m.fill(),
                (m.fillStyle = "rgba(230,232,232,0.7)"),
                m.beginPath(),
                m.arc(M - 1.2, _ - 1.2, 2, 0, 7),
                m.fill());
            let g = "rgba(28,30,32,0.92)";
            (zl(m, "SAFETY APPROVAL PLATE", x / 2, 46, 19, g, {
              font: "sans",
              weight: 600,
              align: "center",
              spacing: 1.5,
              maxW: x - 60,
            }),
              [
                "APPROVAL REF   SL/PA-4207/19",
                "DATE MANUFACTURED   03/2019",
                "IDENT NO   SLTU 402719 6",
                "MAX GROSS   30 480 KG",
                "STACKING LOAD   192 000 KG",
                "RACKING TEST   150 KN",
                "NEXT EXAM   09/2027",
              ].forEach((M, _) => {
                (zl(m, M, 30, 70 + _ * 16.5, 11, g, { font: "mono", weight: 500, spacing: 0, maxW: x - 60 }),
                  (m.fillStyle = "rgba(28,30,32,0.35)"),
                  m.fillRect(30, 73 + _ * 16.5, x - 60, 1));
              }),
              (m.fillStyle = "rgba(60,40,24,0.25)"));
            for (let M = 0; M < 30; M++) (Da(m, y() * x, y() * v, 2 + y() * 9, y, 0.5, 7), m.fill());
          },
          { rough: 0.45, metal: 0.75, text: !0 },
        ),
      numbers_0_9: () =>
        r(
          "numbers_0_9",
          640,
          128,
          (m, x, v, y) => {
            for (let b = 0; b < 10; b++)
              zl(m, String(b), b * 64 + 32, v * 0.86, v * 0.92, un(i0.white), {
                align: "center",
                weight: 900,
                maxW: 54,
              });
            lo(m, x, v, 0.3, y);
          },
          { bleed: i0.white, text: !0 },
        ),
    },
    u = Object.keys(c),
    f = new Set();
  function h(m) {
    let x = t.get("d:" + m);
    if (x) return x;
    let v = c[m];
    if (!v) (f.has(m) || (f.add(m), console.warn(`[mats] unknown decal "${m}"`)), (x = h("grime_streak")));
    else {
      let y = v();
      ((x = { material: y.material, aspect: y.aspect }), (x.material.name = "decal_" + m));
    }
    return (t.set("d:" + m, x), x);
  }
  function p(m) {
    let x = "n:" + m,
      v = t.get(x);
    if (v) return v;
    let y = h("numbers_0_9").material,
      b = y.map.clone();
    (b.repeat.set(0.1, 1), b.offset.set((Math.abs(m | 0) % 10) / 10, 0), (b.needsUpdate = !0));
    let g = y.clone();
    return (
      (g.map = b),
      i.push(() => {
        b.needsUpdate = !0;
      }),
      (v = { material: g, aspect: 0.5 }),
      t.set(x, v),
      v
    );
  }
  function d(m, x = {}) {
    m = String(m === void 0 ? "" : m).toUpperCase() || " ";
    let v = i0[x.color] ? x.color : "white",
      y = x.font === "sans" ? "sans" : "stencil",
      b = x.distress !== void 0 ? +x.distress : 0.35,
      g = `l:${m}|${v}|${y}|${b}`,
      E = t.get(g);
    if (E) return E;
    let M = 128,
      _ = 100,
      T = av(4, 4).getContext("2d"),
      w = y === "sans" ? f_ : u_,
      S = y === "sans" ? 600 : 700,
      R = _ * 0.06,
      z = h_(T, m, _, w, S, R),
      I = Math.min(1, 2e3 / (z + 32)),
      L = Math.max(48, Math.ceil((z + 32) * I)),
      U = Math.ceil(M * I),
      k = r(
        g,
        L,
        U,
        (C, A, F, H) => {
          (C.save(),
            C.scale(I, I),
            zl(C, m, 16, M * 0.84, _, un(i0[v]), { font: y, weight: S, spacing: R, fitW: z }),
            C.restore(),
            lo(C, A, F, b, H));
        },
        { bleed: i0[v], text: !0, rough: 0.65 },
      );
    return ((E = { material: k.material, aspect: k.aspect }), (E.material.name = "label"), t.set(g, E), E);
  }
  try {
    if (typeof document < "u" && document.fonts && document.fonts.load) {
      let m = 0,
        x = () => {
          m = 0;
          for (let v of i)
            try {
              v();
            } catch {}
        };
      for (let v of [
        '700 20px "Big Shoulders Display"',
        '900 20px "Big Shoulders Display"',
        '600 20px "Barlow Condensed"',
        '500 20px "IBM Plex Mono"',
      ])
        document.fonts.load(v).then(
          (y) => {
            y && y.length && !m && (m = setTimeout(x, 120));
          },
          () => {},
        );
    }
  } catch {}
  return { decal: h, label: d, number: p, names: u, bytes: () => s };
}
var p_ = {
    asphalt: { fn: "asphalt", size: 1, tile: 2, bump: 1.6, hero: !0, rare: !0 },
    concrete: { fn: "concrete", size: 1, tile: 3, bump: 2.5, hero: !0 },
    brick: { fn: "brick", size: 0.5, tile: 1.8, bump: 6, rare: !0 },
    epoxy: { fn: "epoxy", size: 0.5, tile: 4, bump: 3 },
    paint: { fn: "paint", size: 1, tile: 2.5, bump: 2.5, p: [0.5], hero: !0 },
    hull: { fn: "hull", size: 0.5, tile: 4, bump: 12 },
    galv: { fn: "galv", size: 0.5, tile: 1, bump: 0.8 },
    metal: { fn: "metal", size: 0.5, tile: 1, bump: 0.5, p: [1] },
    brushed: { fn: "brushed", size: 0.5, tile: 0.5, bump: 0.4 },
    rust: { fn: "rust", size: 0.5, tile: 1.2, bump: 3 },
    diamond: { fn: "diamond", size: 0.5, tile: 0.5, bump: 2 },
    corrugated: { fn: "corrugated", size: 0.5, tile: [0.762, 2.286], bump: 19 },
    chainlink: { fn: "chainlink", size: 0.5, tile: 0.5, bump: 5 },
    hazard: { fn: "hazard", size: 0.5, tile: 1, bump: 2.5 },
    gunmetal: { fn: "gunmetal", size: 0.5, tile: 0.25, bump: 0.3, p: [0.6] },
    anodized: { fn: "gunmetal", size: 0.5, tile: 0.25, bump: 0.25, p: [0.2], seed: 11 },
    polymer: { fn: "polymer", size: 0.25, tile: 0.1, bump: 0.4 },
    carbon: { fn: "carbon", size: 0.25, tile: 0.05, bump: 0.5 },
    fabric: { fn: "fabric", size: 0.25, tile: 0.05, bump: 0.4 },
    armor: { fn: "armor", size: 0.5, tile: 0.5, bump: 0.8 },
    wood: { fn: "wood", size: 0.5, tile: 1.2, bump: 2.6 },
    plastic: { fn: "plastic", size: 0.5, tile: 1, bump: 1 },
    tarp: { fn: "tarp", size: 0.5, tile: 1.5, bump: 20 },
    cardboard: { fn: "cardboard", size: 0.5, tile: 1, bump: 0.8 },
    rope: { fn: "rope", size: 0.25, tile: 0.1, bump: 4 },
    tire: { fn: "tire", size: 0.5, tile: [0.5, 0.3], bump: 7 },
    glass: { fn: "glass", size: 0.5, tile: 1.5, bump: 1.5, p: [0.3] },
    glass_dirty: { fn: "glass", size: 0.5, tile: 1.5, bump: 1.5, p: [1], seed: 40 },
    water: { fn: "water", size: 0.25, tile: 4, bump: 30, rare: !0 },
    soil: { fn: "soil", size: 0.5, tile: 4, bump: 9, rare: !0 },
  },
  lk = [0.42, 0.38, 0.5, 0],
  nh = [0.05, 0.62, 0.65, 0.7],
  La = [0, 0.7, 0.55, 0.5],
  ck = [0.3, 0.6, 0.55, 0],
  og = [0.08, 0.62, 0.6, 0.5],
  m_ = [0.4, 0.5, 0.6, 0],
  rg = [0, 1, 0, 0],
  ag = [0.22, 0.12, 0.35, 0.35],
  uk = [0.14, 0.1, 0.8, 0.2],
  lg = [0.07, 0.06, 3, 0],
  cg = [0, 0, 1, 0],
  soilWet = [0.3, 0.9, 0.4, 0],
  soilMacro = [0.4, 0.08, 0.11, 0.2],
  s0 = (n, e = {}) => ({ set: n, tint: 0, color: 16777215, rough: 1, metal: 1, wet: lk, macro: uk, nrm: 1, ...e }),
  Dl = (n) => s0("paint", { tint: 1, color: n, wet: nh, macro: [0.2, 0.16, 0.4, 0.45] }),
  ug = {
    asphalt: s0("asphalt", { wet: [0.45, 0.3, 0.5, 0], macro: ag }),
    concrete: s0("concrete", { macro: ag }),
    concrete_dirty: s0("concrete", { color: 13616822, macro: [0.3, 0.15, 0.35, 0.9] }),
    concrete_painted: s0("concrete", {
      tint: 2,
      color: 9343638,
      rough: 0.9,
      wet: [0.15, 0.55, 0.6, 0.3],
      macro: [0.14, 0.1, 0.5, 0.3],
    }),
    island_grass: s0("soil", { color: 8227416, wet: soilWet, macro: soilMacro }),
    island_earth: s0("soil", { color: 9210240, wet: soilWet, macro: soilMacro }),
    island_sand: s0("soil", { color: 12889731, wet: soilWet, macro: soilMacro }),
    island_rock: s0("soil", { color: 7302763, wet: soilWet, macro: soilMacro, nrm: 2.4 }),
    brick: s0("brick"),
    floor_epoxy: s0("epoxy", { wet: [0.04, 0.75, 0.4, 0], macro: [0.12, 0.2, 0.45, 0.25] }),
    paint_red: Dl(8200729),
    paint_blue: Dl(2047846),
    paint_green: Dl(2906692),
    paint_yellow: Dl(12159516),
    paint_orange: Dl(11751962),
    paint_white: Dl(12172214),
    paint_grey: Dl(5922920),
    paint_teal: Dl(2055523),
    steel_galv: s0("galv", { wet: La }),
    steel_dark: s0("metal", { tint: 1, color: 4014406, rough: 1.15, wet: La }),
    steel_worn: s0("metal", { tint: 1, color: 9080466, rough: 0.9, wet: La }),
    steel_bare: s0("brushed", { tint: 1, color: 11843771, wet: La, macro: lg }),
    steel_rust: s0("rust", { wet: ck }),
    diamond_plate: s0("diamond", { wet: La }),
    corrugated_roof: s0("corrugated", { wet: La }),
    chainlink: s0("chainlink", { tint: 3, alphaCut: !0, side: 2, wet: rg, macro: cg }),
    aluminium: s0("brushed", { tint: 1, color: 12896459, rough: 1.15, wet: La, macro: lg }),
    brass: s0("brushed", { tint: 1, color: 12753477, rough: 0.9, wet: La, macro: [0.1, 0.08, 20, 0] }),
    hazard_stripes: s0("hazard", { wet: nh }),
    gunmetal: s0("gunmetal", { tint: 1, color: 2764081, wet: [0, 0.75, 0.6, 0.5], macro: [0.08, 0.06, 6, 0] }),
    anodized_black: s0("anodized", {
      tint: 1,
      color: 1184790,
      rough: 0.72,
      metal: 0.9,
      wet: [0, 0.75, 0.6, 0.5],
      macro: [0.06, 0.05, 6, 0],
    }),
    polymer_black: s0("polymer", { tint: 1, color: 1513498, wet: [0, 0.7, 0.6, 0.5], macro: [0.06, 0.06, 6, 0] }),
    polymer_tan: s0("polymer", { tint: 1, color: 7299144, wet: [0, 0.7, 0.6, 0.5], macro: [0.06, 0.06, 6, 0] }),
    rubber: s0("polymer", {
      tint: 1,
      color: 1052688,
      rough: 1.4,
      wet: [0.05, 0.6, 0.6, 0.4],
      macro: [0.06, 0.06, 6, 0],
    }),
    carbon: s0("carbon", { wet: [0, 0.8, 0.6, 0.5], macro: [0.05, 0.05, 6, 0] }),
    glove_fabric: s0("fabric", { tint: 1, color: 2303530, wet: [0.3, 0.7, 0.6, 0], macro: [0.08, 0.04, 8, 0] }),
    armor_white: s0("armor", { tint: 1, color: 11449528, wet: nh, macro: [0.08, 0.08, 2.5, 0.15] }),
    armor_orange: s0("armor", { tint: 1, color: 12670234, wet: nh, macro: [0.08, 0.08, 2.5, 0.15] }),
    wood_pallet: s0("wood", { wet: m_, macro: [0.2, 0.1, 0.9, 0.4] }),
    wood_dark: s0("wood", { color: 9074794, wet: m_, macro: [0.2, 0.1, 0.9, 0.4] }),
    plastic_blue: s0("plastic", { tint: 1, color: 1920134, wet: og }),
    plastic_red: s0("plastic", { tint: 1, color: 9314074, wet: og }),
    plastic_grey: s0("plastic", { tint: 1, color: 4935508, wet: og }),
    tarp: s0("tarp", { tint: 1, color: 3885626, wet: og, macro: [0.1, 0.1, 1.2, 0.2] }),
    cardboard: s0("cardboard", { wet: [0.4, 0.75, 0.6, 0] }),
    rope: s0("rope", { macro: lg }),
    tire: s0("tire", { wet: [0.1, 0.6, 0.6, 0.3], macro: lg }),
    glass: s0("glass", { tint: 3, transparent: !0, wet: rg, macro: cg }),
    glass_dirty: s0("glass_dirty", { tint: 3, transparent: !0, wet: rg, macro: cg }),
    hull_paint: s0("hull", { tint: 1, color: 1778219, wet: nh, macro: ag }),
    hull_red: s0("hull", { tint: 1, color: 6233880, wet: nh, macro: ag }),
    water_dark: s0("water", { wet: rg, macro: cg }),
  },
  fk = s0("metal", { tint: 1, color: 8027520, wet: La }),
  hk = `
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
#endif
`,
  dk = `
#ifdef SL_TRIPLANAR
  vSlPos = position; vSlONrm = normal;
  vec3 slAx = vec3(1.0, 0.0, 0.0), slAy = vec3(0.0, 1.0, 0.0);
  #ifdef USE_SKINNING
    slAx = (skinMatrix * vec4(slAx, 0.0)).xyz; slAy = (skinMatrix * vec4(slAy, 0.0)).xyz;
  #endif
  #ifdef USE_INSTANCING
    slAx = mat3(instanceMatrix) * slAx; slAy = mat3(instanceMatrix) * slAy;
  #endif
  vSlAx = normalize(mat3(modelViewMatrix) * slAx); vSlAy = normalize(mat3(modelViewMatrix) * slAy);
#else
  vec4 slWP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    slWP = instanceMatrix * slWP;
  #endif
  vSlPos = (modelMatrix * slWP).xyz;
#endif
`,
  pk = `
uniform sampler2D uSlNoise; uniform float uSlWet; uniform vec4 uSlWetP; uniform vec4 uSlMacro; uniform vec3 uSlUv; uniform vec2 uSlX;
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
vec3 slTw; vec2 slUx; vec2 slUy; vec2 slUz;
vec4 slTri(sampler2D t){ return texture2D(t, slUx) * slTw.x + texture2D(t, slUy) * slTw.y + texture2D(t, slUz) * slTw.z; }
#endif
vec4 slORM; vec2 slUv; float slWetK = 0.0; float slUp = 0.0; float slMac = 0.5; float slMac2 = 0.5; float slBead = 0.0;
float slN3(vec3 x){
  vec3 i = mod(floor(x), 256.0), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  vec2 layers = texture2D(uSlNoise, (mod(i.xy + vec2(37.0, 239.0) * i.z, 256.0) + f.xy + 0.5) / 256.0).rg;
  return mix(layers.x, layers.y, f.z);
}
`,
  mk = SLLowLook.pick(
    SLLowLook.SURFACE,
    `
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm); vec3 slW3 = pow(abs(slOn), vec3(6.0)); slTw = slW3 / (slW3.x + slW3.y + slW3.z);
    vec3 slQ = vSlPos * uSlUv.z; slUx = slQ.zy; slUy = slQ.xz; slUz = slQ.xy; }
  vec4 sampledDiffuseColor = slTri(map);
  slORM = slTri(roughnessMap);
#else
  slUv = vMapUv * uSlUv.xy;
  vec4 sampledDiffuseColor = texture2D(map, slUv);
  slORM = texture2D(roughnessMap, slUv);
#endif
#ifdef SL_FX
  {
    #ifdef FLAT_SHADED
      vec3 slVN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    #else
      vec3 slVN = normalize(vNormal);
      #ifdef DOUBLE_SIDED
        slVN *= gl_FrontFacing ? 1.0 : -1.0;
      #endif
    #endif
    vec3 slWN = inverseTransformDirection(slVN, viewMatrix);
    vec3 slMp = vSlPos * uSlMacro.z;
    slMac = slN3(slMp); slMac2 = slN3(slMp * 3.7 + 11.3);
    float slM = slMac * 0.65 + slMac2 * 0.35 - 0.5;
    sampledDiffuseColor.rgb *= 1.0 + uSlMacro.x * slM * 2.0;
    float slGr = smoothstep(0.5, 0.85, slMac * 0.6 + slMac2 * 0.4 + (1.0 - slORM.r) * 0.3) * uSlMacro.w;
    sampledDiffuseColor.rgb *= 1.0 - slGr * 0.35;
    #if SL_TINT == 1
      sampledDiffuseColor.a *= 1.0 - slGr * 0.2;
    #endif
    // rain wetness: strongest on up-facing faces, streaky on verticals, none underneath
    slUp = smoothstep(0.15, 0.85, slWN.y);
    float slExpo = smoothstep(-0.4, -0.05, slWN.y);
    float slStreak = 0.0;
    #ifndef SL_TRIPLANAR
      float slSc = vSlPos.x + vSlPos.z;
      slStreak = slN3(vec3(slSc * 9.0, vSlPos.y * 0.55, slSc * 0.7 + 3.0)) * slN3(vec3(slSc * 29.0, vSlPos.y * 1.1, 7.0));
      slStreak = smoothstep(0.12, 0.42, slStreak) * smoothstep(0.3, 0.7, slN3(vec3(slSc * 1.1, vSlPos.y * 0.25, 1.7)));
    #endif
    float slW = uSlWet * uSlX.x * slExpo;
    slWetK = slW * mix(uSlWetP.z * (0.55 + 0.9 * slStreak), 0.75 + 0.5 * slMac, slUp);
    #ifndef SL_TRIPLANAR
      { float slLow = smoothstep(0.5, 0.0, vSlPos.y) * (1.0 - slUp) * slExpo;        // damp, splashed band where things meet the ground
        slWetK += slW * slLow * 0.6;
        float slLg = 1.0 - slLow * min(uSlMacro.w, 0.5) * 0.45;
        sampledDiffuseColor.rgb *= slLg;
        #if SL_TINT == 1
          sampledDiffuseColor.a *= slLg;
        #endif
      }
    #endif
    slWetK = clamp(slWetK, 0.0, 1.0);
    float slBf = clamp(1.0 - length(fwidth(vSlPos)) * 120.0, 0.0, 1.0);
    if (uSlWetP.w > 0.0 && slBf > 0.0) {
      float slB = slN3(vSlPos * 170.0) * 0.6 + slN3(vSlPos * 410.0 + 5.0) * 0.4;
      slBead = smoothstep(0.6, 0.68, slB) * uSlWetP.w * slW * slBf * (0.4 + 0.6 * slUp + 0.5 * slStreak);
    }
  }
#endif
`,
  ) + `
#if SL_TINT == 1
  diffuseColor.rgb = sampledDiffuseColor.rgb + diffuse * sampledDiffuseColor.a;
#elif SL_TINT == 2
  { float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.19, 0.55, 1.35);
    diffuseColor.rgb = mix(sampledDiffuseColor.rgb, diffuse * slL, sampledDiffuseColor.a * 0.96); }
#elif SL_TINT == 3
  diffuseColor *= sampledDiffuseColor;
#else
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#endif
` + SLLowLook.pick(
    SLLowLook.FINISH,
    `
#ifdef SL_FX
  { float slLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(vec3(slLum), diffuseColor.rgb, 1.0 + 0.25 * slWetK * uSlWetP.x * 2.0);
    diffuseColor.rgb *= 1.0 - uSlWetP.x * slWetK; }
#endif
`,
  ) + `
#ifdef SL_ACUT
  // alpha-tested wire mesh that survives distance: wires stay ~1 px wide through the mips (lowered threshold),
  // then dissolve into a stable ~1/3-coverage dither veil once the diamonds themselves are sub-pixel.
  { vec2 slFw = fwidth(slUv) * 512.0; float slLod = log2(max(max(slFw.x, slFw.y), 1e-4));
    float slThC = 0.5 * exp2(-clamp(slLod - 1.0, 0.0, 4.0));
    float slIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float slTh = mix(slThC, 0.05 + slIgn * 0.80, smoothstep(3.5, 5.5, slLod));
    diffuseColor.a = sampledDiffuseColor.a > slTh ? 1.0 : 0.0;
    // sub-pixel wires: the surviving fragments stand in for a much thinner wire, so dim them (no white sheets in the sun)
    diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(1.5, 4.5, slLod)); }
#endif
`,
  gk = SLLowLook.pick("", `
float roughnessFactor = roughness * slORM.g;
#ifdef SL_FX
  roughnessFactor += uSlMacro.y * ((slMac2 - 0.5) * 1.4 + (slMac - 0.5) * 0.8);
  roughnessFactor = mix(roughnessFactor, roughnessFactor * uSlWetP.y, slWetK);
  roughnessFactor = mix(roughnessFactor, 0.05, slBead);
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) && !defined( SL_TRIPLANAR )
  { float slNl = length(texture2D(normalMap, slUv).xyz * 2.0 - 1.0);
    roughnessFactor = sqrt(roughnessFactor * roughnessFactor + clamp(1.0 - slNl, 0.0, 1.0) * 0.6); }
#endif
roughnessFactor = clamp(roughnessFactor, 0.045, 1.0);
`),
  xk = SLLowLook.pick("", "float metalnessFactor = metalness * slORM.b;"),
  vk = SLLowLook.pick("", `
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm);
    vec3 slTx = texture2D(normalMap, slUx).xyz * 2.0 - 1.0, slTy = texture2D(normalMap, slUy).xyz * 2.0 - 1.0, slTz = texture2D(normalMap, slUz).xyz * 2.0 - 1.0;
    slTx.xy *= normalScale; slTy.xy *= normalScale; slTz.xy *= normalScale;
    slTx = vec3(slTx.xy + slOn.zy, abs(slTx.z) * slOn.x); slTy = vec3(slTy.xy + slOn.xz, abs(slTy.z) * slOn.y); slTz = vec3(slTz.xy + slOn.xy, abs(slTz.z) * slOn.z);
    vec3 slNo = normalize(slTx.zyx * slTw.x + slTy.xzy * slTw.y + slTz.xyz * slTw.z);
    vec3 slA = normalize(vSlAx), slB = normalize(vSlAy); vec3 slC = cross(slA, slB);
    normal = normalize(slA * slNo.x + slB * slNo.y + slC * slNo.z);
    #ifdef DOUBLE_SIDED
      normal *= faceDirection;
    #endif
  }
#elif defined( USE_NORMALMAP_TANGENTSPACE )
  { vec3 mapN = texture2D(normalMap, slUv).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale * (1.0 - 0.45 * slWetK * slUp);
    normal = normalize(tbn * mapN); }
#endif
`),
  yk = SLLowLook.pick(SLLowLook.LAMPLIGHT, Yt.aomap_fragment.replace("texture2D( aoMap, vAoMapUv ).r", "slORM.r"));
function layeredNoise() {
  const size = 256;
  const random = su(90210);
  const values = Uint8Array.from({ length: size * size }, () => random() * 256);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4;
      data[at] = values[y * size + x];
      data[at + 1] = values[((y + 239) % size) * size + ((x + 37) % size)];
      data[at + 3] = 255;
    }
  const texture = new ut.DataTexture(data, size, size);
  texture.name = "layeredNoise";
  texture.wrapS = texture.wrapT = ut.RepeatWrapping;
  texture.minFilter = texture.magFilter = ut.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
function g_(n, e) {
  (Object.assign(n.uniforms, e, SLLowLook.uniforms),
    (n.vertexShader = n.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
` + hk + SLLowLook.WORLD_VARYING,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
` + SLLowLook.pick(SLLowLook.WORLD_POSITION, dk),
      )),
    (n.fragmentShader = n.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
` + pk + SLLowLook.WORLD_VARYING + SLLowLook.ROOM_UNIFORMS,
      )
      .replace("#include <map_fragment>", mk)
      .replace("#include <roughnessmap_fragment>", gk)
      .replace("#include <metalnessmap_fragment>", xk)
      .replace("#include <normal_fragment_maps>", vk)
      .replace("#include <aomap_fragment>", yk)));
}
async function lv(n) {
  let e = n.renderer || (n.render && n.render.renderer),
    t = n.params || {},
    i = +(t.tex || 0) || (n.quality && n.quality.tex) || 1024,
    s = Math.min(i, 1024),
    o = Math.min(i >= 2048 ? 16 : 8, e.capabilities.getMaxAnisotropy ? e.capabilities.getMaxAnisotropy() : 1),
    r = { wet: { value: t.wet !== void 0 ? +t.wet : 1 } },
    noise = { value: layeredNoise() },
    a = { sets: 0, bytes: 0, ms: 0 },
    l = new Mr(-1, 1, 1, -1, 0, 1),
    c = new mr(),
    u = new ht(new w0(2, 2));
  ((u.frustumCulled = !1), c.add(u));
  let f = new Map(),
    h = new Map(),
    p = new Map(),
    d = 0,
    m = null,
    x = (I, L) =>
      new Gc({ glslVersion: jf, vertexShader: s_, fragmentShader: I, uniforms: L, depthTest: !1, depthWrite: !1 });
  function v() {
    return (
      m ||
        (m = {
          normal: x(l_, { tH: { value: null }, uK: { value: new We() }, uTexel: { value: 0 } }),
          copy: x(c_, { tA: { value: null }, uSq: { value: 0 } }),
        }),
      m
    );
  }
  function baker(fn) {
    let material = h.get(fn);
    if (!material) {
      material = x(o_ + cn[fn] + r_, { uP: { value: new Jt() }, uSeed: { value: 0 }, uTexel: { value: 0 }, uOut: { value: 0 } });
      h.set(fn, material);
    }
    return material;
  }
  const compiledAhead = new Set(Object.values(p_).filter((set) => !set.rare).map((set) => set.fn));
  function compileBakers() {
    const scene = new mr();
    for (const material of [...[...compiledAhead].map(baker), ...Object.values(v())]) scene.add(new ht(u.geometry, material));
    const target = new Zn(1, 1, { depthBuffer: !1 });
    const previous = e.getRenderTarget();
    e.setRenderTarget(target);
    e.compile(scene, l);
    e.setRenderTarget(previous);
    target.dispose();
  }
  function y(I, L) {
    ((u.material = L), e.setRenderTarget(I), e.render(c, l));
  }
  function b(I, L) {
    let U = new Zn(I, I, {
      depthBuffer: !1,
      generateMipmaps: !0,
      minFilter: yn,
      magFilter: x0,
      wrapS: qs,
      wrapT: qs,
      anisotropy: o,
      colorSpace: L ? In : ci,
    });
    return ((a.bytes += I * I * 4 * 1.34), U);
  }
  function g(I) {
    let L = Math.round(s * I.size);
    return (I.hero && i >= 2048 && (L = 2048), Math.max(32, L));
  }
  function E(I) {
    let L = p.get(I);
    if (L) return L;
    let U = p_[I],
      k = performance.now(),
      C = g(U),
      A = Array.isArray(U.tile) ? U.tile : [U.tile, U.tile],
      F = f.get(C);
    F ||
      ((F = new Zn(C, C, {
        depthBuffer: !1,
        generateMipmaps: !1,
        minFilter: Dn,
        magFilter: Dn,
        wrapS: qs,
        wrapT: qs,
      })),
      f.set(C, F));
    let H = baker(U.fn);
    let N = U.p || [];
    (H.uniforms.uP.value.set(N[0] || 0, N[1] || 0, N[2] || 0, N[3] || 0),
      (H.uniforms.uSeed.value = U.seed || 0),
      (H.uniforms.uTexel.value = 1 / C));
    let Z = v(),
      Q = e.getRenderTarget(),
      W = e.autoClear,
      J = e.xr.enabled,
      G = e.shadowMap.autoUpdate;
    ((e.autoClear = !0), (e.xr.enabled = !1), (e.shadowMap.autoUpdate = !1));
    const bake = (output) => ((H.uniforms.uOut.value = output), y(F, H));
    let te = b(C, !0),
      oe = b(C, !1),
      ee = b(C, !1);
    ((Z.copy.uniforms.tA.value = Z.normal.uniforms.tH.value = F.texture),
      bake(0),
      (Z.copy.uniforms.uSq.value = 1),
      y(te, Z.copy),
      bake(1),
      (Z.copy.uniforms.uSq.value = 0),
      y(oe, Z.copy),
      bake(2),
      (Z.normal.uniforms.uTexel.value = 1 / C),
      Z.normal.uniforms.uK.value.set((U.bump * 0.001 * C) / A[0], (U.bump * 0.001 * C) / A[1]),
      y(ee, Z.normal),
      e.setRenderTarget(Q),
      (e.autoClear = W),
      (e.xr.enabled = J),
      (e.shadowMap.autoUpdate = G));
    for (let le of [te, oe, ee]) (le.texture.repeat.set(1 / A[0], 1 / A[1]), (le.texture.name = "sl_" + I));
    return (
      (L = {
        key: I,
        albedo: te.texture,
        orm: oe.texture,
        normal: ee.texture,
        tile: A,
        size: C,
        targets: [te, oe, ee],
      }),
      p.set(I, L),
      a.sets++,
      (a.ms += performance.now() - k),
      (d = performance.now()),
      L
    );
  }
  function M() {
    for (let I of f.values()) I.dispose();
    f.clear();
    for (let I of h.values()) I.dispose();
    h.clear();
  }
  let _ = new Map(),
    T = new Set();
  function w(I, L = {}) {
    let U =
        I +
        "|" +
        (L.vertexColors ? "v" : "") +
        (L.triplanar ? "t" + (L.scale || 1) : "") +
        (L.doubleSide ? "d" : "") +
        (L.interior ? "i" : "") +
        (L.color !== void 0 ? "c" + L.color : ""),
      k = _.get(U);
    if (k) return k;
    let C = ug[I];
    C || (T.has(I) || (T.add(I), console.warn(`[mats] unknown material "${I}" \u2014 using fallback`)), (C = fk));
    let A;
    try {
      A = E(C.set);
    } catch (Q) {
      return (
        T.has("gen:" + C.set) ||
          (T.add("gen:" + C.set), console.error(`[mats] texture set "${C.set}" failed: ${(Q && Q.message) || Q}`)),
        (k = new L0({
          color: L.color !== void 0 ? L.color : C.tint ? C.color : 8421504,
          roughness: 0.6,
          metalness: 0,
          vertexColors: !!L.vertexColors,
        })),
        (k.name = I),
        _.set(U, k),
        k
      );
    }
    let F = !!L.triplanar,
      H = !C.transparent && !C.alphaCut;
    ((k = new L0({
      map: A.albedo,
      normalMap: A.normal,
      roughnessMap: A.orm,
      metalnessMap: A.orm,
      aoMap: A.orm,
      color: L.color !== void 0 ? L.color : C.color,
      roughness: C.rough,
      metalness: C.metal,
      vertexColors: !!L.vertexColors,
    })),
      k.normalScale.set(C.nrm, C.nrm),
      (k.name = I),
      (L.doubleSide || C.side === 2) && (k.side = ln),
      C.transparent && ((k.transparent = !0), (k.depthWrite = !1), (k.envMapIntensity = 1.4)),
      C.alphaCut && (k.alphaTest = 0.5),
      (k.defines = { ...k.defines, SL_TINT: C.tint }),
      F && (k.defines.SL_TRIPLANAR = ""),
      H && (k.defines.SL_FX = ""),
      C.alphaCut && !F && (k.defines.SL_ACUT = ""));
    let N = {
      uSlWet: r.wet,
      uSlNoise: noise,
      uSlWetP: { value: new Jt(...C.wet) },
      uSlMacro: { value: new Jt(...C.macro) },
      uSlUv: { value: new K(1, 1, F ? (L.scale || 1) / A.tile[0] : A.size) },
      uSlX: { value: new We(L.interior ? 0.12 : 1, 0) },
    };
    ((k.userData.sl = N),
      (k.userData.set = A.key),
      (k.userData.tile = A.tile),
      L.interior && (k.userData.interior = !0),
      (k.onBeforeCompile = (Q) => g_(Q, N)));
    let Z = "sl2|" + C.tint + (F ? "t" : "") + (H ? "f" : "") + (C.alphaCut ? "a" : "");
    return ((k.customProgramCacheKey = () => Z), _.set(U, k), k);
  }
  function S(I = 16777215, L = 4) {
    let U = "em|" + I + "|" + L;
    if (_.has(U)) return _.get(U);
    let k = new An({ color: new Qe(I).multiplyScalar(L), toneMapped: !0 });
    return ((k.name = "emissive"), _.set(U, k), k);
  }
  let R = d_(n, o);
  compileBakers();
  return {
    get: w,
    emissive: S,
    decal: R.decal,
    label: R.label,
    number: R.number,
    names: Object.keys(ug),
    decalNames: R.names,
    uniforms: r,
    update(I) {
      f.size && performance.now() - d > 4e3 && M();
    },
    prewarm(I) {
      for (let L of I || Object.keys(ug)) w(L);
    },
    stats() {
      return {
        sets: a.sets,
        baked: [...p.keys()],
        compiledAhead: [...compiledAhead],
        textureMB: +(a.bytes / 1048576).toFixed(1),
        genMs: +a.ms.toFixed(0),
        decalMB: +(R.bytes() / 1048576).toFixed(1),
      };
    },
    tileOf(I) {
      let L = ug[I];
      return L ? p_[L.set].tile : 1;
    },
  };
}
var bk = new Set([
  "gunmetal",
  "anodized_black",
  "polymer_black",
  "polymer_tan",
  "rubber",
  "carbon",
  "glove_fabric",
  "armor_white",
  "armor_orange",
]);
function Mk(n) {
  let e = new Gi(n, 48, 32),
    t = e.attributes.uv;
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 2 * Math.PI * n, t.getY(i) * Math.PI * n);
  return e;
}
function fg(n, e) {
  let t = new w0(n, e),
    i = t.attributes.uv;
  for (let s = 0; s < i.count; s++) i.setXY(s, i.getX(s) * n, i.getY(s) * e);
  return t;
}
function _k(n) {
  let e = n.mats,
    t = new At();
  n.scene.add(t);
  let i = n.params.only ? String(n.params.only).split(",").filter(Boolean) : null,
    s = !i || i.includes("decals"),
    o = i ? i.filter((x) => x !== "decals") : e.names,
    r = i ? Math.max(1, o.length) : 10,
    a = 1.9,
    l = 3.6,
    c = Mk(0.42),
    u = fg(1.5, 1.5),
    f = fg(1.5, 1.5).rotateX(-Math.PI / 2),
    h = (x, v, y, b, g) => {
      let E = new ht(x, v);
      return (E.position.set(y, b, g), (E.castShadow = E.receiveShadow = !0), t.add(E), E);
    };
  o.forEach((x, v) => {
    let y = ((v % r) - (r - 1) / 2) * a,
      b = -Math.floor(v / r) * l,
      g = e.get(x, x.startsWith("glass") || x === "chainlink" ? { doubleSide: !0 } : {});
    (h(u, g, y, 0.76, b),
      h(f, g, y, 0.012, b + 1.1),
      h(c, bk.has(x) ? e.get(x, { triplanar: !0 }) : g, y, 0.46, b + 1.25));
  });
  let p,
    d,
    m = r * a;
  if (
    (i && o.length
      ? ((p = [0.25 * m, 1.5, 2.6 + m * 0.42]), (d = [0, 0.62, 0.5]))
      : ((p = [0, 9.5, 12]), (d = [0, 0, -7])),
    s)
  ) {
    let x = i && !o.length ? 0 : m / 2 + 5.5,
      v = 8.4,
      y = 3.3,
      b = h(fg(v, y), e.get("paint_blue"), x, y / 2, -1),
      g = h(fg(v, y), e.get("concrete"), x, y / 2, -1.01);
    g.position.x += v;
    let E = e.decalNames,
      M = -v / 2 + 0.25,
      _ = y - 0.75,
      T = 0.62,
      w = (R, z, I) => {
        let L = z * R.aspect;
        if (M + L > v * 1.5 - 0.2) return;
        M < v / 2 && M + L > v / 2 - 0.15 && (M = v / 2 + 0.25);
        let U = new ht(new w0(L, z), R.material);
        (U.position.set(x + M + L / 2, _ + z / 2, -0.996), (U.renderOrder = 2), t.add(U), (M += L + 0.14));
      };
    ([E.slice(0, 9), E.slice(9, 17), E.slice(17)].forEach((R, z) => {
      ((M = -v / 2 + 0.25), (_ = y - 0.75 - z * 0.78), R.forEach((I) => w(e.decal(I), T)));
    }),
      (M = -v / 2 + 0.25),
      (_ = y - 0.75 - 3 * 0.78 - 0.05),
      w(e.label("SALTLINE TERMINAL  B4-0271", { color: "white" }), 0.3),
      w(e.label("MAX GROSS 30480 KG", { color: "yellow", distress: 0.6 }), 0.22),
      w(e.label("DANGER", { color: "red", distress: 0.2 }), 0.3),
      w(e.label("KEEP CLEAR", { color: "black", font: "sans" }), 0.25),
      w(e.number(4), 0.3),
      w(e.number(7), 0.3),
      i && !o.length && ((p = [v / 2, 1.7, 7.2]), (d = [v / 2, 1.6, -1])));
  }
  return (
    n.params.wet !== void 0 && (e.uniforms.wet.value = +n.params.wet),
    console.log("[mats] " + JSON.stringify(e.stats())),
    { cam: p, target: d, update() {} }
  );
}
var hg = 0.42,
  $s = 0.5,
  t1 = 0.5,
  YARD_SHAPE = {
    grid: { minX: -40, maxX: 31, minZ: -32, maxZ: 30 },
    bounds: { min: Kn.min.toArray(), max: Kn.max.toArray() },
    groundAt: (x) => x <= Kn.quayX,
    seaY: Kn.seaY,
    land: { minX: -1e4, maxX: Kn.quayX, halfZ: 1e4, taper: Kn.quayX - 0.01, stern: [1e4, 0] },
    surf: (x, z) => [33, -1, ks.clamp(z, -28, 26)],
  };
function v_(n) {
  let e = [],
    t = !0,
    area = YARD_SHAPE,
    Ll,
    ru,
    f0,
    co,
    i,
    s = new K(),
    routes = [],
    floors = SLFloors.create(area),
    levels = [],
    base = 0,
    ends = null,
    o = {
      boxes: e,
      routeBlocks: routes,
      bounds: { min: new K(), max: new K() },
      setArea(shape) {
        area = shape;
        floors = SLFloors.create(shape);
        e.length = routes.length = 0;
        fitGrid();
      },
      get area() {
        return area;
      },
      groundTouches: (x, z, margin) =>
        area.groundAt(x - margin, z) || area.groundAt(x + margin, z) || area.groundAt(x, z - margin) || area.groundAt(x, z + margin),
      groundSurrounds: (x, z, margin) =>
        area.groundAt(x - margin, z) && area.groundAt(x + margin, z) && area.groundAt(x, z - margin) && area.groundAt(x, z + margin),
      addBox(M, _, T = {}) {
        let w = x_(M),
          S = x_(_),
          R = {
            min: new K(Math.min(w.x, S.x), Math.min(w.y, S.y), Math.min(w.z, S.z)),
            max: new K(Math.max(w.x, S.x), Math.max(w.y, S.y), Math.max(w.z, S.z)),
            surface: T.surface || "concrete",
            tag: T.tag || "",
            noNav: !!T.noNav,
            bulletOnly: !!T.bulletOnly,
            playerOnly: !!T.playerOnly,
          };
        return ((T.routeOnly ? routes : e).push(R), (t = !0), R);
      },
      removeBox(M) {
        for (let list of [e, routes]) {
          let _ = list.indexOf(M);
          _ >= 0 && (list.splice(_, 1), (t = !0));
        }
      },
      build() {
        a();
      },
      raycast(M, _, T = 500) {
        let w = T,
          S = null,
          R = -1,
          z = 0,
          I = 0,
          L = M.x,
          U = M.y,
          k = M.z,
          C = _.x,
          A = _.y,
          F = _.z;
        if (A < -1e-6) {
          let J = (Kn.groundY - U) / A;
          if (area.landHeight) {
            let shore = shoreHit(M, _, J, w);
            shore && ((w = shore.dist), (I = shore.water ? 2 : 1));
          } else if (J > 0 && J < w)
            if (area.groundAt(L + C * J, k + F * J)) ((w = J), (I = 1));
            else {
              let te = (area.seaY - U) / A;
              te > 0 && te < w && ((w = te), (I = 2));
            }
        }
        let H = C === 0 ? 1 / 0 : 1 / C,
          N = A === 0 ? 1 / 0 : 1 / A,
          Z = F === 0 ? 1 / 0 : 1 / F;
        for (let J = 0; J < e.length; J++) {
          let G = e[J];
          if (G.playerOnly) continue;
          let te = 0,
            oe = w,
            ee = -1,
            le = 0,
            xe,
            j;
          if (C !== 0) {
            ((xe = (G.min.x - L) * H), (j = (G.max.x - L) * H));
            let O = -1;
            if (xe > j) {
              let q = xe;
              ((xe = j), (j = q), (O = 1));
            }
            if ((xe > te && ((te = xe), (ee = 0), (le = O)), j < oe && (oe = j), te > oe)) continue;
          } else if (L < G.min.x || L > G.max.x) continue;
          if (A !== 0) {
            ((xe = (G.min.y - U) * N), (j = (G.max.y - U) * N));
            let O = -1;
            if (xe > j) {
              let q = xe;
              ((xe = j), (j = q), (O = 1));
            }
            if ((xe > te && ((te = xe), (ee = 1), (le = O)), j < oe && (oe = j), te > oe)) continue;
          } else if (U < G.min.y || U > G.max.y) continue;
          if (F !== 0) {
            ((xe = (G.min.z - k) * Z), (j = (G.max.z - k) * Z));
            let O = -1;
            if (xe > j) {
              let q = xe;
              ((xe = j), (j = q), (O = 1));
            }
            if ((xe > te && ((te = xe), (ee = 2), (le = O)), j < oe && (oe = j), te > oe)) continue;
          } else if (k < G.min.z || k > G.max.z) continue;
          ee < 0 || ((w = te), (S = G), (R = ee), (z = le), (I = 0));
        }
        if (!S && !I) return null;
        let Q = new K(L + C * w, U + A * w, k + F * w);
        if (I)
          return {
            dist: w,
            point: Q,
            normal: new K(0, 1, 0),
            surface:
              I === 2 ? "water" : n.level && n.level.groundSurfaceAt ? n.level.groundSurfaceAt(Q.x, Q.z) : "concrete",
            box: null,
          };
        let W = new K();
        return (W.setComponent(R, z), { dist: w, point: Q, normal: W, surface: S.surface, box: S });
      },
      lineOfSight(M, _) {
        s.subVectors(_, M);
        let T = s.length();
        return T < 1e-4 ? !0 : (s.multiplyScalar(1 / T), !o.raycast(M, s, T - 0.05));
      },
      groundHeight(M, _, T = 50) {
        let w = area.groundAt(M, _) ? Kn.groundY : area.seaY;
        for (let S = 0; S < e.length; S++) {
          let R = e[S];
          R.bulletOnly ||
            (M >= R.min.x &&
              M <= R.max.x &&
              _ >= R.min.z &&
              _ <= R.max.z &&
              R.max.y <= T &&
              R.max.y > w &&
              (w = R.max.y));
        }
        return w;
      },
      moveCapsule(M, _, T, w = 0.32, S = 1.8, R = !0) {
        let z = { onGround: !1, hitWall: !1, hitCeil: !1, surface: "concrete" },
          I = _.x * T,
          L = _.z * T,
          U = Math.max(1, Math.ceil(Math.hypot(I, L) / (w * 0.6))),
          k = M.y;
        for (let Q = 0; Q < U; Q++) {
          ((M.x += I / U), (M.z += L / U));
          for (let W = 0; W < 3; W++) {
            let J = !1;
            for (let G = 0; G < e.length; G++) {
              let te = e[G];
              if (te.bulletOnly || te.max.y <= M.y + (R ? hg : 0.08) || te.min.y >= M.y + S) continue;
              let oe = Math.max(te.min.x, Math.min(te.max.x, M.x)),
                ee = Math.max(te.min.z, Math.min(te.max.z, M.z)),
                le = M.x - oe,
                xe = M.z - ee,
                j = le * le + xe * xe;
              if (!(j >= w * w)) {
                if (j > 1e-10) {
                  let O = Math.sqrt(j),
                    q = w - O;
                  ((le /= O), (xe /= O), (M.x += le * q), (M.z += xe * q));
                  let ue = _.x * le + _.z * xe;
                  ue < 0 && ((_.x -= le * ue), (_.z -= xe * ue));
                } else {
                  let O = M.x - te.min.x,
                    q = te.max.x - M.x,
                    ue = M.z - te.min.z,
                    de = te.max.z - M.z,
                    $ = Math.min(O, q, ue, de);
                  $ === O
                    ? ((M.x = te.min.x - w), _.x > 0 && (_.x = 0))
                    : $ === q
                      ? ((M.x = te.max.x + w), _.x < 0 && (_.x = 0))
                      : $ === ue
                        ? ((M.z = te.min.z - w), _.z > 0 && (_.z = 0))
                        : ((M.z = te.max.z + w), _.z < 0 && (_.z = 0));
                }
                ((J = !0), (z.hitWall = !0));
              }
            }
            if (!J) break;
          }
        }
        let C = M.y + _.y * T,
          A = w * 0.7,
          F = o.groundTouches(M.x, M.z, A) ? Kn.groundY : -50,
          H = null,
          N = 1 / 0,
          Z = k + (R ? hg : 0.08) + 1e-4;
        for (let Q = 0; Q < e.length; Q++) {
          let W = e[Q];
          W.bulletOnly ||
            M.x + A < W.min.x ||
            M.x - A > W.max.x ||
            M.z + A < W.min.z ||
            M.z - A > W.max.z ||
            (W.max.y <= Z && W.max.y > F && ((F = W.max.y), (H = W.surface)),
            W.min.y >= k + S - 0.05 && W.min.y < N && (N = W.min.y));
        }
        return (
          _.y > 0 && C + S > N
            ? ((M.y = N - S), (_.y = 0), (z.hitCeil = !0))
            : C <= F
              ? ((M.y = F), _.y < 0 && (_.y = 0), (z.onGround = !0))
              : R && _.y <= 0 && C - F < hg
                ? ((M.y = F), (_.y = 0), (z.onGround = !0))
                : (M.y = C),
          z.onGround &&
            (z.surface = H || (n.level && n.level.groundSurfaceAt ? n.level.groundSurfaceAt(M.x, M.z) : "concrete")),
          z
        );
      },
      nav: {
        cell: $s,
        isWalkable(M, _, y = 0) {
          r();
          stand(floors.at(M, _, y));
          let T = l(M, _);
          return T >= 0 && !i[T];
        },
        findPath(M, _) {
          r();
          if (floors.stairAt(M).stair || floors.stairAt(_).stair || levelOf(M) !== levelOf(_)) return SLFloors.route(floors, routeTools, M, _);
          stand(levelOf(M));
          let T = u(M.x, M.z),
            w = u(_.x, _.z);
          if (T < 0 || w < 0) return null;
          if (T === w) return [new K(_.x, base, _.z)];
          let R = corners(T, w);
          return R && (l(_.x, _.z) === w && R.length && R[R.length - 1].set(_.x, base, _.z), R);
        },
        randomPoint(M, _) {
          r();
          stand(levelOf(M));
          for (let w = 0; w < 24; w++) {
            let S = Math.random() * 6.2832,
              R = Math.sqrt(Math.random()) * _,
              z = M.x + Math.cos(S) * R,
              I = M.z + Math.sin(S) * R,
              L = l(z, I);
            if (L >= 0 && !i[L]) return new K(z, base, I);
          }
          let T = u(M.x, M.z);
          return T >= 0 ? c(T) : new K(M.x, base, M.z);
        },
        nearest(M, _, y = 0) {
          r();
          stand(floors.at(M, _, y));
          let T = u(M, _);
          return T >= 0 ? c(T) : null;
        },
        clearLine(M, _) {
          r();
          if (levelOf(M) !== levelOf(_)) return !1;
          stand(levelOf(M));
          let T = l(M.x, M.z),
            w = l(_.x, _.z);
          return T >= 0 && w >= 0 && f(T, w);
        },
        floor: (pos) => levelOf(pos),
        base: (pos) => floors.heightOf(levelOf(pos)),
        stairAt: (pos) => floors.stairAt(pos),
        get stairs() {
          return floors.stairs;
        },
        _grid: (level = 0) => (r(), { blocked: levels[level], w: f0, h: co, minX: Ll, minZ: ru, cell: $s }),
      },
    };
  function shoreHit(from, direction, level, max) {
    if (level >= max) return null;
    let near = Math.max(0, level);
    if (area.groundAt(from.x + direction.x * near, from.z + direction.z * near))
      return level > 0 ? { dist: level, water: !1 } : null;
    let sea = (area.seaY - from.y) / direction.y,
      far = Math.min(sea, max);
    if (far < near) return null;
    let land = landDistance(from, direction, near, far);
    return land !== null ? { dist: land, water: !1 } : sea < max ? { dist: sea, water: !0 } : null;
  }
  function landDistance(from, direction, near, far) {
    let over = (d) => from.y + direction.y * d - area.landHeight(from.x + direction.x * d, from.z + direction.z * d),
      step = Math.max(0.25, (far - near) / 400);
    for (let low = near, high = near; ; low = high, high = Math.min(far, high + step)) {
      if (over(high) <= 0) {
        for (let i = 0; i < 12; i++) {
          let middle = (low + high) / 2;
          over(middle) > 0 ? (low = middle) : (high = middle);
        }
        return high;
      }
      if (high >= far) return null;
    }
  }
  function r() {
    t && a();
  }
  function a() {
    t = !1;
    ends = null;
    levels = [];
    for (let level = floors.floors.length; level >= 0; level--) {
      stand(level);
      fill(level ? (x, z, margin) => floors.surrounds(level, x, z, margin) : o.groundSurrounds);
    }
    area.walkFrom && blockUnreachable(u(...area.walkFrom));
  }
  function stand(level) {
    base = floors.heightOf(level);
    i = levels[level] ||= new Uint8Array(f0 * co);
  }
  function levelOf(pos) {
    return floors.at(pos.x, pos.z, pos.y);
  }
  function fill(surrounds) {
    for (let M of [...e, ...routes]) {
      if (M.noNav || M.bulletOnly || M.max.y < base + hg + 0.05 || M.min.y > base + 1.5) continue;
      let _ = Math.max(0, Math.floor((M.min.x - t1 - Ll) / $s)),
        T = Math.min(f0 - 1, Math.floor((M.max.x + t1 - Ll) / $s)),
        w = Math.max(0, Math.floor((M.min.z - t1 - ru) / $s)),
        S = Math.min(co - 1, Math.floor((M.max.z + t1 - ru) / $s));
      for (let R = w; R <= S; R++) for (let z = _; z <= T; z++) i[R * f0 + z] = 1;
    }
    for (let M = 0; M < co; M++)
      for (let _ = 0; _ < f0; _++)
        (!surrounds(Ll + (_ + 0.5) * $s, ru + (M + 0.5) * $s, t1) || _ === 0 || M === 0 || _ === f0 - 1 || M === co - 1) &&
          (i[M * f0 + _] = 1);
  }
  function corners(from, to) {
    const cells = E(from, to);
    if (!cells) return null;
    const turns = [];
    for (let at = 0; at < cells.length - 1;) {
      let next = cells.length - 1;
      while (next > at + 1 && !f(cells[at], cells[next])) next--;
      turns.push(c(cells[next]));
      at = next;
    }
    return turns;
  }
  function reachFrom(cell) {
    const steps = new Float32Array(i.length).fill(1 / 0);
    const open = [cell];
    steps[cell] = 0;
    for (let k = 0; k < open.length; k++) {
      const at = open[k];
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const next = at + dz * f0 + dx;
          const far = steps[at] + (dx && dz ? 1.4142 : 1);
          if (i[next] || far >= steps[next] || (dx && dz && (i[at + dx] || i[at + dz * f0]))) continue;
          steps[next] = far;
          open.push(next);
        }
    }
    return steps;
  }
  function stairEnds() {
    return (ends ||= floors.ends.map(({ stair, s, floor }) => {
      const { x, z } = stair.at(s, new K());
      stand(floor);
      const cell = u(x, z);
      return { cell, steps: reachFrom(cell) };
    }));
  }
  const routeTools = {
    cellOf: (level, pos) => (stand(level), u(pos.x, pos.z)),
    cellAt: (pos) => l(pos.x, pos.z),
    endCell: (end) => stairEnds()[end].cell,
    distance: (end, cell) => stairEnds()[end].steps[cell] * $s,
    corners: (level, from, to) => (stand(level), from === to ? [c(to)] : corners(from, to)),
  };
  function blockUnreachable(start) {
    if (start < 0) return;
    const reached = new Uint8Array(i.length);
    const open = [start];
    reached[start] = 1;
    while (open.length) {
      const at = open.pop();
      for (const next of [at - 1, at + 1, at - f0, at + f0])
        if (!i[next] && !reached[next]) {
          reached[next] = 1;
          open.push(next);
        }
    }
    for (let at = 0; at < i.length; at++) if (!reached[at]) i[at] = 1;
  }
  function l(M, _) {
    let T = Math.floor((M - Ll) / $s),
      w = Math.floor((_ - ru) / $s);
    return T < 0 || w < 0 || T >= f0 || w >= co ? -1 : w * f0 + T;
  }
  function c(M) {
    return new K(Ll + ((M % f0) + 0.5) * $s, base, ru + (Math.floor(M / f0) + 0.5) * $s);
  }
  function u(M, _) {
    let T = Math.floor((M - Ll) / $s),
      w = Math.floor((_ - ru) / $s);
    if (((T = Math.max(0, Math.min(f0 - 1, T))), (w = Math.max(0, Math.min(co - 1, w))), !i[w * f0 + T]))
      return w * f0 + T;
    for (let S = 1; S <= 12; S++) {
      let R = -1,
        z = 1e9;
      for (let I = -S; I <= S; I++)
        for (let L = -S; L <= S; L++) {
          if (Math.max(Math.abs(L), Math.abs(I)) !== S) continue;
          let U = T + L,
            k = w + I;
          if (!(U < 0 || k < 0 || U >= f0 || k >= co) && !i[k * f0 + U]) {
            let C = L * L + I * I;
            C < z && ((z = C), (R = k * f0 + U));
          }
        }
      if (R >= 0) return R;
    }
    return -1;
  }
  function f(M, _) {
    let T = M % f0,
      w = Math.floor(M / f0),
      S = _ % f0,
      R = Math.floor(_ / f0),
      z = Math.abs(S - T),
      I = Math.abs(R - w),
      L = T < S ? 1 : -1,
      U = w < R ? 1 : -1,
      k = z - I;
    for (let C = 0; C < 600; C++) {
      if (i[w * f0 + T]) return !1;
      if (T === S && w === R) return !0;
      let A = 2 * k;
      if (A > -I && A < z) {
        if (i[w * f0 + T + L] || i[(w + U) * f0 + T]) return !1;
        ((k += z - I), (T += L), (w += U));
      } else A > -I ? ((k -= I), (T += L)) : ((k += z), (w += U));
    }
    return !1;
  }
  let h,
    p,
    d,
    m,
    x = 0,
    v = [],
    y = [];
  function fitGrid() {
    const { minX, maxX, minZ, maxZ } = area.grid;
    Ll = minX;
    ru = minZ;
    f0 = Math.round((maxX - minX) / $s);
    co = Math.round((maxZ - minZ) / $s);
    const cells = f0 * co;
    h = new Float32Array(cells);
    p = new Int32Array(cells);
    d = new Uint32Array(cells);
    m = new Uint32Array(cells);
    x = 0;
    t = !0;
    o.bounds.min.fromArray(area.bounds.min);
    o.bounds.max.fromArray(area.bounds.max);
  }
  function b(M, _) {
    let T = v.length;
    for (v.push(M), y.push(_); T > 0;) {
      let w = (T - 1) >> 1;
      if (y[w] <= _) break;
      ((v[T] = v[w]), (y[T] = y[w]), (T = w));
    }
    ((v[T] = M), (y[T] = _));
  }
  function g() {
    let M = v[0],
      _ = v.pop(),
      T = y.pop(),
      w = v.length;
    if (w) {
      let S = 0;
      for (;;) {
        let R = 2 * S + 1;
        if (R >= w || (R + 1 < w && y[R + 1] < y[R] && R++, y[R] >= T)) break;
        ((v[S] = v[R]), (y[S] = y[R]), (S = R));
      }
      ((v[S] = _), (y[S] = T));
    }
    return M;
  }
  function E(M, _) {
    (x++, (v.length = 0), (y.length = 0));
    let T = _ % f0,
      w = Math.floor(_ / f0),
      S = (I) => {
        let L = Math.abs((I % f0) - T),
          U = Math.abs(Math.floor(I / f0) - w);
        return L + U + (1.4142 - 2) * Math.min(L, U);
      };
    ((h[M] = 0), (d[M] = x), (p[M] = -1), b(M, S(M)));
    let R = 0;
    for (; v.length;) {
      let I = g();
      if (I === _) break;
      if (m[I] === x) continue;
      if (((m[I] = x), ++R > (area.pathLimit || 9e3))) return null;
      let L = I % f0,
        U = Math.floor(I / f0);
      for (let k = -1; k <= 1; k++)
        for (let C = -1; C <= 1; C++) {
          if (!C && !k) continue;
          let A = L + C,
            F = U + k;
          if (A < 0 || F < 0 || A >= f0 || F >= co) continue;
          let H = F * f0 + A;
          if (i[H] || m[H] === x || (C && k && (i[U * f0 + A] || i[F * f0 + L]))) continue;
          let N = h[I] + (C && k ? 1.4142 : 1);
          (d[H] !== x || N < h[H]) && ((h[H] = N), (d[H] = x), (p[H] = I), b(H, N + S(H)));
        }
    }
    if (d[_] !== x) return null;
    let z = [];
    for (let I = _; I !== -1; I = p[I]) z.push(I);
    return (z.reverse(), z);
  }
  fitGrid();
  return o;
}
function x_(n) {
  return n.isVector3 ? n.clone() : new K(n[0], n[1], n[2]);
}
var hv = {};
ar(hv, { PROP_SIZES: () => Yi, create: () => fv, register: () => Si, showcase: () => Tk });
var Yi = {
    container20: [6.06, 2.59, 2.44, "paint_red", "metal"],
    container40: [12.19, 2.59, 2.44, "paint_blue", "metal"],
    container40hc: [12.19, 2.9, 2.44, "paint_green", "metal"],
    jersey_barrier: [3, 0.81, 0.6, "concrete", "concrete"],
    light_mast: [0.5, 14, 0.5, "steel_galv", "metal"],
    fence_panel: [3, 2.4, 0.08, "chainlink", "metal"],
    guard_booth: [2.6, 2.7, 2.2, "paint_white", "metal"],
    gate_arm: [5, 1.1, 0.3, "hazard_stripes", "metal"],
    bollard_mooring: [0.7, 0.6, 0.7, "steel_dark", "metal"],
    bollard_post: [0.17, 1, 0.17, "paint_yellow", "metal"],
    relay_node: [1.2, 2.4, 0.8, "paint_grey", "metal"],
    shelf_rack: [2.7, 4.2, 1.1, "paint_orange", "metal"],
    stairs_metal: [3, 2.6, 1, "diamond_plate", "metal"],
    catwalk: [3, 1.1, 1.2, "diamond_plate", "metal"],
    reefer_unit: [0.5, 2.3, 2.3, "paint_white", "metal"],
    barrel: [0.6, 0.9, 0.6, "paint_blue", "metal"],
    pallet: [1.2, 0.144, 1, "wood_pallet", "wood"],
    pallet_stack: [1.2, 1.15, 1, "wood_pallet", "wood"],
    crate_wood: [1.1, 1, 0.9, "wood_pallet", "wood"],
    crate_stack: [1.2, 1.9, 1, "wood_pallet", "wood"],
    ibc_tote: [1.2, 1.16, 1, "plastic_grey", "metal"],
    forklift: [3.4, 2.2, 1.25, "paint_yellow", "metal"],
    cable_reel: [1.3, 1.3, 0.8, "wood_dark", "wood"],
    tire_stack: [0.8, 1, 0.8, "tire", "rubber"],
    dumpster: [1.9, 1.35, 1.1, "paint_green", "metal"],
    generator: [2.2, 1.4, 1, "paint_yellow", "metal"],
    jerry_can: [0.35, 0.47, 0.17, "paint_green", "metal"],
    traffic_cone: [0.36, 0.7, 0.36, "plastic_red", "rubber"],
    gas_cylinders: [0.9, 1.6, 0.5, "steel_dark", "metal"],
    tarp_cargo: [2.4, 1.5, 1.4, "tarp", "dirt"],
    sandbags: [2, 0.9, 0.6, "tarp", "dirt"],
    toolbox_cart: [0.9, 0.95, 0.5, "plastic_red", "metal"],
    floodlight_stand: [1, 2.2, 1, "paint_yellow", "metal"],
    cardboard_boxes: [1, 0.8, 0.8, "cardboard", "wood"],
    pipe_stack: [6, 0.9, 1.2, "steel_rust", "metal"],
    sign_post: [0.6, 2.4, 0.08, "paint_white", "metal"],
  },
  uv = {};
function Si(n, e) {
  uv[n] = e;
}
function fv(n) {
  return {
    names: () => Object.keys(Yi),
    has: (e) => !!Yi[e],
    build(e, t = {}) {
      if (uv[e])
        try {
          let o = uv[e](n, t);
          if (o) return ((o.userData.prop = e), o);
        } catch (o) {
          console.error(`[props] builder "${e}" threw`, o);
        }
      let i = Yi[e] || [1, 1, 1, "concrete", "concrete"];
      Yi[e] || console.warn(`[props] unknown prop "${e}"`);
      let s = new At();
      return (
        s.add(ns(ot(i[0], i[1], i[2], "bottom"), n.mats.get(i[3]))),
        (s.userData.colliders = [{ min: [-i[0] / 2, 0, -i[2] / 2], max: [i[0] / 2, i[1], i[2] / 2], surface: i[4] }]),
        (s.userData.size = [i[0], i[1], i[2]]),
        (s.userData.prop = e),
        s
      );
    },
  };
}
function Tk(n) {
  let e = n.params.names ? n.params.names.split(",") : Object.keys(Yi),
    t = 0,
    i = 0,
    s = 0,
    o = 0;
  for (let a of e) {
    let l = n.props.build(a, { seed: 7, doors: a.startsWith("container") ? 0.6 : 0 }),
      c = l.userData.size || Yi[a] || [1, 1, 1];
    (t + c[0] > 26 && ((t = 0), (i += s + 1.5), (s = 0)),
      l.position.set(t + c[0] / 2, 0, i),
      n.scene.add(l),
      (t += c[0] + 1),
      (s = Math.max(s, c[2])),
      (o = Math.max(o, t)));
  }
  let r = Math.min(o, 26) / 2;
  return { cam: [r - 4, 2.2, i + s + 6], target: [r, 1, i / 2] };
}
function Fl(n) {
  let e = ((n | 0) * 2654435761) | 0;
  return () => {
    e = (e + 1831565813) | 0;
    let t = Math.imul(e ^ (e >>> 15), 1 | e);
    return ((t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t), ((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}
function dg(n, e) {
  let t = Math.sin(n * 127.1 + e * 311.7) * 43758.5453;
  return t - Math.floor(t);
}
function Jn(n, e) {
  let t = Math.floor(n),
    i = Math.floor(e),
    s = n - t,
    o = e - i,
    r = s * s * (3 - 2 * s),
    a = o * o * (3 - 2 * o),
    l = dg(t, i),
    c = dg(t + 1, i),
    u = dg(t, i + 1),
    f = dg(t + 1, i + 1);
  return l + (c - l) * r + (u - l) * a + (l - c - u + f) * r * a;
}
var Ak = (n) => Math.max(0, Math.min(1, n)),
  H0 = (n, e, t) => {
    let i = Ak((t - n) / (e - n));
    return i * i * (3 - 2 * i);
  },
  Qr = (n, e, t) => [n[0] + (e[0] - n[0]) * t, n[1] + (e[1] - n[1]) * t, n[2] + (e[2] - n[2]) * t];
function y_(n, e, t, i = 0.01, s = "center") {
  i = Math.max(5e-4, Math.min(i, n / 2 - 1e-4, e / 2 - 1e-4, t / 2 - 1e-4));
  let o = n / 2,
    r = e / 2,
    a = t / 2,
    l = new Float32Array(72),
    c = new Float32Array(72),
    u = new Float32Array(48),
    f = (v, y, b, g) => ((v > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (b > 0 ? 4 : 0)) * 3 + g;
  for (let v of [-1, 1])
    for (let y of [-1, 1])
      for (let b of [-1, 1]) {
        let g = [
            [v * o, y * (r - i), b * (a - i)],
            [v * (o - i), y * r, b * (a - i)],
            [v * (o - i), y * (r - i), b * a],
          ],
          E = [
            [v, 0, 0],
            [0, y, 0],
            [0, 0, b],
          ];
        for (let M = 0; M < 3; M++) {
          let _ = f(v, y, b, M);
          (l.set(g[M], _ * 3),
            c.set(E[M], _ * 3),
            M === 0
              ? ((u[_ * 2] = g[M][2]), (u[_ * 2 + 1] = g[M][1]))
              : M === 1
                ? ((u[_ * 2] = g[M][0]), (u[_ * 2 + 1] = g[M][2]))
                : ((u[_ * 2] = g[M][0]), (u[_ * 2 + 1] = g[M][1])));
        }
      }
  let h = [],
    p = (v, y, b) => {
      let g = l[v * 3],
        E = l[v * 3 + 1],
        M = l[v * 3 + 2],
        _ = l[y * 3] - g,
        T = l[y * 3 + 1] - E,
        w = l[y * 3 + 2] - M,
        S = l[b * 3] - g,
        R = l[b * 3 + 1] - E,
        z = l[b * 3 + 2] - M,
        I = T * z - w * R,
        L = w * S - _ * z,
        U = _ * R - T * S,
        k = g + (_ + S) / 3,
        C = E + (T + R) / 3,
        A = M + (w + z) / 3;
      I * k + L * C + U * A >= 0 ? h.push(v, y, b) : h.push(v, b, y);
    },
    d = (v, y, b, g) => {
      (p(v, y, b), p(v, b, g));
    },
    m = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let v of [-1, 1])
    (d(...m.map(([y, b]) => f(v, y, b, 0))),
      d(...m.map(([y, b]) => f(y, v, b, 1))),
      d(...m.map(([y, b]) => f(y, b, v, 2))));
  for (let v of [-1, 1])
    for (let y of [-1, 1])
      (d(f(-1, v, y, 1), f(1, v, y, 1), f(1, v, y, 2), f(-1, v, y, 2)),
        d(f(v, -1, y, 0), f(v, 1, y, 0), f(v, 1, y, 2), f(v, -1, y, 2)),
        d(f(v, y, -1, 0), f(v, y, 1, 0), f(v, y, 1, 1), f(v, y, -1, 1)));
  for (let v of [-1, 1]) for (let y of [-1, 1]) for (let b of [-1, 1]) p(f(v, y, b, 0), f(v, y, b, 1), f(v, y, b, 2));
  let x = new pt();
  return (
    x.setAttribute("position", new nt(l, 3)),
    x.setAttribute("normal", new nt(c, 3)),
    x.setAttribute("uv", new nt(u, 2)),
    x.setIndex(h),
    s === "bottom" && x.translate(0, e / 2, 0),
    x
  );
}
function b_(n, e, t, i, s, o) {
  let r = 0;
  for (let a = t; a < i; a += 9) {
    let l = n[a + 3] - n[a],
      c = n[a + 4] - n[a + 1],
      u = n[a + 5] - n[a + 2],
      f = n[a + 6] - n[a],
      h = n[a + 7] - n[a + 1],
      p = n[a + 8] - n[a + 2],
      d = c * p - u * h,
      m = u * f - l * p,
      x = l * h - c * f;
    r +=
      d * ((n[a] + n[a + 3] + n[a + 6]) / 3 - s[0]) +
      m * ((n[a + 1] + n[a + 4] + n[a + 7]) / 3 - s[1]) +
      x * ((n[a + 2] + n[a + 5] + n[a + 8]) / 3 - s[2]);
  }
  if (r < 0 != !!o)
    for (let a = t; a < i; a += 9) {
      for (let c = 0; c < 3; c++) {
        let u = n[a + 3 + c];
        ((n[a + 3 + c] = n[a + 6 + c]), (n[a + 6 + c] = u));
      }
      let l = (a / 3) * 2;
      for (let c = 0; c < 2; c++) {
        let u = e[l + 2 + c];
        ((e[l + 2 + c] = e[l + 4 + c]), (e[l + 4 + c] = u));
      }
    }
}
function Fa(n, e, t, { closed: i = !1, center: s = null, inward: o = !1, caps: r = !1 } = {}) {
  let a = [],
    l = [],
    c = n.length,
    u = i ? c : c - 1,
    f = [0];
  for (let x = 0; x < u; x++) {
    let v = n[x],
      y = n[(x + 1) % c];
    f.push(f[x] + Math.hypot(y[0] - v[0], y[1] - v[1]));
  }
  for (let x = 0; x < e.length - 1; x++) {
    let v = e[x],
      y = e[x + 1];
    for (let b = 0; b < u; b++) {
      let g = n[b],
        E = n[(b + 1) % c],
        M = t(g[0], g[1], v, x),
        _ = t(E[0], E[1], v, x),
        T = t(E[0], E[1], y, x + 1),
        w = t(g[0], g[1], y, x + 1);
      (a.push(...M, ..._, ...T, ...M, ...T, ...w),
        l.push(f[b], v, f[b + 1], v, f[b + 1], y, f[b], v, f[b + 1], y, f[b], y));
    }
  }
  let h = a.length,
    p = null,
    d = () => {
      if (s) return s;
      if (!p) {
        p = [0, 0, 0];
        for (let v = 0; v < h; v += 3) ((p[0] += a[v]), (p[1] += a[v + 1]), (p[2] += a[v + 2]));
        let x = 3 / h;
        ((p[0] *= x), (p[1] *= x), (p[2] *= x));
      }
      return p;
    };
  if ((b_(a, l, 0, h, d(), o), r && i)) {
    let x = 0,
      v = 0;
    for (let y of n) ((x += y[0]), (v += y[1]));
    ((x /= c), (v /= c));
    for (let y of [0, e.length - 1]) {
      let b = a.length,
        g = e[y],
        E = t(x, v, g, y);
      for (let M = 0; M < c; M++) {
        let _ = n[M],
          T = n[(M + 1) % c];
        (a.push(...E, ...t(_[0], _[1], g, y), ...t(T[0], T[1], g, y)), l.push(x, v, _[0], _[1], T[0], T[1]));
      }
      b_(a, l, b, a.length, d(), o);
    }
  }
  let m = new pt();
  return (
    m.setAttribute("position", new nt(new Float32Array(a), 3)),
    m.setAttribute("uv", new nt(new Float32Array(l), 2)),
    m.computeVertexNormals(),
    m
  );
}
function Rk(n, e, t, i, s) {
  let o = n % e;
  o < 0 && (o += e);
  let r = e - i - 2 * s;
  return o <= i ? 0 : o < i + s ? (-t * (o - i)) / s : o <= i + s + r ? -t : -t * (1 - (o - i - s - r) / s);
}
function sh(n, e, t, i, s, o, r = n) {
  let a = t - s - 2 * o,
    l = [0, s, s + o, s + o + a],
    c = [n],
    u = Math.floor((n - r) / t) - 1,
    f = Math.ceil((e - r) / t) + 1;
  for (let h = u; h <= f; h++)
    for (let p of l) {
      let d = r + h * t + p;
      d > n + 1e-4 && d < e - 1e-4 && c.push(d);
    }
  return (c.push(e), c.map((h) => [h, Rk(h - r, t, i, s, o)]));
}
function Ar(n, e, t = 5) {
  let i = [],
    s = Math.min(n, e) / 2,
    o = n / 2 - s,
    r = e / 2 - s;
  for (let u = 0; u < 4; u++)
    for (let f = 0; f <= t; f++) {
      let h = ((u + f / t) * Math.PI) / 2;
      i.push([Math.cos(h) * s + (u === 0 || u === 3 ? o : -o), Math.sin(h) * s + (u < 2 ? r : -r)]);
    }
  let a = [],
    l = [];
  for (let u = 0; u < i.length; u++) {
    let f = i[u],
      h = i[(u + 1) % i.length];
    (a.push(0, 0, 0, f[0], f[1], 0, h[0], h[1], 0),
      l.push(0.5, 0.5, f[0] / n + 0.5, f[1] / e + 0.5, h[0] / n + 0.5, h[1] / e + 0.5));
  }
  let c = new pt();
  return (
    c.setAttribute("position", new nt(new Float32Array(a), 3)),
    c.setAttribute("uv", new nt(new Float32Array(l), 2)),
    c.computeVertexNormals(),
    c
  );
}
function D0(n, e) {
  return new w0(n, e);
}
function oh(n, e) {
  let t = new w0(n, e),
    i = t.attributes.uv;
  for (let s = 0; s < i.count; s++) i.setXY(s, i.getX(s) * n, i.getY(s) * e);
  return t;
}
function Ck(n) {
  let e = n.index ? n.toNonIndexed() : n;
  return (e.computeVertexNormals(), e);
}
function Rr(n, e = 10, t = 6, i = Math.PI * 2, s = 0, o = Math.PI) {
  return new Gi(n, e, t, 0, i, s, o);
}
function vg(n, e = 16) {
  return new yr(
    n.map((t) => new We(t[0], t[1])),
    e,
  );
}
var pg = new _0(),
  ih = new St(),
  M_ = new Je(),
  mg = new K(),
  gg = new K(1, 1, 1);
function ct(n, e = 0, t = 0, i = 0, s = null) {
  return (
    s ? (pg.set(s[0], s[1], s[2]), ih.setFromEuler(pg)) : ih.identity(),
    mg.set(e, t, i),
    M_.compose(mg, ih, gg),
    n.applyMatrix4(M_),
    n
  );
}
function Co(n = 0, e = 0, t = 0, i = null) {
  return (
    i ? (pg.set(i[0], i[1], i[2]), ih.setFromEuler(pg)) : ih.identity(),
    mg.set(n, e, t),
    new Je().compose(mg, ih, gg)
  );
}
var On = class {
  constructor(e) {
    ((this.G = e), (this.buckets = new Map()), (this.stack = []), (this.m = null), (this.defCol = new Map()));
  }
  M(e, t) {
    return this.G.mats.get(e, t);
  }
  push(e) {
    return (this.stack.push(this.m), (this.m = this.m ? this.m.clone().multiply(e) : e.clone()), this);
  }
  pop() {
    return ((this.m = this.stack.pop()), this);
  }
  add(e, t, i, s) {
    this.m && t.applyMatrix4(this.m);
    let o = i || this.defCol.get(e);
    o && Kr(t, o);
    let r = this.buckets.get(e);
    return (r || ((r = { mat: e, geos: [], cast: !s }), this.buckets.set(e, r)), r.geos.push(t), t);
  }
  box(e, t, i, s, o, r, a, l = {}) {
    return this.add(
      e,
      ct(l.r === 0 ? ot(t, i, s) : y_(t, i, s, l.r || Math.min(0.012, Math.min(t, i, s) * 0.25)), o, r, a, l.rot),
      l.col,
    );
  }
  cyl(e, t, i, s, o, r, a, l = {}) {
    let c = vt(t, i, s, l.seg || 12, !!l.open);
    return (l.flat && (c = Ck(c)), this.add(e, ct(c, o, r, a, l.rot), l.col));
  }
  tube(e, t, i, s = {}) {
    return this.add(e, bn(t, i, s.seg || 6, !1, s.tension === void 0 ? 0.5 : s.tension), s.col);
  }
  bar(e, t, i, s, o = {}) {
    let r = new K(i[0] - t[0], i[1] - t[1], i[2] - t[2]),
      a = r.length(),
      l = vt(o.r2 === void 0 ? s : o.r2, s, a, o.seg || 6, !o.caps),
      c = new St().setFromUnitVectors(new K(0, 1, 0), r.normalize());
    return (
      l.applyMatrix4(new Je().compose(new K((t[0] + i[0]) / 2, (t[1] + i[1]) / 2, (t[2] + i[2]) / 2), c, gg)),
      this.add(e, l, o.col)
    );
  }
  beam(e, t, i, s, o, r = {}) {
    let a = new K(i[0] - t[0], i[1] - t[1], i[2] - t[2]),
      l = a.length(),
      c = r.r === 0 ? ot(s, l, o) : y_(s, l, o, r.r || Math.min(s, o) * 0.2),
      u = new St().setFromUnitVectors(new K(0, 1, 0), a.normalize());
    return (
      r.twist && u.multiply(new St().setFromAxisAngle(new K(0, 1, 0), r.twist)),
      c.applyMatrix4(new Je().compose(new K((t[0] + i[0]) / 2, (t[1] + i[1]) / 2, (t[2] + i[2]) / 2), u, gg)),
      this.add(e, c, r.col)
    );
  }
  decal(e, t, i, s, o, r, a) {
    return this.add(e.material, ct(D0(a || t * e.aspect, t), i, s, o, r), null, !0);
  }
  parts() {
    let e = [];
    for (let t of this.buckets.values()) e.push({ mat: t.mat, geo: Jr(t.geos), cast: t.cast });
    return e;
  }
  group(e) {
    return dv(this.parts(), e);
  }
};
function dv(n, e) {
  let t = new At();
  for (let i of n) {
    let s = new ht(i.geo, (e && e.get(i.mat)) || i.mat);
    ((s.castShadow = i.cast), (s.receiveShadow = !0), t.add(s));
  }
  return t;
}
function $i(n, e, t, i) {
  return ((n.userData.size = t), (n.userData.colliders = i), (n.name = e), n);
}
var xg = new WeakMap();
function Ti(n, e, t) {
  let i = xg.get(n.mats);
  i || ((i = new Map()), xg.set(n.mats, i));
  let s = "L|" + e + "|" + JSON.stringify(t || {});
  if (!i.has(s)) {
    let o;
    try {
      o = n.mats.label(e, t || {});
    } catch {
      o = null;
    }
    i.set(s, o && o.material ? o : { material: n.mats.get("paint_white"), aspect: Math.max(1, e.length * 0.6) });
  }
  return i.get(s);
}
function Vn(n, e) {
  let t = xg.get(n.mats);
  t || ((t = new Map()), xg.set(n.mats, t));
  let i = "D|" + e;
  if (!t.has(i)) {
    let s;
    try {
      s = n.mats.decal(e);
    } catch {
      s = null;
    }
    t.set(i, s && s.material ? s : { material: n.mats.get("paint_white"), aspect: 1 });
  }
  return t.get(i);
}
var rh = 2.438,
  T_ = {
    container20: { type: "22G1", gross: "30,480", tare: "2,230", net: "28,250", cu: "33.2", def: "red" },
    container40: { type: "42G1", gross: "32,500", tare: "3,750", net: "28,750", cu: "67.7", def: "blue" },
    container40hc: { type: "45G1", gross: "32,500", tare: "3,940", net: "28,560", cu: "76.3", def: "green" },
  },
  yg = ["SLTU 482915 7", "HBMU 307144 2", "NRDU 665201 9", "OKTU 119873 4", "VSLU 850362 1", "TQLU 274590 6"],
  __ = ["logo_a", "logo_b", "logo_c", "logo_d"],
  pv = ["red", "blue", "green", "yellow", "orange", "white", "grey", "teal"],
  E0 = { body: !0 },
  kk = 6,
  w_ = new Map(),
  E_ = 0.178,
  n1 = 0.118,
  S_ = 0.162,
  Xo = { P: 0.278, d: 0.036, fo: 0.072, sl: 0.068 },
  bg = { P: 0.209, d: 0.02, fo: 0.09, sl: 0.03 },
  Mg = { P: 0.25, d: 0.042, fo: 0.07, sl: 0.06 };

