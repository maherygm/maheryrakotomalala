export const NAME = "Mahery";
export const FULL_NAME = "Mahery Rakotomalala";
export const ROLE = "Développeur front-end · Full Stack · IA";
export const LOCATION = "Madagascar";
export const GITHUB = "https://github.com/maherygm";
export const GITHUB_LABEL = "github.com/maherygm";
export const SITE = "https://mahery-rakotomalala.vercel.app";
/** Adresse e-mail de contact (issue du CV). Si vide, le GitHub sert de contact. */
export const EMAIL = "maheryrak1234@gmail.com";
export const CONTACT_HREF = EMAIL ? `mailto:${EMAIL}` : GITHUB;
export const CONTACT_LABEL = EMAIL || GITHUB_LABEL;

export interface Project {
  title: string; kind: string; sector: string; desc: string; year: string; stack: string;
  tags: string[]; url?: string; repo: string; dark?: boolean; c1: string; c2: string;
}
const gh = (r: string) => `${GITHUB}/${r}`;
export const projects: Project[] = [
  { title: "Prédiction des lois de finance", kind: "Application web", sector: "Front React + API Node", year: "2025", stack: "React · Node",
    desc: "Une interface et son API pour explorer et prédire les lois de finance, déployées séparément.",
    tags: ["React", "JavaScript", "API REST"], url: "https://front-predict-lois-de-finance.vercel.app", repo: gh("front-predict-lois-de-finance-"), c1: "#cfe3f2", c2: "#b9d3e6" },
  { title: "Ny Tananako", kind: "Application web", sector: "Cartographie interactive", year: "2024", stack: "React · Express",
    desc: "Application de cartographie interactive : cartes dynamiques, points d'intérêt, données géolocalisées et requêtes optimisées côté back-end.",
    tags: ["React", "Express", "Vercel"], url: "https://ny-tananako-ui.vercel.app", repo: gh("ny-tananako-ui"), dark: true, c1: "#2a2927", c2: "#161514" },
  { title: "Location de salle", kind: "Application web", sector: "Réservation de salles", year: "2024", stack: "React · Laravel",
    desc: "Application de gestion de location de salles (Royal Espace) : réservations, paiements, disponibilités et administration.",
    tags: ["React", "Vite", "Laravel"], url: "https://location-salle-front-end-react-vite.vercel.app", repo: gh("location-salle-front-end-react-vite"), c1: "#f1e2c9", c2: "#e6d2b0" },
  { title: "Smart Tix", kind: "Application web", sector: "Billetterie", year: "2024", stack: "JavaScript · Spring Boot",
    desc: "Gestion de tickets et réservation de places : utilisateurs, paiements, validation des tickets et transactions sécurisées.",
    tags: ["JavaScript", "Spring Boot", "Java"], repo: gh("smart-tix-front-end"), dark: true, c1: "#2a2927", c2: "#161514" },
  { title: "Inspection du travail", kind: "Web & mobile", sector: "Gestion des usagers", year: "2024", stack: "React · Express · Mobile",
    desc: "Interfaces de gestion des usagers pour l'Inspection du Travail de Fianarantsoa, avec API Express et application mobile.",
    tags: ["React", "Express", "Mobile"], repo: gh("gestion-usager-inspection-travail"), c1: "#d3e8d6", c2: "#bfdcc4" },
  { title: "Portfolio 3D", kind: "Site créatif", sector: "Expérience 3D interactive", year: "2024", stack: "JavaScript · 3D",
    desc: "Un portfolio en 3D interactif, pensé comme une expérience plutôt qu'une simple page.",
    tags: ["3D", "JavaScript", "Animation"], url: "https://prortfolio-3-d-mahery.vercel.app", repo: gh("prortfolio-3D-mahery"), dark: true, c1: "#2a2927", c2: "#161514" },
  { title: "Theatre.js", kind: "Animation", sector: "Exploration de mouvement", year: "2024", stack: "JavaScript",
    desc: "Un essai d'animation pilotée par une timeline avec Theatre.js.",
    tags: ["Animation", "JavaScript"], url: "https://theatre-js-five.vercel.app", repo: gh("theatreJs"), c1: "#f2d7cc", c2: "#e8c0b0" },
  { title: "Bot Messenger & agent autonome", kind: "IA générative", sector: "Agents IA et RAG", year: "2025", stack: "Python · Node",
    desc: "Assistants conversationnels et agents IA autonomes en Python, avec un back-end Node : RAG, LangChain et LLM.",
    tags: ["Python", "Node.js", "Bot"], repo: gh("botmensgerPython"), dark: true, c1: "#2a2927", c2: "#161514" },
];

