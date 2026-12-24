/* Résumé content as an index of "chunks". Every point in the 3D space is one entry here.
   Edit this file to update the portfolio. Set LINKEDIN to your profile URL to show it. */
window.PORTFOLIO = (function () {
  const LINKEDIN = ""; // e.g. "https://www.linkedin.com/in/your-handle"
  const GH = "https://github.com/ragulspiygen-cmyk";

  // "at" / "phone" are positions as seen from the opening camera: x right, y up, z towards the viewer.
  const CLUSTERS = [
    { id: "profile",    name: "Profile",        color: "#f4ebd9", at: [-9, 1, 2],     phone: [0, 17, 2] },
    { id: "experience", name: "Experience",     color: "#f2b661", at: [-25, 12, -5],  phone: [-14, 17, -2] },
    { id: "projects",   name: "Projects",       color: "#f07a68", at: [24, 1.2, 0],     phone: [0, -8.5, 0] },
    { id: "skills",     name: "Skills",         color: "#5ed3be", at: [-11, -17, -3], phone: [10, 29, -3] },
    { id: "education",  name: "Education",      color: "#b39bff", at: [-30, -7, 5],   phone: [-10, 29, 0] },
    { id: "certs",      name: "Certifications", color: "#6fb8ff", at: [26, -24.5, 4],   phone: [0, -33.5, 0] },
    { id: "contact",    name: "Contact",        color: "#f38bbe", at: [-7, 19, -4],   phone: [14, 17, -2] },
  ];

  const CONTACT = {
    email: "ragul.spiygen@gmail.com",
    phone: "+91 6369056122",
    location: "Coimbatore, Tamil Nadu",
    github: GH,
    githubLabel: "github.com/ragulspiygen-cmyk",
    linkedin: LINKEDIN,
  };

  // Rotating taglines under the name.
  const ROLES = [
    "AI / ML Developer",
    "LLM & RAG Systems",
    "Distributed Backends",
    "Security Engineering",
    "Model Deployment · Cloud",
  ];

  const nodes = [
    {
      id: "profile", cluster: "profile", kind: "hub",
      title: "Ragul", label: "Ragul",
      sub: "AI / ML Developer · Model Deployment · Cloud Computing · LLM & RAG Systems",
      paras: [
        "AI/ML Developer and Computer Science undergraduate with production-oriented experience building end-to-end ML pipelines, LLM-powered RAG systems, and deployed REST API services.",
        "Completed AI internship at Wipro; built nine projects, including a Jira to Confluence AI agent, a medical VQA research paper, a 3D training simulator and a distributed ride-hailing system.",
        "Seeking ML Engineering roles to apply MLOps practices and LLM/RAG expertise to real-world problems.",
      ],
      keywords: "summary about who are you introduction profile ml engineer looking seeking role hire",
    },
    {
      id: "exp-wipro", cluster: "experience", kind: "major",
      title: "Artificial Intelligence Intern", label: "AI Intern · Wipro",
      sub: "Wipro", when: "2024",
      bullets: [
        "Built end-to-end ML pipelines (preprocessing → feature engineering → model training → model evaluation) on production datasets using Python, scikit-learn, and TensorFlow; applied AUC-ROC, F1, and accuracy metrics to validate outputs before deployment.",
        "Developed classification and regression models for business automation; reduced manual data processing time through scripted MLOps-style workflows and collaborated cross-functionally to integrate AI solutions.",
      ],
      keywords: "wipro internship intern work experience job company role responsibilities ai artificial intelligence wipro",
    },
    {
      id: "proj-docsync", cluster: "projects", kind: "major", featured: true,
      title: "DocSync AI", label: "DocSync AI",
      sub: "Evidence-Verified Jira to Confluence Sync", when: "Dec 2026",
      team: "Team build · Atlassian Codegeist 2026",
      repo: GH + "/docsync-ai",
      why: "When a Jira issue changes how a system behaves, the Confluence page about it goes out of date. DocSync AI finds that page and drafts the fix, and a person approves it before anything is published.",
      metrics: [["145", "tests passing"], ["0", "writes without approval"], ["1", "PUT per approval"]],
      flow: ["Jira issue changes", "Rovo agent reads the evidence", "Draft with cited sources", "Human approves the diff", "Publish and read back"],
      bullets: [
        "Built a Forge app with a Jira issue panel and a Rovo agent. The agent can only read context and save drafts. Publishing is a separate path that needs a human click, and a manifest test checks this.",
        "Every claim in a draft must cite a real Jira source ID. Unknown IDs are rejected, and numbers that are not in the cited evidence show a warning to the reviewer.",
        "Approval is tied to the exact page version and body hash. If someone edits the page in between, the app reports a conflict and writes nothing. After publishing it reads the page back to confirm the change.",
      ],
      stack: ["TypeScript", "Atlassian Forge", "Rovo Agent", "Jira REST v3", "Confluence REST v2", "Zod", "Vitest"],
      keywords: "docsync atlassian jira confluence rovo forge codegeist hackathon documentation ai agent llm human in the loop approval prompt injection security newest latest recent project",
    },
    {
      id: "proj-medvqa", cluster: "projects", kind: "major", featured: true,
      title: "Medical VQA for Chest X-rays", label: "Medical VQA",
      sub: "Vision-Language Research Paper", when: "Oct 2026",
      team: "Co-author · team of five, guided by Dr. Bagyammal T.",
      repo: GH + "/Qwen3-VL-MedVQA",
      why: "Medical vision-language models often sound sure when they are wrong. We fine-tuned one on chest X-ray questions and taught it to abstain when its confidence is low.",
      metrics: [["34.8%", "accuracy, from 5.2% zero-shot"], ["2.85%", "calibration error, from 12.14%"], ["7.6%", "questions sent to a human"]],
      flow: ["X-ray and question", "Sort by reasoning level", "Qwen3-VL-4B with LoRA", "Calibrate confidence", "Answer or abstain"],
      bullets: [
        "Fine-tuned Qwen3-VL-4B with 4-bit LoRA on PMC-VQA chest X-ray questions, training 1.85% of the parameters in under 12 GB of GPU memory.",
        "Split questions into recognition, localization and diagnosis, and gave harder questions a higher weight in the loss.",
        "Used temperature scaling to calibrate confidence, and a 0.60 threshold below which the case goes to a radiologist. Tested on 250 open-ended questions.",
      ],
      stack: ["Python", "PyTorch", "Hugging Face", "Qwen3-VL", "LoRA / PEFT", "4-bit NF4", "LaTeX"],
      keywords: "medical healthcare radiology xray chest vqa visual question answering vision language model multimodal research paper publication fine tuning finetune lora pytorch calibration abstention deep learning llm project",
    },
    {
      id: "proj-firesafe", cluster: "projects", kind: "major", featured: true,
      title: "FireSafeXR", label: "FireSafeXR",
      sub: "3D Fire-Safety Training Simulator", when: "Nov 2026",
      team: "AR/VR course project",
      repo: GH + "/FireSafeXR",
      why: "Live fire drills are expensive and risky, and slides do not build the habit. FireSafeXR lets a trainee work through a house fire in 3D and scores every decision.",
      metrics: [["5", "incident stages"], ["20", "scenes"], ["13", "gameplay scripts"]],
      flow: ["Size up the scene", "Search through smoke", "Put out the fires", "Find and rescue the victim", "Get a scored report"],
      bullets: [
        "Built a first-person simulator in Godot where fires have a class and grow if ignored. Water on a grease fire is recorded as a dangerous error.",
        "Modelled the extinguisher properly: pull the pin, watch the limited agent, and sweep while spraying. Holding it still does not work.",
        "Wrote an assessment engine that tracks every stage, the time taken and safety penalties, then produces a performance report.",
      ],
      stack: ["Godot 4.7", "GDScript", "Real-time 3D", "Particle systems", "Scoring engine"],
      keywords: "fire safety training simulation simulator game godot vr xr ar virtual reality 3d graphics extinguisher rescue thermal camera assessment project",
    },
    {
      id: "proj-zoomcab", cluster: "projects", kind: "major",
      title: "ZoomCab", label: "ZoomCab",
      sub: "Distributed Ride-Hailing System", when: "2026",
      repo: GH + "/Distributed-uber-system-",
      why: "A ride app has to find the nearest free driver quickly and never give one driver two rides, even with several servers running.",
      metrics: [["20+", "screens"], ["0", "double bookings by design"]],
      flow: ["Rider requests", "Redis GEO search", "Lua lock on the driver", "Live tracking", "Ratings and loyalty events"],
      bullets: [
        "Engineered an Uber-style platform on distributed-systems fundamentals: Bully-algorithm leader election with Redis heartbeats, Redis GEO nearest-driver search with a Haversine fallback, and atomic Redis Lua locks that make double-booking a driver impossible.",
        "Decoupled ride matching, ratings and loyalty through a Redis pub/sub event bus; added real-time surge pricing per geo-fenced region, live Socket.io tracking and a Gemini-powered AI concierge.",
        "Shipped 20+ rider and driver screens in React with Leaflet maps, plus a Python orchestrator that launches the stack and simulated rider/driver bots.",
      ],
      stack: ["Node.js", "Express", "Redis", "WebSockets", "React", "Leaflet", "Python", "Gemini API"],
      keywords: "ride hailing cab taxi uber distributed system leader election bully geospatial lock pubsub surge full stack project",
    },
    {
      id: "proj-evidence", cluster: "projects", kind: "major",
      title: "Digital Evidence Chain-of-Custody", label: "Evidence Vault",
      sub: "Tamper-Evident Forensics Platform", when: "2026",
      repo: GH + "/Digital-Evidence-Chain-of-Custody-Management-System",
      why: "Digital evidence only holds up if you can prove that nobody changed it. This system records and signs every step.",
      metrics: [["AES-256", "one key per file"], ["4", "user roles"], ["2FA", "TOTP login"]],
      flow: ["Upload the file", "SHA-256 hash", "Encrypt with AES-256-GCM", "Sign each action with RSA", "Verify on demand"],
      bullets: [
        "Built a forensic evidence vault where every file is SHA-256 hashed and encrypted at rest with a per-file AES-256-GCM key wrapped by an RSA system key.",
        "Every custody action is digitally signed with the actor's RSA private key; on-demand verification decrypts, re-hashes and checks signatures, flagging any tampering as COMPROMISED.",
        "Added TOTP two-factor login, four-role RBAC, an anomaly monitor that auto-locks evidence on suspicious access, key rotation, and one-click PDF forensic reports.",
      ],
      stack: ["FastAPI", "React", "SQLAlchemy", "Cryptography (AES / RSA)", "JWT", "TOTP 2FA", "ReportLab"],
      keywords: "security cybersecurity forensic forensics evidence encryption crypto aes rsa signature tamper integrity custody 2fa otp rbac project",
    },
    {
      id: "proj-rag", cluster: "projects", kind: "major",
      title: "PDF Reader AI Agent", label: "AI Agent · RAG",
      sub: "RAG-Based Document QA", when: "2025",
      repo: GH + "/PDF_reader_-Ai_Agent",
      why: "A normal chatbot can make things up. This agent answers only from the PDF you give it.",
      metrics: [["Top 6", "chunks retrieved"], ["2", "query engines"]],
      flow: ["Load the PDF", "MiniLM embeddings", "Vector search", "Top 6 chunks", "Llama 3.1 answers"],
      bullets: [
        "Built a retrieval-augmented agent that answers questions grounded strictly in a PDF: LlamaIndex ingestion, sentence-transformer (MiniLM) embeddings, a vector index with top-6 similarity retrieval, and Groq-hosted Llama 3.1 generation.",
        "Routed structured questions to a Pandas query engine that turns natural language into executable DataFrame code, and exposed a note-saving FunctionTool for agent actions.",
      ],
      stack: ["Python", "LlamaIndex", "sentence-transformers", "Groq · Llama 3.1", "pandas", "Prompt Engineering"],
      keywords: "rag retrieval augmented generation document pdf question answering agent llm genai llamaindex groq llama embeddings project",
    },
    {
      id: "proj-vault", cluster: "projects", kind: "major",
      title: "Zero Vault", label: "Zero Vault",
      sub: "Client-Side Password Manager", when: "2026",
      repo: GH + "/Secure-Password-Manager",
      team: "7-day team sprint",
      why: "A password vault that works offline in the browser, with a panic lock for when someone walks up behind you.",
      metrics: [["7", "days to build"], ["6", "accent themes"]],
      flow: ["Unlock with master password", "Search or add", "Generate a strong password", "Copy in one click", "Lock"],
      bullets: [
        "Built an offline-first password vault in a 7-day team sprint: master-password lock screen with panic lock, full credential CRUD, favourites, search and one-click copy.",
        "Wrote a strength-aware password generator with a unit-tested core (Vitest), light/dark mode with six accent themes, and responsive glassmorphism UI.",
      ],
      stack: ["React", "TypeScript", "Tailwind CSS", "Vitest"],
      keywords: "password manager vault security generator frontend typescript team sprint project",
    },
    {
      id: "proj-taskmaster", cluster: "projects", kind: "major",
      title: "TaskMaster", label: "TaskMaster",
      sub: "Daily Task Tracking System", when: "2026",
      repo: GH + "/Web-Based-Daily-Task-Tracking-System-for-Productivity-Enhancement",
      why: "A to-do list only helps if you open it. TaskMaster sends you the day's tasks every morning.",
      flow: ["Add tasks", "Set priority and tags", "Morning cron job", "Push notification"],
      bullets: [
        "Built a productivity web app with categorised lists, priorities, tags, search, a progress dashboard and an AI assistant chat panel.",
        "Scheduled an APScheduler cron job that pushes each user a morning summary of tasks due today through ntfy push notifications.",
      ],
      stack: ["Flask", "SQLAlchemy", "APScheduler", "REST API", "JavaScript", "SQLite"],
      keywords: "task tracker todo productivity reminders notifications scheduler cron dashboard project",
    },
    {
      id: "proj-chatbot", cluster: "projects", kind: "major",
      title: "AI Chatbot (Twitter-Style)", label: "AI Chatbot",
      sub: "Solo End-to-End", when: "Aug – Sep 2024",
      why: "A small chat app built end to end: I trained the classifier, put it behind an API and made the chat interface.",
      flow: ["Message comes in", "JWT check", "Classifier predicts intent", "Reply over WebSocket"],
      bullets: [
        "Trained and deployed a custom scikit-learn model for intent/sentiment classification; served via Flask REST API endpoint with JWT authentication, real-time WebSocket messaging, and responsive front-end. Built and deployed solo.",
      ],
      stack: ["Python (Flask)", "scikit-learn", "Model deployment", "REST API", "JWT", "WebSockets", "SQLite"],
      keywords: "chatbot twitter social nlp sentiment intent classification solo project",
    },
    {
      id: "edu", cluster: "education", kind: "major",
      title: "B.Tech in Computer Science", label: "B.Tech CSE · Amrita",
      sub: "Amrita School of Computing, Coimbatore", when: "Aug 2023 – Sep 2027",
      facts: [["CGPA", "6.00 / 10"]],
      coursework: ["Data Structures & Algorithms", "Machine Learning", "AI", "Cloud Computing", "Software Engineering", "Computer Networks"],
      keywords: "education college university degree study studying amrita btech cgpa gpa coursework graduation",
    },
    {
      id: "cert-hf-llm", cluster: "certs", kind: "major",
      title: "Fundamentals of LLMs", label: "LLM Fundamentals",
      sub: "Hugging Face · Unit 1 of The LLM Course", when: "Oct 2026",
      image: { src: "certs/hf-llm-fundamentals.webp", w: 2000, h: 1414, alt: "Hugging Face Certificate of Achievement: Kiyotoka has successfully completed 1. Fundamentals of LLMs of The LLM Course, 2026-10-13", caption: "Issued 13 October 2026 under my online name, Kiyotoka. Click to enlarge." },
      link: { url: "https://huggingface.co/learn/llm-course/chapter1/1", label: "View the unit" },
      why: "The first unit of Hugging Face's free course on large language models. It explains how Transformer models work and ends with an exam.",
      bullets: [
        "What NLP and large language models are, and what Transformer models can do with text, images and audio.",
        "How Transformers work: attention, transfer learning, and encoder, decoder and sequence-to-sequence models.",
        "How LLMs generate text: context length, prompting, sampling, beam search and the KV cache.",
        "Bias and limitations of pretrained models.",
      ],
      keywords: "certificate certification certified huggingface hf large language model nlp transformer course learning achievement",
    },
    {
      id: "cert-wipro", cluster: "certs", kind: "major",
      title: "Artificial Intelligence & Machine Learning", label: "AI & ML · Wipro",
      sub: "Wipro (Official Certificate)",
      keywords: "certificate certification certified",
    },
    {
      id: "cert-aws", cluster: "certs", kind: "major",
      title: "Developing Serverless Solutions on AWS", label: "AWS Serverless",
      sub: "Course Supplement (OCS)",
      keywords: "certificate certification certified aws amazon serverless lambda cloud",
    },
    {
      id: "cert-snowflake", cluster: "certs", kind: "major",
      title: "Snowflake Certificate of Cloud Agent", label: "Snowflake Agent",
      sub: "Snowflake", when: "2025",
      keywords: "certificate certification certified snowflake cloud agent",
    },
    {
      id: "contact", cluster: "contact", kind: "major",
      title: "Get in touch", label: "Contact",
      sub: "Open to ML Engineering roles",
      keywords: "contact email mail phone call number reach hire location where based coimbatore tamil nadu india github linkedin",
    },
  ];

  // Core skills only — each one is backed by the internship or a project ("|" separates match alternatives).
  const SKILLS = [
    { id: "cat-core", name: "Core skills", items: [
      ["Python", "python"],
      ["Machine Learning", "scikit-learn|tensorflow|pytorch"],
      ["LLMs & RAG", "retrieval|llm"],
      ["FastAPI & Flask", "fastapi|flask"],
      ["React", "react"],
      ["Node.js & Redis", "node|redis"],
      ["SQL", "sql"],
    ]},
  ];

  // Extra search words per skill so natural questions find them.
  const SKILL_ALIASES = {
    "Python": "programming language pandas numpy",
    "Machine Learning": "ml scikit-learn sklearn tensorflow model training evaluation classification regression deep learning",
    "LLMs & RAG": "llm rag retrieval augmented generation llamaindex embeddings vector prompt engineering genai agents",
    "FastAPI & Flask": "backend api rest python web server",
    "React": "frontend javascript typescript ui web",
    "Node.js & Redis": "nodejs express javascript backend cache geo pubsub lock distributed",
    "SQL": "database sqlite mysql sqlalchemy query",
  };

  // Expand skills into nodes.
  SKILLS.forEach((cat) => {
    nodes.push({
      id: cat.id, cluster: "skills", kind: "cat",
      title: cat.name, label: cat.name, sub: cat.items.length + " skills",
      items: cat.items.map((i) => i[0]),
      keywords: "skills technical stack tools " + cat.name,
    });
    cat.items.forEach(([name, match]) => {
      nodes.push({
        id: "sk-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        cluster: "skills", kind: "skill", parent: cat.id,
        title: name, label: name, sub: cat.name, match,
        keywords: "skill " + (SKILL_ALIASES[name] || ""),
      });
    });
  });

  // Plain text of each node for search and "used in" links.
  nodes.forEach((n) => {
    n.text = [n.title, n.sub, n.when, ...(n.paras || []), n.why, n.team, ...(n.flow || []), ...(n.bullets || []), ...(n.stack || []),
      ...(n.coursework || []), ...(n.items || []), ...((n.facts || []).map((f) => f.join(" "))), n.keywords]
      .filter(Boolean).join(" ");
  });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  byId.contact.text += " " + CONTACT.email + " " + CONTACT.phone + " " + CONTACT.location;

  // Link each skill to the experience/projects that mention it.
  const evidence = nodes.filter((n) => n.cluster === "experience" || n.cluster === "projects");
  nodes.filter((n) => n.kind === "skill").forEach((s) => {
    s.usedIn = !s.match ? [] : evidence
      .filter((e) => s.match.split("|").some((m) => m.split(" ").length > 1
        ? e.text.toLowerCase().includes(m)
        : new RegExp("\\b" + m.replace(/[-]/g, "\\-"), "i").test(e.text)))
      .map((e) => e.id);
  });

  // Project stack chip → skill node.
  const STACK_LINKS = {
    "Python": "sk-python", "PyTorch": "sk-machine-learning", "Qwen3-VL": "sk-llms-rag", "Rovo Agent": "sk-llms-rag", "Python (Flask)": "sk-fastapi-flask", "FastAPI": "sk-fastapi-flask", "Flask": "sk-fastapi-flask",
    "scikit-learn": "sk-machine-learning", "LlamaIndex": "sk-llms-rag", "React": "sk-react",
    "Node.js": "sk-node-js-redis", "Redis": "sk-node-js-redis", "SQLite": "sk-sql", "SQLAlchemy": "sk-sql",
  };

  const PROJECTS = nodes.filter((n) => n.cluster === "projects").map((n) => n.id);
  const FEATURED = PROJECTS.filter((id) => byId[id].featured);
  const CERTS = nodes.filter((n) => n.cluster === "certs").map((n) => n.id);

  const TOUR = [
    { ref: "profile", caption: "Who I am" },
    { ref: "exp-wipro", caption: "Where I've worked" },
    ...FEATURED.map((id) => ({ ref: id, caption: "Featured project" })),
    { ref: "cluster:projects", caption: `All ${PROJECTS.length} projects` },
    { ref: "cluster:skills", caption: "Core skills" },
    { ref: "edu", caption: "Education" },
    { ref: "cluster:certs", caption: "Certifications" },
    { ref: "contact", caption: "Let's talk" },
  ];

  const SUGGESTIONS = [
    "What is DocSync AI?",
    "Have you built RAG systems?",
    "Any research work?",
    "Distributed systems",
    "What did you do at Wipro?",
    "How can I contact you?",
  ];

  // Headline numbers for the hero counters.
  const STATS = [
    { n: PROJECTS.length, label: "projects" },
    { n: nodes.filter((n) => n.kind === "skill").length, label: "core skills" },
    { n: CERTS.length, label: "certifications" },
    { n: 1, label: "internship" },
  ];

  const latest = byId["proj-docsync"]; // shown as "New" on the front page

  return { latest, CLUSTERS, CONTACT, ROLES, nodes, byId, SKILLS, STACK_LINKS, PROJECTS, FEATURED, CERTS, TOUR, SUGGESTIONS, STATS };
})();
