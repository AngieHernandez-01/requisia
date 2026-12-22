/**
 * Single source of truth for verified multidisciplinary project templates,
 * international standards (ISO/IEC/IEEE 29148:2018, ISO/IEC 25010:2023,
 * IEEE 830, IREB CPRE, IIBA BABOK v3, PMI, ISO 19650, INCOSE GtWR v4),
 * methodologies, cross-disciplinary prioritization frameworks, and starter questions.
 */

export type ProjectDomain =
  | 'software'
  | 'architecture'
  | 'engineering'
  | 'design_3d'
  | 'games_media'
  | 'marketing_content'
  | 'events_production'
  | 'education_course'
  | 'health'
  | 'business'
  | 'academic'
  | 'personal'
  | 'custom';

export type ProjectMethodology =
  | 'predictive'
  | 'scrum'
  | 'kanban'
  | 'hybrid'
  | 'volere'
  | 'technical'
  | 'none';

export type ProjectExportStandard =
  | 'iso29148'
  | 'ieee830'
  | 'agile'
  | 'volere'
  | 'technical_sheet'
  | 'none';

export type PrioritizationMethod =
  | 'moscow'
  | 'rag'
  | 'eisenhower'
  | 'impact_effort'
  | 'rice'
  | 'wsjf'
  | 'kano'
  | 'expert_judgment'
  | 'weighted_matrix'
  | 'simple'
  | 'custom'
  | 'none';

export type WritingSyntax = 'free' | 'ears' | 'user_story';

export interface ProjectEnabledTools {
  readonly attachments: boolean;
  readonly measurements: boolean;
  readonly checklist: boolean;
  readonly customTables: boolean;
  readonly nfrIso25010: boolean;
  readonly glossary: boolean;
  readonly assumptionsConstraints: boolean;
}

export interface ProjectCustomPrioritization {
  readonly name: string;
  readonly description: string;
}

export interface ProjectGlossaryTerm {
  readonly id: string;
  readonly term: string;
  readonly definition: string;
}

export interface ProjectTemplateConfig {
  readonly domain: ProjectDomain;
  readonly methodology: ProjectMethodology;
  readonly exportStandard: ProjectExportStandard;
  readonly prioritizationMethod: PrioritizationMethod;
  readonly customPrioritization: ProjectCustomPrioritization | null;
  readonly writingSyntax: WritingSyntax;
  readonly enabledTools: ProjectEnabledTools;
}

export const DEFAULT_ENABLED_TOOLS: ProjectEnabledTools = {
  attachments: true,
  measurements: true,
  checklist: true,
  customTables: true,
  nfrIso25010: true,
  glossary: true,
  assumptionsConstraints: true,
};

export const DEFAULT_TEMPLATE_CONFIG: ProjectTemplateConfig = {
  domain: 'software',
  methodology: 'hybrid',
  exportStandard: 'iso29148',
  prioritizationMethod: 'moscow',
  customPrioritization: null,
  writingSyntax: 'free',
  enabledTools: DEFAULT_ENABLED_TOOLS,
};

export interface DomainPreset {
  readonly id: ProjectDomain;
  readonly label: string;
  readonly summary: string;
  readonly defaultMethodology: ProjectMethodology;
  readonly defaultExportStandard: ProjectExportStandard;
  readonly defaultPrioritization: PrioritizationMethod;
  readonly defaultSyntax: WritingSyntax;
  readonly defaultTools: ProjectEnabledTools;
  readonly namePlaceholder: string;
  readonly problemPlaceholder: string;
  readonly peoplePlaceholder: string;
  readonly starterQuestions: readonly string[];
}

