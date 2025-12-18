
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Shield, Network, Radio, Globe, Pin, PinOff, Trash2, ListChecks, 
  ShieldCheck, Send, ChevronDown, ChevronUp, BarChart3, ExternalLink,
  History, Plus, Archive, X, Loader2, Activity, Zap
} from 'lucide-react';
import { IntelligenceNode } from '../types';
import { withRetry } from '../lib/api';

interface ResearchProps {
    initialQuery?: string;
    pinnedNodes: IntelligenceNode[];
    onTogglePin: (node: IntelligenceNode) => void;
    onClearPins: () => void;
    onProceedToReport: () => void;
    isOffline?: boolean;
}

interface ChatMessage {
    id: string;
    role: 'user' | 'ai';
    content: string;
    timestamp: string;
    isNode?: boolean;
    verification?: IntelligenceNode['verification'];
}

interface ResearchSession {
    id: string;
    title: string;
    messages: ChatMessage[];
    timestamp: number;
}

const Research: React.FC<ResearchProps> = ({ initialQuery, pinnedNodes, onTogglePin, onClearPins, onProceedToReport, isOffline }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [expandedVerification, setExpandedVerification] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string>(Date.now().toString());
  const [researchLog, setResearchLog] = useState<ResearchSession[]>([]);
  
  const prevInitialQueryRef = useRef<string | undefined>(undefined);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isRequestInProgress = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load Archive from storage
  useEffect(() => {
    const savedLog = localStorage.getItem('calibrex_research_log');
    if (savedLog) {
      try {
        const parsed = JSON.parse(savedLog);
        if (Array.isArray(parsed)) setResearchLog(parsed);
      } catch (e) { console.error("Log load failed", e); }
    }
  }, []);

  // Persist session changes
  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(() => {
      setResearchLog(prev => {
        const idx = prev.findIndex(s => s.id === activeSessionId);
        let next = [...prev];
        if (idx !== -1) {
          next[idx] = { ...next[idx], messages };
        } else {
          const title = messages.find(m => m.role === 'user')?.content.slice(0, 40) || 'New Investigation';
          next = [{ id: activeSessionId, title, messages, timestamp: Date.now() }, ...next];
        }
        localStorage.setItem('calibrex_research_log', JSON.stringify(next.slice(0, 50)));
        return next;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [messages, activeSessionId]);

  // Auto-scroll
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isAiLoading]);

  const startProgress = () => {
    setProgress(0);
    const duration = 180000; // 3 minutes max
    const interval = 1000;
    const step = (interval / duration) * 100;
    
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 98) return prev;
        return prev + step;
      });
    }, interval);
  };

  const stopProgress = () => {
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    setProgress(100);
    setTimeout(() => setProgress(0), 1000);
  };

  const handleResearchTurn = useCallback(async (textQuery?: string) => {
    if (isOffline || isAiLoading || isRequestInProgress.current) return;
    const userInput = textQuery || query;
    if (!userInput.trim()) return;

    isRequestInProgress.current = true;
    const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: userInput,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setIsAiLoading(true);
    startProgress();

    try {
        const historyContext = messages.slice(-4).map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
        
        const response = await withRetry(async () => {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          return await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: [{ role: 'user', parts: [{ text: userInput }] }],
              config: {
                  systemInstruction: `You are a Senior OSINT Director. Provide tactical analysis and captured intelligence nodes. 
                  CONTEXT: ${historyContext}
                  OUTPUT MUST BE VALID JSON ONLY.`,
                  responseMimeType: 'application/json',
                  responseSchema: {
                      type: Type.OBJECT,
                      properties: {
                          intelSnippet: { type: Type.STRING },
                          context: { type: Type.STRING },
                          verification: {
                              type: Type.OBJECT,
                              properties: {
                                  score: { type: Type.NUMBER },
                                  status: { type: Type.STRING },
                                  sources: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, url: { type: Type.STRING } }, required: ["name", "url"] } },
                                  logic: { type: Type.STRING }
                              },
                              required: ["score", "status", "sources", "logic"]
                          }
                      },
                      required: ["intelSnippet", "context", "verification"]
                  }
              }
          });
        });
        
        const jsonMatch = response.text.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : response.text);
        
        const now = Date.now();
        setMessages(prev => [...prev, 
          { id: (now+1).toString(), role: 'ai', content: parsed.context, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
          { id: (now+2).toString(), role: 'ai', content: parsed.intelSnippet, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), isNode: true, verification: parsed.verification }
        ]);
    } catch (e: any) {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'ai', content: `LINK FAILURE: ${e?.message || 'Uplink timeout.'}`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } finally {
        setIsAiLoading(false);
        isRequestInProgress.current = false;
        stopProgress();
    }
  }, [query, isOffline, messages]);

  useEffect(() => {
    if (initialQuery && initialQuery !== prevInitialQueryRef.current) {
        prevInitialQueryRef.current = initialQuery;
        setActiveSessionId(Date.now().toString());
        setMessages([]);
        handleResearchTurn(initialQuery.replace(/\s\[Ref: \d+\]$/, ''));
    }
  }, [initialQuery, handleResearchTurn]);

  return (
    <div className="flex flex-col lg:flex-row h-full overflow-hidden w-full relative z-10">
      {progress > 0 && (
        <div className="absolute top-0 left-0 w-full h-1 bg-black/40 z-[120]">
          <div className="h-full bg-calibrex-teal shadow-[0_0_10px_#2a8a9a] transition-all duration-1000" style={{ width: `${progress}%` }} />
          <div className="absolute top-2 right-4 text-[8px] font-mono text-calibrex-teal uppercase tracking-widest bg-black/80 px-2 py-1 rounded-md backdrop-blur-md border border-white/10 flex items-center gap-2">
            <Loader2 size={10} className="animate-spin" />
            SYNTHESIS IN PROGRESS (MAX 3M): {Math.round(progress)}%
          </div>
        </div>
      )}

      {showArchive && <div className="fixed inset-0 bg-black/80 z-[100] lg:hidden" onClick={() => setShowArchive(false)} />}
      
      <div className={`${showArchive ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} fixed inset-y-0 left-0 w-[85%] sm:w-[300px] lg:relative lg:w-[280px] transition-transform duration-300 bg-[#050a0f] border-r border-white/5 flex flex-col h-full shrink-0 z-[110] lg:z-10`}>
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/40">
              <h3 className="text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                <Archive size={12} className="text-calibrex-teal" /> Signal Archive
              </h3>
              <button onClick={() => setShowArchive(false)} className="lg:hidden text-white/40"><X size={20} /></button>
          </div>
          <div className="p-3 border-b border-white/5">
            <button onClick={() => { setActiveSessionId(Date.now().toString()); setMessages([]); setQuery(''); }} className="w-full py-2 bg-calibrex-teal/10 hover:bg-calibrex-teal/20 border border-calibrex-teal/30 rounded-lg text-calibrex-teal text-[9px] font-black uppercase flex items-center justify-center gap-2 transition-all active:scale-95"><Plus size={14} /> New Investigation</button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
              {researchLog.length === 0 ? (
                <div className="py-20 text-center opacity-10 flex flex-col items-center gap-4">
                  <History size={32} />
                  <span className="text-[8px] font-black uppercase tracking-widest">No Archival Logs</span>
                </div>
              ) : researchLog.map((session) => (
                  <div key={session.id} onClick={() => { setActiveSessionId(session.id); setMessages(session.messages); if(window.innerWidth < 1024) setShowArchive(false); }} className={`p-3 rounded-lg border cursor-pointer transition-all group relative ${session.id === activeSessionId ? 'bg-calibrex-teal/10 border-calibrex-teal/40' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}>
                    <div className="text-[8px] font-mono text-white/30 uppercase truncate">ID: {session.id.slice(-6)} • {new Date(session.timestamp).toLocaleDateString()}</div>
                    <div className="text-[10px] text-white/80 font-bold line-clamp-2 uppercase mt-1 tracking-tight">{session.title}</div>
                  </div>
              ))}
          </div>
      </div>

      <div className="flex-1 flex flex-col border-r border-white/5 bg-calibrex-dark/60 backdrop-blur-md h-full overflow-hidden min-w-0">
          <div className="p-4 border-b border-white/5 bg-black/40 flex items-center justify-between shrink-0">
              <button onClick={() => setShowArchive(true)} className="lg:hidden p-2 bg-white/5 border border-white/10 rounded-lg text-calibrex-teal"><History size={16} /></button>
              <h3 className="text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em] flex items-center gap-2"><Shield size={12}/> Analysis Stream</h3>
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${isOffline ? 'bg-calibrex-critical' : 'bg-calibrex-teal animate-pulse'}`}></div>
                <span className="text-[9px] text-white/40 font-mono uppercase hidden xs:inline">{isOffline ? 'Offline' : 'Uplink Established'}</span>
              </div>
          </div>

          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
              {messages.length === 0 && !isAiLoading && (
                  <div className="h-full flex flex-col items-center justify-center opacity-30 text-center px-6">
                      <Network size={32} className="mb-4 text-calibrex-teal" />
                      <p className="text-[9px] font-bold uppercase tracking-widest text-white">Awaiting OSINT Parameters</p>
                  </div>
              )}
              {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                      <div className={`max-w-[95%] sm:max-w-[85%] p-3 sm:p-4 rounded-xl text-xs leading-relaxed group relative ${msg.role === 'user' ? 'bg-calibrex-teal/10 border border-calibrex-teal/30 text-white' : msg.isNode ? 'bg-calibrex-gold/5 border border-calibrex-gold/30 text-calibrex-text' : 'bg-calibrex-surface-light border border-white/5 text-calibrex-text'}`}>
                          {msg.isNode && (
                              <div className="flex items-center justify-between mb-2 gap-2">
                                  <span className="text-[8px] font-black text-calibrex-gold uppercase tracking-widest">Captured Insight</span>
                                  <button onClick={() => onTogglePin({ id: msg.id, content: msg.content, timestamp: msg.timestamp, source: 'CALIBREX-AI', pinned: true, verification: msg.verification })} className={`p-1.5 rounded-md transition-all ${pinnedNodes.some(n => n.content === msg.content) ? 'bg-calibrex-gold text-calibrex-navy' : 'bg-white/5 text-calibrex-gold hover:bg-white/10'}`}>
                                      {pinnedNodes.some(n => n.content === msg.content) ? <Pin size={12} /> : <PinOff size={12} />}
                                  </button>
                              </div>
                          )}
                          <div className="text-[8px] opacity-40 font-mono mb-1 uppercase tracking-tighter">{msg.role} | {msg.timestamp}</div>
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                          {msg.isNode && msg.verification && (
                            <button onClick={() => setExpandedVerification(expandedVerification === msg.id ? null : msg.id)} className="mt-3 w-full py-1.5 border border-dashed border-white/10 rounded-lg text-[8px] font-black text-white/30 uppercase tracking-widest hover:bg-white/5 flex items-center justify-center gap-2 transition-colors">
                                {expandedVerification === msg.id ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                                {expandedVerification === msg.id ? 'Close Audit' : 'Neural Audit'}
                            </button>
                          )}
                          {expandedVerification === msg.id && msg.verification && (
                            <div className="mt-3 p-3 bg-black/40 border border-white/10 rounded-lg text-[10px] space-y-3 animate-in fade-in slide-in-from-top-2">
                              <p className="italic text-white/70 leading-relaxed">{msg.verification.logic}</p>
                              <div className="grid grid-cols-1 gap-2">
                                {msg.verification.sources.map((s, i) => (
                                  <a key={i} href={s.url} target="_blank" rel="noreferrer" className="text-calibrex-teal font-bold hover:underline truncate flex items-center gap-2 bg-white/5 p-1.5 rounded border border-white/5">
                                    <ExternalLink size={10} /> {s.name}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                  </div>
              ))}
              {isAiLoading && (
                  <div className="flex justify-start">
                      <div className="bg-white/5 p-4 rounded-xl border border-white/5 w-24 flex gap-1 backdrop-blur-md">
                        <div className="w-1.5 h-1.5 rounded-full bg-calibrex-teal animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-1.5 h-1.5 rounded-full bg-calibrex-teal animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-1.5 h-1.5 rounded-full bg-calibrex-teal animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                  </div>
              )}
          </div>

          <div className="p-4 bg-black/40 border-t border-white/5 shrink-0">
              <form onSubmit={(e) => { e.preventDefault(); handleResearchTurn(); }} className="relative flex gap-2">
                  <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} disabled={isAiLoading || isOffline} placeholder={isOffline ? "TERMINAL OFFLINE" : "Analyze tactical vector..."} className="flex-1 bg-black/20 border border-white/10 rounded-lg pl-4 pr-4 py-3.5 text-xs text-white focus:outline-none focus:border-calibrex-teal placeholder:text-white/20 disabled:opacity-50 transition-all" />
                  <button type="submit" disabled={isAiLoading || !query.trim() || isOffline} className="p-3.5 bg-calibrex-teal/10 hover:bg-calibrex-teal/20 text-calibrex-teal rounded-lg transition-all disabled:opacity-30 active:scale-95 shadow-lg">
                      {isAiLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </button>
              </form>
          </div>
      </div>

      <div className="hidden xl:flex w-[320px] bg-black/60 border-l border-white/5 flex-col h-full shrink-0 relative">
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/40">
              <div className="flex items-center gap-2"><ListChecks size={14} className="text-calibrex-gold" /><h3 className="text-[10px] font-black text-white uppercase tracking-widest">Intelligence Buffer</h3></div>
              <span className="bg-calibrex-gold text-calibrex-navy px-1.5 py-0.5 rounded text-[10px] font-black">{pinnedNodes.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {pinnedNodes.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-10 text-center px-8">
                  <Pin size={32} className="mb-4" />
                  <p className="text-[9px] font-bold uppercase tracking-widest">Buffer Status: Empty. Pin insights from Analysis Stream.</p>
                </div>
              ) : pinnedNodes.map((node) => (
                  <div key={node.id} className="bg-white/5 border border-white/5 p-3 rounded-lg relative group hover:border-calibrex-gold/30 transition-all">
                      <button onClick={() => onTogglePin(node)} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-calibrex-critical p-1 hover:bg-calibrex-critical/10 rounded transition-all"><Trash2 size={12} /></button>
                      <div className="text-[8px] font-mono text-calibrex-teal uppercase mb-1">{node.timestamp}</div>
                      <p className="text-[10px] text-white/80 line-clamp-3 leading-relaxed">{node.content}</p>
                  </div>
              ))}
          </div>
          <div className="p-4 bg-black/40 border-t border-white/5 space-y-2">
              <button onClick={onProceedToReport} disabled={pinnedNodes.length === 0} className="w-full py-4 bg-calibrex-gold hover:bg-white text-calibrex-navy font-black text-[10px] uppercase tracking-widest rounded-lg shadow-xl active:scale-95 transition-all disabled:opacity-30">Compile Executive Brief</button>
              <button onClick={onClearPins} disabled={pinnedNodes.length === 0} className="w-full py-2 text-white/20 hover:text-white/40 text-[8px] font-black uppercase tracking-widest transition-colors">Clear Local Buffer</button>
          </div>
      </div>
    </div>
  );
};

export default Research;
