export type QualityHintKind = 'ambiguity' | 'compound' | 'implementation';

export interface QualityHint {
  readonly kind: QualityHintKind;
  readonly message: string;
  readonly matchedTerms?: readonly string[];
}

const AMBIGUOUS_TERMS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: /\br[aá]pid[oa]s?\b/i, label: 'rápido/a' },
  { pattern: /\bf[aá]cil(?:mente)?\b/i, label: 'fácil' },
  { pattern: /\bintuitiv[oa]s?\b/i, label: 'intuitivo/a' },
  { pattern: /\bamigable(?:mente)?\b/i, label: 'amigable' },
  { pattern: /\beficiente(?:mente)?\b/i, label: 'eficiente' },
  { pattern: /\badecuad[oa]s?\b/i, label: 'adecuado/a' },
  { pattern: /\b[oó]ptim[oa]s?\b/i, label: 'óptimo/a' },
  { pattern: /\bsuficiente(?:mente)?\b/i, label: 'suficiente' },
  { pattern: /\bflexible\b/i, label: 'flexible' },
  { pattern: /\bmejorar\b/i, label: 'mejorar' },
  { pattern: /\betc\.?\b/i, label: 'etc.' },
];

const IMPLEMENTATION_TERMS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: /\b(react|angular|vue|next\.?js|tailwind|bootstrap)\b/i, label: 'framework UI' },
  { pattern: /\b(mysql|postgres(?:ql)?|mongodb|sqlite|oracle|sql server)\b/i, label: 'motor de BD' },
  { pattern: /\b(node\.?js|java|python|php|c#|\.net)\b/i, label: 'lenguaje/runtime' },
  { pattern: /\b(tabla\s+sql|microservicio|api\s+rest|graphql|docker)\b/i, label: 'detalle técnico' },
];

export function analyzeRequirementQuality(statement: string, acceptanceCriterion = ''): QualityHint[] {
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

  return hints;
}