export const DOMAIN_PRESETS: readonly DomainPreset[] = [
  {
    id: 'software',
    label: 'Software / App / Plataforma digital',
    summary: 'Sistemas web, móviles, APIs o automatización bajo ISO 29148, Scrum o IEEE 830.',
    defaultMethodology: 'scrum',
    defaultExportStandard: 'agile',
    defaultPrioritization: 'moscow',
    defaultSyntax: 'user_story',
    defaultTools: {
      attachments: true,
      measurements: false,
      checklist: true,
      customTables: true,
      nfrIso25010: true,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Los estudiantes pierden tiempo reservando equipos por correo y se generan choques de horario.',
    namePlaceholder: 'Ej. Préstamo de equipos',
    peoplePlaceholder: 'Estudiantes\nPersonal técnico\nAdministradores',
    starterQuestions: [
      '¿Qué roles de usuario interactuarán con el sistema y qué permisos necesita cada uno?',
      '¿Qué sistemas externos, bases de datos o servicios existentes deben integrarse?',
      '¿Qué volumen de usuarios simultáneos, tiempos de respuesta y disponibilidad se esperan?',
      '¿Qué datos sensibles o requisitos legales de seguridad y privacidad aplican?',
    ],
  },
  {
    id: 'architecture',
    label: 'Arquitectura / Obra / Diseño de espacios',
    summary: 'Planos, áreas, materiales, normativas constructivas y entregas bajo enfoque ISO 19650.',
    defaultMethodology: 'technical',
    defaultExportStandard: 'technical_sheet',
    defaultPrioritization: 'rag',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Adecuar una planta de 120 m² para estudio de diseño con iluminación natural y control acústico.',
    namePlaceholder: 'Ej. Remodelación estudio planta baja',
    peoplePlaceholder: 'Propietario / Cliente\nArquitecto director\nContratista de obra\nInterventoría',
    starterQuestions: [
      '¿Cuáles son las dimensiones exactas del lote/espacio, alturas libres y restricciones estructurales?',
      '¿Qué normativas municipales, licencias, accesibilidad o códigos de seguridad física aplican?',
      '¿Cuál es el presupuesto tope y la fecha límite de entrega de obra?',
      '¿Qué materiales, acabados o instalaciones (eléctrica, hidráulica, HVAC) son obligatorios?',
    ],
  },
  {
    id: 'engineering',
    label: 'Ingeniería / Producto físico / Hardware',
    summary: 'Diseño industrial, electrónica, mecánica o sistemas físicos bajo INCOSE GtWR v4 e ISO 15288.',
    defaultMethodology: 'predictive',
    defaultExportStandard: 'iso29148',
    defaultPrioritization: 'weighted_matrix',
    defaultSyntax: 'ears',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: true,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Diseñar un sensor portátil de temperatura con autonomía mínima de 48 horas y protección IP65.',
    namePlaceholder: 'Ej. Sensor portátil de temperatura IP65',
    peoplePlaceholder: 'Ingeniería de diseño\nCalidad / Pruebas\nProducción\nUsuario operador',
    starterQuestions: [
      '¿Cuáles son los límites físicos, tolerancias, peso, consumo energético y condiciones ambientales?',
      '¿Qué normas de seguridad física, certificaciones o pruebas de laboratorio debe superar?',
      '¿Qué interfaces mecánicas, eléctricas o de comunicación requiere el producto?',
      '¿Cuál es el costo objetivo por unidad y el volumen estimado de fabricación?',
    ],
  },
  {
    id: 'health',
    label: 'Salud / Ciencias / Protocolos clínicos',
    summary: 'Protocolos médicos, laboratorio, bioseguridad, trazabilidad y evaluación por juicio de expertos.',
    defaultMethodology: 'predictive',
    defaultExportStandard: 'technical_sheet',
    defaultPrioritization: 'expert_judgment',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Estandarizar el protocolo de toma y cadena de frío de muestras clínicas en sede ambulatoria.',
    namePlaceholder: 'Ej. Protocolo cadena de frío ambulatoria',
    peoplePlaceholder: 'Personal clínico\nPacientes\nComité de ética / calidad\nLaboratorio',
    starterQuestions: [
      '¿Qué regulaciones sanitarias, guías clínicas o normas de bioseguridad son obligatorias?',
      '¿Qué parámetros críticos (dosis, temperatura, tiempos, umbrales) deben verificarse siempre?',
      '¿Qué consentimientos, registros o evidencias auditables exige el protocolo?',
      '¿Qué riesgos de seguridad para el paciente o el operador deben mitigarse prioritariamente?',
    ],
  },
  {
    id: 'business',
    label: 'Negocio / Administración / Derecho / Procesos',
    summary: 'Análisis de negocio (IIBA BABOK v3 / PMI), procesos operativos, cumplimiento legal o eventos.',
    defaultMethodology: 'hybrid',
    defaultExportStandard: 'volere',
    defaultPrioritization: 'impact_effort',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Reducir el tiempo de aprobación de contratos con proveedores de 15 días a menos de 5 días hábiles.',
    namePlaceholder: 'Ej. Flujo de aprobación de contratos',
    peoplePlaceholder: 'Dirección operativa\nÁrea legal / compras\nProveedores\nClientes internos',
    starterQuestions: [
      '¿Qué objetivo de negocio o indicador (KPI) medirá el éxito de este proyecto?',
      '¿Qué políticas internas, contratos o normativas legales restringen el proceso?',
      '¿Quién tiene autoridad final para aprobar cambios de alcance, presupuesto y prioridades?',
      '¿Qué procesos actuales dependen de esta iniciativa o se verán afectados?',
    ],
  },
  {
    id: 'academic',
    label: 'Académico / Tesis / Investigación / Educación',
    summary: 'Proyectos de grado, investigación científica o diseño curricular con rigor verificable (IREB / IEEE).',
    defaultMethodology: 'predictive',
    defaultExportStandard: 'ieee830',
    defaultPrioritization: 'eisenhower',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: true,
      glossary: true,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Formular los requisitos y criterios de validación de un prototipo educativo para estudiantes de primer año.',
    namePlaceholder: 'Ej. Tesis: Prototipo de aprendizaje activo',
    peoplePlaceholder: 'Estudiantes\nDocentes / Tutores\nJurado evaluador\nInstitución educativa',
    starterQuestions: [
      '¿Cuál es el objetivo general y qué objetivos específicos deben quedar trazados y verificados?',
      '¿Qué fuentes bibliográficas, marco normativo o población de estudio respaldan el análisis?',
      '¿Qué instrumentos de validación (encuestas, rúbricas, pruebas piloto, juicio de expertos) se usarán?',
      '¿Qué queda explícitamente fuera del alcance de esta investigación o entrega académica?',
    ],
  },
  {
    id: 'design_3d',
    label: 'Diseño gráfico / 3D / Arte digital',
    summary: 'Modelado 3D (Blender), UI/UX, branding, ilustración o piezas visuales con referencias, medidas y checklists.',
    defaultMethodology: 'kanban',
    defaultExportStandard: 'none',
    defaultPrioritization: 'rag',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: false,
      nfrIso25010: false,
      glossary: false,
      assumptionsConstraints: false,
    },
    problemPlaceholder: 'Ej. Diseñar un escudo estilizado en Blender listo para render en alta resolución y exportación limpia.',
    namePlaceholder: 'Ej. Modelado 3D de escudo medieval',
    peoplePlaceholder: 'Diseñador / Artista 3D\nCliente o director de arte\nPúblico objetivo',
    starterQuestions: [
      '¿Cuál es el estilo visual, paleta de colores y referencias principales del diseño?',
      '¿En qué formato, resolución, escala o límite de polígonos debe entregarse el resultado final?',
      '¿Qué pasos técnicos son obligatorios (boceto, modelado, UV, texturas, iluminación, render)?',
      '¿Qué fecha límite o hitos de revisión intermedia existen?',
    ],
  },
  {
    id: 'games_media',
    label: 'Videojuegos / Audiovisual / Animación',
    summary: 'Mods, videojuegos, cortometrajes, animación o producción multimedia con assets, guion y flujo Kanban.',
    defaultMethodology: 'kanban',
    defaultExportStandard: 'none',
    defaultPrioritization: 'moscow',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: false,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Crear un paquete de escudos y texturas personalizadas para Minecraft con estilos coherentes.',
    namePlaceholder: 'Ej. Pack de escudos personalizados',
    peoplePlaceholder: 'Jugadores / Comunidad\nArtista 3D / Animador\nDesarrollador o editor',
    starterQuestions: [
      '¿Para qué plataforma, motor o versión (Minecraft, Unity, Godot, YouTube) se construye el proyecto?',
      '¿Qué assets, mecánicas, escenas o pistas de audio son indispensables para la primera versión?',
      '¿Qué restricciones técnicas aplican (tamaño de textura, FPS, duración, resolución)?',
      '¿Cómo se probará que cada entrega funciona y se ve bien antes de publicarla?',
    ],
  },
  {
    id: 'marketing_content',
    label: 'Marketing / Contenido / Redes sociales',
    summary: 'Campañas, lanzamientos, calendario editorial y piezas de marca con prioridades claras.',
    defaultMethodology: 'kanban',
    defaultExportStandard: 'none',
    defaultPrioritization: 'impact_effort',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: false,
      assumptionsConstraints: false,
    },
    problemPlaceholder: 'Ej. Planificar el lanzamiento de una marca personal con piezas semanales para Instagram y LinkedIn.',
    namePlaceholder: 'Ej. Campaña de lanzamiento Q2',
    peoplePlaceholder: 'Audiencia objetivo\nCreador de contenido\nDiseñador gráfico',
    starterQuestions: [
      '¿Cuál es el objetivo principal de la campaña (alcance, ventas, comunidad, posicionamiento)?',
      '¿En qué canales y formatos se publicará (reels, carruseles, blog, newsletter)?',
      '¿Qué métricas concretas definirán si la campaña fue exitosa?',
      '¿Qué tono de voz, lineamientos de marca o fechas clave deben respetarse?',
    ],
  },
  {
    id: 'events_production',
    label: 'Eventos / Logística / Producción',
    summary: 'Talleres, conferencias, ferias o producciones con cronograma, proveedores, medidas y checklists.',
    defaultMethodology: 'kanban',
    defaultExportStandard: 'technical_sheet',
    defaultPrioritization: 'rag',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: true,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: false,
      assumptionsConstraints: true,
    },
    problemPlaceholder: 'Ej. Organizar un taller presencial para 60 personas con registro, sonido, refrigerio y material impreso.',
    namePlaceholder: 'Ej. Taller de diseño y prototipado',
    peoplePlaceholder: 'Asistentes\nOrganizadores\nPonentes / Invitados\nProveedores',
    starterQuestions: [
      '¿Cuántas personas asistirán, en qué fecha y en qué lugar (presencial o virtual)?',
      '¿Qué presupuesto máximo y proveedores clave (sonido, espacio, catering, diseño) se necesitan?',
      '¿Qué checklist de verificación debe cumplirse antes de abrir puertas?',
      '¿Qué plan B existe ante imprevistos técnicos o de clima?',
    ],
  },
  {
    id: 'education_course',
    label: 'Educación / Curso / Material didáctico',
    summary: 'Cursos, talleres, guías prácticas o programas formativos con módulos, actividades y criterios claros.',
    defaultMethodology: 'hybrid',
    defaultExportStandard: 'none',
    defaultPrioritization: 'moscow',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: false,
      checklist: true,
      customTables: true,
      nfrIso25010: false,
      glossary: true,
      assumptionsConstraints: false,
    },
    problemPlaceholder: 'Ej. Diseñar un curso práctico de 6 módulos para enseñar modelado 3D desde cero.',
    namePlaceholder: 'Ej. Curso práctico de Blender básico',
    peoplePlaceholder: 'Estudiantes\nInstructor / Docente\nCoordinación académica',
    starterQuestions: [
      '¿Qué debe saber hacer el estudiante al terminar el curso o taller?',
      '¿Qué nivel previo se requiere y cuántas horas o sesiones durará?',
      '¿Qué ejercicios prácticos, materiales descargables o evaluaciones incluirá cada módulo?',
      '¿En qué plataforma o formato se entregará el contenido?',
    ],
  },
  {
    id: 'personal',
    label: 'Personal / Hobby / Proyecto libre',
    summary: 'Espacio ligero y sin tecnicismos para organizar ideas, referencias y pasos a tu ritmo.',
    defaultMethodology: 'none',
    defaultExportStandard: 'none',
    defaultPrioritization: 'none',
    defaultSyntax: 'free',
    defaultTools: {
      attachments: true,
      measurements: false,
      checklist: true,
      customTables: false,
      nfrIso25010: false,
      glossary: false,
      assumptionsConstraints: false,
    },
    problemPlaceholder: 'Ej. Organizar las ideas, referencias y pasos pendientes para terminar mi proyecto personal.',
    namePlaceholder: 'Ej. Mi proyecto personal',
    peoplePlaceholder: 'Yo\nColaboradores (opcional)',
    starterQuestions: [
      '¿Qué resultado concreto quiero lograr al terminar este proyecto?',
      '¿Qué materiales, referencias o recursos ya tengo listos?',
      '¿Cuáles son los primeros 3 pasos pequeños para empezar hoy?',
    ],
  },
  {
    id: 'custom',
    label: 'Personalizado / Otro ámbito',
    summary: 'Configura libremente tu estándar, método de priorización y herramientas desde cero.',
    defaultMethodology: 'hybrid',
    defaultExportStandard: 'iso29148',
    defaultPrioritization: 'simple',
    defaultSyntax: 'free',
    defaultTools: DEFAULT_ENABLED_TOOLS,
    problemPlaceholder: 'Describe la necesidad, situación actual o reto que quieres analizar.',
    namePlaceholder: 'Ej. Plan integral de proyecto',
    peoplePlaceholder: 'Personas o grupos involucrados (uno por línea)',
    starterQuestions: [
      '¿Qué necesidad principal o problema concreto debe resolver este proyecto?',
      '¿Quiénes son las personas clave involucradas y qué espera cada una del resultado?',
      '¿Qué restricciones de tiempo, presupuesto o recursos existen desde el inicio?',
    ],
  },
];

