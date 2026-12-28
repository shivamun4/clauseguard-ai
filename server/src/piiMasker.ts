import type { PiiSummary } from './types.ts';

interface PiiPattern {
  label: string;
  regex: RegExp;
  replacement: string;
}

const PII_PATTERNS: PiiPattern[] = [
  {
    label: 'Email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED_EMAIL]',
  },
  {
    label: 'Phone',
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,4}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}\b/g,
    replacement: '[REDACTED_PHONE]',
  },
  {
    label: 'PAN',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    replacement: '[REDACTED_PAN]',
  },
  {
    label: 'SSN/Aadhaar',
    regex: /\b(?:\d{3}-\d{2}-\d{4}|\d{4}\s\d{4}\s\d{4})\b/g,
    replacement: '[REDACTED_ID]',
  },
  {
    label: 'Card/Account',
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
    replacement: '[REDACTED_ACCOUNT]',
  },
];

/**
 * Masks sensitive personal identifiable information (PII) before sending
 * document text to external AI models or storing previews.
 */
export function maskPii(text: string): { maskedText: string; pii: PiiSummary } {
  let maskedText = text;
  let maskedCount = 0;
  const typesFound = new Set<string>();

  for (const pattern of PII_PATTERNS) {
    maskedText = maskedText.replace(pattern.regex, (match) => {
      // Avoid redacting short standalone numbers like years or notice days
      if (pattern.label === 'Phone' && match.replace(/\D/g, '').length < 10) {
        return match;
      }
      maskedCount += 1;
      typesFound.add(pattern.label);
      return pattern.replacement;
    });
  }

  return {
    maskedText,
    pii: {
      maskedCount,
      typesFound: Array.from(typesFound),
    },
  };
}
