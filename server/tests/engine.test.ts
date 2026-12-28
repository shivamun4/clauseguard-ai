import assert from 'node:assert/strict';
import test from 'node:test';
import { maskPii } from '../src/piiMasker.ts';
import { analyzeWithRules } from '../src/riskEngine.ts';

test('maskPii redacts email, phone, and PAN while preserving contract text', () => {
  const input =
    'Employee Rahul (rahul.dev@example.com, +91 9876543210, PAN ABCDE1234F) agrees to Net 30 payment.';
  const { maskedText, pii } = maskPii(input);

  assert.equal(maskedText.includes('rahul.dev@example.com'), false);
  assert.equal(maskedText.includes('9876543210'), false);
  assert.equal(maskedText.includes('ABCDE1234F'), false);
  assert.equal(maskedText.includes('[REDACTED_EMAIL]'), true);
  assert.equal(maskedText.includes('Net 30 payment'), true);
  assert.equal(pii.maskedCount, 3);
});

test('analyzeWithRules detects high-risk and safe clauses with exact quotes', () => {
  const contract = `
    The Contractor agrees to unlimited liability and shall indemnify, defend, and hold harmless the Company from any and all claims.
    The Company may terminate this agreement immediately without prior notice.
    Either party may terminate this agreement with 30 days' prior written notice.
  `;

  const result = analyzeWithRules(contract);

  assert.equal(result.findings.some((f) => f.severity === 'high'), true);
  assert.equal(result.findings.some((f) => f.severity === 'safe'), true);
  assert.ok(result.riskScore >= 40);
  for (const finding of result.findings) {
    assert.ok(finding.exactQuote.length > 10);
    assert.ok(finding.saferAlternative.length > 5);
  }
});
