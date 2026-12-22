export const NAME = "Mahery";
export const FULL_NAME = "Mahery Rakotomalala";
export const ROLE = "Développeur front-end · Full Stack · IA";
export const LOCATION = "Madagascar";
export const GITHUB = "https://github.com/maherygm";
export const GITHUB_LABEL = "github.com/maherygm";
export const SITE = "https://maheryrakotomalala.vercel.app";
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
    tags: ["React", "JavaScript", "API REST"], url: "https://front-predict-lois-de-finance.vercel.app", repo: gh("front-predict-lois-de-finance-"), c1: "#121a22", c2: "#0c1117" },
  { title: "Ny Tananako", kind: "Application web", sector: "Cartographie interactive", year: "2024", stack: "React · Express",
    desc: "Application de cartographie interactive : cartes dynamiques, points d'intérêt, données géolocalisées et requêtes optimisées côté back-end.",
    tags: ["React", "Express", "Vercel"], url: "https://ny-tananako-ui.vercel.app", repo: gh("ny-tananako-ui"), dark: true, c1: "#1b1814", c2: "#0f0d0b" },
  { title: "Location de salle", kind: "Application web", sector: "Réservation de salles", year: "2024", stack: "React · Laravel",
    desc: "Application de gestion de location de salles (Royal Espace) : réservations, paiements, disponibilités et administration.",
    tags: ["React", "Vite", "Laravel"], url: "https://location-salle-front-end-react-vite.vercel.app", repo: gh("location-salle-front-end-react-vite"), c1: "#211a10", c2: "#140f09" },
  { title: "Smart Tix", kind: "Application web", sector: "Billetterie", year: "2024", stack: "JavaScript · Spring Boot",
    desc: "Gestion de tickets et réservation de places : utilisateurs, paiements, validation des tickets et transactions sécurisées.",
    tags: ["JavaScript", "Spring Boot", "Java"], repo: gh("smart-tix-front-end"), dark: true, c1: "#1b1814", c2: "#0f0d0b" },
  { title: "Inspection du travail", kind: "Web & mobile", sector: "Gestion des usagers", year: "2024", stack: "React · Express · Mobile",
    desc: "Interfaces de gestion des usagers pour l'Inspection du Travail de Fianarantsoa, avec API Express et application mobile.",
    tags: ["React", "Express", "Mobile"], repo: gh("gestion-usager-inspection-travail"), c1: "#101c14", c2: "#0a120d" },
  { title: "Portfolio 3D", kind: "Site créatif", sector: "Expérience 3D interactive", year: "2024", stack: "JavaScript · 3D",
    desc: "Un portfolio en 3D interactif, pensé comme une expérience plutôt qu'une simple page.",
    tags: ["3D", "JavaScript", "Animation"], url: "https://prortfolio-3-d-mahery.vercel.app", repo: gh("prortfolio-3D-mahery"), dark: true, c1: "#1b1814", c2: "#0f0d0b" },
  { title: "Theatre.js", kind: "Animation", sector: "Exploration de mouvement", year: "2024", stack: "JavaScript",
    desc: "Un essai d'animation pilotée par une timeline avec Theatre.js.",
    tags: ["Animation", "JavaScript"], url: "https://theatre-js-five.vercel.app", repo: gh("theatreJs"), c1: "#22140f", c2: "#150c09" },
  { title: "Bot Messenger & agent autonome", kind: "IA générative", sector: "Agents IA et RAG", year: "2025", stack: "Python · Node",
    desc: "Assistants conversationnels et agents IA autonomes en Python, avec un back-end Node : RAG, LangChain et LLM.",
    tags: ["Python", "Node.js", "Bot"], repo: gh("botmensgerPython"), dark: true, c1: "#1b1814", c2: "#0f0d0b" },
];

export const platforms: [string, number][] = [
  ["JavaScript", 16], ["TypeScript", 8], ["Java", 3], ["PHP", 3], ["Python", 2], ["HTML / CSS", 8],
];
export const REPOS = platforms.reduce((sum, [, n]) => sum + n, 0);

export const services = [
  { title: "Front-end", text: "Des interfaces React, TypeScript et Angular propres, rapides et responsives." },
  { title: "Mobile", text: "Des applications mobiles avec React Native et Android Studio." },
  { title: "UI/UX", text: "Des maquettes, des parcours clairs et des composants cohérents." },
  { title: "Animation & 3D", text: "GSAP, Three.js et interactions pour des sites qui marquent." },
  { title: "IA & Back-end", text: "Agents IA, RAG et LLM (LangChain, Groq), avec API Node, NestJS ou Spring Boot." },
];

/** La méthode, de l'alpha à l'oméga ; say : ce que fait le sculpteur pendant cette étape (scène 3D de l'acte Méthode). */
export const steps = [
  { letter: "α", title: "Découverte", say: "Voir la statue dans le bloc.", text: "Comprendre le problème, le public et les contraintes avant d'écrire une ligne." },
  { letter: "β", title: "Structure", say: "Tracer avant de frapper.", text: "Parcours, maquettes et architecture validés avant le développement." },
  { letter: "γ", title: "Design", say: "Retirer ce qui est de trop.", text: "Système visuel, composants et prototype cliquable." },
  { letter: "ω", title: "Développement", say: "Polir, puis dévoiler.", text: "Construction, tests sur tous les écrans, puis mise en ligne." },
];

