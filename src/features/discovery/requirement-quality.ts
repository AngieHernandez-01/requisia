import type { WritingSyntax } from './templates.ts';

export type QualityHintKind = 'ambiguity' | 'compound' | 'implementation' | 'placeholder' | 'syntax';

export interface QualityHint {
  readonly kind: QualityHintKind;
  readonly message: string;
  readonly matchedTerms?: readonly string[];
}

/** Whole-word match that, unlike \b, treats accented letters (á, ó, ñ…) as part of a word. */
function word(body: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${body})(?![\\p{L}\\p{N}_])`, 'iu');
}

// EARS always has a "shall" clause; the optional Cuando / Mientras / Si prefixes are not required (ubiquitous form).
const EARS_SHALL = word('deb(?:e|en|erá|erán)');
const USER_STORY = /^\s*como\s.+\squiero\s.+\spara\s/isu;

const AMBIGUOUS_TERMS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: word('r[aá]pid[oa]s?'), label: 'rápido/a' },
  { pattern: word('f[aá]cil(?:mente)?'), label: 'fácil' },
  { pattern: word('intuitiv[oa]s?'), label: 'intuitivo/a' },
  { pattern: word('amigable(?:mente)?'), label: 'amigable' },
  { pattern: word('eficiente(?:mente)?'), label: 'eficiente' },
  { pattern: word('adecuad[oa]s?'), label: 'adecuado/a' },
  { pattern: word('[oó]ptim[oa]s?'), label: 'óptimo/a' },
  { pattern: word('suficiente(?:mente)?'), label: 'suficiente' },
  { pattern: word('flexible'), label: 'flexible' },
  { pattern: word('mejorar'), label: 'mejorar' },
  { pattern: word('etc\\.?'), label: 'etc.' },
];

const IMPLEMENTATION_TERMS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: word('(react|angular|vue|next\\.?js|tailwind|bootstrap)'), label: 'framework UI' },
  { pattern: word('(mysql|postgres(?:ql)?|mongodb|sqlite|oracle|sql server)'), label: 'motor de BD' },
  { pattern: word('(node\\.?js|java|python|php|c#|\\.net)'), label: 'lenguaje/runtime' },
  { pattern: word('(tabla\\s+sql|microservicio|api\\s+rest|graphql|docker)'), label: 'detalle técnico' },
];

/** One short label per hint, for cards and the RTM where the full message would be noise. */
export function qualityHintShortLabel(hint: QualityHint): string {
  if (hint.kind === 'ambiguity') return `Ambiguo: ${hint.matchedTerms?.join(', ')}`;
  if (hint.kind === 'implementation') return 'Menciona tecnología';
  if (hint.kind === 'placeholder') return 'Plantilla sin completar';
  if (hint.kind === 'syntax') return hint.message.startsWith('EARS') ? 'No sigue EARS' : 'No sigue Como / quiero / para';
  return 'Varias capacidades en una frase';
}

export function analyzeRequirementQuality(statement: string, acceptanceCriterion = '', syntax: WritingSyntax = 'free'): QualityHint[] {
  const hints: QualityHint[] = [];
  const trimmedStatement = statement.trim();
  const combined = `${trimmedStatement} ${acceptanceCriterion.trim()}`.trim();
  if (!combined) return hints;

  const ambiguousMatches = AMBIGUOUS_TERMS
    .filter(({ pattern }) => pattern.test(combined))
    .map(({ label }) => label);
  if (ambiguousMatches.length > 0) {
    hints.push({
      kind: 'ambiguity',
      matchedTerms: ambiguousMatches,
      message: `Términos subjetivos detectados (${ambiguousMatches.join(', ')}). Según ISO 29148, conviene reemplazarlos por un valor o condición medible (ej. "< 2 segundos" o "en máximo 3 pasos").`,
    });
  }

  if (trimmedStatement.length >= 120) {
    const conjunctions = trimmedStatement.match(/\b(y\s+adem[aá]s|y\s+tambi[eé]n|as[ií]\s+como|\by\b|\bo\b)\b/gi) ?? [];
    if (conjunctions.length >= 3) {
      hints.push({
        kind: 'compound',
        message: 'Este enunciado parece combinar varias capacidades en una sola frase. Considera dividirlo en requisitos atómicos (1 requisito = 1 comportamiento verificable).',
      });
    }
  }

  const implMatches = IMPLEMENTATION_TERMS
    .filter(({ pattern }) => pattern.test(trimmedStatement))
    .map(({ label }) => label);
  if (implMatches.length > 0) {
    const uniqueImpl = [...new Set(implMatches)];
    hints.push({
      kind: 'implementation',
      matchedTerms: uniqueImpl,
      message: `Se menciona tecnología o implementación (${uniqueImpl.join(', ')}). Verifica si es una restricción real del cliente; si no, describe el "qué" y registra restricciones en el contexto del proyecto.`,
    });
  }

  if (/\[[^\]]+\]/.test(combined)) {
    hints.push({ kind: 'placeholder', message: 'Quedan textos entre corchetes de la plantilla; reemplázalos por los datos reales.' });
  }
  if (syntax === 'ears' && trimmedStatement && !EARS_SHALL.test(trimmedStatement)) {
    hints.push({ kind: 'syntax', message: 'EARS: el enunciado debería decir qué «debe» hacer el sistema, por ejemplo «Cuando [evento], el sistema debe [respuesta]».' });
  }
  if (syntax === 'user_story' && trimmedStatement && !USER_STORY.test(trimmedStatement)) {
    hints.push({ kind: 'syntax', message: 'Historia de Usuario: usa la forma «Como [rol], quiero [acción], para [beneficio]».' });
  }
  return hints;
}