export const METHODOLOGY_OPTIONS: readonly { id: ProjectMethodology; label: string; description: string }[] = [
  { id: 'predictive', label: 'Predictivo / Formal (ISO 29148 / PMI)', description: 'Fases estructuradas, trazabilidad estricta y verificación formal.' },
  { id: 'scrum', label: 'Scrum (Scrum Guide 2020)', description: 'Product Goal, Product Backlog ordenado y Definition of Done.' },
  { id: 'kanban', label: 'Kanban / Flujo continuo', description: 'Tablero por estados y flujo continuo ordenado por prioridad.' },
  { id: 'hybrid', label: 'Híbrido (PMI)', description: 'Combina alcance formal con entregas iterativas.' },
  { id: 'volere', label: 'Volere (Fit Criteria)', description: 'Cada requisito con justificación y un criterio de ajuste medible.' },
  { id: 'technical', label: 'Técnico / Obra / Protocolo (ISO 19650)', description: 'Enfocado en planos, medidas, checklists y tablas de especificaciones.' },
  { id: 'none', label: 'Ninguna (trabajo libre)', description: 'Sin metodología definida: escribe y organiza a tu manera.' },
];

export const EXPORT_STANDARD_OPTIONS: readonly { id: ProjectExportStandard; label: string; short: string; badge: string; structure: string }[] = [
  { id: 'iso29148', label: 'ISO/IEC/IEEE 29148:2018 (Estándar vigente)', short: 'ISO/IEC/IEEE 29148:2018', badge: 'Vigente', structure: 'Propósito y alcance → Interesados → Definiciones y referencias → Requisitos FR / NFR → Verificación' },
  { id: 'ieee830', label: 'IEEE 830 (Clásico universitario)', short: 'IEEE 830', badge: 'Académico', structure: '1. Introducción → 2. Descripción general → 3. Requisitos específicos → Apéndices' },
  { id: 'agile', label: 'Ágil / Scrum (Backlog y BDD)', short: 'Ágil / Scrum', badge: 'Scrum', structure: 'Product Goal → Product Backlog ordenado por prioridad → Definition of Done' },
  { id: 'volere', label: 'Volere (Fit Criteria y Negocio)', short: 'Volere', badge: 'Negocio', structure: 'Propósito → Interesados → Restricciones → Requisitos con justificación y Fit Criterion → Riesgos' },
  { id: 'technical_sheet', label: 'Ficha técnica multidisciplinaria (Planos y Medidas)', short: 'Ficha técnica', badge: 'Obra / Prot.', structure: 'Datos del proyecto → Cuadro de especificaciones → Checklist de verificación → Detalle por requisito' },
  { id: 'none', label: 'Ninguno (documento libre)', short: 'Documento libre', badge: 'Libre', structure: 'Contexto → Lista de requisitos → Anexos' },
];

