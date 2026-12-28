import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Extracts plain text from an uploaded PDF or UTF-8 text buffer.
 */
export async function extractDocumentText(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<string> {
  const lower = originalName.toLowerCase();
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;
    const parsed = await pdfParse(buffer);
    return (parsed.text || '').trim();
  }

  return buffer.toString('utf8').trim();
}
