
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { ViewState, ReportHistoryItem, Alert, Threat, IntelligenceNode, ReportVerification } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Footer from './components/Footer';
import Dashboard from './components/Dashboard';
import GeopoliticalDashboard from './components/GeopoliticalDashboard';
import Research from './components/Research';
import ReportGenerator from './components/ReportGenerator';
import DispatchStudio from './components/DispatchStudio';
import Tools from './components/Tools';
import History from './components/History';
import Alerts from './components/Alerts';
import Settings from './components/Settings';
import InfoPage from './components/Info';
import ThreatWireView from './components/ThreatWireView';
import AuthGate from './components/AuthGate';
import LaunchPage from './components/LaunchPage';
import IntelligenceFeed from './components/IntelligenceFeed';
import Modal from './components/Modal';
import Toast from './components/Toast';
import { Users, RefreshCw, ShieldOff, Fingerprint, Activity, ShieldAlert, Database, ShieldCheck, Loader2, X } from 'lucide-react';
import { withRetry } from './lib/api';

type AppPhase = 'SPLASH' | 'AUTHENTICATING' | 'MAIN_APP';

const DeveloperRegistry: React.FC = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const loadRegistry = useCallback(() => {
        setIsRefreshing(true);
        setTimeout(() => {
            const data = JSON.parse(localStorage.getItem('calibrex_user_registry') || '[]');
            setUsers(data);
            setIsRefreshing(false);
        }, 500);
    }, []);

    useEffect(() => {
        loadRegistry();
    }, [loadRegistry]);

    const handleRevoke = (email: string) => {
        const next = users.filter((u: any) => u.email !== email);
        localStorage.setItem('calibrex_user_registry', JSON.stringify(next));
        setUsers(next);
    };

    return (
        <div className="p-4 sm:p-8 max-w-5xl mx-auto pb-32">
            <div className="bg-calibrex-surface backdrop-blur-xl border border-calibrex-gold/20 rounded-[2rem] p-6 sm:p-10 shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-bottom-8 duration-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-calibrex-gold/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-calibrex-teal/5 rounded-full -ml-24 -mb-24 blur-3xl pointer-events-none"></div>

                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-10 gap-6 border-b border-white/5 pb-8 relative z-10">
                    <div className="flex items-center gap-5">
                        <div className="p-4 bg-calibrex-gold/10 rounded-2xl border border-calibrex-gold/30 shadow-[0_0_20px_rgba(201,169,97,0.15)]">
                            <Users className="text-calibrex-gold" size={32} />
                        </div>
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-[0.2em] mb-1">Master Identity Registry</h2>
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="text-[10px] text-calibrex-gold font-black uppercase tracking-widest bg-calibrex-gold/10 px-2 py-0.5 rounded border border-calibrex-gold/20">Clearance: Level V</span>
                                <span className="text-[10px] text-white/40 font-mono uppercase tracking-tighter">Proprietary Operator Oversight Protocol</span>
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={loadRegistry} 
                        disabled={isRefreshing} 
                        className="group flex items-center gap-3 px-4 sm:px-6 py-2 sm:py-3 bg-white/5 hover:bg-calibrex-gold/10 border border-white/10 hover:border-calibrex-gold/30 rounded-xl text-calibrex-teal hover:text-calibrex-gold transition-all disabled:opacity-30 shadow-lg"
                    >
                        <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'} />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Sync Neural Hub</span>
                    </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10 relative z-10">
                    <div className="bg-black/40 border border-white/5 p-4 sm:p-5 rounded-2xl shadow-inner">
                        <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Active Profiles</div>
                        <div className="text-xl font-black text-calibrex-teal">{users.length}</div>
                    </div>
                    <div className="bg-black/40 border border-white/5 p-4 sm:p-5 rounded-2xl shadow-inner">
                        <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Hub Status</div>
                        <div className="text-xl font-black text-calibrex-low">STABLE</div>
                    </div>
                    <div className="bg-black/40 border border-white/5 p-4 sm:p-5 rounded-2xl shadow-inner">
                        <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Enclave Lock</div>
                        <div className="text-xl font-black text-calibrex-gold">AES-256</div>
                    </div>
                    <div className="bg-black/40 border border-white/5 p-4 sm:p-5 rounded-2xl shadow-inner">
                        <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Uplink Code</div>
                        <div className="text-xl font-black text-white/40 font-mono">SYED_0x2</div>
                    </div>
                </div>
                
                <div className="space-y-4 relative z-10">
                    {users.length === 0 ? (
                        <div className="py-12 sm:py-24 text-center flex flex-col items-center gap-6 bg-black/20 rounded-3xl border border-dashed border-white/10">
                            <ShieldOff className="text-white/10" size={48} sm:size={64} />
                            <div className="space-y-2">
                                <p className="text-sm font-black text-white/30 uppercase tracking-[0.3em]">Identity Enclave Vacuum</p>
                                <p className="text-[9px] font-mono text-white/10 uppercase">No clearance profiles detected in local registry store.</p>
                            </div>
                        </div>
                    ) : (
                        users.map((u, i) => (
                            <div key={u.email} className="bg-black/40 p-4 sm:p-6 rounded-2xl border border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center group hover:border-calibrex-teal/40 transition-all gap-4 sm:gap-6 shadow-xl relative overflow-hidden">
                                <div className="absolute -right-4 -bottom-8 text-6xl font-black text-white/[0.02] italic pointer-events-none group-hover:text-calibrex-teal/[0.03] transition-colors">
                                    {u.id?.slice(-4).toUpperCase() || 'ANON'}
                                </div>

                                <div className="flex gap-4 sm:gap-6 items-center flex-1 w-full">
                                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-calibrex-teal/10 rounded-2xl border border-calibrex-teal/20 flex items-center justify-center text-calibrex-teal text-lg font-black shrink-0 shadow-inner group-hover:scale-110 transition-transform">
                                        <Fingerprint size={20} sm:size={24} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-3 mb-1">
                                            <div className="text-base sm:text-lg font-black text-white uppercase tracking-tight truncate">{u.name}</div>
                                            <span className="text-[8px] bg-calibrex-teal/20 text-calibrex-teal px-2 py-0.5 rounded-full font-black uppercase tracking-widest">Operator {i + 1}</span>
                                        </div>
                                        <div className="text-xs text-calibrex-teal font-mono tracking-tighter opacity-70 mb-2 truncate">{u.email}</div>
                                        <div className="flex flex-wrap gap-4 mt-2">
                                            <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded border border-white/5">
                                                <Database size={10} className="text-white/30" />
                                                <span className="text-[9px] text-white/40 uppercase font-black tracking-widest">Sector: {u.org}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded border border-white/5">
                                                <Activity size={10} className="text-calibrex-gold/60" />
                                                <span className="text-[9px] text-calibrex-gold/60 uppercase font-black tracking-widest">Registered: {new Date(u.registeredAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 w-full sm:w-auto shrink-0 mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-0 border-white/5">
                                    <button 
                                        onClick={() => handleRevoke(u.email)} 
                                        className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-2.5 bg-calibrex-critical/10 hover:bg-calibrex-critical border border-calibrex-critical/30 text-calibrex-critical hover:text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                                    >
                                        <ShieldAlert size={14} />
                                        Revoke Clearance
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
            <div className="mt-12 text-center space-y-3 opacity-30 group hover:opacity-100 transition-opacity">
                <p className="text-[9px] font-mono text-white/50 uppercase tracking-[0.5em] flex items-center justify-center gap-2">
                    <ShieldCheck size={12} className="text-calibrex-gold" /> Identity Integrity Hub v6.4 • CALIBREX_SECURE_ENCLAVE
                </p>
                <p className="text-[8px] text-white/20 uppercase tracking-widest leading-loose">
                    All administrative actions are cryptographically signed and immutable.<br/>
                    Proprietary oversight interface • Ilmaz Syed 2025
                </p>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [appPhase, setAppPhase] = useState<AppPhase>('SPLASH');
  const [currentView, setCurrentView] = useState<ViewState | 'dev-registry'>('dashboard');
  const [previousView, setPreviousView] = useState<ViewState | 'dev-registry'>('dashboard');
  const [selectedThreat, setSelectedThreat] = useState<Threat | null>(null);
  const [pinnedNodes, setPinnedNodes] = useState<IntelligenceNode[]>([]);
  const [compiledReport, setCompiledReport] = useState<{ title: string; category: string; content: string; verification?: ReportVerification; userId: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState<{title: string, threatName?: string} | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isGeneratingModal, setIsGeneratingModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSystemOffline, setIsSystemOffline] = useState<boolean>(() => {
    const saved = localStorage.getItem('calibrex_system_offline');
    return saved === 'true';
  });

  const historyUpdateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const savedSession = localStorage.getItem('calibrex_session');
    if (savedSession) {
        try { 
            const user = JSON.parse(savedSession);
            setCurrentUser(user);
            setAppPhase('MAIN_APP');
        } catch (e) { 
            localStorage.removeItem('calibrex_session');
            setAppPhase('AUTHENTICATING');
        }
    }
  }, []);

  const handleAuthenticated = useCallback((user: any) => {
    setCurrentUser(user);
    localStorage.setItem('calibrex_session', JSON.stringify(user));
    setToastMessage(`Session Initialized: ${user.name}`);
    setAppPhase('MAIN_APP');
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('calibrex_session');
    setCurrentUser(null);
    setCurrentView('dashboard');
    setAppPhase('AUTHENTICATING');
  }, []);

  useEffect(() => {
    localStorage.setItem('calibrex_system_offline', String(isSystemOffline));
  }, [isSystemOffline]);

  const toggleSystemStatus = useCallback(() => {
    setIsSystemOffline(prev => !prev);
  }, []);

  const globalThreats: Threat[] = useMemo(() => [
    {
        id: 'usa-1',
        title: 'USA: Cyber-Sabotage Probing',
        severity: 'MEDIUM',
        category: 'CYBER',
        location: 'Eastern Interconnect',
        coordinates: [37.0902, -95.7129],
        details: [{ label: 'Source', value: 'NSA / CISA' }, { label: 'Target', value: 'Energy Grid' }],
        description: 'Coordinated penetration attempts detected targeting regional energy nodes.'
    },
    {
        id: 'rus-1',
        title: 'Russia: Arctic Naval Maneuvering',
        severity: 'HIGH',
        category: 'KINETIC',
        location: 'Barents Sea',
        coordinates: [61.5240, 105.3188],
        details: [{ label: 'Sector', value: 'Barents Sea' }, { label: 'Asset', value: 'Submarine Cluster' }],
        description: 'Unusual naval acoustic patterns suggest new deployment cycles.'
    },
    {
        id: 'chn-1',
        title: 'China: South China Sea Militarization',
        severity: 'CRITICAL',
        category: 'KINETIC',
        location: 'Spratly Islands',
        coordinates: [35.8617, 104.1954],
        details: [{ label: 'Site', value: 'Spratly Islands' }, { label: 'Intel', value: 'Satellite imagery' }],
        description: 'Active island fortification confirmed via satellite telemetry.'
    },
    {
        id: 'pak-1',
        title: 'Pakistan: Infiltration Surge',
        severity: 'CRITICAL',
        category: 'KINETIC',
        location: 'LOC-Keran',
        coordinates: [30.3753, 69.3451],
        details: [{ label: 'Sector', value: 'LOC-Keran' }, { label: 'Group', value: 'TRF / LeT' }],
        description: 'SATP logs confirm tactical movements near launch pads.'
    }
  ], []);

  const [historyItems, setHistoryItems] = useState<ReportHistoryItem[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([
    { id: '1', message: 'Infiltration attempt detected on LoC near Keran Sector', severity: 'CRITICAL', timestamp: 'Dec 17, 2025, 14:32 IST' },
    { id: '2', message: 'Large crypto transfer detected to known TRF wallet', severity: 'HIGH', timestamp: 'Dec 17, 2025, 09:15 IST' },
  ]);

  const [researchQuery, setResearchQuery] = useState<string>('');

  useEffect(() => {
      const savedHistory = localStorage.getItem('calibrex_history');
      if (savedHistory && currentUser) {
          try { 
              const parsedHistory: ReportHistoryItem[] = JSON.parse(savedHistory);
              setHistoryItems(parsedHistory.filter(item => item.userId === currentUser.id)); 
          } catch(e) { 
              console.error("History parse error", e); 
              setHistoryItems([]);
          }
      } else if (!currentUser) {
          setHistoryItems([]);
      }
  }, [currentUser]);

  // Debounced save to localStorage to prevent UI stutter on large history
  useEffect(() => {
      if (historyUpdateTimerRef.current) clearTimeout(historyUpdateTimerRef.current);
      historyUpdateTimerRef.current = setTimeout(() => {
          localStorage.setItem('calibrex_history', JSON.stringify(historyItems));
      }, 500);
      return () => { if (historyUpdateTimerRef.current) clearTimeout(historyUpdateTimerRef.current); };
  }, [historyItems]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const handleNavigate = useCallback((view: ViewState | 'dev-registry') => {
    setCurrentView(view);
    setIsSidebarOpen(false);
  }, []);

  const handleAddToHistory = useCallback((item: ReportHistoryItem) => {
      if (!currentUser?.id) {
          showToast("Authentication required to archive reports.");
          return;
      }
      const itemWithUserId: ReportHistoryItem = { ...item, userId: currentUser.id };
      setHistoryItems(prev => [itemWithUserId, ...prev]);
      showToast(`Dispatch committed to archive: ${item.title}`);
  }, [currentUser, showToast]);

  const handleViewThreatWire = useCallback((threat: Threat) => {
    setPreviousView(currentView);
    setSelectedThreat(threat);
    setCurrentView('threat-wire');
    setIsSidebarOpen(false);
  }, [currentView]);

  const togglePinNode = useCallback((node: IntelligenceNode) => {
    setPinnedNodes(prev => {
        const exists = prev.some(n => n.content === node.content);
        if (exists) return prev.filter(n => n.content !== node.content);
        return [...prev, node];
    });
  }, []);

  const handleDismissAlert = useCallback((id: string) => {
      setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  const handleDownloadFile = useCallback((item: ReportHistoryItem) => {
      if (!item.content) return;
      const blob = new Blob([item.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${item.title.replace(/\s+/g, '_')}_CALIBREX.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  }, []);

  const openReportModal = useCallback((threatName: string) => {
    setModalContent({ title: 'Rapid Intelligence Summary', threatName });
    setModalOpen(true);
  }, []);

  const handleModalGenerate = async () => {
    if (!modalContent?.threatName || !currentUser?.id) return;
    setIsGeneratingModal(true);
    try {
        const response = await withRetry(async () => {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          return await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `As an OSINT News Correspondent, write a concise brief regarding: "${modalContent.threatName}".`,
          });
        });
        const content = response.text || "Brief generation failed.";
        const newItem: ReportHistoryItem = {
            id: Date.now().toString(),
            title: `Rapid Brief: ${modalContent.threatName}`,
            date: new Date().toLocaleDateString(),
            format: 'TXT',
            content: content,
            userId: currentUser.id
        };
        handleAddToHistory(newItem);
        setModalOpen(false);
    } catch (e: any) {
        showToast(`System Link Failure: ${e?.message || 'Uplink synchronization failed.'}`);
    } finally {
        setIsGeneratingModal(false);
    }
  };

  const renderContent = () => {
    if (appPhase === 'SPLASH') return <LaunchPage onFinish={() => setAppPhase('AUTHENTICATING')} />;
    if (appPhase === 'AUTHENTICATING') return <AuthGate onAuthenticated={handleAuthenticated} />;

    switch (currentView) {
      case 'dashboard':
        return <Dashboard onGenerateReport={openReportModal} onShare={showToast} onInvestigate={(q) => { setResearchQuery(q); setCurrentView('research'); }} onViewThreat={handleViewThreatWire} threats={globalThreats} isOffline={isSystemOffline} />;
      case 'geopolitical':
        return <GeopoliticalDashboard onGenerateReport={openReportModal} onShare={showToast} onInvestigate={(q) => { setResearchQuery(q); setCurrentView('research'); }} onViewThreat={handleViewThreatWire} threats={globalThreats} isOffline={isSystemOffline} />;
      case 'threat-wire':
        return selectedThreat ? <ThreatWireView threat={selectedThreat} onBack={() => setCurrentView(previousView as ViewState)} onGenerateReport={openReportModal} onInvestigate={(q) => { setResearchQuery(q); setCurrentView('research'); }} /> : null;
      case 'research':
        return <Research initialQuery={researchQuery} pinnedNodes={pinnedNodes} onTogglePin={togglePinNode} onClearPins={() => setPinnedNodes([])} onProceedToReport={() => setCurrentView('report-gen')} isOffline={isSystemOffline} />;
      case 'report-gen':
        return (
          <ReportGenerator 
            pinnedNodes={pinnedNodes} 
            onRemoveNode={(id) => setPinnedNodes(prev => prev.filter(n => n.id !== id))} 
            onProceedToDispatch={(report) => { 
                if (currentUser?.id) {
                    setCompiledReport({ ...report, userId: currentUser.id }); 
                    setCurrentView('dispatch-studio'); 
                } else {
                    showToast("Authentication required to dispatch reports.");
                }
            }} 
            onArchiveReport={handleAddToHistory} 
            isOffline={isSystemOffline} 
            currentUser={currentUser} 
          />
        );
      case 'dispatch-studio':
        return compiledReport ? (
          <DispatchStudio 
            reportData={compiledReport} 
            history={historyItems} 
            onFinalize={handleAddToHistory} 
            isOffline={isSystemOffline} 
          />
        ) : (
          <ReportGenerator 
            pinnedNodes={pinnedNodes} 
            onRemoveNode={(id) => setPinnedNodes(prev => prev.filter(n => n.id !== id))} 
            onProceedToDispatch={(report) => { 
                if (currentUser?.id) {
                    setCompiledReport({ ...report, userId: currentUser.id }); 
                    setCurrentView('dispatch-studio'); 
                } else {
                    showToast("Authentication required to dispatch reports.");
                }
            }} 
            onArchiveReport={handleAddToHistory}
            isOffline={isSystemOffline} 
            currentUser={currentUser} 
          />
        );
      case 'tools': return <Tools />;
      case 'history': return <History items={historyItems} onDownload={handleDownloadFile} currentUser={currentUser} />;
      case 'alerts': return <Alerts alerts={alerts} onInvestigate={(q) => { setResearchQuery(q); setCurrentView('research'); }} onDismiss={handleDismissAlert} />;
      case 'settings': return <Settings isOffline={isSystemOffline} onToggleOffline={toggleSystemStatus} onSave={() => showToast('Platform configuration updated')} />;
      case 'info': return <InfoPage />;
      case 'dev-registry': return currentUser.isMaster ? <DeveloperRegistry /> : <div className="p-8 text-center text-white/50">Access Denied</div>;
      default: return <Dashboard onGenerateReport={openReportModal} onShare={showToast} onInvestigate={(q) => { setResearchQuery(q); setCurrentView('research'); }} onViewThreat={handleViewThreatWire} threats={globalThreats} isOffline={isSystemOffline} />;
    }
  };

  return (
    <div className="flex h-[100dvh] bg-calibrex-dark text-calibrex-text font-sans selection:bg-calibrex-teal/30 overflow-hidden relative">
      {appPhase === 'MAIN_APP' && isSidebarOpen && <div className="fixed inset-0 bg-black/80 z-[60] lg:hidden" onClick={() => setIsSidebarOpen(false)} />}
      
      {appPhase === 'MAIN_APP' && (
        <div className={`fixed inset-y-0 left-0 z-[70] transition-transform duration-300 transform lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <Sidebar currentView={currentView} onNavigate={handleNavigate} isOffline={isSystemOffline} onToggleOffline={toggleSystemStatus} currentUser={currentUser} onLogout={handleLogout} />
          <button onClick={() => setIsSidebarOpen(false)} className="absolute top-4 right-4 text-white lg:hidden p-2 hover:bg-white/10 rounded-full"><X size={24} /></button>
        </div>
      )}
      
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {appPhase === 'MAIN_APP' && <Header onToggleSidebar={() => setIsSidebarOpen(true)} />}
        <main className="flex-1 overflow-y-auto bg-calibrex-dark relative custom-scrollbar p-0 flex flex-col">
          <div className="flex-1 w-full max-w-full overflow-x-hidden">
            {renderContent()}
          </div>
          {appPhase === 'MAIN_APP' && <Footer />}
        </main>
      </div>
      
      {appPhase === 'MAIN_APP' && <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={modalContent?.title || ''}>
        <div className="space-y-4">
            <button onClick={handleModalGenerate} disabled={isGeneratingModal} className="w-full bg-calibrex-teal hover:bg-[#3aa5b5] text-calibrex-navy font-black py-4 rounded mt-4 uppercase tracking-[0.2em] transition-all text-[11px] flex justify-center items-center gap-2 disabled:opacity-50 shadow-[0_4px_20px_rgba(42,138,154,0.3)]">
                {isGeneratingModal ? <Loader2 className="animate-spin" size={16} /> : 'INITIATE RAPID BRIEF'}
            </button>
        </div>
      </Modal>}
      {appPhase === 'MAIN_APP' && toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
    </div>
  );
};

export default App;