/**
 * Le CV, raconté comme un conte grec : un chant par étape, dans l'ordre des tableaux peints sur l'amphore (public/models/amphora-*.webp).
 * tale : le récit (les créatures sont inventées, pas le reste) ; facts : les faits, tels que dans le PDF.
 */
export const odyssey = [
  { song: "Chant premier", title: "Les années d'école",
    tale: "Sur l'île rouge, il est une ville dont le nom veut dire « là où l'on apprend le bien » : Fianarantsoa. J'y suivis la chouette d'Athéna jusqu'à ma licence d'informatique. Et comme elle ne dort jamais, elle me fit passer deux certifications de plus.",
    facts: [
      { when: "2023 – 2024", what: "Licence en informatique, Émit Fianarantsoa", text: "" },
      { when: "2024 – 2025", what: "Certifications JavaScript et conception web, freeCodeCamp", text: "" },
      { when: "2020", what: "Baccalauréat série C", text: "" },
    ] },
  { song: "Chant deuxième", title: "Les travaux",
    tale: "Héraclès eut douze travaux ; les miens commencèrent à l'Inspection du Travail. Quatre créatures y gardaient le code Java : MVC, la bête à trois têtes ; Singleton, le cyclope, seul de son espèce ; Observer, Argos aux cent yeux ; et DAO, le passeur, qui mène les données d'une rive à l'autre. Je les apprivoisai toutes.",
    facts: [{ when: "2023", what: "Inspection du Travail, Fianarantsoa", text: "Front-end (novembre), puis développement desktop Java Swing (mai à juillet) en architecture MVC, DAO, Singleton, Observer." }] },
  { song: "Chant troisième", title: "Les jeux",
    tale: "J'embarquai avec l'équipage de SuperNova Team. Nous courions les hackathons, ces marathons où l'on ne court qu'avec les doigts. À Hack Master, notre projet monta sur la deuxième marche du podium. Entre deux courses, je redessinais des interfaces où chacun retrouve son chemin, même sans fil d'Ariane.",
    facts: [{ when: "2023 – 2024", what: "Front-end et UI/UX, SuperNova Team", text: "Interfaces modernes, refonte de l'expérience utilisateur, hackathons (Hack Master, projet classé 2e)." }] },
  { song: "Chant quatrième", title: "Le palais",
    tale: "Le Royal Espace louait ses salles, et à l'entrée un sphinx posait trois énigmes : qui a réservé ? qui a payé ? laquelle est libre ? Je bâtis la réponse, des fondations jusqu'au fronton. Les architectes de mon temps appellent cela full stack.",
    facts: [{ when: "2024", what: "Full Stack, Royal Espace Fianarantsoa", text: "Application de gestion de location de salles : réservations, paiements, disponibilités." }] },
  { song: "Chant cinquième", title: "L'oracle",
    tale: "Ulysse mit dix ans à retrouver son île. Je n'eus pas à quitter la mienne : c'est à distance que je rejoignis Quark Development. J'y donnai un visage à un oracle, une plateforme de prospection nourrie d'IA, puis des outils pour tenir les comptes du royaume. À Delphes aussi, l'oracle avait son serpent. On l'appelait Python.",
    facts: [{ when: "2025 – 2026", what: "Développeur front-end, Quark Development (remote)", text: "Interface d'une plateforme de prospection commerciale avec IA, applications comptables et financières internes, intégration d'API." }] },
];

/** Le catalogue des vaisseaux : un vaisseau par métier, un rameur par outil (séparés par « , »). */
export const fleet = [
  { ship: "IA", crew: "LLM, IA générative, RAG, agents autonomes, LangChain, LangGraph, Groq, OpenAI, Mistral, Llama, Hugging Face, Ollama, ChromaDB, Pinecone, FAISS" },
  { ship: "Front-end", crew: "React, Angular, Next.js, Redux, Zustand, RxJS, Tailwind CSS, Sass, Zod, Webpack" },
  { ship: "Back-end", crew: "Node.js, Express, NestJS, Spring Boot, PostgreSQL, MySQL, MSSQL, MongoDB, Firebase" },
  { ship: "DevOps", crew: "Docker, Kubernetes, GitHub Actions, Jenkins, Vercel, Render, Nginx, Jest, Mocha, Cypress, Scrum, Kanban, Git" },
  { ship: "Langues", crew: "français, anglais, malagasy" },
];

export const faq = [
  { q: "Comment démarrer ?", a: "Écrivez-moi un court message décrivant votre projet, via GitHub ou mon site. Je reviens avec un plan et une proposition." },
  { q: "Quelles technologies utilisez-vous ?", a: "Surtout React, TypeScript et Angular côté interface, avec Node/Express, Laravel ou Spring Boot côté API." },
  { q: "Travaillez-vous avec l'IA générative ?", a: "Oui : systèmes RAG, agents autonomes et assistants basés sur des LLM (LangChain, Groq, bases vectorielles), intégrés à des applications web." },
  { q: "Où voir mon code ?", a: "Tous mes projets sont sur github.com/maherygm, avec les démos en ligne quand elles existent." },
  { q: "Créez-vous des sites responsives ?", a: "Toujours : mobile, tablette et bureau sont conçus ensemble." },
  { q: "Proposez-vous un suivi après la livraison ?", a: "Oui, mises à jour et corrections après la mise en ligne." },
];
