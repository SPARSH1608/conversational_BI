import { SafetyResult } from '../types';

const BLOCKED_KEYWORDS = /\b(DROP|DELETE|UPDATE|INSERT|TRUNCATE|ALTER|CREATE|GRANT|REVOKE)\b/i;

const BLOCKED_PATTERNS: RegExp[] = [
  /';\s*--/,
  /UNION\s+ALL/i,
  /\/\*[\s\S]*?\*\//,
  /xp_cmdshell/i,
  /EXEC\s*\(/i,
];

const MAX_QUERY_LENGTH = 5000;
const MAX_ROWS = 1000;

export function validateSQL(sql: string): SafetyResult {
  if (sql.length > MAX_QUERY_LENGTH) {
    return { safe: false, reason: `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters` };
  }

  const keywordMatch = sql.match(BLOCKED_KEYWORDS);
  if (keywordMatch) {
    return { safe: false, reason: `Query contains blocked keyword: ${keywordMatch[0].toUpperCase()}` };
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(sql)) {
      return { safe: false, reason: 'Query contains a blocked injection pattern' };
    }
  }

  return { safe: true };
}

export function validateQuestion(question: string): SafetyResult {
  const lower = question.toLowerCase();
  const destructiveIntents = ['drop', 'delete', 'truncate', 'remove all', 'wipe'];
  for (const intent of destructiveIntents) {
    if (lower.includes(intent)) {
      return { safe: false, reason: `Question requests a destructive operation: "${intent}"` };
    }
  }
  return { safe: true };
}

export function ensureLimit(sql: string): string {
  const trimmed = sql.trim().replace(/;$/, '');
  if (/\bLIMIT\s+\d+/i.test(trimmed)) return trimmed;
  return `${trimmed} LIMIT ${MAX_ROWS}`;
}
