import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  History,
  KeyRound,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SAMPLE_CONTRACTS } from './samples.ts';
import type { AnalysisResult, ClauseFinding, RiskSeverity } from './types.ts';

type FilterTab = 'all' | RiskSeverity;

export default function App() {
  const [text, setText] = useState(SAMPLE_CONTRACTS[0].text);
  const [documentName, setDocumentName] = useState(SAMPLE_CONTRACTS[0].documentName);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [leftTab, setLeftTab] = useState<'edit' | 'highlight'>('edit');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<AnalysisResult[]>([]);

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => sessionStorage.getItem('cg_gemini_key') || '');

  const highlightRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  async function loadHistory() {
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = (await res.json()) as AnalysisResult[];
        setHistory(data);
      }
    } catch {
      // Ignore silent history fetch errors
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleAnalyze() {
    setError(null);
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (geminiKey.trim()) {
        headers['x-gemini-key'] = geminiKey.trim();
      }

      let response: Response;
      if (selectedFile) {
        const form = new FormData();
        form.append('file', selectedFile);
        response = await fetch('/api/analyze', { method: 'POST', headers, body: form });
      } else {
        response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, documentName }),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed.');
      }

      setResult(data as AnalysisResult);
      setLeftTab('highlight');
      setFilter('all');
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  function handleFilePick(file: File | null) {
    if (!file) return;
    setSelectedFile(file);
    setDocumentName(file.name);
    setError(null);
    if (file.name.toLowerCase().endsWith('.txt') || file.name.toLowerCase().endsWith('.md')) {
      file.text().then((content) => setText(content));
    } else {
      setText(`[PDF Selected: ${file.name} (${Math.round(file.size / 1024)} KB) — Click "Analyze Contract" to extract & audit]`);
    }
  }

  function handleCopy(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  function handleExportJson() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.documentName.replace(/\.[^.]+$/, '')}-risk-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteHistory(id: string) {
    await fetch(`/api/reports/${id}`, { method: 'DELETE' });
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }

  const filteredFindings = useMemo(() => {
    if (!result) return [];
    if (filter === 'all') return result.findings;
    return result.findings.filter((f) => f.severity === filter);
  }, [result, filter]);

  const highlightedSegments = useMemo(() => {
    if (!result) return null;
    const source = result.maskedPreview || text;
    if (!result.findings.length) return [{ text: source, finding: null as ClauseFinding | null }];

    const matches: Array<{ start: number; end: number; finding: ClauseFinding }> = [];
    const lowerSource = source.toLowerCase();

    for (const f of result.findings) {
      const needle = f.exactQuote.slice(0, 80).toLowerCase();
      const idx = lowerSource.indexOf(needle);
      if (idx !== -1) {
        matches.push({ start: idx, end: idx + f.exactQuote.length, finding: f });
      }
    }

    matches.sort((a, b) => a.start - b.start);
    const segments: Array<{ text: string; finding: ClauseFinding | null }> = [];
    let cursor = 0;

    for (const m of matches) {
      if (m.start < cursor) continue;
      if (m.start > cursor) {
        segments.push({ text: source.slice(cursor, m.start), finding: null });
      }
      segments.push({ text: source.slice(m.start, m.end), finding: m.finding });
      cursor = m.end;
    }
    if (cursor < source.length) {
      segments.push({ text: source.slice(cursor), finding: null });
    }
    return segments;
  }, [result, text]);

  function focusFinding(f: ClauseFinding) {
    setActiveFindingId(f.id);
    setLeftTab('highlight');
    setTimeout(() => {
      highlightRefs.current[f.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1>ClauseGuard AI</h1>
            <span>Smart Contract & Document Risk Analyzer</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button className="btn" onClick={() => setShowKeyModal(true)}>
            <KeyRound size={15} />
            {geminiKey ? 'Gemini Key Active' : 'Add Gemini Key (Optional)'}
          </button>
          <button className="btn" onClick={() => { loadHistory(); setShowHistory(true); }}>
            <History size={15} />
            History ({history.length})
          </button>
        </div>
      </header>

      <div className="disclaimer-bar">
        <span>
          <Lock size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          <strong>Privacy First:</strong> Emails, phones, IDs & account numbers are automatically masked before AI analysis.
        </span>
        <span>Assistive review tool only — not formal legal advice.</span>
      </div>

      <main className="workspace">
        {/* LEFT PANEL: Document Input & Highlighted Viewer */}
        <section className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <FileText size={16} />
              Document Input
            </div>
            <div className="filter-tabs">
              <button
                className={`tab-btn ${leftTab === 'edit' ? 'active' : ''}`}
                onClick={() => setLeftTab('edit')}
              >
                Edit / Upload
              </button>
              <button
                className={`tab-btn ${leftTab === 'highlight' ? 'active' : ''}`}
                disabled={!result}
                onClick={() => setLeftTab('highlight')}
              >
                Highlighted View
              </button>
            </div>
          </div>

          {leftTab === 'edit' ? (
            <>
              <div className="sample-pills">
                {SAMPLE_CONTRACTS.map((s) => (
                  <button
                    key={s.id}
                    className="pill"
                    onClick={() => {
                      setSelectedFile(null);
                      setDocumentName(s.documentName);
                      setText(s.text);
                      setError(null);
                    }}
                  >
                    Load: {s.label}
                  </button>
                ))}
              </div>

              <div
                className={`upload-zone ${dragging ? 'dragging' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFilePick(e.dataTransfer.files?.[0] || null);
                }}
              >
                <Upload size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Drag & drop a <strong>PDF / TXT / MD</strong> file (max 5MB) or{' '}
                <label>
                  browse
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain"
                    hidden
                    onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                  />
                </label>
                {selectedFile && (
                  <div style={{ marginTop: 6, color: '#a5b4fc' }}>
                    Selected: {selectedFile.name}{' '}
                    <button
                      className="pill"
                      style={{ marginLeft: 6 }}
                      onClick={() => setSelectedFile(null)}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <textarea
                className="doc-textarea"
                value={text}
                onChange={(e) => {
                  setSelectedFile(null);
                  setText(e.target.value);
                }}
                placeholder="Paste any offer letter, freelance contract, NDA, or agreement here..."
              />
            </>
          ) : (
            <div className="highlighted-doc">
              {highlightedSegments?.map((seg, i) =>
                seg.finding ? (
                  <span
                    key={i}
                    ref={(el) => {
                      if (seg.finding) highlightRefs.current[seg.finding.id] = el;
                    }}
                    className={`hl-${seg.finding.severity} ${
                      activeFindingId === seg.finding.id ? 'hl-active' : ''
                    }`}
                    title={seg.finding.title}
                  >
                    {seg.text}
                  </span>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </div>
          )}

          {error && <div className="error-banner">{error}</div>}

          <div className="panel-footer">
            <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
              {documentName} • {text.length.toLocaleString()} chars
            </span>
            <button
              className="btn btn-primary"
              disabled={loading || (!selectedFile && text.trim().length < 30)}
              onClick={handleAnalyze}
            >
              <Sparkles size={15} />
              {loading ? 'Analyzing Clauses...' : 'Analyze Contract'}
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: Risk Audit Report */}
        <section className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <ShieldAlert size={16} />
              Risk Audit Report
            </div>
            {result && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={handleExportJson}>
                  <Download size={14} /> JSON
                </button>
                <button className="btn" onClick={() => window.print()}>
                  <Printer size={14} /> Print / PDF
                </button>
              </div>
            )}
          </div>

          {!result ? (
            <div className="empty-state">
              <ShieldCheck size={44} color="#6366f1" />
              <h3 style={{ margin: 0, color: 'var(--text)' }}>Ready to Audit Your Document</h3>
              <p style={{ margin: 0, maxWidth: 380, fontSize: '0.88rem' }}>
                Pick a sample contract on the left or upload your own PDF/text, then click{' '}
                <strong>Analyze Contract</strong> to detect hidden traps, masked PII, and safer alternatives.
              </p>
            </div>
          ) : (
            <div className="results-body">
              <div className="score-card">
                <div className={`score-ring ${result.riskLevel}`}>{result.riskScore}</div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{result.riskLevel} Risk</strong>
                    <span className="badge">
                      Engine: {result.engine === 'gemini-ai' ? 'Gemini AI' : 'Rule Engine'}
                    </span>
                    <span className="badge">
                      <Lock size={11} /> {result.pii.maskedCount} PII Masked
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
                    {result.summary}
                  </p>
                  <div className="meta-badges">
                    <span className="badge high">{result.counts.high} High Risk</span>
                    <span className="badge medium">{result.counts.medium} Warning</span>
                    <span className="badge safe">{result.counts.safe} Safe</span>
                  </div>
                </div>
              </div>

              <div className="filter-tabs">
                {(['all', 'high', 'medium', 'safe'] as FilterTab[]).map((tab) => (
                  <button
                    key={tab}
                    className={`tab-btn ${filter === tab ? 'active' : ''}`}
                    onClick={() => setFilter(tab)}
                  >
                    {tab === 'all'
                      ? `All (${result.findings.length})`
                      : tab === 'high'
                        ? `High (${result.counts.high})`
                        : tab === 'medium'
                          ? `Warning (${result.counts.medium})`
                          : `Safe (${result.counts.safe})`}
                  </button>
                ))}
              </div>

              {filteredFindings.map((f) => (
                <article
                  key={f.id}
                  className={`finding-card ${f.severity}`}
                  onClick={() => focusFinding(f)}
                >
                  <div className="finding-top">
                    <div>
                      <span className={`badge ${f.severity}`} style={{ marginBottom: 6 }}>
                        {f.severity === 'high' && <ShieldAlert size={12} />}
                        {f.severity === 'medium' && <AlertTriangle size={12} />}
                        {f.severity === 'safe' && <CheckCircle2 size={12} />}
                        {f.category} • {Math.round(f.confidence * 100)}% confidence
                      </span>
                      <h4 className="finding-title">{f.title}</h4>
                    </div>
                  </div>

                  <div className="quote-box">“{f.exactQuote}”</div>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>{f.explanation}</div>

                  <div className="safer-box" onClick={(e) => e.stopPropagation()}>
                    <div>
                      <strong>Safer Alternative: </strong>
                      {f.saferAlternative}
                    </div>
                    <button
                      className="btn"
                      style={{ padding: '4px 8px', fontSize: '0.75rem', flexShrink: 0 }}
                      onClick={() => handleCopy(f.id, f.saferAlternative)}
                    >
                      {copiedId === f.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === f.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Gemini Key Modal */}
      {showKeyModal && (
        <div className="modal-backdrop" onClick={() => setShowKeyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div className="panel-title">
                <KeyRound size={16} /> Optional Gemini API Key
              </div>
              <button className="btn" onClick={() => setShowKeyModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>
                ClauseGuard works out-of-the-box using its built-in deterministic Rule Engine. Add a
                Gemini API key (stored only in your browser session) to enable AI-powered deep
                clause review with strict PII masking.
              </p>
              <input
                type="password"
                className="input-field"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  className="btn"
                  onClick={() => {
                    setGeminiKey('');
                    sessionStorage.removeItem('cg_gemini_key');
                    setShowKeyModal(false);
                  }}
                >
                  Clear Key
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    sessionStorage.setItem('cg_gemini_key', geminiKey.trim());
                    setShowKeyModal(false);
                  }}
                >
                  Save for Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="modal-backdrop" onClick={() => setShowHistory(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div className="panel-title">
                <History size={16} /> Saved Audit Reports
              </div>
              <button className="btn" onClick={() => setShowHistory(false)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body">
              {history.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>No saved reports yet.</p>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="history-item">
                    <div
                      style={{ cursor: 'pointer', flex: 1 }}
                      onClick={() => {
                        setResult(item);
                        setDocumentName(item.documentName);
                        setText(item.maskedPreview);
                        setLeftTab('highlight');
                        setShowHistory(false);
                      }}
                    >
                      <strong style={{ fontSize: '0.88rem' }}>{item.documentName}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                        Score: {item.riskScore}/100 ({item.riskLevel}) •{' '}
                        {new Date(item.analyzedAt).toLocaleString()}
                      </div>
                    </div>
                    <button className="btn" onClick={() => handleDeleteHistory(item.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
