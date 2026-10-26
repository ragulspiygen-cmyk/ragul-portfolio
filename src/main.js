/* Ragul's Latent Space — the résumé rendered as a 3D embedding cloud (Three.js / WebGL). */
(function () {
  const P = window.PORTFOLIO;
  const R = window.Retriever;
  const $ = (s) => document.querySelector(s);
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPhone = () => window.innerWidth <= 760;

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
      `<span class="when">${esc(n.when || "")}</span></div><ul>${n.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}` +
      `<li><strong>Stack:</strong> ${n.stack.map(esc).join(" · ")}</li></ul></div>`;
  }).join("");
  $("#docSkills").innerHTML = P.SKILLS.map((c) => `<div><span>${esc(c.name)}</span><p>${c.items.map((i) => esc(i[0])).join(" · ")}</p></div>`).join("");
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
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 600);

  // Seeded randomness so the layout is identical on every visit.
  let seed = 7;
  const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const sphere = (r) => { const u = rand() * 2 - 1, th = rand() * Math.PI * 2, rr = r * Math.cbrt(rand()); const s = Math.sqrt(1 - u * u); return [rr * s * Math.cos(th), rr * u, rr * s * Math.sin(th)]; };
  const fib = (i, n, r) => { const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2; const rad = Math.sqrt(1 - y * y); const th = i * 2.399963; return [Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // ---------- layout ----------
  const SIZE = { hub: 15, major: 10, cat: 7.5, skill: 5 };
  const nodes = P.nodes;
  const nodeIndex = {};
  nodes.forEach((n, i) => (nodeIndex[n.id] = i));

  P.CLUSTERS.forEach((c) => {
    const members = nodes.filter((n) => n.cluster === c.id && n.kind !== "skill" && n.kind !== "cat");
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
    const kr = cats.length === 1 ? 10 : 3.6;
    kids.forEach((k, j) => (k.pos = add(cn.pos, fib(j, kids.length, kr).map((v) => v + gauss() * 0.35))));
  });
  const clusterCentroid = {}, clusterLift = {};
  P.CLUSTERS.forEach((c) => {
    const m = nodes.filter((n) => n.cluster === c.id);
    clusterCentroid[c.id] = [0, 1, 2].map((k) => m.reduce((s, n) => s + n.pos[k], 0) / m.length);
    // Cluster label floats just above the highest member.
    const top = Math.max(...m.map((n) => n.pos[1])) - clusterCentroid[c.id][1];
    clusterLift[c.id] = c.id === "skills" ? 12 : m.length === 1 ? 6 : Math.max(9, top + 4);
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
          gl_PointSize = aSize * uPR * (240.0 / -mv.z);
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
    const n = c.id === "skills" ? 600 : c.id === "profile" ? 260 : 380;
    const sig = c.id === "skills" ? 6.5 : 5;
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
  let progress = REDUCED ? 1 : 0;
  const ease = (p) => 1 - Math.pow(1 - p, 3);
  const cur = (i) => { const e = ease(progress), a = nodeStart[i], b = nodes[i].pos; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
  const refPos = (ref) => {
    if (ref === "@query") return qAt;
    if (ref.startsWith("@")) { const c = clusterCentroid[ref.slice(1)], e = ease(progress); return c.map((v) => v * e); }
    return cur(nodeIndex[ref]);
  };

  // ---------- camera rig: damped orbit around a moving target ----------
  const rig = { theta: 0.55, phi: 1.25, r: 100, tx: 0, ty: -6, tz: 0, ox: 0, oy: 0 };
  const goal = { theta: 0.55, phi: 1.25, r: 100, tx: 0, ty: -6, tz: 0, ox: 0, oy: 0 };
  if (!REDUCED) rig.r = 160;
  const homeR = () => (isPhone() ? 125 : 100);
  goal.r = homeR();
  function flyTo(p, r) { goal.tx = p[0]; goal.ty = p[1]; goal.tz = p[2]; goal.r = isPhone() && r < 100 ? r * 1.5 : r; }

  let W = 1, H = 1;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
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
  const kicker = (cid, extra) => `<p class="p-kicker" style="--kc:${clusterById[cid].color}"><i></i>${esc(clusterById[cid].name)}${extra ? " · " + esc(extra) : ""}</p>`;
  const linkBtn = (id, right) => {
    const n = P.byId[id];
    return `<button class="list-link" data-go="${id}" type="button"><i style="background:${clusterById[n.cluster].color}"></i><span>${esc(n.title)}<small>${esc(n.sub || "")}</small></span>${right || ""}</button>`;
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
      h += kicker(n.cluster);
      h += `<h2 class="p-title">${esc(n.title)}</h2>${n.sub ? `<p class="p-sub">${esc(n.sub)}</p>` : ""}`;
      if (n.facts || n.when) {
        h += `<p class="p-meta">${n.when ? `<span>${esc(n.when)}</span>` : ""}${(n.facts || []).map(([k, v]) => `<span>${esc(k)} <b>${esc(v)}</b></span>`).join("")}</p>`;
      }
      if (n.repo) h += `<a class="btn btn-repo" href="${esc(n.repo)}" target="_blank" rel="noopener">${ghIcon} View code on GitHub ↗</a>`;
      if (n.bullets) h += `<h4>${n.cluster === "projects" ? "What I built" : "What I did"}</h4><ul>${n.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`;
      if (n.stack) h += `<h4>Stack</h4><div class="tags">${n.stack.map((s) => skillTag(s, P.STACK_LINKS[s])).join("")}</div>`;
      if (n.coursework) h += `<h4>Coursework</h4><div class="tags">${n.coursework.map((s) => skillTag(s)).join("")}</div>`;
      if (n.cluster === "experience") {
        const used = nodes.filter((s) => s.kind === "skill" && s.usedIn.includes(n.id));
        h += `<h4>Skills applied</h4><div class="tags">${used.map((s) => skillTag(s.title, s.id)).join("")}</div>`;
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
    goal.r = Math.max(goal.r, homeR() * 0.85);
    updateLegend();
  }
  $("#panelClose").addEventListener("click", closePanel);

  panelBody.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { tourIdx = -1; select(go.dataset.go); return; }
    const t = e.target.closest("[data-tour]");
    if (t) { if (t.dataset.tour === "end") { closePanel(); flyTo([0, -7, 0], homeR()); } else tourStep(tourIdx + +t.dataset.tour); return; }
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
    selected = ref; qActive = false;
    const color = (id) => clusterById[P.byId[id].cluster].color;
    if (ref.startsWith("cluster:")) {
      const cid = ref.slice(8);
      const m = nodes.filter((n) => n.cluster === cid);
      focusSet = new Set(m.map((n) => n.id));
      hiLinks = cid === "skills" ? [] : m.map((n) => ["@" + cid, n.id, clusterById[cid].color]);
      flyTo(clusterCentroid[cid], cid === "skills" ? 46 : 34);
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
      flyTo(p, n.kind === "skill" ? 24 : n.kind === "hub" ? 48 : hiLinks.length > 3 ? 40 : 28);
      openPanel(renderNode(n));
    }
    updateLegend();
    idleT = 0;
  }
  function updateLegend() {
    const cid = selected ? (selected.startsWith("cluster:") ? selected.slice(8) : P.byId[selected] ? P.byId[selected].cluster : "") : "";
    legend.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === cid));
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
    h += `<p class="p-meta"><span>tf-idf <b>${dim}-d</b></span><span>cosine similarity</span><span><b>${ms} ms</b> in your browser</span></p>`;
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
    flyTo(qAt, 52);

    // Answer: the best sentence from the top chunk that has prose, with a citation.
    const src = results.find((r) => r.node.paras || r.node.bullets);
    const best = results[0].node;
    let answer;
    if (best.id === "contact") answer = `Email ${P.CONTACT.email} · Phone ${P.CONTACT.phone} · ${P.CONTACT.location}`;
    else if (best.kind === "skill") answer = best.usedIn.length ? `Yes. ${best.title} (${best.sub}) appears in ${best.usedIn.map((id) => P.byId[id].title).join(", ")}.` : `Yes. ${best.title} is in my ${best.sub} toolkit.`;
    else if (best.kind === "cat") answer = `${best.title}: ${best.items.join(" · ")}.`;
    else if (best.cluster === "certs") answer = `${best.title} — ${best.sub}${best.when ? ", " + best.when : ""}.`;
    else if (best.id === "edu") answer = `${best.title}, ${best.sub} (${best.when}). CGPA 6.00 / 10.`;
    else answer = src ? R.extract(src.node, terms) : best.title;
    const cite = best.kind === "skill" || best.kind === "cat" || best.cluster === "certs" || best.id === "edu" || best.id === "contact" || !src ? best : src.node;
    h += `<h4>Answer</h4><blockquote class="answer">${esc(answer)}<cite>[1] ${esc(cite.title)}${cite.when ? " · " + esc(cite.when) : ""}</cite></blockquote>`;
    h += `<h4>Retrieved chunks</h4>`;
    const max = results[0].score;
    h += results.map((r, i) => linkBtn(r.node.id, `<span class="score"><em>${r.score.toFixed(3)}</em><span class="bar"><b style="width:${(r.score / max) * 100}%"></b></span></span>`)).join("");
    h += `<p class="fine">This search runs entirely in the browser: TF-IDF vectors, query expansion and cosine similarity over ${nodes.length} résumé chunks. The same retrieve-then-cite idea powers my RAG project.</p>`;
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
  function pick(x, y) {
    let best = -1, bd = Infinity;
    const camPos = camera.position;
    for (let i = 0; i < nodes.length; i++) {
      const p = cur(i);
      const s = project(p);
      if (s.z > 1) continue;
      const dist = Math.hypot(p[0] - camPos.x, p[1] - camPos.y, p[2] - camPos.z);
      const rad = Math.max(12, (aSize.array[i] * 240 / dist) / 2 + 4);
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
    if (tourIdx >= 0 && doc.hidden && document.activeElement !== $("#q")) {
      if (e.key === "ArrowRight") tourStep(tourIdx + 1);
      if (e.key === "ArrowLeft") tourStep(tourIdx - 1);
    }
  });

  // ---------- frame loop ----------
  const train = $("#train"), trainBar = $("#trainBar"), trainText = $("#trainText");
  let clock = 0, last = performance.now();
  const INTRO = 2.8;
  if (REDUCED) train.classList.add("done");
  const k = (dt, rate) => 1 - Math.exp(-dt * rate);

  function frame(now) {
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
    edgeMat.opacity += ((progress >= 1 ? (focusSet ? 0.1 : 0.22) : progress * 0.15) - edgeMat.opacity) * k(dt, 3);

    // Camera.
    const panelOpen = panel.classList.contains("open");
    goal.ox = panelOpen && !isPhone() ? Math.min(420, W * 0.92) / 2 : 0;
    goal.oy = panelOpen && isPhone() ? H * 0.2 : 0;
    if (!REDUCED && idleT > 5 && !panelOpen && pointers.size === 0) goal.theta += dt * 0.05;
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

    // Node size / alpha targets.
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const inFocus = !focusSet || focusSet.has(n.id);
      let s = SIZE[n.kind] * (i === hovered ? 1.7 : 1) * (focusSet && focusSet.has(n.id) ? 1.25 : 1);
      if (n.id === selected) s *= 1.35 + 0.12 * Math.sin(clock * 4);
      const a = inFocus ? 1 : 0.22;
      aSize.array[i] += (s - aSize.array[i]) * k(dt, 10);
      aAlpha.array[i] += (a - aAlpha.array[i]) * k(dt, 6);
    }
    aSize.needsUpdate = true; aAlpha.needsUpdate = true;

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
    hiMat.opacity += ((nL ? 0.75 : 0) - hiMat.opacity) * k(dt, 5);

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

    renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(frame);
  }

  function placeLabels() {
    const camPos = camera.position;
    const skillsFocused = selected === "cluster:skills" || (selected && P.byId[selected] && P.byId[selected].cluster === "skills");
    const showAll = progress > 0.85;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i], el = labels[i];
      const p = cur(i);
      const s = project(p);
      const dist = Math.hypot(p[0] - camPos.x, p[1] - camPos.y, p[2] - camPos.z);
      let o = 0;
      if (showAll && s.z < 1) {
        if (n.kind === "skill") {
          if (i === hovered || (focusSet && focusSet.has(n.id)) || skillsFocused || dist < 34) o = focusSet && !focusSet.has(n.id) ? 0.25 : 0.9;
        } else {
          o = Math.max(0.25, Math.min(1, 1.6 - dist / 110));
          if (focusSet && !focusSet.has(n.id)) o *= 0.3;
          if (isPhone() && n.kind === "cat" && !skillsFocused) o *= 0.5;
        }
      }
      el.style.opacity = o.toFixed(2);
      if (o > 0.01) el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(s.y - 7).toFixed(1)}px, 0)`;
    }
    clusterLabels.forEach(({ c, el }) => {
      const p = clusterCentroid[c.id];
      const top = [p[0], p[1] + clusterLift[c.id], p[2]];
      const s = project(top);
      const vis = showAll && s.z < 1 && !(selected && selected === "cluster:" + c.id);
      el.style.opacity = vis ? (focusSet ? 0.55 : 1) : 0;
      el.style.pointerEvents = vis ? "auto" : "none";
      el.tabIndex = vis ? 0 : -1;
      if (vis) el.style.transform = `translate3d(${(s.x - el.offsetWidth / 2).toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
    });
  }

  setTimeout(() => { const h = $("#hint"); if (h) h.style.opacity = "0.55"; }, 9000);
  requestAnimationFrame(frame);
})();