export const WRITING_SYNTAX_OPTIONS: readonly { id: WritingSyntax; label: string; template: string; hint: string }[] = [
  {
    id: 'free',
    label: 'Redacción libre',
    template: '',
    hint: 'Escribe requisitos en lenguaje claro y verificable sin plantilla obligatoria.',
  },
  {
    id: 'ears',
    label: 'EARS / INCOSE GtWR v4',
    template: 'Cuando [evento o condición], el [sistema o elemento] debe [respuesta verificable].',
    hint: 'Sintaxis validada para ingeniería: elimina ambigüedades usando Cuando / Mientras / Si.',
  },
  {
    id: 'user_story',
    label: 'Historia de Usuario',
    template: 'Como [rol de usuario], quiero [acción concreta], para [beneficio medible].',
    hint: 'Formato Scrum/Ágil: Como / quiero / para, con criterios de aceptación Dado / Cuando / Entonces.',
  },
];

export interface PrioritizationOption {
  readonly value: string;
  readonly label: string;
  readonly short: string;
  readonly tone: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
}

export interface PrioritizationMethodMeta {
  readonly id: PrioritizationMethod;
  readonly label: string;
  readonly shortLabel: string;
  readonly origin: string;
  readonly summary: string;
  readonly mode: 'categorical' | 'rice' | 'wsjf' | 'expert' | 'weighted' | 'custom' | 'none';
  readonly options?: readonly PrioritizationOption[];
}

