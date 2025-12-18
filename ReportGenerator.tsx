
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { Loader2, FileText, Trash2, ChevronRight, Zap, Sparkles, ShieldCheck, AlertCircle, FileSearch, Key, Copy, Download, Printer, Archive, Check, X } from 'lucide-react';
import { IntelligenceNode, ReportVerification, ReportHistoryItem } from '../types';
import { withRetry } from '../lib/api';

interface ReportGeneratorProps {
  pinnedNodes: IntelligenceNode[];
  onProceedToDispatch: (compiledReport: { title: string; category: string; content: string; verification?: ReportVerification }) => void;
  onRemoveNode: (id: string) => void;
  onArchiveReport: (item: ReportHistoryItem) => void;
  isOffline?: boolean;
  currentUser: { id: string } | null;
}

const ReportGenerator: React.FC<ReportGeneratorProps> = ({ pinnedNodes, onProceedToDispatch, onRemoveNode, onArchiveReport, isOffline, currentUser }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General Intelligence');
  const [isCompiling, setIsCompiling] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [compiledContent, setCompiledContent] = useState<string | null>(null);
  const [verification, setVerification] = useState<ReportVerification | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [archiveSuccess, setArchiveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startProgress = () => {
    setProgress(0);
    const duration = 180000; // 3 mins
    const interval = 1000;
    const step = (interval / duration) * 100;
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => (prev >= 98 ? prev : prev + step));
    }, interval);
  };

  const stopProgress = () => {
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    setProgress(100);
    setTimeout(() => setProgress(0), 1000);
  };

  const handleOpenSelectKey = useCallback(async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setQuotaExceeded(false);
      setErrorMsg(null);
    } else {
      window.open('https://ai.google.dev/gemini-api/docs/billing', '_blank');
    }
  }, []);

  const handleCompile = async () => {
    if (isOffline || pinnedNodes.length === 0 || !title.trim() || isCompiling) return;
    
    setIsCompiling(true);
    setErrorMsg(null);
    setVerification(null);
    setQuotaExceeded(false);
    startProgress();

    try {
        const sourceText = pinnedNodes.slice(0, 20).map(n => `[NODE]: ${n.content}`).join('\n\n');
        
        const response = await withRetry(async () => {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          return await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: [{
                role: 'user',
                parts: [{
                  text: `As an Intelligence Coordinator, synthesize these source nodes into a formal executive report. 
                  TITLE: ${title}
                  CATEGORY: ${category}
                  SOURCES: ${sourceText}
                  Sections: EXECUTIVE SUMMARY, DETAILED ANALYSIS, STRATEGIC IMPLICATIONS.`
                }]
              }]
          });
        });

        const text = response.text;
        if (!text) throw new Error("Synthesis failed: Empty signal.");
        setCompiledContent(text);
    } catch (e: any) {
        if (e?.message?.includes('429')) setQuotaExceeded(true);
        else setErrorMsg(e?.message || 'Synthesis pipeline timeout.');
    } finally {
        setIsCompiling(false);
        stopProgress();
    }
  };

  const handleRunFactCheck = async () => {
    if (isOffline || !compiledContent || isVerifying) return;

    setIsVerifying(true);
    setErrorMsg(null);
    startProgress();
    try {
        const sourceText = pinnedNodes.slice(0, 10).map(n => `SOURCE: ${n.content}`).join('\n');
        
        const response = await withRetry(async () => {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          return await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{
              role: 'user',
              parts: [{ text: `Auditor fact-check against RAW SOURCES:\n${sourceText}\n\nREPORT:\n${compiledContent}` }]
            }],
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  score: { type: Type.NUMBER },
                  verdict: { type: Type.STRING, enum: ["VERIFIED", "CAUTION", "UNRELIABLE"] },
                  findings: { type: Type.ARRAY, items: { type: Type.STRING } },
                  auditorLogic: { type: Type.STRING }
                },
                required: ["score", "verdict", "findings", "auditorLogic"]
              }
            }
          });
        });

        const jsonMatch = response.text.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : response.text);
        setVerification(parsed);
    } catch (e: any) {
        setErrorMsg("Auditor Link Failure: Integrity check suspended.");
    } finally {
        setIsVerifying(false);
        stopProgress();
    }
  };

  const handleDownloadTxt = useCallback(() => {
    if (!compiledContent) return;
    const brandedContent = `CALIBREX OSINT STUDIO\nTITLE: ${title}\n\n${compiledContent}`;
    const blob = new Blob([brandedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.replace(/\s+/g, '_')}_REPORT.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [compiledContent, title]);

  const handleCopyToClipboard = useCallback(() => {
    if (!compiledContent) return;
    navigator.clipboard.writeText(compiledContent).then(() => {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    });
  }, [compiledContent]);

  const handleArchiveReport = useCallback(() => {
    if (!compiledContent || !currentUser?.id) return;
    const item: ReportHistoryItem = {
      id: Date.now().toString(),
      title: title,
      date: new Date().toLocaleDateString(),
      format: 'ARCHIVED',
      content: compiledContent,
      verification: verification || undefined,
      userId: currentUser.id, 
    };
    onArchiveReport(item);
    setArchiveSuccess(true);
    setTimeout(() => setArchiveSuccess(false), 2000);
  }, [compiledContent, currentUser, title, verification, onArchiveReport]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto pb-24 relative z-10">
      {progress > 0 && (
        <div className="fixed top-0 left-0 w-full h-1 bg-black/40 z-[120]">
          <div className="h-full bg-calibrex-gold shadow-[0_0_10px_#c9a961] transition-all duration-1000" style={{ width: `${progress}%` }} />
          <div className="absolute top-2 right-4 text-[8px] font-mono text-calibrex-gold uppercase tracking-widest bg-black/80 px-2 py-1 rounded-md backdrop-blur-md border border-white/10 flex items-center gap-2">
            <Loader2 size={10} className="animate-spin" />
            SYNTHESIS ENGINE (MAX 3M): {Math.round(progress)}%
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-calibrex-critical/20 border border-calibrex-critical/40 p-4 rounded-xl mb-6 flex items-center justify-between animate-in slide-in-from-top-4">
           <div className="flex items-center gap-3">
             <AlertCircle className="text-calibrex-critical" size={20} />
             <span className="text-[10px] font-black text-white uppercase tracking-widest">{errorMsg}</span>
           </div>
           <button onClick={() => setErrorMsg(null)} className="text-white/40 hover:text-white transition-colors"><X size={16} /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
            <div className="bg-calibrex-surface backdrop-blur-md border border-white/5 rounded-2xl p-4 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
                    <h3 className="text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em]">Source Intel Nodes</h3>
                    <span className="text-[10px] font-mono text-white/30">{pinnedNodes.length} BUFFERED</span>
                </div>
                <div className="space-y-4 max-h-[300px] lg:max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
                    {pinnedNodes.length === 0 ? (
                        <div className="py-12 text-center text-white/20 italic text-xs uppercase tracking-widest">No intelligence nodes buffered. Pin insights from research.</div>
                    ) : (
                        pinnedNodes.map((node) => (
                            <div key={node.id} className="bg-black/40 border border-white/5 p-4 rounded-xl relative group backdrop-blur-sm animate-in fade-in hover:border-calibrex-teal/30 transition-all">
                                <button onClick={() => onRemoveNode(node.id)} className="absolute top-2 right-2 text-calibrex-critical opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-calibrex-critical/10 rounded">
                                    <Trash2 size={14} />
                                </button>
                                <div className="text-[8px] font-mono text-calibrex-teal mb-1 uppercase tracking-tighter">{node.timestamp} | {node.source}</div>
                                <p className="text-[10px] leading-relaxed text-white/70">{node.content}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
            <div className="bg-calibrex-surface backdrop-blur-md border border-white/5 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <div className="flex items-center gap-4 mb-8 border-b border-white/5 pb-6">
                    <div className="p-3.5 bg-calibrex-teal/10 rounded-xl border border-calibrex-teal/20 text-calibrex-teal shadow-inner">
                        <Zap size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-white uppercase tracking-[0.1em]">Synthesis Pipeline</h2>
                        <p className="text-[10px] text-calibrex-muted uppercase font-mono tracking-[0.2em] opacity-50">Operational Dossier Compilation v3.0</p>
                    </div>
                </div>

                {quotaExceeded && (
                  <div className="bg-calibrex-critical/10 border border-calibrex-critical/30 p-5 rounded-xl mb-8 animate-in slide-in-from-top-2 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <AlertCircle className="text-calibrex-critical" size={28} />
                      <div>
                        <div className="text-[11px] font-black text-white uppercase tracking-widest">Neural Uplink Restricted</div>
                        <p className="text-[11px] text-white/60 leading-relaxed font-medium">Clearance Level-V project billing required for high-volume synthesis.</p>
                      </div>
                    </div>
                    <button onClick={handleOpenSelectKey} className="shrink-0 bg-calibrex-critical text-white font-black px-5 py-2.5 rounded-lg text-[10px] uppercase tracking-widest hover:bg-calibrex-critical/90 transition-all flex items-center gap-2 active:scale-95 shadow-xl">
                      <Key size={14} /> Provide Identity
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div>
                        <label className="block text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em] mb-2.5">Dispatch Designation</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter brief title..." className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-calibrex-teal transition-all" />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em] mb-2.5">Strategic Axis</label>
                        <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-calibrex-teal appearance-none transition-all">
                            <option>General Intelligence</option>
                            <option>Geopolitical Conflict</option>
                            <option>Financial Oversight</option>
                            <option>Cyber Infrastructure</option>
                        </select>
                    </div>
                </div>

                {!compiledContent ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-black/20 rounded-2xl border border-white/5 backdrop-blur-sm group">
                        <Sparkles size={48} className="text-calibrex-teal mb-6 opacity-20 group-hover:opacity-40 transition-opacity duration-700" />
                        <button onClick={handleCompile} disabled={isCompiling || pinnedNodes.length === 0 || !title.trim() || quotaExceeded} className="px-10 py-4 bg-calibrex-teal/80 hover:bg-calibrex-teal text-calibrex-navy font-black text-[11px] uppercase tracking-[0.3em] rounded-xl transition-all disabled:opacity-30 shadow-2xl flex items-center gap-3 active:scale-95">
                            {isCompiling ? <Loader2 className="animate-spin" size={18} /> : <Zap size={18} />}
                            {isCompiling ? 'Correlating Signal...' : 'Initiate Synthesis'}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                            <h4 className="text-[10px] font-black text-calibrex-gold uppercase tracking-widest flex items-center gap-2">
                                <FileSearch size={14} /> Synthesized Dispatch
                            </h4>
                            <div className="flex gap-2">
                                {verification ? (
                                    <div className={`px-4 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 ${
                                        verification.verdict === 'VERIFIED' ? 'bg-calibrex-low/10 border-calibrex-low text-calibrex-low' :
                                        verification.verdict === 'CAUTION' ? 'bg-calibrex-high/10 border-calibrex-high text-calibrex-high' :
                                        'bg-calibrex-critical/10 border-calibrex-critical text-calibrex-critical'
                                    }`}>
                                        <ShieldCheck size={12} /> {verification.verdict} • {verification.score}% CONFIDENCE
                                    </div>
                                ) : (
                                    <button onClick={handleRunFactCheck} disabled={isVerifying || quotaExceeded} className="px-4 py-1.5 bg-calibrex-gold/20 hover:bg-calibrex-gold border border-calibrex-gold/40 text-calibrex-gold hover:text-calibrex-navy text-[9px] font-black uppercase tracking-widest rounded-full transition-all flex items-center gap-2 active:scale-95">
                                        {isVerifying ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                                        Run AI Audit
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="bg-black/40 border border-white/10 rounded-2xl p-6 sm:p-10 h-[300px] lg:h-[450px] overflow-y-auto custom-scrollbar font-sans leading-relaxed text-sm text-white/90 whitespace-pre-wrap relative shadow-inner">
                             {compiledContent}
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-end gap-4">
                            <button onClick={() => { setCompiledContent(null); setVerification(null); }} className="px-8 py-3 bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all active:scale-95">Re-Synthesize</button>
                            <button onClick={() => onProceedToDispatch({ title, category, content: compiledContent!, verification: verification || undefined })} className="px-10 py-3 bg-calibrex-gold text-calibrex-navy text-[10px] font-black uppercase tracking-widest rounded-xl flex items-center gap-2 shadow-xl hover:bg-white transition-all active:scale-95">
                                Open Dispatch Studio <ChevronRight size={14} />
                            </button>
                        </div>

                        <div className="mt-8 pt-8 border-t border-white/5 flex flex-wrap justify-center sm:justify-end gap-3 sm:gap-4">
                            <button onClick={handleDownloadTxt} className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 active:scale-95"><Download size={14} /> TXT</button>
                            <button onClick={handleCopyToClipboard} className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 active:scale-95">{copySuccess ? <Check size={14} /> : <Copy size={14} />} Copy</button>
                            <button onClick={handleArchiveReport} disabled={archiveSuccess} className="px-4 py-2 bg-calibrex-teal/10 hover:bg-calibrex-teal border border-calibrex-teal/30 text-calibrex-teal hover:text-calibrex-navy text-[10px] font-black uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 active:scale-95">{archiveSuccess ? <Check size={14} /> : <Archive size={14} />} Archive</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default ReportGenerator;
