/* Ragul's Latent Space — the résumé rendered as a 3D embedding cloud (Three.js / WebGL). */
(function () {
  const P = window.PORTFOLIO;
  const R = window.Retriever;
  const $ = (s) => document.querySelector(s);
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let vw = window.innerWidth; // cached: reading it every frame forces layout
  window.addEventListener("resize", () => (vw = window.innerWidth));
  const isPhone = () => vw <= 760;

  R.build(P.nodes);

  const clusterById = Object.fromEntries(P.CLUSTERS.map((c) => [c.id, c]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // LinkedIn in the document view, if configured.
  if (P.CONTACT.linkedin) { const a = $("#docLinkedin"); a.href = P.CONTACT.linkedin; a.hidden = false; }

  // ---------- hero: index stats, rotating role, counters ----------
  const skillCount = P.nodes.filter((n) => n.kind === "skill").length;
  $("#eyebrow").textContent = `index · ${P.nodes.length} chunks · ${P.CLUSTERS.length} clusters`;
  $("#stats").innerHTML = P.STATS.map((s) => `<div><dt>${esc(s.label)}</dt><dd data-n="${s.n}">${REDUCED ? s.n : 0}</dd></div>`).join("");
  if (!REDUCED) {
    setTimeout(() => {
      const els = [...document.querySelectorAll("#stats dd")];
      const t0 = performance.now(), dur = 1400;
      const tick = (now) => {
        const e = 1 - Math.pow(1 - Math.min(1, (now - t0) / dur), 3);
        els.forEach((el) => (el.textContent = Math.round(+el.dataset.n * e)));
        if (e < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, 1800);
  }
  {
    const el = $("#roleRot");
    let ri = 0;
    const type = (word, done) => {
      let i = 0;
      const step = () => { el.textContent = word.slice(0, ++i); if (i < word.length) setTimeout(step, 38); else done(); };
      step();
    };
    const erase = (done) => {
      const step = () => { el.textContent = el.textContent.slice(0, -1); if (el.textContent) setTimeout(step, 22); else done(); };
      step();
    };
    const cycle = () => setTimeout(() => erase(() => { ri = (ri + 1) % P.ROLES.length; type(P.ROLES[ri], cycle); }), 2600);
    el.textContent = P.ROLES[0];
    if (!REDUCED) cycle();
  }

  // ---------- toast ----------
  const toastEl = $("#toast");
  let toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 1800);
  }

  // ---------- document view (works with or without WebGL) ----------
  const doc = $("#doc");
  const ghIcon = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>`;
  $("#docSummary").textContent = P.byId.profile.paras.join(" ");
  $("#docProjects").innerHTML = P.PROJECTS.map((id) => {
    const n = P.byId[id];
    return `<div class="item"><div class="item-head"><strong>${esc(n.title)} — ${esc(n.sub)}</strong>` +
      `${n.repo ? `<a class="repo" href="${esc(n.repo)}" target="_blank" rel="noopener">${ghIcon} code</a>` : ""}` +
      `<span class="when">${esc(n.when || "")}</span></div>${n.team ? `<p class="team">${esc(n.team)}</p>` : ""}${n.why ? `<p class="why">${esc(n.why)}</p>` : ""}<ul>${n.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}` +
      `<li><strong>Stack:</strong> ${n.stack.map(esc).join(" · ")}</li></ul></div>`;
  }).join("");
  $("#docSkills").innerHTML = P.SKILLS.map((c) => `<div><span>${esc(c.name)}</span><p>${c.items.map((i) => esc(i[0])).join(" · ")}</p></div>`).join("");
  if (P.latest) { const nb = $("#newBtn"); nb.querySelector("b").textContent = P.latest.title; nb.hidden = false; }
  function openDoc() { doc.hidden = false; doc.scrollTop = 0; $("#docClose").focus(); }
  function closeDoc() { doc.hidden = true; $("#docBtn").focus(); }
  $("#docBtn").addEventListener("click", openDoc);
  $("#docClose").addEventListener("click", closeDoc);
  $("#docPrint").addEventListener("click", () => window.print());

  // ---------- WebGL setup ----------
  const canvas = $("#stage");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    $("#train").remove();
    openDoc();
    return;
  }
  const PR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x070a12, 1);
  renderer.debug.checkShaderErrors = /[?&]debug/.test(location.search); // checking forces slow synchronous compiles
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x070a12, 60, 220); // only affects the lit models
  const lights = [new THREE.HemisphereLight(0xbfd0ff, 0x1a1420, 0.42), new THREE.DirectionalLight(0xfff0d8, 0.95), new THREE.DirectionalLight(0x7fa0ff, 0.5)];
  lights.forEach((l) => scene.add(l));
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 600);

  // Seeded randomness so the layout is identical on every visit.
  let seed = 7;
  const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const sphere = (r) => { const u = rand() * 2 - 1, th = rand() * Math.PI * 2, rr = r * Math.cbrt(rand()); const s = Math.sqrt(1 - u * u); return [rr * s * Math.cos(th), rr * u, rr * s * Math.sin(th)]; };
  const fib = (i, n, r) => { const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2; const rad = Math.sqrt(1 - y * y); const th = i * 2.399963; return [Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // ---------- layout ----------
  // Positions are authored as seen from the opening camera angle, then rotated into world space.
  const HOME = { theta: 0.55, phi: 1.36 };
  const PHONE = isPhone();
  const cosT = Math.cos(HOME.theta), sinT = Math.sin(HOME.theta);
  const seen = (a) => [a[0] * cosT + a[2] * sinT, a[1], -a[0] * sinT + a[2] * cosT];
  P.CLUSTERS.forEach((c) => (c.center = seen(PHONE ? c.phone : c.at)));
  const SIZE = { hub: 15, major: 10, cat: 7.5, skill: 5 };
  const MODEL = { profile: 5.2, experience: 4.2, projects: 4.3, education: 4.1, certs: 3.3, contact: 3.7, skills: 1.9 };
  const modelScale = (n) => (n.kind === "skill" ? 1.15 : MODEL[n.cluster]) * (!PHONE ? 1 : n.kind === "hub" ? 0.7 : 0.92);
  const nodes = P.nodes;
  const nodeIndex = {};
  nodes.forEach((n, i) => (nodeIndex[n.id] = i));

  P.CLUSTERS.forEach((c) => {
    const members = nodes.filter((n) => n.cluster === c.id && n.kind !== "skill" && n.kind !== "cat");
    if (c.id === "projects" || c.id === "certs") { // projects: gallery rows of three. certificates: one row. Nothing hides behind a neighbour.
      if (c.id === "certs") { members.forEach((n, i) => (n.pos = add(c.center, seen([(i - (members.length - 1) / 2) * (PHONE ? 11.5 : 10.4), 0, 0])))); return; }
      const rows = Math.ceil(members.length / 3);
      members.forEach((n, i) => {
        const row = Math.floor(i / 3), col = i % 3 - 1;
        n.pos = add(c.center, seen([col * 13 + (rows > 1 && !PHONE ? (row % 2 ? 2 : -2) : 0), ((rows - 1) / 2 - row) * (PHONE ? 12.4 : 12) + (col ? 0 : 1.2), (col ? -1 : 2.5) + (row % 2 ? 2 : -1)]));
      });
      return;
    }
    members.forEach((n, i) => {
      n.pos = members.length === 1 ? c.center.slice() : add(c.center, fib(i, members.length, Math.max(5.5, members.length * 1.45)).map((v) => v + gauss() * 0.6));
    });
  });
  const cats = nodes.filter((n) => n.kind === "cat");
  const SK = clusterById.skills.center;
  cats.forEach((cn, i) => {
    const a = (i / cats.length) * Math.PI * 2;
    cn.pos = cats.length === 1 ? SK.slice() : add(SK, [Math.cos(a) * 11, Math.sin(a * 2) * 3, Math.sin(a) * 11]);
    const kids = nodes.filter((n) => n.parent === cn.id);
    const kr = cats.length === 1 ? (PHONE ? 5 : 7.2) : 3.6;
    kids.forEach((k, j) => (k.pos = add(cn.pos, fib(j, kids.length, kr).map((v) => v + gauss() * 0.35))));
  });
  const clusterCentroid = {}, clusterLift = {};
  P.CLUSTERS.forEach((c) => {
    const m = nodes.filter((n) => n.cluster === c.id);
    clusterCentroid[c.id] = [0, 1, 2].map((k) => m.reduce((s, n) => s + n.pos[k], 0) / m.length);
    // Cluster label floats just above the highest member.
    const top = Math.max(...m.map((n) => n.pos[1])) - clusterCentroid[c.id][1];
    clusterLift[c.id] = top + (c.id === "skills" ? 3.5 : MODEL[c.id] + (c.id === "certs" ? 1.6 : 2.4));
  });

  // ---------- point material: soft glowing discs that "converge" during the intro ----------
  function makeMaterial(drift) {
    return new THREE.ShaderMaterial({
      uniforms: { uP: { value: REDUCED ? 1 : 0 }, uT: { value: 0 }, uPR: { value: PR } },
      vertexShader: `
        attribute vec3 aStart; attribute vec3 aColor; attribute float aSize; attribute float aAlpha; attribute float aSeed;
        uniform float uP; uniform float uT; uniform float uPR;
        varying vec3 vC; varying float vA;
        void main(){
          float e = 1.0 - pow(1.0 - uP, 3.0);
          vec3 p = mix(aStart, position, e);
          ${drift ? "p += 0.35*vec3(sin(uT*0.31+aSeed*6.28), cos(uT*0.27+aSeed*9.1), sin(uT*0.23+aSeed*3.7));" : ""}
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min(aSize * uPR * (240.0 / -mv.z), ${drift ? "22.0" : "160.0"} * uPR); // cap: huge sprites near the camera are slow
          gl_Position = projectionMatrix * mv;
          vC = aColor; vA = aAlpha;
          ${drift ? "vA *= 0.7 + 0.3*sin(uT*(0.8+aSeed*1.6) + aSeed*40.0);" : ""}
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.17, 0.0, d);
          gl_FragColor = vec4(vC * (0.55 + 0.9 * core), (glow * glow * 0.85 + core) * vA);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
  }
  function makePoints(count, fill, drift) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), st = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const size = new Float32Array(count), alpha = new Float32Array(count), sd = new Float32Array(count);
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const d = fill(i);
      pos.set(d.p, i * 3); st.set(d.s, i * 3);
      tmp.set(d.c); col.set([tmp.r * (d.dim || 1), tmp.g * (d.dim || 1), tmp.b * (d.dim || 1)], i * 3);
      size[i] = d.size; alpha[i] = d.a; sd[i] = rand();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aStart", new THREE.BufferAttribute(st, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
    const pts = new THREE.Points(g, makeMaterial(drift));
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  }

  // Ambient "embedding dust": thousands of faint vectors around each cluster plus distant background.
  const dustSpec = [];
  P.CLUSTERS.forEach((c) => {
    const n = PHONE ? 170 : c.id === "projects" ? 420 : 260;
    const sig = c.id === "projects" ? 10 : 5;
    for (let i = 0; i < n; i++) dustSpec.push({ p: add(clusterCentroid[c.id], [gauss() * sig, gauss() * sig * 0.8, gauss() * sig]), c: c.color, dim: 0.9, size: 0.8 + rand() * 1.4, a: 0.3 + rand() * 0.35 });
  });
  for (let i = 0; i < 1400; i++) {
    const p = sphere(150); const len = Math.hypot(...p);
    const s = len < 45 ? (45 / (len + 1e-3)) : 1;
    dustSpec.push({ p: p.map((v) => v * s), c: "#9aa6c8", dim: 0.6, size: 0.7 + rand() * 1.4, a: 0.15 + rand() * 0.3 });
  }
  dustSpec.forEach((d) => (d.s = sphere(140)));
  const dust = makePoints(dustSpec.length, (i) => dustSpec[i], true);

  const nodeStart = nodes.map(() => sphere(120));
  const nodePts = makePoints(nodes.length, (i) => ({ p: nodes[i].pos, s: nodeStart[i], c: clusterById[nodes[i].cluster].color, size: SIZE[nodes[i].kind], a: 1 }), false);
  const aSize = nodePts.geometry.getAttribute("aSize");
  const aAlpha = nodePts.geometry.getAttribute("aAlpha");

  // ---------- 3D models: one per chunk, built in models.js ----------
  const models = nodes.map((n) => {
    const m = window.Models.build(n);
    const holder = new THREE.Group();
    holder.add(m.group);
    holder.visible = false;
    scene.add(holder);
    return { ...m, holder, base: modelScale(n), s: 0 };
  });

  // Turntable that appears under the selected entry.
  const stage3d = new THREE.Group();
  const stageMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  [[1.32, 1.335], [1.5, 1.56], [1.9, 1.908]].forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 96), stageMat); m.rotation.x = -Math.PI / 2; stage3d.add(m); });
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, i % 3 ? 0.07 : 0.16), stageMat); m.rotation.set(-Math.PI / 2, 0, -a); m.position.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7); stage3d.add(m); }
  stage3d.visible = false;
  scene.add(stage3d);

  // Nebula backdrop (baked image, 1024 x 512).
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 40, 24), new THREE.MeshBasicMaterial({ color: "#000000", map: new THREE.Texture(), side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10;
  sky.visible = false;
  scene.add(sky);
  new THREE.TextureLoader().load("nebula.webp", (t) => { t.wrapS = THREE.RepeatWrapping; sky.material.map = t; sky.visible = true; });

  // Bloom plus a light finishing pass (vignette, dither against banding). Three tiny shaders, so it starts fast.
  // Desktop only; dropped if frames run slow.
  let post = null;
  function makePost() {
    if (PHONE || !renderer.capabilities.isWebGL2) return;
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false };
    const full = new THREE.WebGLMultisampleRenderTarget(4, 4, { ...opt, depthBuffer: true });
    const lv = [4, 8, 16].map((d) => ({ d, a: new THREE.WebGLRenderTarget(4, 4, opt), b: new THREE.WebGLRenderTarget(4, 4, opt) }));
    const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
    const pass = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: "varying vec2 vUv;" + fs, depthTest: false, depthWrite: false });
    const bright = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
      vec3 s(vec2 o){ vec3 c = texture2D(t, vUv + o * px).rgb; float m = max(c.r, max(c.g, c.b)); return c * smoothstep(0.72, 1.0, m); }
      void main(){ gl_FragColor = vec4((s(vec2(-1.0,-1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,1.0)) + s(vec2(1.0,1.0))) * 0.25, 1.0); }`);
    const blur = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227027;
        c += (texture2D(t, vUv + px * 1.384615).rgb + texture2D(t, vUv - px * 1.384615).rgb) * 0.316216;
        c += (texture2D(t, vUv + px * 3.230769).rgb + texture2D(t, vUv - px * 3.230769).rgb) * 0.070270; gl_FragColor = vec4(c, 1.0); }`);
    const mixer = pass({ t: { value: full.texture }, a: { value: lv[0].a.texture }, b: { value: lv[1].a.texture }, c: { value: lv[2].a.texture } }, `uniform sampler2D t, a, b, c;
      float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 g = texture2D(a, vUv).rgb * 0.22 + texture2D(b, vUv).rgb * 0.24 + texture2D(c, vUv).rgb * 0.26;
        vec3 o = texture2D(t, vUv).rgb; o += g * (1.0 - o * 0.6); vec2 q = vUv - 0.5;
        o *= 1.0 - 0.5 * smoothstep(0.35, 0.95, length(q)); o += (r(gl_FragCoord.xy) - 0.5) / 160.0; gl_FragColor = vec4(o, 1.0); }`);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bright), qs = new THREE.Scene(), qc = new THREE.Camera();
    quad.frustumCulled = false; qs.add(quad);
    const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
    post = {
      size() { const pr = renderer.getPixelRatio(), w = Math.round(W * pr), h = Math.round(H * pr); full.setSize(w, h); bright.uniforms.px.value.set(1 / w, 1 / h); lv.forEach((l) => [l.a, l.b].forEach((t) => t.setSize(Math.max(1, Math.round(w / l.d)), Math.max(1, Math.round(h / l.d))))); },
      render() {
        renderer.setRenderTarget(full); renderer.render(scene, camera);
        bright.uniforms.t.value = full.texture; draw(bright, lv[0].a);
        lv.forEach((l, i) => {
          const src = i ? lv[i - 1].a : l.a;
          blur.uniforms.t.value = src.texture; blur.uniforms.px.value.set(1 / l.a.width, 0); draw(blur, l.b);
          blur.uniforms.t.value = l.b.texture; blur.uniforms.px.value.set(0, 1 / l.a.height); draw(blur, l.a);
        });
        draw(mixer, null);
      },
      dispose() { full.dispose(); lv.forEach((l) => { l.a.dispose(); l.b.dispose(); }); },
    };
  }

  // ---------- edges: every chunk links to its cluster centroid (skills: skill → category → centroid) ----------
  const edgePairs = [];
  nodes.forEach((n) => {
    if (n.kind === "skill") edgePairs.push([n.id, n.parent]);
    else if (n.kind === "cat") edgePairs.push([n.id, "@skills"]);
    else if (n.kind !== "hub") edgePairs.push([n.id, "@" + n.cluster]);
  });
  ["experience", "projects", "skills", "education", "certs", "contact"].forEach((c) => edgePairs.push(["@" + c, "profile"]));
  const edgeGeo = new THREE.BufferGeometry();
  const edgePos = new Float32Array(edgePairs.length * 6);
  const edgeCol = new Float32Array(edgePairs.length * 6);
  edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute("color", new THREE.BufferAttribute(edgeCol, 3));
  const edgeMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.frustumCulled = false;
  scene.add(edges);
  {
    const tmp = new THREE.Color();
    edgePairs.forEach((pr, i) => {
      const cid = pr[0].startsWith("@") ? pr[0].slice(1) : nodes[nodeIndex[pr[0]]].cluster;
      tmp.set(clusterById[cid].color);
      edgeCol.set([tmp.r * 0.5, tmp.g * 0.5, tmp.b * 0.5, tmp.r * 0.5, tmp.g * 0.5, tmp.b * 0.5], i * 6);
    });
  }

  // Highlight lines (selection, "used in" links, query → retrieved chunks).
  const MAXH = 64;
  const hiGeo = new THREE.BufferGeometry();
  const hiPos = new Float32Array(MAXH * 6), hiCol = new Float32Array(MAXH * 6);
  hiGeo.setAttribute("position", new THREE.BufferAttribute(hiPos, 3));
  hiGeo.setAttribute("color", new THREE.BufferAttribute(hiCol, 3));
  hiGeo.setDrawRange(0, 0);
  const hiMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const hiLines = new THREE.LineSegments(hiGeo, hiMat);
  hiLines.frustumCulled = false;
  scene.add(hiLines);
  let hiLinks = []; // [fromRef, toRef, color]

  // Data pulses: bright points that travel along each highlighted link.
  const PULSES = 2;
  const pulsePts = makePoints(MAXH * PULSES, () => ({ p: [0, 0, 0], s: [0, 0, 0], c: "#ffffff", size: 0, a: 1 }), false);
  pulsePts.material.uniforms.uP.value = 1;
  const pPos = pulsePts.geometry.getAttribute("position");
  const pCol = pulsePts.geometry.getAttribute("aColor");
  const pSize = pulsePts.geometry.getAttribute("aSize");

  // Query point.
  const qPts = makePoints(1, () => ({ p: [0, 0, 0], s: [0, 0, 0], c: "#ffffff", size: 0.01, a: 1 }), false);
  qPts.material.uniforms.uP.value = 1;
  const qPos = qPts.geometry.getAttribute("position");
  const qSize = qPts.geometry.getAttribute("aSize");
  let qActive = false, qBorn = 0, qAt = [0, 0, 0];

  // ---------- intro progress (shared CPU/GPU easing) ----------
  let W = 1, H = 1;
  let progress = REDUCED ? 1 : 0;
  const ease = (p) => 1 - Math.pow(1 - p, 3);
  const cur = (i) => { const e = ease(progress), a = nodeStart[i], b = nodes[i].pos; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
  const refPos = (ref) => {
    if (ref === "@query") return qAt;
    if (ref.startsWith("@")) { const c = clusterCentroid[ref.slice(1)], e = ease(progress); return c.map((v) => v * e); }
    return cur(nodeIndex[ref]);
  };

  // ---------- camera rig: damped orbit around a moving target ----------
  const homeR = () => (PHONE ? 120 : 78 * Math.max(1, Math.min(1.7, 1.72 / (window.innerWidth / window.innerHeight))));
  const rig = { theta: HOME.theta - 0.5, phi: 1.2, r: 165, tx: 0, ty: 0, tz: 0, ox: 0, oy: 0 };
  const goal = { theta: HOME.theta, phi: HOME.phi, r: homeR(), tx: 0, ty: 0, tz: 0, ox: 0, oy: 0 };
  if (REDUCED) Object.assign(rig, goal);
  // Turn to an angle by the shortest way round.
  function face(theta, phi) { goal.theta = theta + Math.PI * 2 * Math.round((goal.theta - theta) / (Math.PI * 2)); goal.phi = phi; }
  function goHome() { face(HOME.theta, HOME.phi); goal.tx = goal.ty = goal.tz = 0; goal.r = homeR(); }
  function flyTo(p, r) { goal.tx = p[0]; goal.ty = p[1]; goal.tz = p[2]; goal.r = isPhone() && r < 100 ? r * 1.5 : r; }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (post) post.size();
    hudDirty = true;
  }
  let hudDirty = true;
  makePost();
  window.addEventListener("resize", () => { resize(); if (!selected) goal.r = homeR(); });
  resize();

  // ---------- labels ----------
  const labelsEl = $("#labels");
  const labels = nodes.map((n) => {
    const el = document.createElement("div");
    el.className = "lbl" + (n.kind === "hub" || n.kind === "major" ? " major" : "");
    el.textContent = n.label;
    el.style.color = n.kind === "skill" ? "var(--fg)" : clusterById[n.cluster].color;
    labelsEl.appendChild(el);
    return el;
  });
  const clusterLabels = P.CLUSTERS.filter((c) => c.id !== "profile").map((c) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "lbl cluster";
    el.textContent = c.name;
    el.style.color = c.color;
    el.addEventListener("click", () => select("cluster:" + c.id));
    labelsEl.appendChild(el);
    return { c, el };
  });

  // ---------- legend ----------
  const legend = $("#legend");
  P.CLUSTERS.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.c = c.id;
    b.innerHTML = `<i style="color:${c.color};background:${c.color}"></i>${esc(c.name)}`;
    b.addEventListener("click", () => select(c.id === "profile" ? "profile" : c.id === "contact" ? "contact" : "cluster:" + c.id));
    legend.appendChild(b);
  });

  // ---------- state ----------
  let selected = null;         // ref string
  let focusSet = null;         // Set of node ids
  let hovered = -1;
  let tourIdx = -1;
  const panel = $("#panel"), panelBody = $("#panelBody");

  // ---------- panel rendering ----------
  const thumbs = {}; // node id → small render of its model, filled in after the intro
  const kicker = (cid, extra) => `<p class="p-kicker" style="--kc:${clusterById[cid].color}"><i></i>${esc(clusterById[cid].name)}${extra ? " · " + esc(extra) : ""}</p>`;
  const linkBtn = (id, right) => {
    const n = P.byId[id];
    return `<button class="list-link${thumbs[id] ? " has-thumb" : ""}" data-go="${id}" type="button">${thumbs[id] ? `<img src="${thumbs[id]}" alt="" width="52" height="52">` : `<i style="background:${clusterById[n.cluster].color}"></i>`}<span>${esc(n.title)}<small>${esc(n.sub || "")}</small></span>${right || ""}</button>`;
  };
  const skillTag = (name, id) => id ? `<button type="button" class="tag" data-go="${id}">${esc(name)}</button>` : `<span class="tag static">${esc(name)}</span>`;

  function renderNode(n) {
    let h = "";
    const c = clusterById[n.cluster];
    panel.style.setProperty("--kc", c.color);
    if (n.kind === "hub") {
      h += kicker("profile", "chunk 00");
      h += `<h2 class="p-title">${esc(n.title)}</h2><p class="p-sub">${esc(n.sub)}</p>`;
      h += `<p class="p-meta"><span><b>${esc(P.CONTACT.location)}</b></span><span>Open to ML Engineering roles</span></p>`;
      h += `<h4>Professional summary</h4>` + n.paras.map((p) => `<p>${esc(p)}</p>`).join("");
      h += `<h4>Explore</h4>` + ["exp-wipro", ...P.PROJECTS, "edu", "contact"].map((id) => linkBtn(id)).join("");
    } else if (n.kind === "skill") {
      const cat = P.byId[n.parent];
      h += kicker("skills", cat.title);
      h += `<h2 class="p-title">${esc(n.title)}</h2><p class="p-sub">Listed under ${esc(cat.title)}</p>`;
      h += `<h4>Evidence in my work</h4>`;
      h += n.usedIn.length ? n.usedIn.map((id) => linkBtn(id)).join("") : `<p class="p-sub">Part of my ${esc(cat.title)} toolkit.</p>`;
      h += `<h4>Same category</h4><div class="tags">${cat.items.map((s) => skillTag(s, skillId(s))).join("")}</div>`;
    } else if (n.kind === "cat") {
      h += kicker("skills");
      h += `<h2 class="p-title">${esc(n.title)}</h2><p class="p-sub">${esc(n.sub)}</p>`;
      h += `<h4>Skills</h4><div class="tags">${n.items.map((s) => skillTag(s, skillId(s))).join("")}</div>`;
    } else if (n.id === "contact") {
      h += kicker("contact");
      h += `<h2 class="p-title">${esc(n.title)}</h2><p class="p-sub">${esc(n.sub)}</p><h4>Reach me</h4>`;
      const row = (k, v, link) => `<div class="contact-row"><span><small>${k}</small>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</span>${link && !link.startsWith("mailto") && !link.startsWith("tel") ? "" : `<button class="btn copy" type="button" data-copy="${esc(v)}">Copy</button>`}</div>`;
      h += row("Email", P.CONTACT.email, "mailto:" + P.CONTACT.email);
      h += row("Phone", P.CONTACT.phone, "tel:" + P.CONTACT.phone.replace(/\s/g, ""));
      h += row("Location", P.CONTACT.location);
      h += row("GitHub", P.CONTACT.githubLabel, P.CONTACT.github);
      if (P.CONTACT.linkedin) h += row("LinkedIn", P.CONTACT.linkedin.replace(/^https?:\/\/(www\.)?/, ""), P.CONTACT.linkedin);
    } else {
      h += kicker(n.cluster, n.featured ? "featured" : "");
      h += `<h2 class="p-title">${esc(n.title)}</h2>${n.sub ? `<p class="p-sub">${esc(n.sub)}</p>` : ""}`;
      if (n.facts || n.when) {
        h += `<p class="p-meta">${n.when ? `<span>${esc(n.when)}</span>` : ""}${n.team ? `<span>${esc(n.team)}</span>` : ""}${(n.facts || []).map(([k, v]) => `<span>${esc(k)} <b>${esc(v)}</b></span>`).join("")}</p>`;
      }
      if (n.repo) h += `<a class="btn btn-repo" href="${esc(n.repo)}" target="_blank" rel="noopener">${ghIcon} View code on GitHub ↗</a>`;
      if (n.link) h += `<a class="btn btn-repo" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label)} ↗</a>`;
      if (n.why) h += `<p class="why">${esc(n.why)}</p>`;
      if (n.metrics) h += `<dl class="metrics">${n.metrics.map(([k, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(k)}</dd></div>`).join("")}</dl>`;
      if (n.flow) h += `<h4>How it works</h4><ol class="flow">${n.flow.map((f) => `<li>${esc(f)}</li>`).join("")}</ol>`;
      if (n.image) h += `<figure class="cert"><a href="${esc(n.image.src)}" target="_blank" rel="noopener"><img src="${esc(n.image.src)}" width="${n.image.w}" height="${n.image.h}" alt="${esc(n.image.alt)}"></a><figcaption>${esc(n.image.caption)}</figcaption></figure>`;
      if (n.bullets) h += `<h4>${n.cluster === "projects" ? "What I built" : n.cluster === "certs" ? "What it covers" : "What I did"}</h4><ul>${n.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`;
      if (n.stack) h += `<h4>Stack</h4><div class="tags">${n.stack.map((s) => skillTag(s, P.STACK_LINKS[s])).join("")}</div>`;
      if (n.coursework) h += `<h4>Coursework</h4><div class="tags">${n.coursework.map((s) => skillTag(s)).join("")}</div>`;
      if (n.cluster === "experience") {
        const used = nodes.filter((s) => s.kind === "skill" && s.usedIn.includes(n.id));
        h += `<h4>Skills applied</h4><div class="tags">${used.map((s) => skillTag(s.title, s.id)).join("")}</div>`;
      }
      if (n.cluster === "projects" && tourIdx < 0) {
        const i = P.PROJECTS.indexOf(n.id), at = (d) => P.byId[P.PROJECTS[(i + d + P.PROJECTS.length) % P.PROJECTS.length]];
        h += `<nav class="proj-nav" aria-label="Projects"><button class="btn" type="button" data-go="${at(-1).id}"><small>← Previous</small>${esc(at(-1).label)}</button><button class="btn" type="button" data-go="${at(1).id}"><small>Next →</small>${esc(at(1).label)}</button></nav>`;
      }
      if (n.cluster === "certs") {
        h += `<h4>All certifications</h4>` + P.CERTS.filter((id) => id !== n.id).map((id) => linkBtn(id)).join("");
      }
    }
    return h;
  }
  function skillId(name) { const n = nodes.find((x) => x.kind === "skill" && x.title === name); return n && n.id; }

  function renderCluster(cid) {
    const c = clusterById[cid];
    panel.style.setProperty("--kc", c.color);
    let h = kicker(cid, "cluster");
    if (cid === "skills") {
      h += `<h2 class="p-title">Core skills</h2><p class="p-sub">${skillCount} skills, each backed by real work. Click one to see where I used it.</p>`;
      P.SKILLS.forEach((cat) => {
        h += `${P.SKILLS.length > 1 ? `<h4>${esc(cat.name)}</h4>` : ""}`;
        h += cat.items.map(([s]) => {
          const n = P.byId[skillId(s)];
          return linkBtn(n.id, `<em>used in ${n.usedIn.length}</em>`);
        }).join("");
      });
      return h;
    }
    const m = nodes.filter((n) => n.cluster === cid);
    h += `<h2 class="p-title">${esc(c.name)}</h2><p class="p-sub">${m.length} ${m.length === 1 ? "entry" : "entries"}</p><h4>Entries</h4>`;
    h += m.map((n) => linkBtn(n.id, n.when ? `<em>${esc(n.when)}</em>` : "")).join("");
    return h;
  }

  function tourNav() {
    if (tourIdx < 0) return "";
    const t = P.TOUR[tourIdx];
    return `<div class="tour-nav"><button class="btn" type="button" data-tour="-1" ${tourIdx === 0 ? "disabled" : ""}>← Prev</button><span>${tourIdx + 1} / ${P.TOUR.length} · ${esc(t.caption)}</span>${tourIdx < P.TOUR.length - 1 ? `<button class="btn btn-primary" type="button" data-tour="1">Next →</button>` : `<button class="btn btn-primary" type="button" data-tour="end">Finish</button>`}</div>`;
  }

  function openPanel(html) {
    panelBody.innerHTML = html + tourNav();
    panel.classList.add("open"); document.body.classList.add("panel-open");
    panel.scrollTop = 0;
  }
  function closePanel() {
    panel.classList.remove("open"); document.body.classList.remove("panel-open");
    selected = null; focusSet = null; hiLinks = []; tourIdx = -1; qActive = false;
    goHome();
    updateLegend();
  }
  $("#panelClose").addEventListener("click", closePanel);

  panelBody.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { tourIdx = -1; select(go.dataset.go); return; }
    const t = e.target.closest("[data-tour]");
    if (t) { if (t.dataset.tour === "end") { closePanel(); } else tourStep(tourIdx + +t.dataset.tour); return; }
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      const v = cp.dataset.copy;
      const done = () => { cp.textContent = "Copied"; toast("Copied " + v); setTimeout(() => (cp.textContent = "Copy"), 1400); };
      try { navigator.clipboard.writeText(v).then(done, () => selectText(cp)); } catch (_) { selectText(cp); }
    }
  });
  function selectText(btn) {
    const span = btn.previousElementSibling;
    const r = document.createRange(); r.selectNodeContents(span);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  // ---------- selection ----------
  function select(ref) {
    if (ref.startsWith("cluster:")) { // a section with a single entry opens that entry directly
      const only = nodes.filter((n) => n.cluster === ref.slice(8));
      if (only.length === 1) ref = only[0].id;
    }
    selected = ref; qActive = false;
    const color = (id) => clusterById[P.byId[id].cluster].color;
    if (ref.startsWith("cluster:")) {
      const cid = ref.slice(8);
      const m = nodes.filter((n) => n.cluster === cid);
      focusSet = new Set(m.map((n) => n.id));
      hiLinks = cid === "skills" ? [] : m.map((n) => ["@" + cid, n.id, clusterById[cid].color]);
      face(HOME.theta, HOME.phi);
      flyTo(clusterCentroid[cid], cid === "projects" ? 52 : cid === "skills" ? 32 : 37);
      openPanel(renderCluster(cid));
    } else {
      const n = P.byId[ref];
      const rel = new Set([n.id]);
      hiLinks = [];
      if (n.kind === "skill") {
        rel.add(n.parent);
        n.usedIn.forEach((id) => { rel.add(id); hiLinks.push([n.id, id, color(id)]); });
      } else if (n.kind === "cat") {
        nodes.filter((s) => s.parent === n.id).forEach((s) => { rel.add(s.id); hiLinks.push([n.id, s.id, color(n.id)]); });
      } else if (n.stack || n.cluster === "experience") {
        nodes.filter((s) => s.kind === "skill" && s.usedIn.includes(n.id)).forEach((s) => { rel.add(s.id); hiLinks.push([n.id, s.id, clusterById.skills.color]); });
      } else if (n.kind === "hub") {
        ["exp-wipro", ...P.PROJECTS, "edu", "contact"].forEach((id) => { rel.add(id); hiLinks.push([n.id, id, color(id)]); });
      }
      focusSet = rel;
      const p = cur(nodeIndex[n.id]);
      face(HOME.theta + (n.cluster === "projects" ? 0.3 : 0.15), 1.3);
      flyTo(p, n.kind === "skill" ? 13 : n.kind === "cat" ? 32 : n.kind === "hub" ? 24 : n.cluster === "certs" ? 15 : 18);
      openPanel(renderNode(n));
    }
    updateLegend();
    idleT = 0;
  }
  function updateLegend() {
    const cid = selected ? (selected.startsWith("cluster:") ? selected.slice(8) : P.byId[selected] ? P.byId[selected].cluster : "") : "";
    legend.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === cid));
  }

  // Redraw the open panel once the thumbnails exist.
  function refreshPanel() {
    if (selected.startsWith("cluster:")) panelBody.innerHTML = renderCluster(selected.slice(8)) + tourNav();
    else if (P.byId[selected]) panelBody.innerHTML = renderNode(P.byId[selected]) + tourNav();
  }

  // ---------- guided tour ----------
  function tourStep(i) {
    tourIdx = Math.max(0, Math.min(P.TOUR.length - 1, i));
    const keep = tourIdx;
    select(P.TOUR[tourIdx].ref);
    tourIdx = keep;
    panelBody.innerHTML = panelBody.innerHTML.replace(/<div class="tour-nav">[\s\S]*$/, "") + tourNav();
  }
  // select() resets nothing about the tour except via data-go; re-render nav after select
  $("#projBtn").addEventListener("click", () => { tourIdx = -1; select("cluster:projects"); });
  $("#newBtn").addEventListener("click", () => { tourIdx = -1; select(P.latest.id); });
  $("#tourBtn").addEventListener("click", () => { doc.hidden = true; tourStep(0); });

  // ---------- retrieval ----------
  const pipe = [...document.querySelectorAll("#pipe li")];
  const sugg = $("#sugg");
  P.SUGGESTIONS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = s;
    b.addEventListener("click", () => { $("#q").value = s; runQuery(s); });
    sugg.appendChild(b);
  });
  $("#ask").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#q").value.trim(); if (q) runQuery(q); });

  let qTimers = [];
  function runQuery(q) {
    qTimers.forEach(clearTimeout); qTimers = [];
    tourIdx = -1;
    const t0 = performance.now();
    const { results, terms, dim } = R.query(q, 5);
    const ms = (performance.now() - t0).toFixed(1);
    pipe.forEach((li) => li.classList.remove("on"));
    const steps = REDUCED ? [0, 0, 0, 0] : [0, 160, 320, 480];
    steps.forEach((d, i) => qTimers.push(setTimeout(() => pipe[i].classList.add("on"), d)));
    qTimers.push(setTimeout(() => showResults(q, results, terms, dim, ms), REDUCED ? 0 : 560));
  }

  function showResults(q, results, terms, dim, ms) {
    selected = "@query";
    let h = `<p class="p-kicker" style="--kc:var(--accent)"><i></i>Retrieval · top ${results.length}</p>`;
    h += `<h2 class="p-title">“${esc(q)}”</h2>`;
    h += `<p class="p-meta"><span>tf-idf <b>${dim}-d</b></span><span>cosine + title match</span><span><b>${ms} ms</b> in your browser</span></p>`;
    if (!results.length) {
      focusSet = null; hiLinks = []; qActive = false;
      h += `<h4>No match</h4><p>Nothing in the index matches that. Try one of these:</p><div class="tags">${P.SUGGESTIONS.map((s) => `<button type="button" class="tag" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`;
      openPanel(h);
      return;
    }
    // Place the query vector near what it retrieved.
    const top = results.slice(0, 3);
    const wsum = top.reduce((s, r) => s + r.score, 0);
    qAt = [0, 1, 2].map((k) => top.reduce((s, r) => s + cur(nodeIndex[r.node.id])[k] * r.score, 0) / wsum);
    qAt[1] += 6;
    qActive = true; qBorn = clock;
    focusSet = new Set(results.map((r) => r.node.id));
    hiLinks = results.map((r) => ["@query", r.node.id, clusterById[r.node.cluster].color]);
    face(HOME.theta, HOME.phi);
    flyTo(qAt, 58);

    // Answer: the best sentence from the top chunk that has prose, with a citation.
    const src = results.find((r) => r.node.paras || r.node.bullets);
    const best = results[0].node;
    let answer;
    if (best.id === "contact") answer = `Email ${P.CONTACT.email} · Phone ${P.CONTACT.phone} · ${P.CONTACT.location}`;
    else if (best.kind === "skill") answer = best.usedIn.length ? `Yes. ${best.title} (${best.sub}) appears in ${best.usedIn.map((id) => P.byId[id].title).join(", ")}.` : `Yes. ${best.title} is in my ${best.sub} toolkit.`;
    else if (best.kind === "cat") answer = `${best.title}: ${best.items.join(" · ")}.`;
    else if (best.cluster === "certs") answer = best.why ? `${best.title}. ${best.why}` : `${best.title} — ${best.sub}${best.when ? ", " + best.when : ""}.`;
    else if (best.id === "edu") answer = `${best.title}, ${best.sub} (${best.when}). CGPA 6.00 / 10.`;
    else answer = src ? R.extract(src.node, terms) : best.title;
    const cite = best.kind === "skill" || best.kind === "cat" || best.cluster === "certs" || best.id === "edu" || best.id === "contact" || !src ? best : src.node;
    h += `<h4>Answer</h4><blockquote class="answer">${esc(answer)}<cite>[1] ${esc(cite.title)}${cite.when ? " · " + esc(cite.when) : ""}</cite></blockquote>`;
    h += `<h4>Retrieved chunks</h4>`;
    const max = results[0].score;
    h += results.map((r, i) => linkBtn(r.node.id, `<span class="score"><em>${r.score.toFixed(3)}</em><span class="bar"><b style="width:${(r.score / max) * 100}%"></b></span></span>`)).join("");
    h += `<p class="fine">This search runs entirely in the browser: TF-IDF vectors, query expansion, cosine similarity and a title-match boost over ${nodes.length} résumé chunks. The same retrieve-then-cite idea powers my RAG project.</p>`;
    openPanel(h);
    updateLegend();
  }
  panelBody.addEventListener("click", (e) => {
    const t = e.target.closest("[data-q]");
    if (t) { $("#q").value = t.dataset.q; runQuery(t.dataset.q); }
  });

  // ---------- pointer: orbit, zoom, pick ----------
  const pointers = new Map();
  let dragDist = 0, pinch0 = 0, r0 = 0, idleT = 0;
  const v = new THREE.Vector3();
  function project(p) {
    v.set(p[0], p[1], p[2]).project(camera);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z };
  }
  const pxPerUnit = (dist) => H / (2 * Math.tan((camera.fov * Math.PI) / 360) * dist);
  function pick(x, y) {
    let best = -1, bd = Infinity;
    const camPos = camera.position;
    for (let i = 0; i < nodes.length; i++) {
      const p = cur(i);
      const s = project(p);
      if (s.z > 1) continue;
      const dist = Math.hypot(p[0] - camPos.x, p[1] - camPos.y, p[2] - camPos.z);
      const rad = Math.max(12, models[i].s * 1.05 * pxPerUnit(dist));
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < rad && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  const tip = $("#tip");
  const mouse = { x: 0, y: 0 }, par = { x: 0, y: 0 };
  if (!REDUCED) window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1;
  });
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragDist = 0; idleT = 0;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = goal.r; }
  });
  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (prev) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      prev.x = e.clientX; prev.y = e.clientY;
      dragDist += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 1) {
        goal.theta -= dx * 0.0055;
        goal.phi = Math.max(0.25, Math.min(Math.PI - 0.25, goal.phi - dy * 0.0055));
        if (dragDist > 4) canvas.classList.add("dragging");
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) goal.r = Math.max(14, Math.min(170, r0 * pinch0 / d));
      }
      idleT = 0;
      tip.classList.remove("on");
      return;
    }
    if (e.pointerType !== "mouse") return;
    hovered = pick(e.clientX, e.clientY);
    canvas.classList.toggle("pointing", hovered >= 0);
    if (hovered >= 0) {
      const n = nodes[hovered];
      tip.innerHTML = `<small style="color:${clusterById[n.cluster].color}">${esc(clusterById[n.cluster].name)}${n.kind === "skill" ? " · " + esc(n.sub) : ""}</small>${esc(n.title)}${n.when ? ` <span style="color:var(--muted)">· ${esc(n.when)}</span>` : ""}`;
      const tx = Math.min(e.clientX + 16, W - 290), ty = e.clientY + 18;
      tip.style.transform = `translate(${tx}px, ${ty}px)`;
      tip.classList.add("on");
    } else tip.classList.remove("on");
  });
  const endPointer = (e) => {
    const wasClick = pointers.size === 1 && dragDist < 6;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch0 = 0;
    canvas.classList.remove("dragging");
    if (wasClick && e.type === "pointerup") {
      const i = pick(e.clientX, e.clientY);
      if (i >= 0) { tourIdx = -1; select(nodes[i].id); }
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", () => { hovered = -1; tip.classList.remove("on"); });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    goal.r = Math.max(14, Math.min(170, goal.r * Math.exp(e.deltaY * 0.0012)));
    idleT = 0;
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!doc.hidden) closeDoc(); else if (panel.classList.contains("open")) closePanel(); }
    if (e.key === "/" && document.activeElement !== $("#q") && doc.hidden) { e.preventDefault(); $("#q").focus(); }
    if (tourIdx < 0 && doc.hidden && P.PROJECTS.includes(selected) && document.activeElement !== $("#q") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      const N = P.PROJECTS.length; select(P.PROJECTS[(P.PROJECTS.indexOf(selected) + (e.key === "ArrowRight" ? 1 : N - 1)) % N]); return;
    }
    if (tourIdx >= 0 && doc.hidden && document.activeElement !== $("#q")) {
      if (e.key === "ArrowRight") tourStep(tourIdx + 1);
      if (e.key === "ArrowLeft") tourStep(tourIdx - 1);
    }
  });

  // ---------- frame loop ----------
  const train = $("#train"), trainBar = $("#trainBar"), trainText = $("#trainText");
  let clock = 0, last = performance.now();
  const INTRO = 2.2;
  if (REDUCED) train.classList.add("done");
  const k = (dt, rate) => 1 - Math.exp(-dt * rate);

  // Small stills of the models for the lists in the side panel. All are drawn into one atlas, one per frame, and read back once.
  const TH = 160, TC = Math.ceil(Math.sqrt(nodes.length));
  let atlas = null, thumbScene = null, thumbCam = null, thumbNext = 0;
  function renderThumb(i) {
    if (!atlas) {
      atlas = new THREE.WebGLRenderTarget(TH * TC, TH * TC);
      thumbScene = new THREE.Scene();
      thumbScene.fog = new THREE.Fog(0x070a12, 500, 900); // present only so the same shader program is reused
      const l = lights.map((x) => x.clone()); l[1].position.set(2, 4, 5); l[2].position.set(-5, 1, -2); l.forEach((x) => thumbScene.add(x));
      thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); thumbCam.position.set(1.7, 0.9, 4.9); thumbCam.lookAt(0, 0, 0);
    }
    const x0 = (i % TC) * TH, y0 = Math.floor(i / TC) * TH;
    if (i < nodes.length) {
      const g = models[i].group;
      thumbScene.add(g);
      renderer.setClearColor(0x000000, 0);
      atlas.viewport.set(x0, y0, TH, TH); atlas.scissor.set(x0, y0, TH, TH); atlas.scissorTest = true;
      renderer.setRenderTarget(atlas); renderer.clear(); renderer.render(thumbScene, thumbCam);
      renderer.setRenderTarget(null); renderer.setClearColor(0x070a12, 1);
      models[i].holder.add(g);
      return;
    }
    const S = TH * TC, px = new Uint8Array(S * S * 4);
    renderer.readRenderTargetPixels(atlas, 0, 0, S, S, px);
    nodes.forEach((n, k) => {
      const c = document.createElement("canvas"); c.width = c.height = TH;
      const x = c.getContext("2d"), im = x.createImageData(TH, TH), kx = (k % TC) * TH, ky = Math.floor(k / TC) * TH;
      for (let y = 0; y < TH; y++) { const o = ((ky + TH - 1 - y) * S + kx) * 4; im.data.set(px.subarray(o, o + TH * 4), y * TH * 4); }
      x.putImageData(im, 0, 0);
      thumbs[n.id] = c.toDataURL("image/png");
    });
    atlas.dispose();
    if (selected && !panel.scrollTop && panel.classList.contains("open")) refreshPanel();
  }

  // Quality guard: if the first seconds run slow, drop bloom, then resolution.
  let gAcc = 0, gN = 0;
  function guard(raw) {
    if (raw > 0.25 || document.hidden) return; // tab was in the background
    gAcc += raw; gN++;
    if (gN < 80) return;
    const avg = gAcc / gN; gAcc = gN = 0;
    if (avg < 1 / 34) return;
    if (post) { post.dispose(); post = null; }
    else if (renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); [nodePts, dust, pulsePts, qPts].forEach((p) => (p.material.uniforms.uPR.value = 1)); resize(); }
  }

  function frame(now) {
    if (!doc.hidden) { last = now; requestAnimationFrame(frame); return; } // résumé covers the scene
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; clock += dt; idleT += dt;

    // Intro: random vectors converge into clusters.
    if (progress < 1) {
      progress = Math.min(1, clock / INTRO);
      nodePts.material.uniforms.uP.value = progress;
      dust.material.uniforms.uP.value = progress;
      trainBar.style.width = progress * 100 + "%";
      const ep = Math.max(1, Math.round(progress * 40));
      trainText.textContent = `projecting ${nodes.length} chunks → 3D · epoch ${String(ep).padStart(2, "0")}/40`;
      if (progress >= 1) train.classList.add("done");
    }
    dust.material.uniforms.uT.value = clock;
    if (sky.visible && sky.material.color.r < 0.385) sky.material.color.addScalar(REDUCED ? 0.385 : dt * 0.28); // image is stored 2.6x brighter to avoid banding
    edgeMat.opacity += ((progress >= 1 ? (focusSet ? 0.1 : 0.22) : progress * 0.15) - edgeMat.opacity) * k(dt, 3);

    if (progress >= 1) { if (thumbNext <= nodes.length) renderThumb(thumbNext++); else guard(raw); }

    // Camera.
    const panelOpen = panel.classList.contains("open");
    goal.ox = panelOpen && !isPhone() ? Math.min(440, W * 0.92) / 2 : selected || PHONE ? 0 : -W * 0.13;
    goal.oy = panelOpen ? (isPhone() ? H * 0.24 : H * 0.03) : PHONE ? H * 0.01 : H * 0.075;
    if (!REDUCED && idleT > 5 && !panelOpen && pointers.size === 0) goal.theta += dt * 0.045 * Math.cos(clock * 0.16); // slow sway, stays near the composed view
    const f = k(dt, 3.2);
    for (const key in goal) rig[key] += (goal[key] - rig[key]) * f;
    // Subtle parallax toward the mouse when nobody is dragging.
    const pf = k(dt, 2);
    par.x += ((pointers.size ? 0 : mouse.x * 0.05) - par.x) * pf;
    par.y += ((pointers.size ? 0 : mouse.y * 0.035) - par.y) * pf;
    const th = rig.theta + par.x, ph = rig.phi + par.y;
    const sp = Math.sin(ph);
    camera.position.set(rig.tx + rig.r * sp * Math.sin(th), rig.ty + rig.r * Math.cos(ph), rig.tz + rig.r * sp * Math.cos(th));
    camera.lookAt(rig.tx, rig.ty, rig.tz);
    camera.setViewOffset(W, H, rig.ox, rig.oy, W, H);
    camera.updateMatrixWorld();
    scene.fog.near = rig.r * 1.05 + 6; scene.fog.far = rig.r * 1.6 + 70;
    // Key light follows the camera's upper right, rim light sits behind.
    lights[1].position.set(Math.sin(th + 0.6) * 5, 5, Math.cos(th + 0.6) * 5);
    lights[2].position.set(Math.sin(th + 3.6) * 5, 1.5, Math.cos(th + 3.6) * 5);

    // Node size / alpha targets.
    const grow = ease(Math.max(0, Math.min(1, (progress - 0.55) / 0.45)));
    const mt = REDUCED ? 1.6 : clock;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const inFocus = !focusSet || focusSet.has(n.id);
      let s = SIZE[n.kind] * (i === hovered ? 1.7 : 1) * (focusSet && focusSet.has(n.id) ? 1.25 : 1);
      if (n.id === selected) s *= 1.35 + 0.12 * Math.sin(clock * 4);
      const m = models[i];
      const a = (inFocus ? 1 : 0.22) * (1 - (n.id === selected ? 1 : 0.8) * grow); // the glow gives way to the model
      aSize.array[i] += (s - aSize.array[i]) * k(dt, 10);
      aAlpha.array[i] += (a - aAlpha.array[i]) * k(dt, 6);

      const chosen = n.id === selected;
      const ms = m.base * grow * (i === hovered && !chosen ? 1.14 : 1) * (inFocus ? 1 : 0.6);
      m.s += (ms - m.s) * (REDUCED ? 1 : k(dt, 8));
      m.holder.visible = m.s > 0.02 || clock < 0.1; // drawn once at size 0 so shaders and textures are ready before they are needed
      if (m.holder.visible) {
        const q = cur(i);
        m.holder.position.set(q[0], q[1] + (REDUCED ? 0 : Math.sin(clock * 0.8 + i * 1.9) * 0.05 * m.base), q[2]);
        m.holder.scale.setScalar(m.s);
        const yaw = HOME.theta + (m.free || REDUCED ? 0 : Math.sin(clock * (chosen ? 0.55 : 0.4) + i * 1.3) * (chosen ? 0.45 : 0.28));
        m.holder.rotation.y += (yaw - m.holder.rotation.y) * k(dt, 5);
        m.update(mt + i * 0.7);
      }
    }
    aSize.needsUpdate = true; aAlpha.needsUpdate = true;

    // Turntable under the selected entry.
    const si = nodeIndex[selected];
    const so = si === undefined || nodes[si].kind === "skill" ? 0 : 0.42;
    if (so) { const q = nodes[si].pos, b = models[si].base; stage3d.position.set(q[0], q[1] - b * 1.12, q[2]); stage3d.scale.setScalar(b); stageMat.color.set(clusterById[nodes[si].cluster].color); }
    stageMat.opacity += (so - stageMat.opacity) * k(dt, so ? 3 : 9);
    stage3d.visible = stageMat.opacity > 0.01;
    if (!REDUCED) stage3d.rotation.y = clock * 0.12;

    // Base edges follow the intro.
    if (progress < 1 || !edges.userData.done) {
      edgePairs.forEach((pr, i) => { edgePos.set(refPos(pr[0]), i * 6); edgePos.set(refPos(pr[1]), i * 6 + 3); });
      edgeGeo.attributes.position.needsUpdate = true;
      if (progress >= 1) edges.userData.done = true;
    }

    // Highlight lines.
    const tmp = hiLines.userData.c || (hiLines.userData.c = new THREE.Color());
    const nL = Math.min(MAXH, hiLinks.length);
    for (let i = 0; i < nL; i++) {
      const [a, b, c] = hiLinks[i];
      hiPos.set(refPos(a), i * 6); hiPos.set(refPos(b), i * 6 + 3);
      tmp.set(c); hiCol.set([tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b], i * 6);
    }
    hiGeo.setDrawRange(0, nL * 2);
    hiGeo.attributes.position.needsUpdate = true; hiGeo.attributes.color.needsUpdate = true;
    hiMat.opacity += ((nL ? (si === undefined ? 0.75 : 0.4) : 0) - hiMat.opacity) * k(dt, 5);

    // Pulses flow from the selected chunk (or query) out to each linked chunk.
    for (let i = 0; i < MAXH * PULSES; i++) {
      const li = i % MAXH, j = (i / MAXH) | 0;
      if (li < nL && !REDUCED) {
        const [a, b, c] = hiLinks[li];
        const pa = refPos(a), pb = refPos(b);
        const t = (clock * 0.55 + li * 0.137 + j / PULSES) % 1;
        pPos.setXYZ(i, pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t);
        tmp.set(c); pCol.setXYZ(i, Math.min(1, tmp.r * 1.4), Math.min(1, tmp.g * 1.4), Math.min(1, tmp.b * 1.4));
        pSize.array[i] = 3.4 * hiMat.opacity * Math.sin(Math.PI * t);
      } else pSize.array[i] = 0;
    }
    pPos.needsUpdate = true; pCol.needsUpdate = true; pSize.needsUpdate = true;

    // Query vector.
    qPos.setXYZ(0, qAt[0], qAt[1], qAt[2]); qPos.needsUpdate = true;
    const qs = qActive ? Math.min(1, (clock - qBorn) * 3) * (9 + 1.5 * Math.sin(clock * 5)) : 0;
    qSize.array[0] += (qs - qSize.array[0]) * k(dt, 10); qSize.needsUpdate = true;

    if (post) post.render(); else renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(frame);
  }

  // Labels sit under their model. They are placed in order of importance and hidden if they would overlap.
  let taken = [], hud = [], labelTick = 0;
  const shown = new Float32Array(nodes.length);
  const lblW = [], lblH = [];
  function measure() {
    labels.forEach((el, i) => { lblW[i] = el.offsetWidth; lblH[i] = el.offsetHeight; });
    clusterLabels.forEach((l) => { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    hud = [".brand > *", ".actions .btn", ".askrow", ".sugg .chip", ".legend button"].flatMap((q) => [...document.querySelectorAll(q)])
      .map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - 6, r.top - 4, r.right + 6, r.bottom + 4]);
    hudDirty = false;
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => (hudDirty = true));
  function claim(x, y, w, h, force) {
    const r = [x - 3, y - 2, x + w + 3, y + h + 2];
    if (!force && taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) return false;
    taken.push(r);
    return true;
  }
  function placeLabels() {
    if (hudDirty || labelTick++ % 45 === 0) measure();
    const camPos = camera.position;
    const selNode = selected && P.byId[selected];
    const skillsFocused = selected === "cluster:skills" || (selNode && selNode.cluster === "skills");
    const showAll = progress > 0.85;
    const depth = (p) => Math.hypot(p[0] - camPos.x, p[1] - camPos.y, p[2] - camPos.z);
    taken = hud.slice();

    const single = selNode && selNode.kind !== "skill" && selNode.kind !== "cat";
    clusterLabels.forEach(({ c, el, w, h }) => {
      const p = clusterCentroid[c.id];
      const s = project([p[0], p[1] + clusterLift[c.id], p[2]]);
      const x = s.x - w / 2, y = s.y - h / 2;
      const vis = showAll && !PHONE && s.z < 1 && !single && !(selected && selected === "cluster:" + c.id) && claim(x, y, w, h);
      el.style.opacity = vis ? (focusSet ? 0.55 : 1) : 0;
      el.style.pointerEvents = vis ? "auto" : "none";
      el.tabIndex = vis ? 0 : -1;
      if (vis) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });

    const order = nodes.map((n, i) => {
      const p = cur(i), d = depth(p);
      const rank = i === hovered ? 0 : focusSet && focusSet.has(n.id) ? 1 : n.kind === "skill" || n.kind === "cat" ? 3 : 2;
      return { i, n, d, rank, s: project(p) };
    }).sort((a, b) => a.rank - b.rank || a.d - b.d);
    order.forEach(({ i, n, d, s }) => {
      let o = 0;
      const y = s.y + models[i].s * (n.id === "proj-medvqa" ? 1.2 : 1.08) * pxPerUnit(d) + 5, x = s.x - lblW[i] / 2;
      if (showAll && s.z < 1 && n.id !== selected) {
        const inFocus = !focusSet || focusSet.has(n.id);
        if (n.kind === "skill") o = i === hovered || skillsFocused || (focusSet && inFocus) ? (inFocus ? 0.95 : 0.3) : 0;
        else if (!PHONE && (n.kind === "cat" || n.id === "contact")) o = i === hovered || (focusSet && inFocus) ? 0.95 : 0;
        else o = inFocus ? 1 : 0;
        if (o && !claim(x, y, lblW[i], lblH[i], i === hovered)) o = 0;
      }
      shown[i] += (o - shown[i]) * (REDUCED ? 1 : 0.16);
      const el = labels[i];
      el.style.opacity = shown[i].toFixed(2);
      if (shown[i] > 0.01) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  }

  setTimeout(() => { const h = $("#hint"); if (h) h.style.opacity = "0.55"; }, 9000);
  requestAnimationFrame(frame);
})();
