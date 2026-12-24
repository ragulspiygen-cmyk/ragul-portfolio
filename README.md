# Ragul · 3D Portfolio

My portfolio as a 3D space you can explore. Every project, skill and certificate is a 3D model, and a search box answers questions about my résumé inside the browser.

**Live site: [ragul-portfolio-delta.vercel.app](https://ragul-portfolio-delta.vercel.app/)**

![JavaScript](https://img.shields.io/badge/JavaScript-no_framework-f7df1e?logo=javascript&logoColor=black)
![three.js](https://img.shields.io/badge/three.js-r128-black?logo=threedotjs)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-black?logo=vercel)

[![Home view with every project as a 3D model](docs/home.jpg)](https://ragul-portfolio-delta.vercel.app/)

## Features

- **A 3D model for each project.** The models are built in code from three.js shapes. There are no downloaded model files.
- **Résumé search.** Ask something like "Any research work?" and it finds the matching entries, shows their scores and quotes the best sentence with its source.
- **Case study panels.** Each project shows the problem, how it works, what was built and the tech stack, with a link to the code where it is public.
- **Guided tour.** Ten stops through my work, for visitors who do not want to explore on their own.
- **Résumé page.** A plain version that can be saved as a PDF. It also opens when the browser has no WebGL.
- **Works on phones** with its own layout, and respects the reduced motion setting.

| Project panel | Résumé search |
| --- | --- |
| ![Medical VQA project panel](docs/project.jpg) | ![Search results for a question](docs/search.jpg) |
| **Résumé page** | **Phone** |
| ![Résumé page](docs/resume.jpg) | <img src="docs/phone.jpg" alt="Phone layout" width="220"> |

## Projects shown

| Project | What it is | Main tools |
| --- | --- | --- |
| [DocSync AI](https://github.com/ragulspiygen-cmyk/docsync-ai) | Jira to Confluence sync with human approval (team build) | TypeScript, Atlassian Forge, Rovo |
| [Medical VQA](https://github.com/ragulspiygen-cmyk/Qwen3-VL-MedVQA) | Vision-language research on chest X-rays (co-author, team of five) | PyTorch, Qwen3-VL, LoRA |
| [FireSafeXR](https://github.com/ragulspiygen-cmyk/FireSafeXR) | 3D fire-safety training simulator | Godot, GDScript |
| [ZoomCab](https://github.com/ragulspiygen-cmyk/Distributed-uber-system-) | Distributed ride-hailing system | Node.js, Redis, React |
| [Evidence Vault](https://github.com/ragulspiygen-cmyk/Digital-Evidence-Chain-of-Custody-Management-System) | Tamper-evident store for digital evidence | FastAPI, React, AES / RSA |
| [PDF Reader AI Agent](https://github.com/ragulspiygen-cmyk/PDF_reader_-Ai_Agent) | Answers questions from a PDF using RAG | LlamaIndex, Groq, Llama 3.1 |
| [Zero Vault](https://github.com/ragulspiygen-cmyk/Secure-Password-Manager) | Client-side password manager (team sprint) | React, TypeScript |
| [TaskMaster](https://github.com/ragulspiygen-cmyk/Web-Based-Daily-Task-Tracking-System-for-Productivity-Enhancement) | Task tracker with morning reminders | Flask, SQLAlchemy |
| AI Chatbot | Chat app with a trained intent classifier | Flask, scikit-learn |

## How the search works

There is no server and no API call. `search.js` does it all in the browser:

1. Each résumé entry is one chunk, turned into a TF-IDF vector.
2. The question is split into words and expanded with synonyms, so "uber" also finds ZoomCab.
3. Entries are ranked by cosine similarity, with a small boost when a word is in the title.
4. The sentence that best matches the question is shown as the answer, with its source.

## Keeping it fast

- All lit models share one shader program, because each extra material type added about 0.5 s to the first load.
- Reflections are calculated by a formula instead of loading an environment map.
- The glow effect is a small custom one. It runs on desktop only and turns off if frames are slow.

## Run it locally

There is no build step and nothing to install except Python or any other static server.

```bash
git clone https://github.com/ragulspiygen-cmyk/ragul-portfolio.git
cd ragul-portfolio/src
python -m http.server 8000
```

Then open http://localhost:8000.

## Project structure

```
src/
  index.html   page and résumé view
  data.js      all the content: projects, skills, certificates
  models.js    the 3D models, one per entry
  main.js      scene, camera, panels, tour
  search.js    résumé search
  style.css    styles, including print
  certs/       certificate images
  vendor/      three.js r128
docs/          screenshots for this README
```

To add a project, add an entry in `data.js` and a model with the same id in `models.js`. The résumé page lists it automatically. The other résumé sections, such as experience and certificates, are edited in `index.html`.

## Contact

I am looking for ML Engineering roles. My contact details are on the [live site](https://ragul-portfolio-delta.vercel.app/).

## Credits

[three.js](https://threejs.org/) is included under the MIT License.
