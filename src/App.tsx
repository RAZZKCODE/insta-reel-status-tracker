import { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Play, 
  Copy, 
  Download, 
  Trash2, 
  History, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Instagram,
  Settings,
  LayoutDashboard,
  Search,
  Loader2
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ACTOR_ID = "shu8hvrXbJbY3Eb9W";

interface ReelResult {
  url: string;
  status: string;
  views: string;
  timestamp: string;
}

interface UserInfo {
  username: string;
  email: string;
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('apify_token') || '');
  const [urls, setUrls] = useState('');
  const [results, setResults] = useState<ReelResult[]>([]);
  const [history, setHistory] = useState<ReelResult[]>(() => {
    const saved = localStorage.getItem('check_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [isLoading, setIsLoading] = useState(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState<'check' | 'history'>('check');

  useEffect(() => {
    localStorage.setItem('apify_token', token);
  }, [token]);

  useEffect(() => {
    localStorage.setItem('check_history', JSON.stringify(history));
  }, [history]);

  const verifyToken = async () => {
    if (!token) return;
    setIsVerifying(true);
    try {
      const res = await window.fetch('/api/verify-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (res.ok) {
        setUserInfo(data);
      } else {
        alert(data.error);
        setUserInfo(null);
      }
    } catch (err) {
      alert('Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const runCheck = async () => {
    if (!token) return alert('Please enter Apify Token');
    const urlList = urls.split('\n').map(u => u.trim()).filter(u => u);
    if (urlList.length === 0) return alert('Please enter at least one URL');

    setIsLoading(true);
    try {
      const res = await window.fetch('/api/check-reels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, urls: urlList }),
      });
      const data = await res.json();
      if (res.ok) {
        setResults(data.results);
        setHistory(prev => [...data.results, ...prev].slice(0, 500));
        setActiveTab('check');
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('Process failed');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard');
  };

  const downloadCSV = () => {
    const dataToExport = activeTab === 'check' ? results : history;
    if (dataToExport.length === 0) return;

    const headers = 'URL,Status,Views,Checked At\n';
    const rows = dataToExport.map(r => `"${r.url}","${r.status}","${r.views}","${r.timestamp}"`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reels_status_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const getStatusBadge = (status: string) => {
    if (status === 'ACTIVE') return (
      <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded-md text-[10px] font-bold border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">ACTIVE</span>
    );
    if (status.includes('DELETED')) return (
      <span className="px-2 py-1 bg-rose-500/10 text-rose-400 rounded-md text-[10px] font-bold border border-rose-500/20 shadow-[0_0_10px_rgba(244,63,94,0.1)]">DELETED</span>
    );
    if (status === 'RESTRICTED') return (
      <span className="px-2 py-1 bg-amber-500/10 text-amber-400 rounded-md text-[10px] font-bold border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]">RESTRICTED</span>
    );
    return (
      <span className="px-2 py-1 bg-slate-500/10 text-slate-400 rounded-md text-[10px] font-bold border border-slate-500/20">UNKNOWN</span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans p-4 md:p-6 flex flex-col gap-4 overflow-x-hidden">
      {/* Header Navigation */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-800/50 border border-slate-700/50 p-4 rounded-2xl gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-600/20 shrink-0">
            <Instagram className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">InstaCheck <span className="text-indigo-400">v2.0</span></h1>
            <p className="text-xs text-slate-400">Automated Reel Status Monitoring</p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl w-full sm:w-auto">
            <button 
              onClick={() => setActiveTab('check')}
              className={cn(
                "flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeTab === 'check' ? "bg-slate-800 text-white shadow-sm" : "text-slate-500 hover:text-slate-300"
              )}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={cn(
                "flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeTab === 'history' ? "bg-slate-800 text-white shadow-sm" : "text-slate-500 hover:text-slate-300"
              )}
            >
              History
            </button>
          </div>

          <div className="relative group w-full sm:w-auto">
            <input 
              type="password" 
              placeholder="Apify Token" 
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm w-full sm:w-48 focus:sm:w-64 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-700"
            />
            {userInfo && (
              <div className="absolute top-full right-0 mt-2 p-2 bg-slate-800 border border-slate-700 rounded-lg shadow-xl hidden group-hover:block z-50 min-w-[200px]">
                <p className="text-[10px] font-bold text-indigo-400 uppercase mb-1">User Identified</p>
                <p className="text-xs font-semibold text-white">{userInfo.username}</p>
                <p className="text-[10px] text-slate-400">{userInfo.email}</p>
              </div>
            )}
          </div>
          <button 
            onClick={verifyToken}
            disabled={isVerifying || !token}
            className="bg-indigo-600 hover:bg-indigo-500 px-6 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 w-full sm:w-auto min-h-[40px]"
          >
            {isVerifying ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Verify API'}
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-6 gap-4 flex-1">
        {activeTab === 'check' ? (
          <>
            {/* URL Input Bento */}
            <div className="lg:col-span-8 lg:row-span-3 bg-slate-800 border border-slate-700 p-6 rounded-3xl flex flex-col shadow-sm min-h-[350px] lg:min-h-0">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  URL Entry Queue
                </h2>
                <span className="text-[10px] bg-slate-700 px-2 py-1 rounded text-slate-300 font-mono">
                  {urls.split('\n').filter(u => u.trim()).length} URLs
                </span>
              </div>
              <textarea 
                value={urls}
                onChange={(e) => setUrls(e.target.value)}
                spellCheck="false" 
                placeholder="Paste Instagram Reel URLs here..."
                className="w-full flex-1 bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 text-sm font-mono text-indigo-300 resize-none focus:outline-none focus:border-indigo-500/30 transition-colors placeholder:text-slate-700"
              />
              <button 
                onClick={runCheck}
                disabled={isLoading || !token}
                className="mt-4 w-full bg-white text-slate-900 font-bold py-3 rounded-xl hover:bg-indigo-50 transition-all flex items-center justify-center gap-2 shadow-lg shadow-white/5 active:scale-[0.98] disabled:opacity-50 min-h-[50px]"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="h-5 w-5 fill-current" />}
                Execute Verification
              </button>
            </div>

            {/* Parameters Bento */}
            <div className="lg:col-span-4 lg:row-span-2 bg-slate-800 border border-slate-700 p-6 rounded-3xl shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Scan Parameters
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-slate-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-slate-500" />
                    Deep Scrape
                  </label>
                  <div className="w-10 h-5 bg-indigo-600 rounded-full relative"><div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm"></div></div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-slate-300 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-slate-500" />
                    Proxy Shield
                  </label>
                  <div className="w-10 h-5 bg-emerald-600 rounded-full relative"><div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm"></div></div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-700">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Node Cluster</label>
                  <span className="text-xs text-indigo-400 font-mono italic">Asia-SE-1</span>
                </div>
              </div>
            </div>

            {/* Session Stats Bento */}
            <div className="lg:col-span-4 lg:row-span-1 bg-indigo-900/10 border border-indigo-500/20 p-6 rounded-3xl flex items-center justify-around shadow-inner overflow-hidden relative min-h-[100px]">
              <div className="absolute inset-0 bg-indigo-500/5 animate-pulse"></div>
              <div className="text-center relative z-10">
                <p className="text-2xl font-bold">{history.length}</p>
                <p className="text-[10px] uppercase tracking-tighter text-indigo-400 font-bold">Total</p>
              </div>
              <div className="w-px h-8 bg-indigo-500/20 relative z-10"></div>
              <div className="text-center relative z-10">
                <p className="text-2xl font-bold text-emerald-400">{results.filter(r => r.status === 'ACTIVE').length}</p>
                <p className="text-[10px] uppercase tracking-tighter text-indigo-400 font-bold">Live</p>
              </div>
              <div className="w-px h-8 bg-indigo-500/20 relative z-10"></div>
              <div className="text-center relative z-10">
                <p className="text-2xl font-bold text-rose-400">{results.filter(r => r.status.includes('DELETED')).length}</p>
                <p className="text-[10px] uppercase tracking-tighter text-indigo-400 font-bold">Lost</p>
              </div>
            </div>

            {/* Analysis Feed Bento */}
            <div className="lg:col-span-12 lg:row-span-3 bg-slate-800 border border-slate-700 rounded-3xl overflow-hidden flex flex-col shadow-lg min-h-[400px] lg:min-h-0">
              <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 backdrop-blur-md">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Live Analysis Feed
                </h2>
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <button onClick={() => copyToClipboard(results.map(r => `${r.url}\t${r.status}\t${r.views}`).join('\n'))} className="text-xs text-indigo-400 font-bold hover:text-indigo-300 transition-colors flex items-center gap-1">
                    <Copy className="w-3 h-3" /> <span className="hidden xs:inline">Copy TSV</span>
                  </button>
                  <button onClick={downloadCSV} className="text-xs text-indigo-400 font-bold hover:text-indigo-300 transition-colors flex items-center gap-1">
                    <Download className="w-3 h-3" /> <span className="hidden xs:inline">Export CSV</span>
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                  <thead className="bg-slate-900/50 sticky top-0 z-20">
                    <tr>
                      <th className="px-6 py-3 font-semibold text-slate-400 uppercase text-[10px] tracking-widest">Target URL</th>
                      <th className="px-6 py-3 font-semibold text-slate-400 uppercase text-[10px] tracking-widest">Status</th>
                      <th className="px-6 py-3 font-semibold text-slate-400 uppercase text-[10px] tracking-widest text-right">Play Count</th>
                      <th className="px-6 py-3 font-semibold text-slate-400 uppercase text-[10px] tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {results.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-20 text-center text-slate-500 italic">
                          No active scan results. Execute verification to see data.
                        </td>
                      </tr>
                    ) : (
                      results.map((res, i) => (
                        <tr key={i} className="hover:bg-slate-700/20 transition-colors group">
                          <td className="px-6 py-3 font-mono text-xs text-indigo-200/80 truncate max-w-[200px] sm:max-w-[400px]">{res.url}</td>
                          <td className="px-6 py-3">{getStatusBadge(res.status)}</td>
                          <td className="px-6 py-3 text-right font-mono font-bold text-slate-300">{res.views || '—'}</td>
                          <td className="px-6 py-3 text-right">
                            <button onClick={() => copyToClipboard(`${res.url}\t${res.status}\t${res.views}`)} className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 p-2 text-slate-500 hover:text-indigo-400 transition-all">
                              <Copy className="w-5 h-5 sm:w-4 sm:h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="lg:col-span-12 lg:row-span-6 bg-slate-800 border border-slate-700 rounded-3xl overflow-hidden flex flex-col shadow-lg min-h-[500px]">
            <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <History className="w-4 h-4" />
                Capture History Log
              </h2>
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <button 
                  onClick={() => setHistory([])}
                  className="text-xs text-rose-400 font-bold hover:text-rose-300 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear History
                </button>
                <button onClick={downloadCSV} className="text-xs text-indigo-400 font-bold flex items-center gap-1 hover:text-indigo-300">
                  <Download className="w-3 h-3" /> Bulk Export
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto custom-scrollbar">
              <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                <thead className="bg-slate-900/50 sticky top-0 z-20 font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Source URL</th>
                    <th className="px-6 py-4 font-semibold">System Label</th>
                    <th className="px-6 py-4 font-semibold text-right">Final Viewcount</th>
                    <th className="px-6 py-4 font-semibold text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 font-sans">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-32 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-3">
                          <History className="w-12 h-12 opacity-10" />
                          <p className="italic">Archived history is empty</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    history.map((res, i) => (
                      <tr key={i} className="hover:bg-slate-700/20 transition-colors">
                        <td className="px-6 py-3 font-mono text-xs text-slate-400 truncate max-w-[200px] sm:max-w-[300px]">{res.url}</td>
                        <td className="px-6 py-3">{getStatusBadge(res.status)}</td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300 font-bold">{res.views || '—'}</td>
                        <td className="px-6 py-3 text-right text-slate-500 text-[10px] font-mono">
                          {new Date(res.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <footer className="flex flex-col sm:flex-row items-center justify-between px-2 gap-4 text-[10px] text-slate-600 border-t border-slate-800/50 mt-auto pt-4 pb-2">
        <div className="flex flex-wrap justify-center sm:justify-start items-center gap-x-4 gap-y-2 font-mono">
          <span className="flex items-center gap-1.5 shrink-0">
            <span className={cn("w-1.5 h-1.5 rounded-full", userInfo ? "bg-emerald-500 animate-pulse" : "bg-slate-700")}></span> 
            {userInfo ? 'API Connection Encrypted' : 'Awaiting Authentication'}
          </span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span className="shrink-0">Engine: Node.js 20.x</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span className="shrink-0">Actor: {ACTOR_ID.slice(0, 8)}...</span>
        </div>
        <div className="flex items-center gap-4 uppercase tracking-tighter text-center sm:text-right">
          <span className="hidden md:inline">Processing Unit: Isolated Sandbox</span>
          <span className="text-indigo-900/50 hidden md:inline">|</span>
          <span>© 2024 Instacheck • Build 05.10</span>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(71, 85, 105, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(99, 102, 241, 0.2);
        }
        @media (max-width: 400px) {
          .xs\\:inline { display: none; }
        }
      `}</style>
    </div>
  );
}
