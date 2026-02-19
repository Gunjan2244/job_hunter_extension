// src/popup/App.tsx

import React, { useState, useEffect } from 'react';
import { Zap, Briefcase, Clock, CheckCircle2, XCircle, Loader2, WifiOff } from 'lucide-react';

interface JobData {
  title: string;
  company: string;
  location: string;
  url: string;
}

interface Stats {
  totalApplications: number;
  pending: number;
  submitted: number;
  interviewing: number;
}

const App: React.FC = () => {
  const [currentJob, setCurrentJob] = useState<JobData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [adapterName, setAdapterName] = useState<string>('');
  const [backendConnected, setBackendConnected] = useState(false);
  const [stats, setStats] = useState<Stats>({
    totalApplications: 0,
    pending: 0,
    submitted: 0,
    interviewing: 0,
  });

  useEffect(() => {
    // Check current page for job details
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(
          tabs[0].id,
          { type: 'extract_job_details' },
          (response) => {
            if (response?.success && response.data) {
              setCurrentJob(response.data);
            }
          }
        );

        chrome.tabs.sendMessage(
          tabs[0].id,
          { type: 'ping' },
          (response) => {
            if (response?.success) {
              setAdapterName(response.adapter || 'Generic');
            }
          }
        );
      }
    });

    // Check backend connection
    checkBackendConnection();
  }, []);

  const checkBackendConnection = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/health', {
        method: 'GET',
        signal: AbortSignal.timeout(2000)
      });
      setBackendConnected(response.ok);
      if (response.ok) {
        loadStats();
      }
    } catch (error) {
      setBackendConnected(false);
      console.log('[Popup] Backend not available - running in demo mode');
    }
  };

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) return;

      const response = await fetch('http://localhost:3000/api/applications/stats', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.log('[Popup] Could not load stats from backend');
    }
  };

  const handleAutoApply = async () => {
    if (!currentJob) return;

    if (!backendConnected) {
      alert('Backend server is not running.\n\nTo use Auto Apply:\n1. Set up the backend server\n2. See INSTALLATION.md for instructions\n\nCurrently, the extension can only detect jobs without a backend.');
      return;
    }

    setIsProcessing(true);

    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        alert('Please login first.\n\nVisit http://localhost:3000 to create an account.');
        setIsProcessing(false);
        return;
      }

      // Get user data from backend
      const response = await fetch('http://localhost:3000/api/profile', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Please login first');
      }

      const userData = await response.json();

      // Send to content script to start application
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(
            tabs[0].id,
            { type: 'start_application', data: userData },
            (response) => {
              if (response?.success) {
                console.log('Application started');
              } else {
                console.error('Application failed:', response?.error);
              }
              setIsProcessing(false);
            }
          );
        }
      });
    } catch (error) {
      console.error('Error:', error);
      setIsProcessing(false);
      alert('Please set up backend and login to use Auto Apply');
    }
  };

  return (
    <div className="w-[400px] h-[550px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white font-sans overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-amber-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse-subtle" />
        <div className="absolute bottom-0 -right-4 w-72 h-72 bg-orange-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse-subtle" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 h-full flex flex-col">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-slate-950" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Job Hunter</h1>
            </div>
            <div className="flex items-center gap-2">
              {adapterName && (
                <div className="px-3 py-1 bg-amber-500/20 border border-amber-500/30 rounded-full text-xs text-amber-400 font-medium">
                  {adapterName}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">AI-powered application automation</p>
            {!backendConnected && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <WifiOff className="w-3 h-3" />
                <span>Demo Mode</span>
              </div>
            )}
          </div>
        </div>

        {/* Backend Status Banner */}
        {!backendConnected && (
          <div className="px-6 py-3 bg-amber-500/10 border-b border-amber-500/20">
            <p className="text-xs text-amber-400">
              ℹ️ Backend not connected. Job detection works, but Auto Apply requires backend setup.
            </p>
          </div>
        )}

        {/* Current Job */}
        {currentJob ? (
          <div className="px-6 py-4 border-b border-white/10">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <Briefcase className="w-5 h-5 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-white truncate mb-1">
                  {currentJob.title}
                </h3>
                <p className="text-sm text-slate-400 truncate">{currentJob.company}</p>
                <p className="text-xs text-slate-500 mt-1">{currentJob.location}</p>
              </div>
            </div>

            <button
              onClick={handleAutoApply}
              disabled={isProcessing || !backendConnected}
              className="w-full mt-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-slate-700 disabled:to-slate-700 text-slate-950 disabled:text-slate-500 font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:shadow-none"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : !backendConnected ? (
                <>
                  <WifiOff className="w-4 h-4" />
                  Backend Required
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Auto Apply
                </>
              )}
            </button>
            {!backendConnected && (
              <p className="text-xs text-center text-slate-500 mt-2">
                See INSTALLATION.md for backend setup
              </p>
            )}
          </div>
        ) : (
          <div className="px-6 py-8 border-b border-white/10">
            <div className="text-center">
              <div className="w-16 h-16 bg-slate-800/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-8 h-8 text-slate-600" />
              </div>
              <p className="text-slate-400 text-sm">
                Navigate to a job listing to start
              </p>
              <p className="text-slate-600 text-xs mt-2">
                Supported: LinkedIn, Naukri, Indeed
              </p>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="px-6 py-4 flex-1">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            Application Stats {!backendConnected && '(Requires Backend)'}
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon={Clock}
              label="Pending"
              value={backendConnected ? stats.pending : '-'}
              color="text-amber-400"
              bgColor="bg-amber-500/10"
            />
            <StatCard
              icon={CheckCircle2}
              label="Submitted"
              value={backendConnected ? stats.submitted : '-'}
              color="text-emerald-400"
              bgColor="bg-emerald-500/10"
            />
            <StatCard
              icon={Briefcase}
              label="Interviewing"
              value={backendConnected ? stats.interviewing : '-'}
              color="text-blue-400"
              bgColor="bg-blue-500/10"
            />
            <StatCard
              icon={Zap}
              label="Total"
              value={backendConnected ? stats.totalApplications : '-'}
              color="text-purple-400"
              bgColor="bg-purple-500/10"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10">
          {backendConnected ? (
            <button
              onClick={() => chrome.tabs.create({ url: 'http://localhost:3000/dashboard' })}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
            >
              Open Dashboard
            </button>
          ) : (
            <button
              onClick={() => chrome.tabs.create({ url: 'https://github.com/yourusername/job-hunter-backend' })}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
            >
              Setup Backend Server
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
  bgColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, label, value, color, bgColor }) => {
  return (
    <div className={`${bgColor} rounded-xl p-3 border border-white/5`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${color}`} />
        <span className="text-xs text-slate-400">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
};

export default App;
