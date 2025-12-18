
import React, { useState, useEffect } from 'react';
import { Shield, Lock, Mail, Key, Building, Loader2, Fingerprint, ShieldAlert, Database, Copyright, Award, CheckCircle2 } from 'lucide-react';
import CalibrexLogo from './CalibrexLogo'; // Updated import path

interface AuthGateProps {
  onAuthenticated: (user: any) => void;
}

type AuthMode = 'LOGIN' | 'REGISTER' | 'BOOTING' | 'SUCCESS_MODAL';

const MASTER_TOKEN = "12345678910111213";
const DEVELOPER_EMAIL = "admin@calibrex.intel";
const DEVELOPER_PASSWORD = "Maverick-Protocol-Zero";


const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('BOOTING');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [bootStep, setBootStep] = useState(0);

  const bootLogs = [
    "INITIALIZING CALIBREX KERNEL v6.4...",
    "PROPRIETARY OSINT SUITE BY ILMAZ SYED...",
    "ESTABLISHING SECURE NEURAL UPLINK...",
    "DECRYPTING IDENTITY MODULES...",
    "KERNEL INTEGRITY: VERIFIED [SYED-2025]",
    "AWAITING CLEARANCE..."
  ];

  useEffect(() => {
    if (mode === 'BOOTING') {
      const timer = setInterval(() => {
        setBootStep(prev => {
          if (prev < bootLogs.length - 1) return prev + 1;
          clearInterval(timer);
          setTimeout(() => setMode('LOGIN'), 1000);
          return prev;
        });
      }, 700);
      return () => clearInterval(timer);
    }
  }, [mode]);

  const validateEmail = (emailStr: string) => {
    const e = emailStr.toLowerCase().trim();
    const isGoogle = e.endsWith('@gmail.com');
    // Block common free providers except Gmail, require enterprise patterns
    const isPublicProvider = ['@yahoo.com', '@hotmail.com', '@outlook.com', '@icloud.com'].some(p => e.endsWith(p));
    const hasEnterprisePattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
    return (isGoogle || hasEnterprisePattern) && !isPublicProvider;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    await new Promise(r => setTimeout(r, 1200));

    const normalizedEmail = email.toLowerCase().trim();

    if (token.trim() !== MASTER_TOKEN) {
      setError("SECURITY PROTOCOL: INVALID ACTIVATION TOKEN.");
      setIsLoading(false);
      return;
    }

    if (!validateEmail(normalizedEmail)) {
      setError("ACCESS DENIED: ONLY GOOGLE OR ENTERPRISE DOMAINS AUTHORIZED.");
      setIsLoading(false);
      return;
    }

    const registry = JSON.parse(localStorage.getItem('calibrex_user_registry') || '[]');
    if (registry.some((u: any) => u.email.toLowerCase().trim() === normalizedEmail)) {
        setError("IDENTITY CLASH: EMAIL ALREADY PROVISIONED.");
        setIsLoading(false);
        return;
    }

    const userData = { 
        email: normalizedEmail, 
        password, 
        name: name.trim(), 
        org: org.trim(), 
        registeredAt: new Date().toISOString(), 
        role: 'analyst', 
        id: Math.random().toString(36).substr(2, 9) 
    };
    registry.push(userData);
    localStorage.setItem('calibrex_user_registry', JSON.stringify(registry));
    setIsLoading(false);
    setMode('SUCCESS_MODAL');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    await new Promise(r => setTimeout(r, 1000));

    const normalizedEmail = email.toLowerCase().trim();

    if (normalizedEmail === DEVELOPER_EMAIL.toLowerCase() && password === DEVELOPER_PASSWORD) {
      // Fixed: Ensure master user also has an `id` property
      onAuthenticated({ email: DEVELOPER_EMAIL, name: 'Lead Architect', org: 'Calibrex Intel', isMaster: true, id: 'master-admin-id' });
      return;
    }

    const registry = JSON.parse(localStorage.getItem('calibrex_user_registry') || '[]');
    const user = registry.find((u: any) => u.email.toLowerCase().trim() === normalizedEmail && u.password === password);
    
    if (user) {
        onAuthenticated(user);
    } else {
        setError("CLEARANCE DENIED: INVALID CREDENTIALS.");
        setIsLoading(false);
    }
  };

  if (mode === 'BOOTING') {
    return (
      <div className="fixed inset-0 bg-[#050a0f] flex flex-col items-center justify-center z-[1000]">
        <CalibrexLogo size={120} className="mb-8" />
        <div className="text-center">
          <h1 className="text-4xl font-black text-white tracking-[0.5em] uppercase mb-2 animate-pulse">CALIBREX</h1>
          <p className="text-[10px] text-calibrex-teal font-black tracking-[0.3em] uppercase">OSINT Studio Terminal</p>
        </div>
        <div className="w-64 mt-8">
          <div className="text-[9px] font-mono text-calibrex-teal/40 uppercase mb-2 h-4">{bootLogs[bootStep]}</div>
          <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
            <div className="h-full bg-calibrex-teal transition-all duration-500 shadow-[0_0_10px_#2a8a9a]" style={{ width: `${((bootStep + 1) / bootLogs.length) * 100}%` }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'SUCCESS_MODAL') {
    return (
      <div className="fixed inset-0 bg-[#050a0f] flex items-center justify-center p-4 z-[999]">
        <div className="w-full max-w-sm bg-calibrex-navy/80 border border-calibrex-teal/40 rounded-[2rem] p-8 text-center animate-in zoom-in-95 shadow-[0_0_50px_rgba(42,138,154,0.2)]">
          <CheckCircle2 size={64} className="text-calibrex-teal mx-auto mb-6" />
          <h2 className="text-xl font-black text-white uppercase mb-2">Registry Committed</h2>
          <p className="text-[10px] text-calibrex-muted uppercase tracking-widest mt-2 mb-8 leading-relaxed">Identity profile synchronized with central enclave. Use your credentials to initiate neural uplink.</p>
          <button onClick={() => setMode('LOGIN')} className="w-full py-4 bg-calibrex-teal text-calibrex-navy font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-white transition-all shadow-xl active:scale-95">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#050a0f] flex items-center justify-center p-4 z-[999]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(42,138,154,0.05)_0%,_transparent_70%)] pointer-events-none"></div>
      <div className="w-full max-w-sm sm:max-w-md bg-calibrex-navy/40 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-6 sm:p-10 relative overflow-hidden animate-in fade-in duration-700 shadow-2xl">
        <div className="flex flex-col items-center mb-6 sm:mb-10">
          <CalibrexLogo size={64} sm:size={80} className="mb-4 sm:mb-6" />
          <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">{mode === 'LOGIN' ? 'Access Portal' : 'Identity Registry'}</h1>
          <p className="text-[10px] text-calibrex-teal font-black uppercase tracking-[0.3em] mt-1 opacity-60">SYED-2025-v6.4-GOLD</p>
        </div>
        
        {error && (
          <div className="bg-calibrex-critical/10 border border-calibrex-critical/30 p-3 sm:p-4 rounded-2xl mb-6 text-calibrex-critical text-[10px] font-black uppercase flex items-center gap-3 animate-in slide-in-from-top-2">
            <ShieldAlert size={16} /> 
            <span>{error}</span>
          </div>
        )}

        {mode === 'LOGIN' ? (
          <form onSubmit={handleLogin} className="space-y-3 sm:space-y-4">
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-calibrex-teal transition-colors" size={16} />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="AUTHORIZED EMAIL" className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-3.5 text-xs sm:py-4 sm:text-sm text-white focus:outline-none focus:border-calibrex-teal transition-all placeholder:text-white/20" />
            </div>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-calibrex-teal transition-colors" size={16} />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="SECURITY KEY" className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-3.5 text-xs sm:py-4 sm:text-sm text-white focus:outline-none focus:border-calibrex-teal transition-all placeholder:text-white/20" />
            </div>
            <button type="submit" disabled={isLoading} className="w-full bg-calibrex-teal hover:bg-white text-calibrex-navy font-black py-3.5 sm:py-4 rounded-2xl uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(42,138,154,0.3)] active:scale-95 disabled:opacity-50 text-xs sm:text-base">
              {isLoading ? 'SYNCING...' : 'Initialize Uplink'}
            </button>
            <button type="button" onClick={() => setMode('REGISTER')} className="w-full text-[9px] sm:text-[10px] font-black text-white/20 hover:text-calibrex-gold uppercase tracking-[0.3em] mt-4 sm:mt-6 transition-colors">Provision New Access Profile</button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-2 sm:space-y-3">
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="OPERATOR NAME" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs sm:px-5 sm:py-3.5 text-white focus:outline-none focus:border-calibrex-gold transition-all" />
            <input type="text" required value={org} onChange={(e) => setOrg(e.target.value)} placeholder="AGENCY / SECTOR" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs sm:px-5 sm:py-3.5 text-white focus:outline-none focus:border-calibrex-gold transition-all" />
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ENTERPRISE EMAIL" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs sm:px-5 sm:py-3.5 text-white focus:outline-none focus:border-calibrex-gold transition-all" />
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="NEW ACCESS KEY" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs sm:px-5 sm:py-3.5 text-white focus:outline-none focus:border-calibrex-gold transition-all" />
            <div className="relative">
              <Key className="absolute right-4 top-1/2 -translate-y-1/2 text-calibrex-gold opacity-50" size={16} />
              <input type="text" required value={token} onChange={(e) => setToken(e.target.value)} placeholder="MASTER TOKEN" className="w-full bg-calibrex-gold/5 border border-calibrex-gold/40 rounded-xl px-4 py-3 text-xs sm:px-5 sm:py-3.5 text-calibrex-gold font-black placeholder:text-calibrex-gold/20" />
            </div>
            <button type="submit" disabled={isLoading} className="w-full bg-calibrex-gold hover:bg-white text-calibrex-navy font-black py-3.5 sm:py-4 rounded-xl uppercase tracking-[0.2em] transition-all shadow-[0_10px_30px_rgba(201,169,97,0.2)] mt-2 active:scale-95 disabled:opacity-50 text-xs sm:text-base">
              {isLoading ? 'TRANSMITTING...' : 'Provision Clearance'}
            </button>
            <button type="button" onClick={() => setMode('LOGIN')} className="w-full text-[9px] sm:text-[10px] font-black text-white/20 hover:text-white uppercase mt-3 sm:mt-4 transition-colors">Return to Access</button>
          </form>
        )}
      </div>
      <div className="absolute bottom-4 sm:bottom-8 left-0 right-0 text-center flex flex-col items-center gap-2 opacity-20 group hover:opacity-100 transition-opacity">
        <p className="text-[9px] font-mono text-white uppercase tracking-[0.5em] flex items-center gap-2">
            <Fingerprint size={12} className="text-calibrex-teal" /> Calibrex Enclave v6.4
        </p>
        <p className="text-[8px] text-white/50 uppercase tracking-widest">Ownership & Patent Ilmaz Syed 2025</p>
      </div>
    </div>
  );
};

export default AuthGate;