export type RiskSeverity = 'high' | 'medium' | 'safe';

export interface ClauseFinding {
  id: string;
  severity: RiskSeverity;
  category: string;
  title: string;
  exactQuote: string;
  explanation: string;
  saferAlternative: string;
  confidence: number;
}

export interface PiiSummary {
  maskedCount: number;
  typesFound: string[];
}

export interface AnalysisResult {
  id: string;
  documentName: string;
  analyzedAt: string;
  engine: 'gemini-ai' | 'rule-engine';
  fallbackReason?: string;
  riskScore: number;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  summary: string;
  pii: PiiSummary;
  counts: {
    high: number;
    medium: number;
    safe: number;
  };
  findings: ClauseFinding[];
  maskedPreview: string;
  disclaimer: string;
}
