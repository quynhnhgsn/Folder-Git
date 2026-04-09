import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Key, Eye, EyeOff, CheckCircle2, XCircle, Loader2, Sparkles, Shield } from 'lucide-react';
import toast from 'react-hot-toast';

const API_KEY_STORAGE = 'art_director_api_key';
const API_URL = 'http://localhost:3001';

export function getApiKey(): string {
  return localStorage.getItem(API_KEY_STORAGE) || '';
}

export function setApiKey(key: string) {
  if (key) {
    localStorage.setItem(API_KEY_STORAGE, key);
  } else {
    localStorage.removeItem(API_KEY_STORAGE);
  }
}

export default function Settings() {
  const [apiKey, setApiKeyState] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<'none' | 'valid' | 'invalid' | 'no-server'>('none');

  useEffect(() => {
    setApiKeyState(getApiKey());
    // Auto-check if key exists
    const saved = getApiKey();
    if (saved) {
      checkConnection(saved);
    }
  }, []);

  const checkConnection = async (key: string) => {
    setTesting(true);
    setStatus('none');
    try {
      const res = await fetch(`${API_URL}/api/health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key }),
      });
      if (res.ok) {
        setStatus('valid');
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.error?.includes('API key')) {
          setStatus('invalid');
        } else {
          setStatus('invalid');
        }
      }
    } catch {
      setStatus('no-server');
    }
    setTesting(false);
  };

  const handleSave = () => {
    const trimmed = apiKey.trim();
    setApiKey(trimmed);
    setApiKeyState(trimmed);
    if (trimmed) {
      toast.success('API key saved!');
      checkConnection(trimmed);
    } else {
      toast.success('API key removed');
      setStatus('none');
    }
  };

  const handleTest = () => {
    if (!apiKey.trim()) {
      toast.error('Enter an API key first');
      return;
    }
    checkConnection(apiKey.trim());
  };

  const maskKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 12) return '****';
    return key.slice(0, 7) + '...' + key.slice(-4);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="text-slate-500 mt-1">Configure AI connection for artwork review</p>
      </div>

      {/* API Key Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6 lg:p-8 space-y-6 bg-white/[0.03] border border-white/[0.06]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-cyan/20 to-accent-purple/20 flex items-center justify-center">
            <Key size={20} className="text-accent-cyan" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Claude API Key</h2>
            <p className="text-xs text-slate-500">Required for AI-powered artwork review</p>
          </div>
        </div>

        {/* Input */}
        <div className="space-y-3">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => { setApiKeyState(e.target.value); setStatus('none'); }}
              placeholder="sk-ant-api03-..."
              className="w-full px-4 py-3.5 pr-12 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white font-mono text-sm
                placeholder:text-slate-600 focus:outline-none focus:border-accent-cyan/50 focus:ring-1 focus:ring-accent-cyan/30 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {/* Status indicator */}
          {status !== 'none' && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
                status === 'valid'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : status === 'invalid'
                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}
            >
              {status === 'valid' && <><CheckCircle2 size={14} /> API key is valid — AI review ready!</>}
              {status === 'invalid' && <><XCircle size={14} /> Invalid API key. Check and try again.</>}
              {status === 'no-server' && <><XCircle size={14} /> Cannot connect to server. Make sure server is running on port 3001.</>}
            </motion.div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white
                bg-gradient-to-r from-accent-cyan to-accent-purple hover:opacity-90 transition-opacity"
            >
              <Key size={16} />
              Save Key
            </button>
            <button
              onClick={handleTest}
              disabled={testing || !apiKey.trim()}
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium
                bg-white/[0.04] text-slate-300 border border-white/[0.08] hover:bg-white/[0.06] transition-all
                disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {testing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Sparkles size={16} />
              )}
              Test Connection
            </button>
          </div>
        </div>
      </motion.div>

      {/* How it works */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl p-6 lg:p-8 space-y-4 bg-white/[0.03] border border-white/[0.06]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-purple/20 to-accent-pink/20 flex items-center justify-center">
            <Sparkles size={20} className="text-accent-purple" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">How AI Review Works</h2>
          </div>
        </div>

        <div className="space-y-3 text-sm text-slate-400">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02]">
            <span className="text-accent-cyan font-bold mt-0.5">1</span>
            <p>Upload artwork and select a project with style guide references</p>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02]">
            <span className="text-accent-purple font-bold mt-0.5">2</span>
            <p>AI reads your artwork + style guide images + art direction guidelines</p>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02]">
            <span className="text-accent-pink font-bold mt-0.5">3</span>
            <p>AI reviews like a Senior Art Director — scoring, issues with severity, strengths, and actionable suggestions</p>
          </div>
        </div>
      </motion.div>

      {/* Security note */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]"
      >
        <Shield size={16} className="text-slate-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-500 leading-relaxed">
          <p>API key is stored locally in your browser and sent to the review server on localhost only. It is never shared with third parties.</p>
        </div>
      </motion.div>
    </div>
  );
}
