/* Procedural 3D models, one per résumé entry. No model files: everything is built from three.js primitives.
   Each builder returns { group, update(t) }, faces +z and fits roughly inside a unit sphere. */
window.Models = (function () {
  const T = window.THREE;
  const IVORY = "#ddd6c6", INK = "#1b2338", INK2 = "#2a3553", STEEL = "#8b97b5";

  // ---------- helpers ----------
  // Every lit material has a map and an emissive map (a white pixel by default). That keeps them all on ONE
  // shader program, which is what makes the first load fast: each extra variant costs ~0.5 s to compile.
  const WHITE = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat); WHITE.needsUpdate = true;
  const mats = new Map();
  function mat(color, o) {
    o = o || {};
    const key = color + JSON.stringify(o);
    if (!o.own && mats.has(key)) return mats.get(key);
    const m = new T.MeshStandardMaterial({
      color, metalness: o.m === undefined ? 0.15 : o.m, roughness: o.r === undefined ? 0.45 : o.r,
      emissive: o.e || "#000000", emissiveIntensity: o.ei === undefined ? 1 : o.ei,
      transparent: o.a !== undefined, opacity: o.a === undefined ? 1 : o.a,
      depthWrite: o.a === undefined, map: WHITE, emissiveMap: WHITE,
    });
    studio(m);
    if (!o.own) mats.set(key, m);
    return m;
  }
  // Reflections of a small photo studio (key, fill and side soft boxes), computed by formula in view space.
  // A baked environment map looks similar but takes about a second longer to start.
  function hook(sh) {
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", `
      float lamp(vec3 d, vec3 l, float size, float soft){ return smoothstep(size - soft, size + soft, dot(d, l)) / (1.0 + soft * 2.5); }
      vec3 studioLight(vec3 d, float r){
        float s = 0.05 + r * 0.55;
        vec3 c = mix(vec3(0.05, 0.06, 0.10), vec3(0.24, 0.27, 0.38), smoothstep(-0.7, 0.9, d.y));
        c += vec3(1.0, 0.94, 0.84) * 2.3 * lamp(d, vec3(0.267, 0.891, 0.367), 0.86, s);
        c += vec3(0.62, 0.76, 1.0) * 1.3 * lamp(d, vec3(-0.913, 0.183, 0.365), 0.88, s);
        c += vec3(1.0, 0.66, 0.54) * 0.9 * lamp(d, vec3(0.913, -0.091, 0.397), 0.90, s);
        return c;
      }
      void main() {`).replace("#include <lights_fragment_end>", "radiance += studioLight(reflect(-geometry.viewDir, geometry.normal), material.specularRoughness);\n#include <lights_fragment_end>");
  }
  const studio = (m) => { m.onBeforeCompile = hook; return m; };
  const glow = (c, i, own) => mat(c, { e: c, ei: i === undefined ? 0.9 : i, r: 0.4, m: 0, own });
  function put(parent, geo, material, p, r, s) {
    const m = new T.Mesh(geo, material);
    if (p) m.position.set(p[0], p[1], p[2]);
    if (r) m.rotation.set(r[0], r[1], r[2]);
    if (s) typeof s === "number" ? m.scale.setScalar(s) : m.scale.set(s[0], s[1], s[2]);
    parent.add(m);
    return m;
  }
  function group(parent, p, r) {
    const g = new T.Group();
    if (p) g.position.set(p[0], p[1], p[2]);
    if (r) g.rotation.set(r[0], r[1], r[2]);
    if (parent) parent.add(g);
    return g;
  }
  function rrect(w, h, r, S) {
    const s = new (S || T.Shape)(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function extrude(shape, d, b) {
    const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return g;
  }
  const slab = (w, h, d, r, b) => { b = b === undefined ? 0.02 : b; return extrude(rrect(w - 2 * b, h - 2 * b, r === undefined ? 0.08 : r), d, b); };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (r1, r2, h, n) => new T.CylinderGeometry(r1, r2, h, n || 28);
  const ball = (r, n) => new T.SphereGeometry(r, n || 20, (n || 20) >> 1);
  const torus = (r, t, arc) => new T.TorusGeometry(r, t, 10, 40, arc || Math.PI * 2);
  const tube = (pts, r, n) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), n || 32, r, 8);
  function tex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    return t;
  }
  // A picture that is partly self-lit so it stays readable at any angle.
  const screen = (map, ei) => { const m = studio(new T.MeshStandardMaterial({ map, color: "#dadada", emissive: "#ffffff", emissiveMap: map, emissiveIntensity: ei === undefined ? 0.16 : ei, roughness: 0.75, metalness: 0 })); return m; };
  const tick = (() => { const s = new T.Shape(); s.moveTo(-0.5, 0.02); s.lineTo(-0.34, 0.18); s.lineTo(-0.12, -0.04); s.lineTo(0.36, 0.44); s.lineTo(0.52, 0.28); s.lineTo(-0.12, -0.36); s.closePath(); return s; })();
  const wave = (x) => 0.5 - 0.5 * Math.cos(x);          // 0..1..0
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

  const B = {};

  // ---------- projects ----------
  // Jira ticket → evidence → approved Confluence page.
  B["proj-docsync"] = () => {
    const g = group();
    const ticket = tex(256, 320, (c, w, h) => {
      c.fillStyle = "#dfe8fb"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#2f6bff"; c.fillRect(0, 0, w, 46);
      c.fillStyle = "#fff"; c.fillRect(20, 17, 96, 12);
      c.fillStyle = "#31415f"; c.fillRect(20, 70, 180, 14); c.fillRect(20, 94, 130, 14);
      c.fillStyle = "#a9b8d6"; [136, 158, 180, 226, 248, 270].forEach((y, i) => c.fillRect(20, y, 210 - (i % 3) * 38, 9));
    });
    const page = tex(320, 420, (c, w, h) => {
      c.fillStyle = "#f3eee3"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#26324d"; c.fillRect(28, 34, 190, 20);
      c.fillStyle = "#b9b4a8"; [80, 100, 120, 330, 350, 370].forEach((y, i) => c.fillRect(28, y, 262 - (i % 3) * 44, 9));
      c.fillStyle = "#f7c9c0"; c.fillRect(20, 152, 280, 58);
      c.fillStyle = "#b8432f"; c.fillRect(34, 168, 210, 9); c.fillRect(34, 186, 160, 9);
      c.fillStyle = "#b8ecd6"; c.fillRect(20, 222, 280, 78);
      c.fillStyle = "#0f7a5c"; [240, 259, 278].forEach((y, i) => c.fillRect(34, y, 236 - i * 36, 9));
    });
    const a = group(g, [-0.62, 0.16, 0.12], [0, 0.32, 0.03]);
    put(a, slab(0.7, 0.88, 0.07, 0.06), mat("#2f6bff", { r: 0.35 }));
    put(a, new T.PlaneGeometry(0.62, 0.79), screen(ticket), [0, 0, 0.038]);
    const b = group(g, [0.42, -0.02, -0.1], [0, -0.22, 0]);
    put(b, slab(0.98, 1.3, 0.09, 0.07), mat(INK2, { r: 0.35, m: 0.4 }));
    put(b, new T.PlaneGeometry(0.88, 1.18), screen(page), [0, 0, 0.048]);
    const badge = group(g, [0.86, -0.56, 0.24]);
    put(badge, cyl(0.24, 0.24, 0.08, 36), mat("#1fb88a", { e: "#0c6e50", r: 0.3 }), null, [Math.PI / 2, 0, 0]);
    put(badge, torus(0.24, 0.025), mat(IVORY, { m: 0.5, r: 0.25 }), [0, 0, 0.03]);
    put(badge, extrude(tick, 0.05, 0), mat("#ffffff", { e: "#ffffff", ei: 0.5 }), [0, -0.01, 0.06], null, 0.26);
    const pts = [[-0.62, 0.62, 0.2], [-0.35, 0.92, 0.32], [0.12, 0.95, 0.3], [0.42, 0.7, 0.1]];
    put(g, tube(pts, 0.014), mat("#7fa4ff", { e: "#4c7dff", ei: 0.8 }));
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const dots = [0, 1, 2].map(() => put(g, ball(0.05, 14), glow("#9dbbff", 1)));
    return { group: g, update(t) {
      dots.forEach((d, i) => { const u = (t * 0.28 + i / 3) % 1; curve.getPoint(u, d.position); d.scale.setScalar(0.4 + Math.sin(Math.PI * u) * 0.9); });
      badge.scale.setScalar(1 + 0.12 * Math.pow(wave(t * 1.76), 6)); badge.rotation.y = Math.sin(t * 0.9) * 0.35;
      a.position.y = 0.16 + Math.sin(t * 0.9) * 0.03; b.position.y = -0.02 + Math.sin(t * 0.9 + 1.4) * 0.03;
    } };
  };

  // Light box with a stylised chest X-ray, a scan bar and a marked region.
  B["proj-medvqa"] = () => {
    const g = group();
    const xray = tex(420, 420, (c, w, h) => {
      const bg = c.createRadialGradient(210, 200, 20, 210, 210, 260);
      bg.addColorStop(0, "#1d4a55"); bg.addColorStop(1, "#061218"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.lineCap = "round"; c.shadowColor = "#a8f3ea"; c.shadowBlur = 10;
      c.fillStyle = "rgba(4,14,20,0.75)";
      [[-1], [1]].forEach(([s]) => { c.beginPath(); c.moveTo(210 + s * 28, 96); c.bezierCurveTo(210 + s * 100, 70, 210 + s * 158, 200, 210 + s * 146, 312); c.bezierCurveTo(210 + s * 110, 290, 210 + s * 60, 300, 210 + s * 34, 316); c.closePath(); c.fill(); });
      c.strokeStyle = "rgba(196,246,240,0.72)";
      for (let i = 0; i < 8; i++) { const y = 92 + i * 28, x = 96 + Math.sin((i + 1) / 9 * Math.PI) * 70; c.lineWidth = 8 - i * 0.35; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(210 + s * 18, y); c.bezierCurveTo(210 + s * x * 0.6, y - 22, 210 + s * x, y + 6, 210 + s * (x - 8), y + 40); c.stroke(); }); }
      c.fillStyle = "rgba(222,250,246,0.85)"; for (let i = 0; i < 13; i++) { c.beginPath(); c.ellipse(210, 58 + i * 25, 15, 9, 0, 0, 7); c.fill(); }
      c.lineWidth = 11; c.strokeStyle = "rgba(210,248,243,0.8)"; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(210 + s * 20, 74); c.quadraticCurveTo(210 + s * 90, 44, 210 + s * 158, 66); c.stroke(); });
      c.fillStyle = "rgba(190,240,234,0.35)"; c.beginPath(); c.ellipse(238, 262, 58, 48, 0.5, 0, 7); c.fill();
    });
    put(g, slab(1.56, 1.56, 0.16, 0.12, 0.03), mat(INK, { m: 0.6, r: 0.3 }));
    put(g, new T.PlaneGeometry(1.36, 1.36), screen(xray, 0.75), [0, 0, 0.083]);
    [-0.5, 0.5].forEach((x) => put(g, slab(0.22, 0.12, 0.2, 0.03), mat(STEEL, { m: 0.85, r: 0.25 }), [x, 0.8, 0]));
    const bar = put(g, box(1.4, 0.022, 0.03), glow("#5ed3be", 1.6), [0, 0, 0.13]);
    const veil = put(g, new T.PlaneGeometry(1.36, 0.3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: "#5ed3be", opacity: 0.22, map: tex(4, 64, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#000"); q.addColorStop(1, "#fff"); c.fillStyle = q; c.fillRect(0, 0, w, h); }) }), [0, 0, 0.11]);
    const roi = group(g, [0.34, -0.12, 0.15]);
    const rm = glow("#f2b661", 1.1);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { put(roi, box(0.1, 0.02, 0.02), rm, [sx * 0.17, sy * 0.21, 0]); put(roi, box(0.02, 0.1, 0.02), rm, [sx * 0.21, sy * 0.17, 0]); });
    const gauge = group(g, [0, -0.98, 0.04]);
    put(gauge, slab(1.2, 0.12, 0.1, 0.05), mat(INK2, { m: 0.4 }));
    const fill = put(gauge, box(1, 0.05, 0.03), glow("#5ed3be", 0.9), [0, 0, 0.055]);
    return { group: g, update(t) {
      const y = Math.cos(t * 0.9) * 0.62; bar.position.y = y; veil.scale.y = Math.sin(t * 0.9) > 0 ? -1 : 1; veil.position.y = y + (Math.sin(t * 0.9) > 0 ? 0.15 : -0.15); veil.material.side = T.DoubleSide;
      roi.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4));
      const k = 0.45 + 0.4 * wave(t * 0.7); fill.scale.x = k; fill.position.x = -0.5 + k / 2;
    } };
  };

  // Extinguisher beside a live flame.
  B["proj-firesafe"] = () => {
    const g = group();
    const e = group(g, [-0.3, -0.08, 0], [0, 0.35, 0]);
    const red = mat("#d3261f", { m: 0.35, r: 0.22 }), steel = mat(STEEL, { m: 0.9, r: 0.22 }), dark = mat("#14181f", { r: 0.5 });
    const prof = [[0, -0.86], [0.3, -0.86], [0.34, -0.82], [0.34, 0.26], [0.31, 0.4], [0.2, 0.52], [0.1, 0.56], [0.1, 0.62], [0, 0.62]].map((p) => new T.Vector2(p[0], p[1]));
    put(e, new T.LatheGeometry(prof, 40), red);
    put(e, cyl(0.346, 0.346, 0.42, 40), mat(IVORY, { r: 0.6 }), [0, -0.18, 0]);
    put(e, cyl(0.349, 0.349, 0.07, 40), mat("#f2b661", { r: 0.5 }), [0, -0.02, 0]);
    put(e, cyl(0.35, 0.35, 0.05, 40), dark, [0, -0.86, 0]);
    put(e, cyl(0.1, 0.1, 0.12), steel, [0, 0.66, 0]);
    put(e, slab(0.5, 0.07, 0.1, 0.03), dark, [0.12, 0.74, 0], [0, 0, 0.12]);
    const lever = put(e, slab(0.52, 0.06, 0.1, 0.03), dark, [0.12, 0.88, 0], [0, 0, 0.26]);
    put(e, torus(0.07, 0.014), steel, [-0.14, 0.76, 0.06]);
    put(e, cyl(0.08, 0.08, 0.05), steel, [0, 0.66, 0.11], [Math.PI / 2, 0, 0]);
    put(e, cyl(0.06, 0.06, 0.055), mat("#5ed3be", { e: "#2a8a78" }), [0, 0.66, 0.113], [Math.PI / 2, 0, 0]);
    put(e, tube([[-0.06, 0.66, 0], [-0.36, 0.64, 0.04], [-0.48, 0.3, 0.1], [-0.42, -0.2, 0.16], [-0.38, -0.42, 0.18]], 0.035), dark);
    put(e, cyl(0.04, 0.09, 0.22), dark, [-0.375, -0.52, 0.18]);
    const f = group(g, [0.56, -0.62, 0.16]);
    const flameGeo = new T.LatheGeometry([[0, -0.3], [0.17, -0.26], [0.27, -0.1], [0.25, 0.12], [0.15, 0.4], [0.06, 0.62], [0, 0.78]].map((p) => new T.Vector2(p[0], p[1])), 18);
    const flames = [["#ff5a1f", 1, 0, 0, 0.75], ["#ff8a2a", 0.72, 0.13, 0.1, 0.9], ["#ffb13d", 0.62, -0.14, 0.12, 0.95], ["#ffe08a", 0.46, 0, 0.2, 1.1]].map(([c, s, x, z, ei]) => { const m = put(f, flameGeo, glow(c, ei), [x, 0, z], null, s); m.userData.s = s; return m; });
    put(f, cyl(0.34, 0.4, 0.08), mat("#2c211c", { r: 0.9 }), [0, -0.3, 0.06]);
    const sparks = [0, 1, 2, 3, 4].map(() => put(f, ball(0.022, 8), glow("#ffc46b", 1.4)));
    return { group: g, update(t) {
      flames.forEach((m, i) => { const s = m.userData.s; m.scale.set(s * (1 + 0.07 * Math.sin(t * 7 + i * 2)), s * (1 + 0.16 * Math.sin(t * 5.3 + i * 1.7) + 0.06 * Math.sin(t * 13 + i)), s); m.rotation.z = 0.09 * Math.sin(t * 3.1 + i * 1.3); });
      sparks.forEach((s, i) => { const u = (t * 0.5 + i * 0.21) % 1; s.position.set(Math.sin(i * 2.4 + u * 4) * 0.2, u * 1.3, Math.cos(i * 3.1) * 0.12); s.scale.setScalar(1 - u); });
      lever.rotation.z = 0.26 - 0.08 * wave(t * 1.4);
    } };
  };

  // City block with a cab driving the loop and a pickup pin.
  B["proj-zoomcab"] = () => {
    const g = group(null, null);
    const tilt = group(g, [0, -0.12, 0], [0.5, 0, 0]);
    const map = tex(512, 512, (c, w) => {
      c.fillStyle = "#18213a"; c.fillRect(0, 0, w, w);
      c.fillStyle = "#1f2b4c"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.fillRect(i * 128 + 14, j * 128 + 14, 100, 100);
      c.fillStyle = "#1f4d49"; c.fillRect(270, 142, 100, 100);
      c.strokeStyle = "#3a4873"; c.lineWidth = 34; c.lineJoin = "round"; c.strokeRect(76, 76, 360, 360);
      c.strokeStyle = "#f6c945"; c.lineWidth = 5; c.setLineDash([18, 14]); c.strokeRect(76, 76, 360, 360);
    });
    const base = group(tilt, null, [-Math.PI / 2, 0, 0]);
    put(base, slab(1.86, 1.86, 0.14, 0.14, 0.03), mat(INK2, { m: 0.5, r: 0.35 }));
    put(base, new T.PlaneGeometry(1.72, 1.72), screen(map, 0.5), [0, 0, 0.073]);
    const bl = [mat("#4b5a86", { m: 0.3 }), mat("#6474a6", { m: 0.3 }), mat(IVORY)];
    [[-0.28, -0.26, 0.42, 0], [-0.02, -0.3, 0.62, 1], [-0.3, 0.02, 0.28, 2], [0.28, 0.28, 0.34, 0], [-0.26, 0.3, 0.5, 1], [0.02, 0.32, 0.22, 2]].forEach(([x, z, h, m]) => put(tilt, box(0.19, h, 0.19), bl[m], [x, 0.07 + h / 2, z]));
    const car = group(tilt);
    const yel = mat("#f6c02c", { m: 0.3, r: 0.28 }), dk = mat("#10141f", { r: 0.4 });
    put(car, slab(0.46, 0.13, 0.22, 0.05), yel, [0, 0.12, 0]);
    put(car, slab(0.25, 0.12, 0.19, 0.045), mat("#23304f", { m: 0.6, r: 0.15 }), [-0.02, 0.225, 0]);
    put(car, box(0.2, 0.02, 0.18), yel, [-0.02, 0.29, 0]);
    put(car, box(0.09, 0.045, 0.06), glow("#fff1b8", 0.9), [-0.02, 0.32, 0]);
    [[-0.14, 0.1], [0.14, 0.1], [-0.14, -0.1], [0.14, -0.1]].forEach(([x, z]) => put(car, cyl(0.05, 0.05, 0.05, 16), dk, [x, 0.06, z], [Math.PI / 2, 0, 0]));
    [-0.06, 0.06].forEach((z) => { put(car, ball(0.022, 8), glow("#fff6d8", 1.5), [0.23, 0.13, z]); put(car, ball(0.018, 8), glow("#ff4a3a", 1.2), [-0.23, 0.13, z]); });
    const pin = group(tilt, [0.27, 0.36, -0.12]);
    put(pin, ball(0.15, 22), mat("#f0553f", { r: 0.25, e: "#7a1d12" }), [0, 0.24, 0]);
    put(pin, new T.ConeGeometry(0.125, 0.3, 22), mat("#f0553f", { r: 0.25, e: "#7a1d12" }), [0, 0.05, 0], [Math.PI, 0, 0]);
    put(pin, ball(0.065, 14), mat("#ffffff", { e: "#ffffff", ei: 0.4 }), [0, 0.25, 0.11]);
    const ring = put(tilt, torus(0.14, 0.012), glow("#f0553f", 1, true), [0.27, 0.085, -0.12], [Math.PI / 2, 0, 0]);
    ring.material.transparent = true;
    const L = 0.605;
    return { group: g, update(t) {
      const u = (t * 0.12 % 1) * 4, s = Math.floor(u), k = u - s, a = -L + 2 * L * k;
      const P = [[a, L], [L, -a], [-a, -L], [-L, a]][s];
      car.position.set(P[0], 0.07, P[1]);
      const w = 0.12, dir = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
      car.rotation.y = dir[s] + (k > 1 - w ? (k - 1 + w) / w / 2 * (Math.PI / 2) : k < w ? -(1 - k / w) / 2 * (Math.PI / 2) : 0);
      pin.position.y = 0.36 + 0.06 * Math.sin(t * 2.2);
      const r = (t * 0.7) % 1; ring.scale.setScalar(0.5 + r * 1.1); ring.material.opacity = 1 - r;
    } };
  };

  // Evidence safe with a turning dial and a chain across the front.
  B["proj-evidence"] = () => {
    const g = group();
    const body = mat("#33405f", { m: 0.75, r: 0.32 }), edge = mat("#55658f", { m: 0.85, r: 0.25 }), gold = mat("#d9a441", { m: 0.9, r: 0.25 });
    put(g, slab(1.42, 1.42, 0.8, 0.12, 0.04), body, [0, 0.06, -0.2]);
    put(g, slab(1.16, 1.16, 0.12, 0.09, 0.03), edge, [0, 0.06, 0.24]);
    put(g, slab(1.0, 1.0, 0.05, 0.07, 0.015), body, [0, 0.06, 0.31]);
    [0.36, -0.24].forEach((y) => put(g, cyl(0.05, 0.05, 0.22), gold, [-0.63, y, 0.24]));
    [-0.48, 0.48].forEach((x) => put(g, slab(0.26, 0.12, 0.4, 0.03), mat("#161c2c", { r: 0.6 }), [x, -0.7, -0.15]));
    const dial = group(g, [0, 0.12, 0.38]);
    put(dial, cyl(0.27, 0.29, 0.08, 40), mat("#141a29", { m: 0.6, r: 0.3 }), null, [Math.PI / 2, 0, 0]);
    put(dial, torus(0.27, 0.025), gold, [0, 0, 0.04]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put(dial, box(0.012, 0.05, 0.02), mat(IVORY), [Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.045], [0, 0, a - Math.PI / 2]); }
    const wheel = group(dial, [0, 0, 0.1]);
    [0, 1, 2].forEach((i) => put(wheel, cyl(0.022, 0.022, 0.42, 12), gold, null, [0, 0, i * Math.PI / 3]));
    put(wheel, ball(0.07, 18), gold);
    const led = put(g, ball(0.035, 12), glow("#5ed3be", 1.4, true), [0.4, 0.46, 0.35]);
    const links = group(g, [0, -0.34, 0.46]);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.17; const l = put(links, torus(0.095, 0.026), i % 3 === 1 ? gold : edge, [x, -0.1 + 0.18 * (x * x) / 0.46, 0], [i % 2 ? 1.25 : 0.2, 0, x * 0.5], [1.15, 0.8, 1]); l.userData.i = i; }
    return { group: g, update(t) {
      wheel.rotation.z = Math.sin(t * 0.6) * 2.2; led.material.emissiveIntensity = 0.6 + 1.4 * wave(t * 2.4);
      links.position.y = -0.34 + 0.012 * Math.sin(t * 1.3);
    } };
  };

  // PDF pages with a lens reading the lines.
  B["proj-rag"] = () => {
    const g = group();
    const pg = tex(320, 420, (c, w, h) => {
      c.fillStyle = "#f4efe4"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#d8402f"; c.fillRect(24, 26, 84, 42); c.fillStyle = "#fff"; c.font = "bold 28px sans-serif"; c.fillText("PDF", 36, 57);
      c.fillStyle = "#2b3550"; c.fillRect(24, 92, 200, 16);
      for (let i = 0; i < 13; i++) { const hit = i === 4 || i === 5; if (hit) { c.fillStyle = "#ffdf8e"; c.fillRect(18, 126 + i * 21, 284, 20); } c.fillStyle = hit ? "#6b4a08" : "#b7b1a4"; c.fillRect(24, 132 + i * 21, 270 - (i * 37 % 90), 8); }
    });
    [[-0.2, -0.16, -0.24, "#a19c8f"], [-0.1, -0.08, -0.12, "#bab4a6"]].forEach(([x, r, z, c]) => put(g, slab(1.06, 1.4, 0.04, 0.05, 0.01), mat(c), [x, 0.02, z], [0, 0, r * -1]));
    put(g, slab(1.06, 1.4, 0.05, 0.05, 0.012), mat("#d6d0c2", { r: 0.9 }));
    put(g, new T.PlaneGeometry(1.0, 1.32), screen(pg), [0, 0, 0.027]);
    const lens = group(g, [0.2, 0, 0.32]);
    put(lens, torus(0.27, 0.04), mat("#f07a68", { m: 0.5, r: 0.25 }));
    put(lens, cyl(0.25, 0.25, 0.02, 32), mat("#bfe6ff", { a: 0.22, r: 0.05, m: 0.1, e: "#5aa9d8", ei: 0.25 }), null, [Math.PI / 2, 0, 0]);
    put(lens, cyl(0.045, 0.055, 0.42, 16), mat(INK2, { m: 0.5 }), [0.33, -0.33, 0], [0, 0, Math.PI / 4]);
    const bits = [0, 1, 2, 3].map((i) => put(g, slab(0.2, 0.07, 0.04, 0.02, 0.008), glow("#ffcf6b", 0.6), [0, 0, 0]));
    return { group: g, update(t) {
      lens.position.set(0.08 + 0.24 * Math.sin(t * 0.8), 0.06 + 0.2 * Math.sin(t * 0.53), 0.32); lens.rotation.z = 0.08 * Math.sin(t * 0.8);
      bits.forEach((b, i) => { const u = (t * 0.22 + i / 4) % 1; b.position.set(0.5 + u * 0.55, 0.15 + 0.7 * u + 0.08 * i, 0.15 + 0.2 * Math.sin(u * 3)); b.scale.setScalar(Math.sin(Math.PI * u) + 0.001); });
    } };
  };

  // Padlock that opens and closes.
  B["proj-vault"] = () => {
    const g = group();
    const mint = mat("#2fae8f", { m: 0.45, r: 0.25 }), steel = mat("#c7d0e6", { m: 0.95, r: 0.18 });
    put(g, slab(1.2, 0.96, 0.46, 0.18, 0.05), mint, [0, -0.36, 0]);
    put(g, slab(0.92, 0.68, 0.06, 0.12, 0.02), mat("#1c7a66", { m: 0.4, r: 0.35 }), [0, -0.36, 0.24]);
    put(g, cyl(0.1, 0.1, 0.05, 24), mat("#0b1f1c", { r: 0.7 }), [0, -0.24, 0.27], [Math.PI / 2, 0, 0]);
    put(g, new T.CylinderGeometry(0.045, 0.085, 0.24, 18), mat("#0b1f1c", { r: 0.7 }), [0, -0.4, 0.262], null, [1, 1, 0.3]);
    const sh = group(g, [-0.35, 0.02, 0]);
    put(sh, torus(0.35, 0.075, Math.PI), steel, [0.35, 0.42, 0]);
    put(sh, cyl(0.075, 0.075, 0.6, 20), steel, [0, 0.14, 0]);
    put(sh, cyl(0.075, 0.075, 0.42, 20), steel, [0.7, 0.23, 0]);
    const stars = [-0.36, -0.12, 0.12, 0.36].map((x) => put(g, ball(0.062, 14), glow("#9cf0dc", 0.8, true), [x, -0.72, 0.32]));
    return { group: g, update(t) {
      const c = (t * 0.16) % 1, open = smooth((c - 0.55) / 0.1) * (1 - smooth((c - 0.86) / 0.08));
      sh.position.y = 0.02 + open * 0.2; sh.rotation.y = open * 0.7;
      stars.forEach((s, i) => { const on = smooth((c - 0.12 - i * 0.1) / 0.05) * (1 - smooth((c - 0.9) / 0.05)); s.material.emissiveIntensity = 0.1 + on; s.scale.setScalar(0.55 + 0.45 * on); });
    } };
  };

  // Clipboard whose rows get ticked.
  B["proj-taskmaster"] = () => {
    const g = group();
    put(g, slab(1.22, 1.62, 0.1, 0.1, 0.03), mat("#8a5a3a", { r: 0.6 }));
    put(g, slab(1.04, 1.36, 0.04, 0.04, 0.01), mat("#d6d0c2", { r: 0.9 }), [0, -0.06, 0.07]);
    put(g, slab(0.52, 0.16, 0.14, 0.05), mat(STEEL, { m: 0.9, r: 0.22 }), [0, 0.74, 0.07]);
    put(g, torus(0.08, 0.025), mat(STEEL, { m: 0.9, r: 0.22 }), [0, 0.86, 0.07]);
    const ticks = [], geo = extrude(tick, 0.06, 0);
    ["#f07a68", "#f2b661", "#6fb8ff", "#5ed3be"].forEach((c, i) => {
      const y = 0.4 - i * 0.29;
      put(g, slab(0.19, 0.19, 0.05, 0.04, 0.01), mat(c, { r: 0.4 }), [-0.36, y, 0.11]);
      put(g, slab([0.56, 0.44, 0.6, 0.38][i], 0.055, 0.03, 0.02, 0.006), mat("#3b4766"), [-0.18 + [0.28, 0.22, 0.3, 0.19][i], y + 0.035, 0.1]);
      put(g, slab([0.34, 0.5, 0.3, 0.52][i], 0.035, 0.02, 0.014, 0.005), mat("#b7b1a4"), [-0.18 + [0.17, 0.25, 0.15, 0.26][i], y - 0.05, 0.1]);
      ticks.push(put(g, geo, mat("#ffffff", { e: "#ffffff", ei: 0.5 }), [-0.36, y - 0.005, 0.15], null, 0.17));
    });
    const bell = group(g, [0.56, -0.72, 0.2]);
    put(bell, new T.LatheGeometry([[0, 0.2], [0.08, 0.18], [0.13, 0.08], [0.15, -0.06], [0.21, -0.12], [0, -0.12]].map((p) => new T.Vector2(p[0], p[1])), 24), mat("#f2b661", { m: 0.7, r: 0.25 }));
    put(bell, ball(0.045, 12), mat("#d9902c", { m: 0.7 }), [0, -0.15, 0]);
    return { group: g, update(t) {
      const c = (t * 0.17) % 1;
      ticks.forEach((m, i) => m.scale.setScalar(0.17 * smooth((c - 0.08 - i * 0.16) / 0.05) * (1 - smooth((c - 0.92) / 0.05)) + 0.0001));
      bell.rotation.z = Math.sin(t * 22) * 0.22 * (c > 0.72 && c < 0.86 ? 1 : 0);
    } };
  };

  // Two chat bubbles.
  B["proj-chatbot"] = () => {
    const g = group();
    const bubble = (w, h, side) => { const s = rrect(w, h, 0.16); const m = group(); put(m, extrude(s, 0.2, 0.03), side < 0 ? mat("#3f6fe0", { r: 0.3 }) : mat("#f38bbe", { r: 0.3 })); const tl = new T.Shape(); tl.moveTo(0, 0); tl.lineTo(side * 0.3, -0.26); tl.lineTo(side * 0.3, 0.05); tl.closePath(); put(m, extrude(tl, 0.16, 0.02), side < 0 ? mat("#3f6fe0", { r: 0.3 }) : mat("#f38bbe", { r: 0.3 }), [side * (w / 2 - 0.36), -h / 2 + 0.02, 0]); return m; };
    const a = bubble(1.26, 0.66, -1); a.position.set(-0.2, 0.42, -0.08); g.add(a);
    [[0.86, 0.1], [0.62, -0.06]].forEach(([w, y]) => put(a, slab(w, 0.075, 0.04, 0.035, 0.008), mat("#e8efff", { e: "#e8efff", ei: 0.25 }), [-0.5 + w / 2, y, 0.12]));
    const b = bubble(1.0, 0.56, 1); b.position.set(0.32, -0.46, 0.16); g.add(b);
    const d = [-0.22, 0, 0.22].map((x) => put(b, ball(0.075, 16), mat("#ffffff", { e: "#ffffff", ei: 0.35 }), [x, 0, 0.13]));
    return { group: g, update(t) {
      d.forEach((m, i) => (m.position.y = 0.09 * Math.max(0, Math.sin(t * 4 - i * 0.7))));
      a.position.y = 0.42 + 0.03 * Math.sin(t * 1.1); b.position.y = -0.46 + 0.03 * Math.sin(t * 1.1 + 2);
    } };
  };

  // ---------- everything else ----------
  B.profile = () => {
    const g = group();
    const core = put(g, new T.IcosahedronGeometry(0.44, 0), mat("#f0cf95", { e: "#f2a63f", ei: 0.45, r: 0.2, m: 0.4 }));
    const cage = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(0.72, 1)), new T.LineBasicMaterial({ color: "#f4ebd9", transparent: true, opacity: 0.5 }));
    g.add(cage);
    const rings = [["#f2b661", 0.92], ["#f07a68", 1.06], ["#5ed3be", 1.2]].map(([c, r], i) => {
      const h = group(g, null, [1.1 + i * 0.7, i * 0.9, 0]);
      const sp = group(h);
      put(sp, torus(r, 0.014), mat(IVORY, { m: 0.9, r: 0.2 }));
      put(sp, ball(0.065, 16), glow(c, 1), [r, 0, 0]); put(sp, ball(0.04, 12), glow(c, 1), [-r, 0, 0]);
      return sp;
    });
    return { group: g, update(t) { core.rotation.set(t * 0.3, t * 0.42, 0); cage.rotation.set(-t * 0.12, t * 0.16, 0); rings.forEach((r, i) => (r.rotation.z = t * (0.55 - i * 0.14) * (i % 2 ? -1 : 1))); } };
  };

  // Small neural network for the AI internship.
  B["exp-wipro"] = () => {
    const g = group(), layers = [3, 4, 4, 2], N = [], L = [];
    layers.forEach((n, i) => { N.push([]); for (let j = 0; j < n; j++) N[i].push([-0.84 + i * 0.56, (j - (n - 1) / 2) * 0.46, 0.12 * Math.sin(i * 2 + j * 1.7)]); });
    for (let i = 0; i < 3; i++) N[i].forEach((a) => N[i + 1].forEach((b) => L.push(...a, ...b)));
    const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(L, 3));
    g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: "#f2b661", transparent: true, opacity: 0.38 })));
    const cols = N.map((ly, i) => { const m = mat("#f2b661", { e: "#f2952a", ei: 0.4, m: 0.4, r: 0.25, own: true }); ly.forEach((p) => { put(g, ball(0.115, 20), m, p); put(g, torus(0.155, 0.012), mat(IVORY, { m: 0.8, r: 0.25 }), p); }); return m; });
    return { group: g, update(t) { cols.forEach((m, i) => (m.emissiveIntensity = 0.2 + 1.1 * Math.pow(Math.max(0, Math.sin(t * 2.2 - i * 0.8)), 4))); g.children[0].material.opacity = 0.3 + 0.12 * Math.sin(t * 2.2); } };
  };

  B.edu = () => {
    const g = group();
    const cloth = mat("#4a3b86", { r: 0.6 }), top = mat("#5d4ba6", { r: 0.5 }), gold = mat("#f2b661", { m: 0.7, r: 0.25 });
    [["#b39bff", 1.36, -0.78, 0.08], ["#f4ebd9", 1.2, -0.58, -0.14], ["#6fb8ff", 1.28, -0.39, 0.2]].forEach(([c, w, y, r]) => { const b = group(g, [0, y, 0], [0, r, 0]); put(b, slab(w, 0.17, 0.86, 0.03, 0.015), mat(c, { r: 0.5 })); put(b, box(w - 0.1, 0.11, 0.84), mat("#efe9dc", { r: 0.9 }), [0.07, 0, 0.02]); });
    const cap = group(g, [0, 0.2, 0], [0.24, 0.5, 0]);
    put(cap, cyl(0.4, 0.44, 0.34, 36), cloth, [0, -0.12, 0]);
    put(cap, slab(1.3, 1.3, 0.07, 0.03, 0.015), top, [0, 0.1, 0], [Math.PI / 2, 0, 0]);
    put(cap, cyl(0.05, 0.05, 0.05, 16), gold, [0, 0.16, 0]);
    const ts = group(cap, [0.58, 0.14, 0.58]);
    put(cap, tube([[0, 0.17, 0], [0.3, 0.165, 0.3], [0.58, 0.14, 0.58]], 0.015, 12), gold);
    put(ts, cyl(0.013, 0.013, 0.3, 8), gold, [0, -0.15, 0]); put(ts, new T.ConeGeometry(0.06, 0.2, 14), gold, [0, -0.36, 0]);
    return { group: g, update(t) { cap.position.y = 0.24 + 0.05 * Math.sin(t * 1.2); cap.rotation.y = 0.5 + 0.14 * Math.sin(t * 0.6); ts.rotation.z = 0.16 * Math.sin(t * 1.8); } };
  };

  function medal(face, emblem) {
    return () => {
      const g = group(null), spin = group(g, [0, 0.16, 0]);
      const gold = mat(face, { m: 0.8, r: 0.24 }), s = new T.Shape();
      for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = 0.62 + 0.045 * Math.cos(a * 16); s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
      put(spin, extrude(s, 0.14, 0.03), gold);
      put(spin, cyl(0.48, 0.48, 0.16, 40), mat("#16243f", { m: 0.4, r: 0.3 }), null, [Math.PI / 2, 0, 0]);
      put(spin, torus(0.48, 0.025), mat(IVORY, { m: 0.7, r: 0.25 }), [0, 0, 0.08]);
      emblem(spin, glow("#bfe0ff", 0.75));
      [[-1, "#3f7fd6"], [1, "#6fb8ff"]].forEach(([d, c]) => { const r = new T.Shape(); r.moveTo(-0.17, 0); r.lineTo(0.17, 0); r.lineTo(0.17, -0.82); r.lineTo(0, -0.66); r.lineTo(-0.17, -0.82); r.closePath(); put(g, extrude(r, 0.04, 0.008), mat(c, { r: 0.5 }), [d * 0.2, -0.24, -0.1], [0, 0, d * 0.26]); });
      const ph = face.charCodeAt(2);
      return { group: g, update(t) { spin.rotation.y = 0.5 * Math.sin(t * 0.8 + ph); } };
    };
  }
  // Tokens in a row joined by attention arcs.
  B["cert-hf-llm"] = medal("#ffc83d", (g, m) => {
    const xs = [-0.27, -0.09, 0.09, 0.27];
    xs.forEach((x, i) => put(g, slab(0.13, 0.13, 0.05, 0.03, 0.01), i === 3 ? glow("#ffcf5a", 0.9) : m, [x, -0.17, 0.11]));
    xs.slice(0, 3).forEach((x) => { const r = (0.27 - x) / 2; put(g, new T.TorusGeometry(r, 0.014, 8, 28, Math.PI), m, [x + r, -0.08, 0.11], null, [1, 1.25, 1]); });
  });
  B["cert-wipro"] = medal("#e0b04c", (g, m) => { const P = [[0, 0.24], [-0.23, -0.14], [0.23, -0.14], [0, 0]]; P.forEach((p, i) => put(g, ball(i === 3 ? 0.09 : 0.065, 14), m, [p[0], p[1], 0.11])); P.slice(0, 3).forEach((p) => put(g, cyl(0.016, 0.016, Math.hypot(p[0], p[1]), 8), m, [p[0] / 2, p[1] / 2, 0.1], [0, 0, Math.atan2(p[1], p[0]) - Math.PI / 2])); });
  B["cert-aws"] = medal("#c9d3ea", (g, m) => { const s = new T.Shape(); [[-0.27, -0.28], [-0.16, -0.28], [0, 0.06], [0.14, -0.28], [0.28, -0.28], [0.28, -0.19], [0.2, -0.19], [-0.03, 0.3], [-0.2, 0.3], [-0.2, 0.21], [-0.09, 0.21], [-0.05, 0.13]].forEach((p, i) => s[i ? "lineTo" : "moveTo"](p[0], p[1])); s.closePath(); put(g, extrude(s, 0.05, 0), m, [0, 0, 0.1]); });
  B["cert-snowflake"] = medal("#9fd3ff", (g, m) => { for (let i = 0; i < 6; i++) { const a = group(g, [0, 0, 0.1], [0, 0, i * Math.PI / 3]); put(a, box(0.035, 0.3, 0.03), m, [0, 0.17, 0]); [-1, 1].forEach((d) => put(a, box(0.028, 0.12, 0.03), m, [d * 0.045, 0.27, 0], [0, 0, -d * 0.8])); } });

  B.contact = () => {
    const g = group();
    const pink = mat("#f38bbe", { r: 0.35 }), deep = mat("#d9699f", { r: 0.4 });
    put(g, slab(1.5, 0.98, 0.14, 0.08, 0.025), pink, [0, -0.16, 0]);
    [[-1, 1], [1, 1]].forEach(([d]) => { const s = new T.Shape(); s.moveTo(d * 0.7, -0.42); s.lineTo(0, 0.05); s.lineTo(d * 0.7, 0.42); s.closePath(); put(g, extrude(s, 0.03, 0.005), deep, [0, -0.16, 0.08]); });
    const letter = group(g, [0, 0.2, -0.02]);
    put(letter, slab(1.22, 0.86, 0.03, 0.04, 0.008), mat("#c9c2b4", { r: 0.9 }));
    [[0.5, 0.3], [0.8, 0.2], [0.66, 0.12]].forEach(([w, y]) => put(letter, box(w, 0.035, 0.02), mat("#c3a5b6"), [-0.45 + w / 2, y, 0.015]));
    const flap = group(g, [0, 0.33, 0.0]); const f = new T.Shape(); f.moveTo(-0.72, 0); f.lineTo(0, 0.5); f.lineTo(0.72, 0); f.closePath(); put(flap, extrude(f, 0.03, 0.006), mat("#ffb1d6", { r: 0.35 }), [0, 0, -0.06]);
    const dot = put(g, ball(0.13, 18), glow("#ff5b5b", 0.7), [0.74, 0.34, 0.12]);
    return { group: g, update(t) { letter.position.y = 0.1 + 0.16 * wave(t * 0.9); dot.scale.setScalar(1 + 0.14 * Math.pow(wave(t * 2.6), 3)); } };
  };

  function skillGem(i) {
    const geos = [() => new T.OctahedronGeometry(0.95), () => new T.DodecahedronGeometry(0.9), () => new T.IcosahedronGeometry(0.92), () => new T.TetrahedronGeometry(1.1), () => slab(1.2, 1.2, 1.2, 0.2, 0.08), () => new T.TorusGeometry(0.66, 0.27, 6, 10), () => new T.CylinderGeometry(0.75, 0.75, 1.1, 6)];
    const g = group(), raw = geos[i % geos.length](), geo = raw.index ? raw.toNonIndexed() : raw;
    geo.computeVertexNormals(); // facets
    const m = put(g, geo, mat("#49c3ae", { e: "#13695b", ei: 0.55, r: 0.22, m: 0.45 }));
    g.add(new T.LineSegments(new T.EdgesGeometry(geo, 20), new T.LineBasicMaterial({ color: "#c6fff4", transparent: true, opacity: 0.55 })));
    return { group: g, update(t) { g.rotation.set(t * 0.25 + i, t * 0.4 + i * 2, 0); }, free: true };
  }
  B["cat-core"] = () => {
    const g = group(), geo = slab(0.46, 0.46, 0.46, 0.08, 0.04), m = mat("#3fae9a", { m: 0.5, r: 0.25, e: "#0f5247" }), cells = [];
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) cells.push([x, y, z, put(g, geo, m)]);
    return { group: g, free: true, update(t) { const s = 0.5 + 0.09 * wave(t * 0.8); cells.forEach((c) => c[3].position.set(c[0] * s, c[1] * s, c[2] * s)); g.rotation.set(0.5, t * 0.3, 0.2); } };
  };

  let gem = 0;
  function build(node) {
    const f = B[node.id];
    if (f) return f();
    if (node.kind === "skill") return skillGem(gem++);
    return skillGem(0);
  }

  return { build };
})();