export const PRIORITIZATION_METHODS: readonly PrioritizationMethodMeta[] = [
  {
    id: 'moscow',
    label: 'MoSCoW (Must · Should · Could · Won\'t)',
    shortLabel: 'MoSCoW',
    origin: 'DSDM / PMI / BABOK',
    summary: 'Clasifica el alcance en 4 niveles con alerta DSDM si Must supera el 60%.',
    mode: 'categorical',
    options: [
      { value: 'must', label: 'Must · imprescindible para la entrega', short: 'Must', tone: 'critical' },
      { value: 'should', label: 'Should · importante, con alternativa temporal', short: 'Should', tone: 'high' },
      { value: 'could', label: 'Could · aporta valor si hay capacidad', short: 'Could', tone: 'medium' },
      { value: 'wont', label: "Won't · no en esta entrega", short: "Won't", tone: 'neutral' },
    ],
  },
  {
    id: 'rag',
    label: 'Semáforo (RAG: Rojo · Amarillo · Verde)',
    shortLabel: 'Semáforo (RAG)',
    origin: 'PMO / Salud / Auditoría',
    summary: 'Triaje visual de criticidad o riesgo inmediato: Rojo (crítico), Amarillo (atención), Verde (normal).',
    mode: 'categorical',
    options: [
      { value: 'red', label: 'Rojo · crítico / atención inmediata', short: 'Rojo', tone: 'critical' },
      { value: 'amber', label: 'Amarillo · importante / requiere seguimiento', short: 'Amarillo', tone: 'high' },
      { value: 'green', label: 'Verde · controlado / prioridad normal', short: 'Verde', tone: 'medium' },
    ],
  },
  {
    id: 'eisenhower',
    label: 'Matriz de Eisenhower (Urgente × Importante)',
    shortLabel: 'Eisenhower',
    origin: 'Gestión / Academia / Liderazgo',
    summary: 'Evalúa urgencia frente a importancia estratégica en 4 cuadrantes accionables.',
    mode: 'categorical',
    options: [
      { value: 'do_first', label: 'Hacer ya · urgente e importante', short: 'Hacer ya', tone: 'critical' },
      { value: 'schedule', label: 'Planificar · importante, no urgente', short: 'Planificar', tone: 'high' },
      { value: 'delegate', label: 'Delegar · urgente, poco importante', short: 'Delegar', tone: 'medium' },
      { value: 'eliminate', label: 'Descartar · ni urgente ni importante', short: 'Descartar', tone: 'neutral' },
    ],
  },
  {
    id: 'impact_effort',
    label: 'Matriz Impacto vs. Esfuerzo',
    shortLabel: 'Impacto / Esfuerzo',
    origin: 'Lean / Six Sigma / Producto',
    summary: 'Identifica victorias rápidas (alto impacto, bajo esfuerzo) frente a proyectos mayores.',
    mode: 'categorical',
    options: [
      { value: 'quick_win', label: 'Victoria rápida · alto impacto, bajo esfuerzo', short: 'Quick Win', tone: 'critical' },
      { value: 'major_project', label: 'Proyecto mayor · alto impacto, alto esfuerzo', short: 'Proyecto mayor', tone: 'high' },
      { value: 'fill_in', label: 'Complemento · bajo impacto, bajo esfuerzo', short: 'Complemento', tone: 'medium' },
      { value: 'avoid', label: 'Evitar / Postergar · bajo impacto, alto esfuerzo', short: 'Evitar', tone: 'neutral' },
    ],
  },
  {
    id: 'kano',
    label: 'Modelo Kano (Satisfacción del usuario)',
    shortLabel: 'Kano',
    origin: 'Noriaki Kano / PMI',
    summary: 'Clasifica según impacto en satisfacción: Básico, Desempeño, Deleite o Indiferente.',
    mode: 'categorical',
    options: [
      { value: 'must_be', label: 'Básico (Must-be) · imprescindible para no generar rechazo', short: 'Básico', tone: 'critical' },
      { value: 'performance', label: 'Desempeño · a mejor ejecución, mayor satisfacción', short: 'Desempeño', tone: 'high' },
      { value: 'delighter', label: 'Deleite · diferenciador inesperado de alto valor', short: 'Deleite', tone: 'medium' },
      { value: 'indifferent', label: 'Indiferente · bajo impacto en satisfacción', short: 'Indiferente', tone: 'neutral' },
    ],
  },
  {
    id: 'rice',
    label: 'RICE (Alcance × Impacto × Confianza / Esfuerzo)',
    shortLabel: 'RICE',
    origin: 'Gestión de Producto',
    summary: 'Puntaje cuantitativo que equilibra impacto esperado y esfuerzo real.',
    mode: 'rice',
  },
  {
    id: 'wsjf',
    label: 'WSJF (Costo de Retraso / Tamaño)',
    shortLabel: 'WSJF',
    origin: 'SAFe / Lean Agile',
    summary: 'Prioriza económicamente el trabajo con mayor costo de retraso por unidad de tamaño.',
    mode: 'wsjf',
  },
  {
    id: 'expert_judgment',
    label: 'Juicio de Expertos / Delphi / Escala Likert (1–5)',
    shortLabel: 'Juicio de Expertos',
    origin: 'PMI / Investigación / Salud / Derecho',
    summary: 'Evaluación por panel de jueces o expertos en escala Likert 1–5 con consenso documentado.',
    mode: 'expert',
  },
  {
    id: 'weighted_matrix',
    label: 'Matriz de Decisión Ponderada (0–100)',
    shortLabel: 'Matriz Ponderada',
    origin: 'Ingeniería de Sistemas / Finanzas',
    summary: 'Puntaje ponderado (0 a 100) según criterios múltiples (valor, costo, riesgo, viabilidad).',
    mode: 'weighted',
  },
  {
    id: 'simple',
    label: 'Escala simple (Crítica · Alta · Media · Baja)',
    shortLabel: 'Simple',
    origin: 'IIBA BABOK (Grouping)',
    summary: 'Clasificación directa de 4 niveles comprensible en cualquier disciplina.',
    mode: 'categorical',
    options: [
      { value: 'critical', label: 'Crítica · indispensable', short: 'Crítica', tone: 'critical' },
      { value: 'high', label: 'Alta · prioritaria', short: 'Alta', tone: 'high' },
      { value: 'medium', label: 'Media · deseable', short: 'Media', tone: 'medium' },
      { value: 'low', label: 'Baja · opcional', short: 'Baja', tone: 'low' },
    ],
  },
  {
    id: 'custom',
    label: 'Otro / Personalizado (define tu propia escala)',
    shortLabel: 'Personalizado',
    origin: 'A medida del proyecto',
    summary: 'Permite usar una escala propia y explicar el criterio de evaluación de tu carrera o empresa.',
    mode: 'custom',
  },
  {
    id: 'none',
    label: 'Ninguno (sin priorizar)',
    shortLabel: 'Sin priorización',
    origin: 'Trabajo libre',
    summary: 'Los requisitos no llevan prioridad; un requisito queda listo con su fuente y su criterio.',
    mode: 'none',
  },
];

