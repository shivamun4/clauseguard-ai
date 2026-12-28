import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AnalysisResult } from './types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');
const MAX_REPORTS = 50;

async function ensureStore(): Promise<AnalysisResult[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(REPORTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnalysisResult[]) : [];
  } catch {
    return [];
  }
}

async function writeStore(reports: AnalysisResult[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(REPORTS_FILE, JSON.stringify(reports.slice(0, MAX_REPORTS), null, 2), 'utf8');
}

export async function listReports(): Promise<AnalysisResult[]> {
  return ensureStore();
}

export async function getReportById(id: string): Promise<AnalysisResult | undefined> {
  const reports = await ensureStore();
  return reports.find((r) => r.id === id);
}

export async function saveReport(report: AnalysisResult): Promise<void> {
  const reports = await ensureStore();
  const updated = [report, ...reports.filter((r) => r.id !== report.id)].slice(0, MAX_REPORTS);
  await writeStore(updated);
}

export async function deleteReport(id: string): Promise<boolean> {
  const reports = await ensureStore();
  const next = reports.filter((r) => r.id !== id);
  if (next.length === reports.length) return false;
  await writeStore(next);
  return true;
}
