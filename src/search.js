/* A tiny retrieval engine that runs in the browser: TF-IDF vectors + cosine similarity,
   with query expansion and sentence-level answer extraction (citation-aware, like a RAG pipeline). */
window.Retriever = (function () {
  const STOP = new Set(("a an the and or of to in on for with is are was were be been do does did you your " +
    "have has had i me my we our it its this that what which who how can could would should any about at by " +
    "from as into tell show give list there their them they he she his her ever used use using know worked work on").split(" "));

  const SYN = {
    vector: "faiss database", db: "database", database: "mysql sqlite faiss sql",
    cloud: "aws azure gcp lambda serverless", deploy: "deployment deployed docker", deployment: "deploy deployed docker",
    llm: "rag langchain openai lora", genai: "llm rag openai", gpt: "openai llm",
    internship: "intern wipro", intern: "wipro", wipro: "intern internship experience", experience: "intern wipro", job: "intern wipro", company: "wipro",
    contact: "email phone github", email: "contact mail", reach: "contact email phone", hire: "contact email",
    phone: "contact number", call: "phone", location: "coimbatore", where: "coimbatore located based", live: "coimbatore",
    study: "education btech amrita", college: "amrita education", university: "amrita education", degree: "btech education",
    gpa: "cgpa", grade: "cgpa", marks: "cgpa",
    tuning: "lora finetune qwen3 peft", huggingface: "hugging face transformers", hf: "huggingface hugging face", course: "certificate certification", courses: "certificate certification",
    cert: "certification certificate", certificate: "certification", certification: "certificate",
    realtime: "real time websocket", websocket: "websockets real time",
    ml: "machine learning scikit tensorflow pytorch", ai: "artificial intelligence",
    devops: "docker cicd github actions mlops", cicd: "github actions", pipeline: "pipelines",
    frontend: "react", backend: "fastapi flask api", api: "rest fastapi flask",
    rag: "retrieval faiss langchain", finetune: "lora fine tuning", finetuning: "lora",
    nlp: "transformers sentiment intent embedding", microservice: "microservices docker",
    ride: "zoomcab", uber: "zoomcab ride", cab: "zoomcab", taxi: "zoomcab",
    chatbot: "chatbot sentiment intent", bot: "chatbot",
    deep: "pytorch tensorflow", neural: "pytorch tensorflow", container: "docker",
    project: "project", projects: "project", skill: "skills", tool: "skills",
    language: "languages python", languages: "python cpp sql javascript typescript",
    security: "encryption cryptography aes rsa signature tamper jwt totp rbac", secure: "security encryption",
    encryption: "aes rsa cryptography security", crypto: "cryptography aes rsa", cybersecurity: "security forensic encryption",
    forensic: "evidence custody tamper", evidence: "forensic custody", hash: "sha integrity", auth: "jwt totp authentication",
    distributed: "leader election redis lock pubsub zoomcab", system: "distributed", scalable: "distributed redis",
    redis: "geo lock pubsub cache", node: "nodejs express", javascript: "node react typescript", typescript: "react",
    password: "vault generator", vault: "password", task: "taskmaster productivity", todo: "task taskmaster",
    productivity: "taskmaster task", reminder: "scheduler notification", agent: "rag llamaindex tool",
    jira: "docsync atlassian confluence", confluence: "docsync atlassian jira", atlassian: "docsync forge rovo", hackathon: "codegeist docsync", latest: "newest recent docsync", newest: "latest recent docsync", recent: "latest newest docsync",
    medical: "radiology xray vqa", healthcare: "medical radiology", xray: "radiology chest medical", research: "paper publication vqa", published: "paper research", paper: "research publication", vision: "multimodal vqa image",
    fire: "firesafexr safety extinguisher", vr: "firesafexr godot simulator", game: "godot simulator firesafexr", unity: "godot simulator", simulation: "simulator godot",
    llama: "groq llamaindex", groq: "llama", gemini: "llm concierge", github: "code repository",
  };

  function norm(s) {
    return s.toLowerCase()
      .replace(/c\+\+/g, " cpp ")
      .replace(/ci\/cd/g, " cicd ")
      .replace(/scikit-learn/g, " scikit learn sklearn ")
      .replace(/b\.tech/g, " btech ")
      .replace(/auc-roc/g, " aucroc ")
      .replace(/real-time/g, " realtime real time ");
  }
  function stem(t) {
    if (t.length > 4 && t.endsWith("ies")) return t.slice(0, -3) + "y";
    if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
    return t;
  }
  function tokens(s) {
    return norm(s).split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t)).map(stem);
  }

  let docs = [], idf = {}, vocab = 0;

  function vec(toks, weights) {
    const v = {};
    toks.forEach((t, i) => { v[t] = (v[t] || 0) + (weights ? weights[i] : 1); });
    let n = 0;
    for (const t in v) { v[t] = (1 + Math.log(v[t])) * (idf[t] || 0); n += v[t] * v[t]; }
    n = Math.sqrt(n) || 1;
    for (const t in v) v[t] /= n;
    return v;
  }

  function build(nodes) {
    const df = {};
    const tok = nodes.map((n) => tokens(n.text));
    tok.forEach((ts) => new Set(ts).forEach((t) => (df[t] = (df[t] || 0) + 1)));
    const N = nodes.length;
    for (const t in df) idf[t] = Math.log(1 + N / df[t]);
    vocab = Object.keys(df).length;
    docs = nodes.map((n, i) => ({ node: n, v: vec(tok[i]), title: new Set(tokens(n.title)), sub: new Set(tokens(n.sub || "")) }));
  }

  function expand(q) {
    const base = tokens(q);
    const toks = [], w = [];
    base.forEach((t) => {
      toks.push(t); w.push(1);
      const s = SYN[t];
      if (s) tokens(s).forEach((x) => { toks.push(x); w.push(0.55); });
    });
    return { toks, w, base };
  }

  function query(q, k) {
    const { toks, w, base } = expand(q);
    const qv = vec(toks.filter((t) => idf[t]), w.filter((_, i) => idf[toks[i]]));
    const known = [...new Set(base)].filter((t) => idf[t]);
    const total = known.reduce((a, t) => a + idf[t], 0) || 1;
    const res = docs.map((d) => {
      let s = 0;
      for (const t in qv) if (d.v[t]) s += qv[t] * d.v[t];
      // Naming an entry should find it: reward query words that appear in its title or subtitle, rare words most.
      if (s > 0) known.forEach((t) => { s += (idf[t] / total) * (d.title.has(t) ? 0.3 : d.sub.has(t) ? 0.15 : 0); });
      return { node: d.node, score: s };
    }).filter((r) => r.score > 0.02).sort((a, b) => b.score - a.score).slice(0, k || 5);
    return { results: res, terms: new Set(toks), base, dim: vocab };
  }

  // Pick the sentence in the top chunk that best overlaps the query.
  function extract(node, terms) {
    const parts = [...(node.paras || []), ...(node.bullets || [])]
      .flatMap((p) => p.split(/(?<=[.;])\s+(?=[A-Z])/));
    if (!parts.length) return null;
    let best = parts[0], bs = -1;
    parts.forEach((p) => {
      const s = tokens(p).reduce((a, t) => a + (terms.has(t) ? idf[t] || 0 : 0), 0);
      if (s > bs) { bs = s; best = p; }
    });
    return best;
  }

  return { build, query, extract, get dim() { return vocab; } };
})();