/**
 * ISO/IEC 25010:2023 (SQuaRE) — 9 official Product Quality characteristics.
 * Legacy 'usability' is mapped gracefully to 'interaction' for backward compatibility.
 */
export type Iso25010NfrCategory =
  | 'functional_suitability'
  | 'performance'
  | 'compatibility'
  | 'interaction'
  | 'reliability'
  | 'security'
  | 'maintainability'
  | 'flexibility'
  | 'safety'
  | 'usability';

export const ISO_25010_2023_CATEGORIES: readonly {
  readonly id: Exclude<Iso25010NfrCategory, 'usability'>;
  readonly label: string;
  readonly hint: string;
}[] = [
  { id: 'functional_suitability', label: 'Adecuación funcional', hint: 'Completitud, corrección y pertinencia funcional.' },
  { id: 'performance', label: 'Eficiencia de rendimiento', hint: 'Tiempos de respuesta, capacidad y uso de recursos.' },
  { id: 'compatibility', label: 'Compatibilidad', hint: 'Coexistencia e interoperabilidad con otros sistemas.' },
  { id: 'interaction', label: 'Capacidad de interacción (Usabilidad)', hint: 'Accesibilidad, inclusividad, claridad y facilidad de uso.' },
  { id: 'reliability', label: 'Fiabilidad y disponibilidad', hint: 'Ausencia de fallos, tolerancia y recuperación.' },
  { id: 'security', label: 'Seguridad informática (IT Security)', hint: 'Confidencialidad, integridad, autenticidad y resistencia.' },
  { id: 'maintainability', label: 'Mantenibilidad', hint: 'Modularidad, reusabilidad, analizabilidad y facilidad de prueba.' },
  { id: 'flexibility', label: 'Flexibilidad y escalabilidad', hint: 'Adaptabilidad, escalabilidad, instalabilidad y portabilidad.' },
  { id: 'safety', label: 'Seguridad física / Operativa (Safety)', hint: 'Protección de personas, bienes y entorno ante riesgos.' },
];

