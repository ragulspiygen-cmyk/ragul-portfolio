/* Résumé content as an index of "chunks". Every point in the 3D space is one entry here.
   Edit this file to update the portfolio. Set LINKEDIN to your profile URL to show it. */
window.PORTFOLIO = (function () {
  const LINKEDIN = ""; // e.g. "https://www.linkedin.com/in/your-handle"

  const CLUSTERS = [
    { id: "profile",    name: "Profile",        color: "#f4ebd9", center: [0, 2, 0] },
    { id: "experience", name: "Experience",     color: "#f2b661", center: [-25, 10, -8] },
    { id: "projects",   name: "Projects",       color: "#f07a68", center: [23, 12, -2] },
    { id: "skills",     name: "Skills",         color: "#5ed3be", center: [-2, -20, -18] },
    { id: "education",  name: "Education",      color: "#b39bff", center: [-21, -12, 15] },
    { id: "certs",      name: "Certifications", color: "#6fb8ff", center: [30, -2, 22] },
    { id: "contact",    name: "Contact",        color: "#f38bbe", center: [-3, 24, 15] },
  ];

  const CONTACT = {
    email: "ragul.spiygen@gmail.com",
    phone: "+91 6369056122",
    location: "Coimbatore, Tamil Nadu",
    github: "https://github.com/ragulspiygen-cmyk",
    githubLabel: "github.com/ragulspiygen-cmyk",
    linkedin: LINKEDIN,
  };

  const nodes = [
    {
      id: "profile", cluster: "profile", kind: "hub",
      title: "Ragul", label: "Ragul",
      sub: "AI / ML Developer · Model Deployment · Cloud Computing · LLM & RAG Systems",
      paras: [
        "AI/ML Developer and Computer Science undergraduate with production-oriented experience building end-to-end ML pipelines, LLM-powered RAG systems, and deployed REST API services.",
        "Completed AI internship at Wipro; delivered three independent full-stack AI projects from model training to deployment.",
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
      id: "proj-zoomcab", cluster: "projects", kind: "major",
      title: "ZoomCab", label: "ZoomCab",
      sub: "Distributed Ride-Hailing System", when: "2026",
      bullets: [
        "Engineered a full-stack platform (FastAPI + React) with real-time driver-rider matching, live GPS tracking, and dynamic fare calculation; containerised microservices with Docker and set up CI/CD via GitHub Actions.",
      ],
      stack: ["Python (FastAPI)", "React", "Docker", "REST APIs", "WebSockets", "GitHub Actions (CI/CD)", "Microservices"],
      keywords: "ride hailing cab taxi uber distributed system full stack project",
    },
    {
      id: "proj-rag", cluster: "projects", kind: "major",
      title: "Personal AI Agent", label: "Personal AI Agent · RAG",
      sub: "RAG-Based Document QA", when: "2025",
      bullets: [
        "Built a production-style RAG pipeline — PDF/DOCX ingestion, sentence-transformer embeddings, FAISS vector database indexing, cosine similarity retrieval, and LangChain orchestration — delivering LLM-powered citation-aware responses using prompt engineering (chain-of-thought, few-shot).",
      ],
      stack: ["Python", "FAISS (vector DB)", "sentence-transformers", "LangChain", "OpenAI API", "Prompt Engineering", "PyMuPDF"],
      keywords: "rag retrieval augmented generation document question answering agent llm genai project",
    },
    {
      id: "proj-chatbot", cluster: "projects", kind: "major",
      title: "AI Chatbot (Twitter-Style)", label: "AI Chatbot",
      sub: "Solo End-to-End", when: "Aug – Sep 2024",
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
      id: "cert-wipro", cluster: "certs", kind: "major",
      title: "Artificial Intelligence & Machine Learning", label: "AI & ML · Wipro",
      sub: "Wipro (Official Certificate)",
      keywords: "certificate certification certified",
    },
    {
      id: "cert-aws", cluster: "certs", kind: "major",
      title: "Developing Serverless Solutions on AWS", label: "Serverless on AWS",
      sub: "Course Supplement (OCS)",
      keywords: "certificate certification certified aws amazon serverless lambda cloud",
    },
    {
      id: "cert-snowflake", cluster: "certs", kind: "major",
      title: "Snowflake Certificate of Cloud Agent", label: "Snowflake Cloud Agent",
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

  const SKILLS = [
    { id: "cat-lang", name: "Languages", items: [
      ["Python", "python"], ["C", ""], ["C++", ""], ["SQL", "sqlite"],
    ]},
    { id: "cat-aiml", name: "AI / ML", items: [
      ["PyTorch", "pytorch"], ["TensorFlow", "tensorflow"], ["scikit-learn", "scikit-learn"], ["NumPy", "numpy"],
      ["pandas", "pandas"], ["HuggingFace Transformers", "huggingface"], ["sentence-transformers", "sentence-transformer"],
      ["FAISS (vector DB)", "faiss"],
    ]},
    { id: "cat-llm", name: "LLM & Agents", items: [
      ["RAG pipelines", "rag pipeline"], ["LangChain", "langchain"], ["Prompt Engineering", "prompt engineering"],
      ["LLM fine-tuning (LoRA)", "lora"], ["OpenAI API", "openai"], ["Embedding models", "embedding"],
    ]},
    { id: "cat-mlops", name: "MLOps & Deploy", items: [
      ["Model deployment", "deploy"], ["Model evaluation", "evaluation"], ["MLOps", "mlops"], ["Docker", "docker"],
      ["Git", "github"], ["GitHub Actions (CI/CD)", "github actions"], ["REST APIs", "rest api"], ["Postman", "postman"],
    ]},
    { id: "cat-cloud", name: "Cloud & Infra", items: [
      ["AWS (Lambda, S3)", "aws"], ["Azure", "azure"], ["GCP (fundamentals)", "gcp"], ["Edge Computing", "edge"],
      ["HuggingFace Spaces", "huggingface spaces"], ["API Agents", "agent"],
    ]},
    { id: "cat-fw", name: "Frameworks & DBs", items: [
      ["FastAPI", "fastapi"], ["Flask", "flask"], ["React", "react"], ["WebSockets", "websocket"],
      ["MySQL", "mysql"], ["SQLite", "sqlite"],
    ]},
  ];

  // Extra search words per skill so natural questions find them.
  const SKILL_ALIASES = {
    "Python": "programming language", "C": "programming language", "C++": "cpp programming language",
    "SQL": "database query", "PyTorch": "deep learning neural network", "TensorFlow": "deep learning neural network keras",
    "scikit-learn": "sklearn machine learning classical", "NumPy": "numerical arrays", "pandas": "dataframes data analysis",
    "HuggingFace Transformers": "transformers nlp hugging face", "sentence-transformers": "embeddings semantic",
    "FAISS (vector DB)": "vector database similarity search index",
    "RAG pipelines": "retrieval augmented generation", "LangChain": "llm orchestration agents",
    "Prompt Engineering": "prompting chain-of-thought few-shot", "LLM fine-tuning (LoRA)": "finetune fine tune peft",
    "OpenAI API": "gpt llm", "Embedding models": "embeddings vectors semantic",
    "Model deployment": "deploy production serving", "Model evaluation": "metrics auc-roc f1 accuracy",
    "MLOps": "pipelines automation devops", "Docker": "containers containerisation devops",
    "Git": "version control", "GitHub Actions (CI/CD)": "cicd ci cd devops automation",
    "REST APIs": "api backend http", "Postman": "api testing",
    "AWS (Lambda, S3)": "amazon cloud lambda s3 serverless", "Azure": "microsoft cloud", "GCP (fundamentals)": "google cloud",
    "Edge Computing": "edge iot", "HuggingFace Spaces": "hosting demos", "API Agents": "agents tools",
    "FastAPI": "python backend api", "Flask": "python backend api", "React": "frontend javascript ui",
    "WebSockets": "real-time realtime streaming", "MySQL": "database sql", "SQLite": "database sql",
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
    n.text = [n.title, n.sub, n.when, ...(n.paras || []), ...(n.bullets || []), ...(n.stack || []),
      ...(n.coursework || []), ...(n.items || []), ...((n.facts || []).map((f) => f.join(" "))), n.keywords]
      .filter(Boolean).join(" ");
  });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  byId.contact.text += " " + CONTACT.email + " " + CONTACT.phone + " " + CONTACT.location;

  // Link each skill to the experience/projects that mention it.
  const evidence = nodes.filter((n) => n.cluster === "experience" || n.cluster === "projects");
  nodes.filter((n) => n.kind === "skill").forEach((s) => {
    s.usedIn = !s.match ? [] : evidence
      .filter((e) => s.match.split(" ").length > 1
        ? e.text.toLowerCase().includes(s.match)
        : new RegExp("\\b" + s.match.replace(/[-]/g, "\\-"), "i").test(e.text))
      .map((e) => e.id);
  });

  // Project stack chip → skill node.
  const STACK_LINKS = {
    "Python (FastAPI)": "sk-fastapi", "React": "sk-react", "Docker": "sk-docker", "REST APIs": "sk-rest-apis",
    "WebSockets": "sk-websockets", "GitHub Actions (CI/CD)": "sk-github-actions-ci-cd", "Python": "sk-python",
    "FAISS (vector DB)": "sk-faiss-vector-db", "sentence-transformers": "sk-sentence-transformers",
    "LangChain": "sk-langchain", "OpenAI API": "sk-openai-api", "Prompt Engineering": "sk-prompt-engineering",
    "Python (Flask)": "sk-flask", "scikit-learn": "sk-scikit-learn", "Model deployment": "sk-model-deployment",
    "REST API": "sk-rest-apis", "SQLite": "sk-sqlite",
  };

  const TOUR = [
    { ref: "profile", caption: "Who I am" },
    { ref: "exp-wipro", caption: "Where I've worked" },
    { ref: "proj-zoomcab", caption: "Project 1 of 3" },
    { ref: "proj-rag", caption: "Project 2 of 3" },
    { ref: "proj-chatbot", caption: "Project 3 of 3" },
    { ref: "cluster:skills", caption: "Everything I work with" },
    { ref: "edu", caption: "Education" },
    { ref: "cluster:certs", caption: "Certifications" },
    { ref: "contact", caption: "Let's talk" },
  ];

  const SUGGESTIONS = [
    "Have you built RAG systems?",
    "What did you do at Wipro?",
    "Which cloud platforms?",
    "Real-time / WebSockets",
    "Docker and CI/CD",
    "How can I contact you?",
  ];

  return { CLUSTERS, CONTACT, nodes, byId, SKILLS, STACK_LINKS, TOUR, SUGGESTIONS };
})();
