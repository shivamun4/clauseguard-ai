import type { ClauseFinding, RiskSeverity } from './types.ts';

interface RiskRule {
  id: string;
  severity: RiskSeverity;
  category: string;
  title: string;
  patterns: RegExp[];
  explanation: string;
  saferAlternative: string;
  confidence: number;
}

const RISK_RULES: RiskRule[] = [
  {
    id: 'non-compete',
    severity: 'high',
    category: 'Career & Mobility',
    title: 'Broad Non-Compete / Lock-In Clause',
    patterns: [
      /non[-\s]?compete/i,
      /shall not\s+(?:directly or indirectly\s+)?(?:engage|work|compete|join)\s+.*?(?:competitor|similar business|same industry)/i,
      /restricted from working.*?(?:\d+\s*(?:months?|years?))/i,
    ],
    explanation:
      'Restricts your ability to work for other companies or clients in your industry after leaving, which can block future job or freelance opportunities.',
    saferAlternative:
      'Limit restrictions strictly to non-solicitation of active clients for 6 months, rather than a blanket ban on working in the industry.',
    confidence: 0.92,
  },
  {
    id: 'unlimited-liability',
    severity: 'high',
    category: 'Financial Liability',
    title: 'Unlimited Liability or One-Sided Indemnification',
    patterns: [
      /unlimited liability/i,
      /indemnify,?\s*defend,?\s*(?:and\s*)?hold harmless.*?from\s+(?:any and all|all)\s+claims/i,
      /liable for all (?:direct,?\s*indirect,?\s*consequential|losses|damages)/i,
    ],
    explanation:
      'Exposes you to uncapped financial damages—even for indirect losses—far exceeding what you earned under the contract.',
    saferAlternative:
      'Cap total liability to the total fees paid under this agreement in the preceding 3–6 months, and make indemnification mutual.',
    confidence: 0.91,
  },
  {
    id: 'ip-overreach',
    severity: 'high',
    category: 'Intellectual Property',
    title: 'Overbroad IP Ownership (Includes Off-Hours Work)',
    patterns: [
      /all\s+(?:inventions|intellectual property|work product|ideas).*?(?:whether or not|even if).*?(?:working hours|own time|personal equipment)/i,
      /assigns?\s+all\s+right,?\s*title,?\s*and\s*interest.*?(?:universe|perpetuity|worldwide)/i,
      /irrevocably\s+assigns?\s+all\s+(?:prior|existing|background)\s+(?:ip|intellectual property)/i,
    ],
    explanation:
      'Claims ownership over side projects, open-source work, or pre-existing tools you built on your own time and personal devices.',
    saferAlternative:
      'Restrict IP assignment strictly to deliverables created specifically for the company during work hours using company resources, excluding prior/personal IP.',
    confidence: 0.9,
  },
  {
    id: 'unilateral-termination',
    severity: 'high',
    category: 'Termination',
    title: 'Immediate Termination Without Notice or Cause',
    patterns: [
      /terminate\s+(?:this agreement\s+)?(?:immediately|at any time)\s+without\s+(?:prior\s+)?notice/i,
      /at\s+its\s+sole\s+discretion\s+without\s+cause\s+or\s+notice/i,
      /without\s+notice\s+and\s+without\s+(?:any\s+)?compensation/i,
    ],
    explanation:
      'Allows the other party to end the contract instantly without notice or severance, leaving you with zero transition time.',
    saferAlternative:
      'Require at least 15–30 days written notice for termination without cause, with full payment for all completed work and notice period.',
    confidence: 0.89,
  },
  {
    id: 'training-bond-penalty',
    severity: 'high',
    category: 'Hidden Penalties',
    title: 'Lock-In Bond or Liquidated Penalty Fee',
    patterns: [
      /(?:training|joining|relocation)\s+bond/i,
      /liquidated\s+damages\s+of\s+(?:\$|₹|rs\.?|inr|usd)?\s*\d+/i,
      /forfeit\s+(?:all\s+)?(?:unpaid\s+)?(?:salary|wages|dues|bonus)/i,
      /penalty\s+of\s+(?:\$|₹|rs\.?|inr|usd)?\s*\d+/i,
    ],
    explanation:
      'Imposes a heavy financial penalty or forfeits earned pay if you resign before a lock-in period.',
    saferAlternative:
      'Remove salary forfeiture clauses; if relocation/training costs apply, pro-rate them transparently over 6–12 months.',
    confidence: 0.93,
  },
  {
    id: 'unilateral-change',
    severity: 'high',
    category: 'Contract Fairness',
    title: 'Unilateral Right to Modify Terms Anytime',
    patterns: [
      /reserves?\s+the\s+right\s+to\s+(?:modify|amend|change|update)\s+(?:these\s+)?terms\s+at\s+any\s+time\s+without\s+(?:prior\s+)?notice/i,
      /may\s+unilaterally\s+(?:alter|modify|change)\s+(?:the\s+)?(?:compensation|terms|scope)/i,
    ],
    explanation:
      'Lets one side change pay, scope, or rules later without your written consent.',
    saferAlternative:
      'Require any amendment to be in writing and signed by both parties.',
    confidence: 0.88,
  },
  {
    id: 'auto-renewal',
    severity: 'medium',
    category: 'Renewal & Exit',
    title: 'Automatic Renewal Trap',
    patterns: [
      /automatically\s+renew(?:ed|s)?\s+for\s+(?:successive|additional)\s+(?:\d+\s+)?(?:year|month|term)/i,
      /auto[-\s]?renew/i,
    ],
    explanation:
      'Contract renews automatically unless you cancel within a narrow window, which can lock you in unexpectedly.',
    saferAlternative:
      'Change to renewal only upon mutual written confirmation, or require a 30-day advance reminder before auto-renewal.',
    confidence: 0.85,
  },
  {
    id: 'delayed-payment',
    severity: 'medium',
    category: 'Payment Terms',
    title: 'Long Payment Cycle or Pay-When-Paid Clause',
    patterns: [
      /net\s*(?:60|90|120)\s*days/i,
      /within\s+(?:60|90|120)\s+(?:business\s+)?days\s+of\s+invoice/i,
      /payment\s+(?:is\s+)?contingent\s+upon\s+(?:receipt\s+of\s+)?payment\s+from\s+(?:the\s+)?client/i,
    ],
    explanation:
      'Delays your payment for 60–90+ days or ties your pay to whether a third party pays them first.',
    saferAlternative:
      'Negotiate Net 15 or Net 30 payment terms with a late-payment interest clause, independent of third-party collections.',
    confidence: 0.87,
  },
  {
    id: 'arbitration-jurisdiction',
    severity: 'medium',
    category: 'Dispute Resolution',
    title: 'Mandatory Arbitration / Distant Jurisdiction',
    patterns: [
      /binding\s+arbitration/i,
      /waives?\s+(?:any\s+)?right\s+to\s+(?:a\s+)?(?:jury\s+trial|class\s+action|court)/i,
      /exclusive\s+jurisdiction\s+of\s+courts\s+in\s+[A-Z][a-zA-Z\s]+/i,
    ],
    explanation:
      'Forces disputes into private arbitration or a distant city/country, which can be expensive to contest.',
    saferAlternative:
      'Allow small-claims court or mutually convenient jurisdiction, and ensure arbitration costs are split fairly.',
    confidence: 0.82,
  },
  {
    id: 'perpetual-nda',
    severity: 'medium',
    category: 'Confidentiality',
    title: 'Perpetual Confidentiality Without Standard Exceptions',
    patterns: [
      /confidentiality\s+obligations?\s+shall\s+survive\s+(?:in\s+perpetuity|forever|indefinitely)/i,
      /all\s+information\s+disclosed.*?shall\s+be\s+deemed\s+confidential\s+forever/i,
    ],
    explanation:
      'Keeps confidentiality obligations active forever without carving out publicly known or independently developed information.',
    saferAlternative:
      'Limit confidentiality duration to 2–3 years post-termination and include standard public-domain and legal-requirement exceptions.',
    confidence: 0.84,
  },
  {
    id: 'scope-creep',
    severity: 'medium',
    category: 'Scope & Workload',
    title: 'Unlimited Revisions or Unpaid Overtime',
    patterns: [
      /unlimited\s+revisions/i,
      /other\s+duties\s+as\s+assigned.*?without\s+additional\s+compensation/i,
      /expected\s+to\s+work\s+(?:extended\s+hours|weekends|overtime)\s+without\s+(?:extra|additional)\s+pay/i,
    ],
    explanation:
      'Opens the door to endless unpaid revisions or extra work outside the agreed scope.',
    saferAlternative:
      'Specify a fixed number of revisions (e.g., 2 rounds) and state that out-of-scope work requires a paid change order.',
    confidence: 0.86,
  },
  {
    id: 'safe-notice',
    severity: 'safe',
    category: 'Termination',
    title: 'Balanced Mutual Notice Period',
    patterns: [
      /either\s+party\s+may\s+terminate.*?(?:15|30|45|60)\s+days['’]?\s+(?:prior\s+)?written\s+notice/i,
    ],
    explanation:
      'Provides a fair, symmetric notice period for both parties to wrap up work smoothly.',
    saferAlternative: 'No change needed — this is a standard balanced clause.',
    confidence: 0.9,
  },
  {
    id: 'safe-severability',
    severity: 'safe',
    category: 'Legal Boilerplate',
    title: 'Standard Severability Clause',
    patterns: [
      /if\s+any\s+provision.*?is\s+(?:held|found)\s+(?:invalid|unenforceable).*?remaining\s+provisions\s+shall\s+remain/i,
    ],
    explanation:
      'Protects the rest of the agreement if one minor clause is later found unenforceable.',
    saferAlternative: 'No change needed — standard protective boilerplate.',
    confidence: 0.91,
  },
  {
    id: 'safe-payment',
    severity: 'safe',
    category: 'Payment Terms',
    title: 'Prompt Payment Terms (Net 15 / Net 30)',
    patterns: [
      /(?:net\s*(?:15|30)|within\s+(?:15|30)\s+(?:calendar|business)?\s*days)\s+of\s+(?:receiving\s+)?(?:an\s+)?invoice/i,
    ],
    explanation:
      'Clear and fair payment timeline that protects your cash flow.',
    saferAlternative: 'No change needed — standard fair payment schedule.',
    confidence: 0.89,
  },
];

/**
 * Splits text into sentence/clause chunks while preserving original wording.
 */
function splitClauses(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n{1,}/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

/**
 * Deterministic rule-based analyzer that always finds grounded, exact quotes.
 */
export function analyzeWithRules(text: string): {
  findings: ClauseFinding[];
  riskScore: number;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  summary: string;
} {
  const clauses = splitClauses(text);
  const findings: ClauseFinding[] = [];
  const matchedRuleIds = new Set<string>();

  for (const clause of clauses) {
    for (const rule of RISK_RULES) {
      if (matchedRuleIds.has(rule.id)) continue;
      const hit = rule.patterns.some((re) => re.test(clause));
      if (hit) {
        matchedRuleIds.add(rule.id);
        findings.push({
          id: `${rule.id}-${findings.length + 1}`,
          severity: rule.severity,
          category: rule.category,
          title: rule.title,
          exactQuote: clause.slice(0, 420),
          explanation: rule.explanation,
          saferAlternative: rule.saferAlternative,
          confidence: rule.confidence,
        });
      }
    }
  }

  return scoreFindings(findings);
}

export function scoreFindings(findings: ClauseFinding[]): {
  findings: ClauseFinding[];
  riskScore: number;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  summary: string;
} {
  const highCount = findings.filter((f) => f.severity === 'high').length;
  const mediumCount = findings.filter((f) => f.severity === 'medium').length;
  const safeCount = findings.filter((f) => f.severity === 'safe').length;

  const rawScore = Math.min(100, highCount * 24 + mediumCount * 11);
  const riskScore = findings.length === 0 ? 8 : rawScore;

  let riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical' = 'Low';
  if (riskScore >= 70) riskLevel = 'Critical';
  else if (riskScore >= 45) riskLevel = 'High';
  else if (riskScore >= 20) riskLevel = 'Moderate';

  const summary =
    findings.length === 0
      ? 'No major red-flag clauses detected by automated rules. Always verify key commercial numbers (pay, dates, deliverables) manually.'
      : `Detected ${highCount} high-risk clause(s), ${mediumCount} warning(s), and ${safeCount} safe/balanced clause(s). Review high-risk items before signing.`;

  return { findings, riskScore, riskLevel, summary };
}