export function getDomainPreset(domain: string | null | undefined): DomainPreset {
  return DOMAIN_PRESETS.find((preset) => preset.id === domain) ?? DOMAIN_PRESETS[0]!;
}

/** Template config that a domain preset suggests; the wizard starts from the first domain's preset. */
export function presetTemplateConfig(domain: ProjectDomain): ProjectTemplateConfig {
  const preset = getDomainPreset(domain);
  return {
    domain,
    methodology: preset.defaultMethodology,
    exportStandard: preset.defaultExportStandard,
    prioritizationMethod: preset.defaultPrioritization,
    customPrioritization: null,
    writingSyntax: preset.defaultSyntax,
    enabledTools: preset.defaultTools,
  };
}

export function getPrioritizationMeta(method: string | null | undefined): PrioritizationMethodMeta {
  return PRIORITIZATION_METHODS.find((m) => m.id === method) ?? PRIORITIZATION_METHODS[0]!;
}

export interface FlexiblePriorityData {
  readonly method: PrioritizationMethod;
  readonly value: string; // category key, numeric score string, or custom label
  readonly label?: string; // human display label
  readonly score?: number; // computed score for RICE / WSJF / Likert / Weighted
  readonly metrics?: Readonly<Record<string, number | string>>;
  readonly rationale: string;
}

export interface PrioritizedRequirementLike {
  readonly priority: string | null;
  readonly priorityRationale?: string | null;
  readonly priorityData?: FlexiblePriorityData | null;
}

/**
 * Priority recorded with the project's current method. A priority saved under another
 * method (the project switched methods afterwards) does not count until re-prioritized.
 */
export function currentPriorityData(
  requirement: PrioritizedRequirementLike,
  method: PrioritizationMethod,
): FlexiblePriorityData | null {
  if (method === 'none') return null;
  if (requirement.priorityData) return requirement.priorityData.method === method ? requirement.priorityData : null;
  // Legacy rows only stored the MoSCoW category column.
  if (method === 'moscow' && requirement.priority) {
    return { method: 'moscow', value: requirement.priority, rationale: requirement.priorityRationale ?? '' };
  }
  return null;
}

export function hasCurrentPriority(requirement: PrioritizedRequirementLike, method: PrioritizationMethod): boolean {
  return currentPriorityData(requirement, method) !== null;
}

/** Label of a priority left over from a previous method, or null when there is none. */
export function stalePriorityLabel(requirement: PrioritizedRequirementLike, method: PrioritizationMethod): string | null {
  if (method === 'none' || hasCurrentPriority(requirement, method)) return null;
  const data = requirement.priorityData
    ?? (requirement.priority ? { method: 'moscow' as const, value: requirement.priority, rationale: requirement.priorityRationale ?? '' } : null);
  if (!data) return null;
  const formatted = formatPriorityData(data);
  return formatted ? `${getPrioritizationMeta(data.method).shortLabel}: ${formatted.short}` : null;
}