export const platforms: [string, number][] = [
  ["JavaScript", 16], ["TypeScript", 8], ["Java", 3], ["PHP", 3], ["Python", 2], ["HTML / CSS", 8],
];

export const services = [
  { title: "Front-end", text: "Des interfaces React, TypeScript et Angular propres, rapides et responsives." },
  { title: "Mobile", text: "Des applications mobiles avec React Native et Android Studio." },
  { title: "UI/UX", text: "Des maquettes, des parcours clairs et des composants cohérents." },
  { title: "Animation & 3D", text: "GSAP, Three.js et interactions pour des sites qui marquent." },
  { title: "IA & Back-end", text: "Agents IA, RAG et LLM (LangChain, Groq), avec API Node, NestJS ou Spring Boot." },
];

export const steps = [
  { cls: "b2-1 ph", pose: "welcome", title: "Découverte", text: "Comprendre le problème, le public et les contraintes avant d'écrire une ligne." },
  { cls: "b2-2 dk", pose: "thinking", title: "Structure", text: "Parcours, maquettes et architecture validés avant le développement." },
  { cls: "b2-3 wh", pose: "presenting", title: "Design", text: "Système visuel, composants et prototype cliquable." },
  { cls: "b2-4 ph2", pose: "laptop", title: "Développement", text: "Construction, tests sur tous les écrans, puis mise en ligne." },
];

export const cv = [
  { when: "2025 — 2026", title: "Développeur front-end, Quark Development (remote)", text: "Interface d'une plateforme de prospection commerciale avec IA, applications comptables et financières internes, intégration d'API." },
  { when: "2023 — 2024", title: "Front-end et UI/UX, SuperNova Team", text: "Interfaces modernes, refonte de l'expérience utilisateur, hackathons (Hack Master, projet classé 2e)." },
  { when: "2024", title: "Full Stack, Royal Espace Fianarantsoa", text: "Application de gestion de location de salles : réservations, paiements, disponibilités." },
  { when: "2023", title: "Inspection du Travail, Fianarantsoa", text: "Front-end (novembre), puis développement desktop Java Swing (mai à juillet) en architecture MVC, DAO, Singleton, Observer." },
  { when: "Formation", title: "", text: "Licence en informatique, Émit Fianarantsoa (2023-2024). Certifications JavaScript et conception Web, freeCodeCamp (2024-2025). Baccalauréat série C (2020)." },
  { when: "IA", title: "", text: "LLM, IA générative, RAG, agents autonomes, LangChain, LangGraph, Groq, OpenAI, Mistral, Llama, Hugging Face, Ollama, ChromaDB, Pinecone, FAISS." },
  { when: "Front-end", title: "", text: "React, Angular, Next.js, Redux, Zustand, RxJS, Tailwind CSS, Sass, Zod, Webpack." },
  { when: "Back-end", title: "", text: "Node.js, Express, NestJS, Spring Boot ; PostgreSQL, MySQL, MSSQL, MongoDB, Firebase." },
  { when: "DevOps", title: "", text: "Docker, Kubernetes, GitHub Actions, Jenkins, Vercel, Render, Nginx. Tests : Jest, Mocha, Cypress. Méthodes : Scrum, Kanban, Git." },
  { when: "Langues", title: "", text: "Français, anglais, malagasy." },
];

export const faq = [
  { q: "Comment démarrer ?", a: "Écrivez-moi un court message décrivant votre projet, via GitHub ou mon site. Je reviens avec un plan et une proposition." },
  { q: "Quelles technologies utilisez-vous ?", a: "Surtout React, TypeScript et Angular côté interface, avec Node/Express, Laravel ou Spring Boot côté API." },
  { q: "Travaillez-vous avec l'IA générative ?", a: "Oui : systèmes RAG, agents autonomes et assistants basés sur des LLM (LangChain, Groq, bases vectorielles), intégrés à des applications web." },
  { q: "Où voir mon code ?", a: "Tous mes projets sont sur github.com/maherygm, avec les démos en ligne quand elles existent." },
  { q: "Créez-vous des sites responsives ?", a: "Toujours : mobile, tablette et bureau sont conçus ensemble." },
  { q: "Proposez-vous un suivi après la livraison ?", a: "Oui, mises à jour et corrections après la mise en ligne." },
];
