import { InterviewCategory, InterviewVocabDTO } from "@/lib/api/interviewApi";

export interface TypicalInterviewQuestion {
  id: string;
  category: InterviewCategory;
  roleFocus: "GENERAL" | "BACKEND" | "FRONTEND" | "FULLSTACK";
  questionEn: string;
  questionEs: string;
  whatTheyLookFor: string;
  sampleAnswer: string;
  starterPhrases: InterviewVocabDTO[];
}

export const TYPICAL_INTERVIEW_QUESTIONS: TypicalInterviewQuestion[] = [
  // ==================== PERSONAL (5) ====================
  {
    id: "tq-personal-1",
    category: "PERSONAL",
    roleFocus: "FULLSTACK",
    questionEn: "Tell me about yourself and your recent engineering experience.",
    questionEs: "Cuéntame sobre ti y tu experiencia reciente en ingeniería.",
    whatTheyLookFor:
      "Estructura Presente → Pasado (1 logro medible) → Futuro (por qué este rol), en menos de 90 segundos.",
    sampleAnswer:
      "I'm a software developer with four years of experience building web apps with Java and React. Most recently, I led an API performance initiative that cut response times by 40%, and now I'm looking to bring that ownership to a product-focused team.",
    starterPhrases: [
      { expression: "Most recently, I led...", meaningEs: "Más recientemente, lideré..." },
      { expression: "bring that ownership to", meaningEs: "aportar esa responsabilidad a" },
    ],
  },
  {
    id: "tq-personal-2",
    category: "PERSONAL",
    roleFocus: "GENERAL",
    questionEn: "Why are you interested in this role and our company?",
    questionEs: "¿Por qué te interesa este puesto y nuestra empresa?",
    whatTheyLookFor:
      "Conexión real con el producto/escala técnica y cómo tus habilidades aportan valor desde el día uno.",
    sampleAnswer:
      "I really like how your platform solves real user pain points at scale, and this role aligns closely with my background in building reliable APIs and clean user interfaces.",
    starterPhrases: [
      { expression: "aligns closely with", meaningEs: "se alinea estrechamente con" },
      { expression: "solve real pain points", meaningEs: "resolver dolores/problemas reales" },
    ],
  },
  {
    id: "tq-personal-3",
    category: "PERSONAL",
    roleFocus: "GENERAL",
    questionEn: "What is your biggest technical strength right now?",
    questionEs: "¿Cuál es tu mayor fortaleza técnica en este momento?",
    whatTheyLookFor:
      "Una fortaleza concreta respaldada por un ejemplo breve, no una lista interminable de tecnologías.",
    sampleAnswer:
      "My biggest strength is breaking down complex features into clean, testable pieces and shipping them reliably without sacrificing user experience.",
    starterPhrases: [
      {
        expression: "break down complex features",
        meaningEs: "descomponer funcionalidades complejas",
      },
      { expression: "without sacrificing", meaningEs: "sin sacrificar" },
    ],
  },
  {
    id: "tq-personal-4",
    category: "PERSONAL",
    roleFocus: "GENERAL",
    questionEn: "What is one area you are currently working to improve?",
    questionEs: "¿Cuál es un área en la que estás trabajando actualmente para mejorar?",
    whatTheyLookFor:
      "Honestidad madura + acción concreta que ya estás tomando (evitar el cliché de 'soy perfeccionista').",
    sampleAnswer:
      "I'm currently improving my system design communication by writing short architecture RFCs before coding so teammates can challenge assumptions early.",
    starterPhrases: [
      {
        expression: "challenge assumptions early",
        meaningEs: "cuestionar supuestos desde temprano",
      },
      { expression: "architecture RFC", meaningEs: "documento corto de propuesta técnica" },
    ],
  },
  {
    id: "tq-personal-5",
    category: "PERSONAL",
    roleFocus: "GENERAL",
    questionEn: "How do you stay up to date with new technologies?",
    questionEs: "¿Cómo te mantienes actualizado con nuevas tecnologías?",
    whatTheyLookFor:
      "Aprendizaje práctico (proyectos pequeños, leer docs/changelogs) y criterio para no perseguir cada moda.",
    sampleAnswer:
      "I follow release notes for the core tools I use, build small side projects to test new ideas, and always evaluate whether a new tool solves a real problem before recommending it.",
    starterPhrases: [
      { expression: "stay up to date with", meaningEs: "mantenerse al día con" },
      { expression: "release notes", meaningEs: "notas de versión / cambios" },
    ],
  },

  // ==================== BEHAVIORAL (5) ====================
  {
    id: "tq-behavioral-1",
    category: "BEHAVIORAL",
    roleFocus: "FULLSTACK",
    questionEn: "Tell me about a time you had to deliver under a very tight deadline.",
    questionEs: "Cuéntame de una vez que tuviste que entregar bajo una fecha límite muy ajustada.",
    whatTheyLookFor:
      "Método STAR: cómo priorizaste el alcance mínimo viable, comunicaste riesgos y entregaste calidad.",
    sampleAnswer:
      "On a client launch, we lost a week due to a third-party API change. I aligned with product to ship the core workflow first, deferred nice-to-have filters to the next sprint, and we launched on time with zero critical bugs.",
    starterPhrases: [
      { expression: "nice-to-have", meaningEs: "deseable pero no indispensable" },
      { expression: "zero critical bugs", meaningEs: "cero errores críticos" },
    ],
  },
  {
    id: "tq-behavioral-2",
    category: "BEHAVIORAL",
    roleFocus: "BACKEND",
    questionEn: "Tell me about a bug or mistake you made in production and what you learned.",
    questionEs: "Cuéntame de un error que cometiste en producción y qué aprendiste.",
    whatTheyLookFor:
      "Cero excusas: asumir responsabilidad, mitigación rápida (rollback/hotfix) y mejora sistémica para prevenirlo.",
    sampleAnswer:
      "I once shipped a database migration that locked a busy table for two minutes. I immediately rolled it back, rewrote it as a non-blocking migration, and added a migration checklist to our PR template.",
    starterPhrases: [
      { expression: "non-blocking migration", meaningEs: "migración sin bloqueo" },
      { expression: "PR template", meaningEs: "plantilla de pull request" },
    ],
  },
  {
    id: "tq-behavioral-3",
    category: "BEHAVIORAL",
    roleFocus: "GENERAL",
    questionEn:
      "Describe a technical disagreement you had with a teammate and how you resolved it.",
    questionEs: "Describe un desacuerdo técnico con un compañero y cómo lo resolviste.",
    whatTheyLookFor:
      "Escucha activa, enfoque basado en datos/trade-offs y capacidad de alinear al equipo sin ego.",
    sampleAnswer:
      "A teammate and I disagreed on whether to add a new state library. We built two quick prototypes, compared bundle size and complexity together, and agreed to keep our simpler setup.",
    starterPhrases: [
      { expression: "compare trade-offs", meaningEs: "comparar pros y contras" },
      { expression: "quick prototype", meaningEs: "prototipo rápido" },
    ],
  },
  {
    id: "tq-behavioral-4",
    category: "BEHAVIORAL",
    roleFocus: "FRONTEND",
    questionEn: "Tell me about a project where you took ownership beyond your assigned tasks.",
    questionEs:
      "Cuéntame de un proyecto donde asumiste responsabilidad más allá de tus tareas asignadas.",
    whatTheyLookFor:
      "Proactividad, visión de producto e iniciativa que benefició al equipo o a los usuarios.",
    sampleAnswer:
      "While fixing a form bug, I noticed mobile users struggled with tiny tap targets across the app. I audited the main screens, proposed a shared responsive component, and improved mobile completion rates by 18%.",
    starterPhrases: [
      { expression: "beyond my assigned tasks", meaningEs: "más allá de mis tareas asignadas" },
      { expression: "completion rates", meaningEs: "tasas de finalización" },
    ],
  },
  {
    id: "tq-behavioral-5",
    category: "BEHAVIORAL",
    roleFocus: "GENERAL",
    questionEn: "Tell me about a time you received tough feedback in a code review.",
    questionEs: "Cuéntame de una vez que recibiste feedback exigente en un code review.",
    whatTheyLookFor:
      "Humildad intelectual, mentalidad de crecimiento y cómo aplicaste el aprendizaje después.",
    sampleAnswer:
      "Early on, a senior reviewer pointed out that my service class had too many responsibilities. I paired with them to split it cleanly, and that feedback completely improved how I design modules today.",
    starterPhrases: [
      { expression: "too many responsibilities", meaningEs: "demasiadas responsabilidades" },
      { expression: "split it cleanly", meaningEs: "dividirlo limpiamente" },
    ],
  },

  // ==================== SITUATIONAL (5) ====================
  {
    id: "tq-situational-1",
    category: "SITUATIONAL",
    roleFocus: "BACKEND",
    questionEn:
      "Production latency suddenly triples right after a release. What are your first steps?",
    questionEs:
      "La latencia en producción se triplica justo después de un release. ¿Cuáles son tus primeros pasos?",
    whatTheyLookFor:
      "Priorizar restaurar el servicio (rollback/mitigación) antes de depurar en frío, y comunicar estado al equipo.",
    sampleAnswer:
      "First, I'd check monitoring and error logs to confirm it correlates with the release, alert the team, and roll back immediately to restore normal latency before investigating the root cause in staging.",
    starterPhrases: [
      { expression: "correlates with the release", meaningEs: "se correlaciona con el despliegue" },
      { expression: "investigate the root cause", meaningEs: "investigar la causa raíz" },
    ],
  },
  {
    id: "tq-situational-2",
    category: "SITUATIONAL",
    roleFocus: "FULLSTACK",
    questionEn: "Product gives you a vague ticket with missing edge cases. How do you proceed?",
    questionEs: "Producto te entrega un ticket ambiguo sin casos borde definidos. ¿Cómo procedes?",
    whatTheyLookFor:
      "Hacer preguntas concretas temprano, proponer supuestos claros y evitar semanas de retrabajo.",
    sampleAnswer:
      "I'd list the unclear edge cases, propose sensible defaults, and schedule a quick 15-minute sync with product so we lock down acceptance criteria before writing code.",
    starterPhrases: [
      {
        expression: "sensible defaults",
        meaningEs: "valores/comportamientos razonables por defecto",
      },
      { expression: "acceptance criteria", meaningEs: "criterios de aceptación" },
    ],
  },
  {
    id: "tq-situational-3",
    category: "SITUATIONAL",
    roleFocus: "GENERAL",
    questionEn:
      "You realize mid-sprint that a task is twice as complex as estimated. What do you do?",
    questionEs:
      "A mitad del sprint te das cuenta de que una tarea es el doble de compleja de lo estimado. ¿Qué haces?",
    whatTheyLookFor:
      "Transparencia temprana + opciones constructivas (dividir entrega, pedir apoyo, ajustar alcance).",
    sampleAnswer:
      "I'd raise it immediately in standup, explain what caused the extra complexity, and propose splitting the task into a smaller deliverable for this sprint and a follow-up ticket.",
    starterPhrases: [
      { expression: "raise it in standup", meaningEs: "plantearlo en la daily/standup" },
      { expression: "smaller deliverable", meaningEs: "entregable más pequeño" },
    ],
  },
  {
    id: "tq-situational-4",
    category: "SITUATIONAL",
    roleFocus: "FRONTEND",
    questionEn:
      "Design hands over an animation that hurts performance on low-end phones. How do you handle it?",
    questionEs:
      "Diseño entrega una animación que afecta el rendimiento en celulares de gama baja. ¿Cómo lo manejas?",
    whatTheyLookFor:
      "Colaboración constructiva: medir el impacto y ofrecer alternativas fluidas (CSS transform/opacity).",
    sampleAnswer:
      "I'd record a quick performance profile to show the frame drops and propose a lighter GPU-accelerated alternative that preserves the visual feel while staying smooth on all devices.",
    starterPhrases: [
      { expression: "frame drops", meaningEs: "caídas de fotogramas / tirones" },
      { expression: "preserve the visual feel", meaningEs: "mantener la sensación visual" },
    ],
  },
  {
    id: "tq-situational-5",
    category: "SITUATIONAL",
    roleFocus: "BACKEND",
    questionEn:
      "You inherit a critical legacy service with zero automated tests. Where do you start?",
    questionEs:
      "Heredas un servicio legado crítico sin pruebas automatizadas. ¿Por dónde empiezas?",
    whatTheyLookFor:
      "Enfoque incremental y seguro: primero entender flujos críticos, agregar tests de humo/integración y luego refactorizar.",
    sampleAnswer:
      "I'd map out the highest-traffic endpoints, add integration tests around their current behavior as a safety net, and only refactor incrementally as new changes touch each area.",
    starterPhrases: [
      { expression: "map out", meaningEs: "mapear / identificar claramente" },
      { expression: "refactor incrementally", meaningEs: "refactorizar de forma incremental" },
    ],
  },

  // ==================== TECHNICAL (5) ====================
  {
    id: "tq-technical-1",
    category: "TECHNICAL",
    roleFocus: "BACKEND",
    questionEn: "How would you diagnose and fix a slow REST endpoint backed by PostgreSQL?",
    questionEs:
      "¿Cómo diagnosticarías y corregirías un endpoint REST lento respaldado por PostgreSQL?",
    whatTheyLookFor:
      "Metodología basada en medición: perfilar latencia, EXPLAIN ANALYZE, detectar N+1, índices, paginación y caché.",
    sampleAnswer:
      "I'd first measure where time is spent using logs or traces, run EXPLAIN ANALYZE on the slow SQL queries, check for N+1 fetches or missing indexes, ensure proper pagination, and add caching if the data is read-heavy.",
    starterPhrases: [
      { expression: "measure where time is spent", meaningEs: "medir dónde se consume el tiempo" },
      { expression: "read-heavy", meaningEs: "con muchas más lecturas que escrituras" },
    ],
  },
  {
    id: "tq-technical-2",
    category: "TECHNICAL",
    roleFocus: "FRONTEND",
    questionEn: "How do you optimize rendering performance and Core Web Vitals in a React app?",
    questionEs: "¿Cómo optimizas el rendimiento de renderizado y Core Web Vitals en una app React?",
    whatTheyLookFor:
      "Medir con Profiler/Lighthouse, code splitting, evitar re-renders innecesarios, imágenes optimizadas y prevenir CLS.",
    sampleAnswer:
      "I start by profiling with React DevTools and Lighthouse, lazy-load heavy routes, keep state close to where it's used to avoid cascading re-renders, optimize images to WebP, and reserve dimensions to prevent layout shifts.",
    starterPhrases: [
      { expression: "cascading re-renders", meaningEs: "re-renderizados en cascada" },
      { expression: "reserve dimensions", meaningEs: "reservar dimensiones para evitar saltos" },
    ],
  },
  {
    id: "tq-technical-3",
    category: "TECHNICAL",
    roleFocus: "FULLSTACK",
    questionEn:
      "How do you design authentication and authorization cleanly in a modern web/mobile app?",
    questionEs:
      "¿Cómo diseñas autenticación y autorización limpiamente en una app web y móvil moderna?",
    whatTheyLookFor:
      "Tokens firmados (JWT/OAuth2), validación de permisos en servidor (nunca solo UI), CORS controlado y manejo seguro de secretos.",
    sampleAnswer:
      "I use stateless signed JWTs or OAuth2 with short-lived tokens, enforce authorization checks on every backend endpoint—never trusting client-side checks alone—and configure CORS origins strictly via environment variables.",
    starterPhrases: [
      {
        expression: "enforce authorization checks",
        meaningEs: "hacer cumplir validaciones de permisos",
      },
      {
        expression: "never trusting client-side checks alone",
        meaningEs: "nunca confiar solo en validaciones del cliente",
      },
    ],
  },
  {
    id: "tq-technical-4",
    category: "TECHNICAL",
    roleFocus: "BACKEND",
    questionEn: "When would you choose a monolith versus microservices for a new product?",
    questionEs: "¿Cuándo elegirías un monolito frente a microservicios para un producto nuevo?",
    whatTheyLookFor:
      "Pragmatismo: modular monolith primero para velocidad y simplicidad operativa; microservicios cuando la escala de equipo o carga lo justifique.",
    sampleAnswer:
      "For a new product or small team, I prefer a well-structured modular monolith because deployments and debugging stay simple; I only split into microservices when independent scaling or team autonomy clearly outweighs the operational overhead.",
    starterPhrases: [
      { expression: "modular monolith", meaningEs: "monolito modular" },
      { expression: "operational overhead", meaningEs: "sobrecarga operativa" },
    ],
  },
  {
    id: "tq-technical-5",
    category: "TECHNICAL",
    roleFocus: "FULLSTACK",
    questionEn: "What does your ideal CI/CD and testing pipeline look like?",
    questionEs: "¿Cómo se ve tu pipeline ideal de CI/CD y pruebas?",
    whatTheyLookFor:
      "Jobs paralelos rápidos (lint, formato, unit tests, integration tests, build) y despliegues repetibles con migraciones versionadas.",
    sampleAnswer:
      "On every pull request, I run parallel jobs for linting, formatting, unit tests, and build verification. Once merged to main, versioned database migrations and containerized deployments run automatically with a health check.",
    starterPhrases: [
      { expression: "parallel jobs", meaningEs: "tareas en paralelo" },
      { expression: "health check", meaningEs: "verificación de salud del servicio" },
    ],
  },
];