function formatPriorityData(
  priorityData: FlexiblePriorityData,
): { readonly label: string; readonly short: string; readonly tone: string; readonly rationale: string | null } {
  const meta = getPrioritizationMeta(priorityData.method);
  if (meta.mode === 'categorical' && meta.options) {
    const opt = meta.options.find((o) => o.value === priorityData.value);
    if (opt) {
      return { label: opt.label, short: opt.short, tone: opt.tone, rationale: priorityData.rationale };
    }
  }
  if (priorityData.method === 'rice' && typeof priorityData.score === 'number') {
    const tone = priorityData.score >= 50 ? 'critical' : priorityData.score >= 15 ? 'high' : 'medium';
    return { label: `RICE ${priorityData.score}`, short: `RICE ${priorityData.score}`, tone, rationale: priorityData.rationale };
  }
  if (priorityData.method === 'wsjf' && typeof priorityData.score === 'number') {
    const tone = priorityData.score >= 10 ? 'critical' : priorityData.score >= 4 ? 'high' : 'medium';
    return { label: `WSJF ${priorityData.score}`, short: `WSJF ${priorityData.score}`, tone, rationale: priorityData.rationale };
  }
  if (priorityData.method === 'expert_judgment' && typeof priorityData.score === 'number') {
    const tone = priorityData.score >= 4.5 ? 'critical' : priorityData.score >= 3.5 ? 'high' : 'medium';
    const judges = priorityData.metrics?.judges ? ` (${priorityData.metrics.judges} jueces)` : '';
    return {
      label: `Juicio de expertos: ${priorityData.score}/5${judges}`,
      short: `${priorityData.score}/5`,
      tone,
      rationale: priorityData.rationale,
    };
  }
  if (priorityData.method === 'weighted_matrix' && typeof priorityData.score === 'number') {
    const tone = priorityData.score >= 75 ? 'critical' : priorityData.score >= 50 ? 'high' : 'medium';
    return {
      label: `Matriz ponderada: ${priorityData.score}/100`,
      short: `${priorityData.score}/100`,
      tone,
      rationale: priorityData.rationale,
    };
  }
  return {
    label: priorityData.label || priorityData.value,
    short: priorityData.label || priorityData.value,
    tone: 'high',
    rationale: priorityData.rationale,
  };
}

/** Display data for the priority recorded with `method`; null when unprioritized under that method. */
export function formatFlexiblePriority(
  method: PrioritizationMethod,
  priorityData: FlexiblePriorityData | null | undefined,
  legacyMoscowPriority: string | null | undefined,
  legacyRationale: string | null | undefined,
): { readonly label: string; readonly short: string; readonly tone: string; readonly rationale: string | null } | null {
  const current = currentPriorityData(
    { priority: legacyMoscowPriority ?? null, priorityRationale: legacyRationale ?? null, priorityData: priorityData ?? null },
    method,
  );
  return current ? formatPriorityData(current) : null;
}

/** Rank for ordering a backlog: lower is more important; unprioritized items go last. */
export function priorityRank(requirement: PrioritizedRequirementLike, method: PrioritizationMethod): number {
  const data = currentPriorityData(requirement, method);
  if (!data) return Number.POSITIVE_INFINITY;
  if (typeof data.score === 'number') return -data.score;
  const options = getPrioritizationMeta(method).options;
  const index = options ? options.findIndex((o) => o.value === data.value) : -1;
  return index >= 0 ? index : options?.length ?? 0;
}

/** Sorts by the current method's priority (score descending or category order), then by code. */
export function sortByPriority<T extends PrioritizedRequirementLike & { readonly codeNumber?: number; readonly id: number }>(
  requirements: readonly T[],
  method: PrioritizationMethod,
): T[] {
  return [...requirements].sort((a, b) => {
    const rankA = priorityRank(a, method);
    const rankB = priorityRank(b, method);
    if (rankA !== rankB) return rankA < rankB ? -1 : 1;
    return (a.codeNumber ?? a.id) - (b.codeNumber ?? b.id);
  });
}

export function normalizeEnabledTools(raw: Partial<ProjectEnabledTools> | null | undefined): ProjectEnabledTools {
  if (!raw) return DEFAULT_ENABLED_TOOLS;
  return {
    attachments: raw.attachments ?? true,
    measurements: raw.measurements ?? true,
    checklist: raw.checklist ?? true,
    customTables: raw.customTables ?? true,
    nfrIso25010: raw.nfrIso25010 ?? true,
    glossary: raw.glossary ?? true,
    assumptionsConstraints: raw.assumptionsConstraints ?? true,
  };
}
