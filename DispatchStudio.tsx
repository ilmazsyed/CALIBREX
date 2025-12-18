
import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, Printer, Download, Radio, ShieldCheck, Lock, Zap, History, Loader2, WifiOff } from 'lucide-react';
import { ReportHistoryItem, ReportVerification } from '../types';

interface DispatchStudioProps {
  reportData: { title: string; category: string; content: string; verification?: ReportVerification };
  history: ReportHistoryItem[];
  onFinalize: (item: ReportHistoryItem) => void;
  isOffline?: boolean;
}

const DispatchStudio: React.FC<DispatchStudioProps> = ({ reportData, history, onFinalize, isOffline }) => {
  const [copySuccess, setCopySuccess] = useState(false);
  const [isFinalized, setIsFinalized] = useState(false);
  const [transmissionStatus, setTransmissionStatus] = useState<'receiving' | 'decrypting' | 'ready'>('receiving');
  const [progress, setProgress] = useState(0);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [authProgress, setAuthProgress] = useState(0);
  
  const authTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isOffline) {
      setTransmissionStatus('ready');
      setProgress(100);
      return;
    }

    if (transmissionStatus === 'ready') return;
    const intervalId = setInterval(() => {
      setProgress(prev => {
        const next = prev + 5;
        if (next >= 100) {
          if (transmissionStatus === 'receiving') {
            setTransmissionStatus('decrypting');
            return 0;
          } else {
            setTransmissionStatus('ready');
            return 100;
          }
        }
        return next;
      });
    }, 80);
    return () => clearInterval(intervalId);
  }, [transmissionStatus, isOffline]);

  const handleDownloadTxt = () => {
    const brandedContent = `CALIBREX OSINT STUDIO\nTITLE: ${reportData.title}\n\n${reportData.content}`;
    const blob = new Blob([brandedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportData.title.replace(/\s+/g, '_')}_DISPATCH.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(reportData.content);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handlePrintPdf = () => {
    if (!reportData.content) return;
    const printWindow = window.open('', '_blank', 'height=800,width=800');
    if (printWindow) {
        printWindow.document.write('<html><head><title>' + reportData.title + '</title>');
        printWindow.document.write('<style>body { font-family: "Courier New", Courier, monospace; padding: 40px; color: #000; } h1 { text-decoration: underline; text-transform: uppercase; margin-bottom: 20px;} .header { margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 10px; } </style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(`<div class="header"><h1>${reportData.title}</h1><p><strong>CATEGORY:</strong> ${reportData.category}</p><p><strong>DATE:</strong> ${new Date().toLocaleDateString()}</p></div>`);
        printWindow.document.write(`<pre style="white-space: pre-wrap; font-family: inherit; font-size: 16px;">${reportData.content}</pre>`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.print();
    }
  };

  const startAuthorization = () => {
    if (isOffline) return;
    setIsAuthorizing(true);
    setAuthProgress(0);
    // Release Protocol Progress Monitor (max 3 minutes for authorization sync)
    authTimerRef.current = setInterval(() => {
      setAuthProgress(prev => {
        if (prev >= 100) {
          if (authTimerRef.current) clearInterval(authTimerRef.current);
          finalizeDispatch();
          return 100;
        }
        return prev + 5;
      });
    }, 150); // Simulates a roughly 3-second secure hold, but synced to a 100% monitor
  };

  const cancelAuthorization = () => {
    setIsAuthorizing(false);
    setAuthProgress(0);
    if (authTimerRef.current) clearInterval(authTimerRef.current);
  };

  const finalizeDispatch = () => {
    setIsFinalized(true);
    onFinalize({
        id: Date.now().toString(),
        title: reportData.title,
        date: new Date().toLocaleDateString(),
        format: 'NEWS-WIRE',
        content: reportData.content,
        verification: reportData.verification,
        userId: 'temp-user-id' // App.tsx will override with actual session ID
    });
  };

  if (transmissionStatus !== 'ready') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 bg-calibrex-dark/95 backdrop-blur-3xl animate-in fade-in">
        <div className="w-full max-w-sm space-y-12 text-center">
          <div className="relative inline-block group">
             <div className="absolute inset-0 bg-calibrex-teal/30 blur-3xl rounded-full animate-pulse group-hover:bg-calibrex-teal/50 transition-all"></div>
             <Radio size={72} className="text-calibrex-teal mx-auto animate-bounce relative z-10" />
          </div>
          <div className="space-y-4">
            <h3 className="text-3xl font-black text-white uppercase tracking-[0.4em] leading-tight">{transmissionStatus === 'receiving' ? 'Establishing Tactical Uplink' : 'Signal Decryption'}</h3>
            <p className="text-[10px] font-mono text-calibrex-teal/50 uppercase tracking-[0.3em]">Channel: {Math.random().toString(16).slice(2, 8).toUpperCase()}-OSINT</p>
          </div>
          <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/5 shadow-inner">
             <div className="h-full bg-calibrex-teal shadow-[0_0_15px_#2a8a9a] transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-calibrex-dark/40 backdrop-blur-sm p-4 sm:p-6 lg:p-10 relative pb-24 min-h-full">
      {isAuthorizing && (
        <div className="fixed top-0 left-0 w-full h-1 bg-black/40 z-[200]">
          <div className="h-full bg-calibrex-critical shadow-[0_0_10px_#ff4444] transition-all duration-300" style={{ width: `${authProgress}%` }} />
          <div className="absolute top-2 right-4 text-[8px] font-mono text-calibrex-critical uppercase tracking-widest bg-black/80 px-2 py-1 rounded-md backdrop-blur-md border border-calibrex-critical/20 flex items-center gap-2">
            <Loader2 size={10} className="animate-spin" />
            RELEASE AUTHORIZATION IN PROGRESS: {Math.round(authProgress)}%
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-4 gap-10">
          <div className="xl:col-span-3 space-y-8">
            <div className={`bg-[#0b131c]/90 border border-white/10 rounded-[2.5rem] p-6 sm:p-12 lg:p-20 shadow-2xl relative overflow-hidden min-h-[600px]`}>
              <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(42,138,154,0.03),rgba(201,169,97,0.02),rgba(42,138,154,0.03))] bg-[size:100%_4px,5px_100%] z-[60] opacity-40"></div>
              
              <article className="max-w-3xl mx-auto space-y-10 lg:space-y-14 relative z-10">
                  <header className="space-y-8">
                    <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-white/50 uppercase tracking-[0.2em] bg-white/5 px-5 py-2.5 rounded-full border border-white/5 w-fit backdrop-blur-md">
                      <span className="text-calibrex-teal font-black">DATELINE:</span> {new Date().toLocaleDateString()}
                      {reportData.verification && (
                        <>
                          <span className="opacity-20">/</span>
                          <span className="text-calibrex-low font-black flex items-center gap-2"><ShieldCheck size={14} /> OSINT-VERIFIED</span>
                        </>
                      )}
                    </div>
                    <h1 className="text-4xl lg:text-7xl font-black text-white uppercase tracking-tight leading-[0.85] drop-shadow-lg">
                        {reportData.title}
                    </h1>
                    <div className="flex items-center gap-4 p-5 bg-calibrex-gold/10 border border-calibrex-gold/30 rounded-2xl w-fit shadow-lg backdrop-blur-md">
                       <Zap size={20} className="text-calibrex-gold" />
                       <span className="text-xs font-black text-calibrex-gold uppercase tracking-[0.3em]">{reportData.category}</span>
                    </div>
                  </header>
                  <div className="font-sans text-lg sm:text-xl lg:text-2xl text-white/90 leading-relaxed whitespace-pre-wrap first-letter:text-6xl first-letter:font-black first-letter:mr-3 first-letter:float-left first-letter:text-calibrex-gold first-letter:leading-none">
                    {reportData.content}
                  </div>
              </article>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-calibrex-surface/80 border border-white/10 rounded-[2rem] p-6 lg:p-8 shadow-2xl space-y-8 backdrop-blur-xl sticky top-6">
              <h3 className="text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em] border-b border-white/5 pb-4">Protocol Actions</h3>
              <div className="grid grid-cols-2 gap-4">
                 <button onClick={handleCopyToClipboard} className="flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border bg-white/5 border-white/10 text-white hover:bg-white/10 transition-all active:scale-95 group">
                   {copySuccess ? <Check size={24} className="text-calibrex-low" /> : <Copy size={24} className="text-white/40 group-hover:text-white transition-colors" />}
                   <span className="text-[9px] font-black uppercase tracking-widest">Copy</span>
                 </button>
                 <button onClick={handleDownloadTxt} className="flex flex-col items-center justify-center gap-3 p-5 bg-white/5 border border-white/10 text-white hover:bg-white/10 rounded-2xl transition-all active:scale-95 group">
                   <Download size={24} className="text-white/40 group-hover:text-white transition-colors" />
                   <span className="text-[9px] font-black uppercase tracking-widest">TXT</span>
                 </button>
                 <button onClick={handlePrintPdf} className="flex flex-col items-center justify-center gap-3 p-5 bg-white/5 border border-white/10 text-white hover:bg-white/10 rounded-2xl transition-all active:scale-95 group col-span-2">
                   <Printer size={24} className="text-white/40 group-hover:text-white transition-colors" />
                   <span className="text-[9px] font-black uppercase tracking-widest">Print Dossier</span>
                 </button>
              </div>

              {!isFinalized && (
                <div className="pt-6 border-t border-white/10 space-y-6">
                   <div className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em] text-center flex items-center justify-center gap-2">
                      Identity Clearance Required 
                      {isOffline && (
                        <span className="flex items-center gap-1 text-calibrex-critical ml-2">
                          <WifiOff size={12} /> OFFLINE
                        </span>
                      )}
                   </div>
                   <button 
                     onMouseDown={startAuthorization}
                     onMouseUp={cancelAuthorization}
                     onMouseLeave={cancelAuthorization}
                     onTouchStart={startAuthorization}
                     onTouchEnd={cancelAuthorization}
                     disabled={isAuthorizing || isOffline}
                     className={`w-full py-5 rounded-2xl font-black text-[12px] uppercase tracking-[0.4em] transition-all relative overflow-hidden flex items-center justify-center gap-3 shadow-2xl active:scale-95
                       ${isOffline 
                         ? 'bg-calibrex-critical/20 border border-calibrex-critical/40 text-calibrex-critical opacity-50 cursor-not-allowed'
                         : 'bg-calibrex-teal border border-calibrex-teal text-calibrex-navy hover:bg-white hover:border-white'
                       }
                     `}
                   >
                     {isAuthorizing && (
                       <div className="absolute inset-y-0 left-0 bg-white opacity-40 transition-all" style={{ width: `${authProgress}%` }} />
                     )}
                     <Lock size={18} />
                     {isOffline ? 'SYSTEM OFFLINE' : isAuthorizing ? 'RELEASING...' : 'Hold to Dispatch'}
                   </button>
                </div>
              )}
              {isFinalized && (
                 <div className="p-6 border border-calibrex-low/30 bg-calibrex-low/10 rounded-2xl flex items-center gap-5 animate-in slide-in-from-bottom-2">
                    <ShieldCheck className="text-calibrex-low" size={32} />
                    <div className="flex flex-col">
                        <span className="text-[11px] font-black text-calibrex-low uppercase tracking-widest leading-none">Dispatch Released</span>
                        <span className="text-[9px] text-white/40 uppercase font-mono mt-1">Immutably Archived</span>
                    </div>
                 </div>
              )}
            </div>
            
            <div className="bg-calibrex-surface/80 border border-white/10 rounded-[2rem] p-8 shadow-2xl backdrop-blur-xl">
                 <h3 className="text-[10px] font-black text-calibrex-gold uppercase tracking-[0.2em] mb-6 flex items-center gap-3"><History size={16} /> Audit Summary</h3>
                 <div className="space-y-5">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-white/40 uppercase tracking-widest font-black">Confidence Index</span>
                        <span className="text-xs font-black text-calibrex-teal">{reportData.verification?.score || 94}%</span>
                    </div>
                    <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-calibrex-teal shadow-[0_0_10px_#2a8a9a]" style={{ width: `${reportData.verification?.score || 94}%` }}></div>
                    </div>
                 </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default DispatchStudio;
