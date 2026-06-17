import React, { useState } from 'react';
import { Terminal, Copy, Check, ExternalLink, HelpCircle, Code } from 'lucide-react';
import { Team } from '../db/types';

interface BridgeSettingsProps {
  activeTeam: Team | null;
}

export const BridgeSettings: React.FC<BridgeSettingsProps> = ({ activeTeam }) => {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [activeTab, setActiveTab] = useState<'cursor' | 'continue' | 'curl'>('cursor');

  const apiKey = activeTeam?.apiKey || 'hio_live_default_key_placeholder';
  const proxyUrl = 'http://localhost:3000/v1';

  const handleCopyKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(proxyUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const continueJson = `{
  "models": [
    {
      "title": "React Refactor Expert",
      "provider": "openai",
      "model": "react-refactor-expert",
      "apiBase": "${proxyUrl}",
      "apiKey": "${apiKey}"
    }
  ]
}`;

  const curlSnippet = `curl ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "react-refactor-expert",
    "messages": [{"role": "user", "content": "Write a pure function"}]
  }'`;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="title-group">
          <h1>Bridge Configuration</h1>
          <p>Expose custom harnesses through our OpenAI-compatible proxy gateway to connect tools like Cursor and VS Code.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '24px' }}>
        
        {/* Left Column: API Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card">
            <h2 className="card-title">
              <Terminal size={18} className="text-cyan" />
              API Bridge Credentials
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '20px' }}>
              Use these endpoint fields inside your IDE settings to route AI coding queries through your harness.
            </p>

            {/* Base URL */}
            <div className="form-group">
              <label>API Base URL</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  value={proxyUrl} 
                  readOnly 
                  style={{ flexGrow: 1, fontFamily: 'monospace', fontSize: '0.85rem' }} 
                />
                <button className="btn btn-secondary" onClick={handleCopyUrl} style={{ padding: '12px' }}>
                  {copiedUrl ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            {/* API Key */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Team API Key</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  value={apiKey} 
                  readOnly 
                  style={{ flexGrow: 1, fontFamily: 'monospace', fontSize: '0.85rem' }} 
                />
                <button className="btn btn-secondary" onClick={handleCopyKey} style={{ padding: '12px' }}>
                  {copiedKey ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ background: 'rgba(0, 242, 254, 0.02)', borderColor: 'rgba(0, 242, 254, 0.1)' }}>
            <h3 className="card-title" style={{ fontSize: '0.95rem' }}>
              <HelpCircle size={16} className="text-cyan" />
              How the Proxy Works
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#9ca3af', lineHeight: '1.6', margin: 0 }}>
              The local Express server (`scripts/bridge.js`) listens for standard OpenAI chat API requests. 
              By setting the model parameter inside your editor to your custom harness name (e.g. `react-refactor-expert`), 
              the proxy automatically parses your query, wraps it with your harness instructions and few-shots, 
              fetches the response from the famous target AI model, streams the reply back, and logs telemetry!
            </p>
          </div>
        </div>

        {/* Right Column: IDE Integration Guides */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 className="card-title">
            <Code size={18} className="text-violet" />
            Integration Guides
          </h2>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', gap: '16px' }}>
            <button 
              onClick={() => setActiveTab('cursor')}
              style={{
                background: 'none', border: 'none', padding: '10px 16px', color: activeTab === 'cursor' ? '#00f2fe' : '#9ca3af',
                borderBottom: activeTab === 'cursor' ? '2px solid #00f2fe' : 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem'
              }}
            >
              Cursor IDE
            </button>
            <button 
              onClick={() => setActiveTab('continue')}
              style={{
                background: 'none', border: 'none', padding: '10px 16px', color: activeTab === 'continue' ? '#00f2fe' : '#9ca3af',
                borderBottom: activeTab === 'continue' ? '2px solid #00f2fe' : 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem'
              }}
            >
              VS Code (Continue)
            </button>
            <button 
              onClick={() => setActiveTab('curl')}
              style={{
                background: 'none', border: 'none', padding: '10px 16px', color: activeTab === 'curl' ? '#00f2fe' : '#9ca3af',
                borderBottom: activeTab === 'curl' ? '2px solid #00f2fe' : 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem'
              }}
            >
              cURL / Node SDK
            </button>
          </div>

          {/* Tab Contents */}
          <div style={{ flexGrow: 1 }}>
            {activeTab === 'cursor' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.9rem', lineHeight: '1.6' }}>
                <p style={{ color: '#9ca3af', margin: 0 }}>Configure Cursor to route code generation directly through your custom prompt harness:</p>
                <ol style={{ paddingLeft: '20px', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <li>Open <strong>Cursor Settings</strong> (Ctrl/Cmd + ,) and navigate to <strong>Models</strong> settings.</li>
                  <li>Scroll down to <strong>OpenAI API Key</strong> section.</li>
                  <li>Click <strong>Override Base URL</strong> and enter: <code style={{ color: '#00f2fe', background: 'rgba(0,242,254,0.06)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>{proxyUrl}</code></li>
                  <li>Enter your Team API Key: <code style={{ color: '#8a2be2', background: 'rgba(138,43,226,0.06)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>{apiKey.slice(0, 12)}...</code> inside the password key input.</li>
                  <li>Under <strong>Models List</strong>, click "+ Add Model", type your Harness ID: <code style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>react-refactor-expert</code> (or another active ID), and ensure it is checked.</li>
                  <li>Turn off baseline GPT-4/Claude models to ensure queries execute through your custom harness.</li>
                </ol>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '0.8rem', color: '#9ca3af', marginTop: '10px' }}>
                  💡 <strong>Tip:</strong> Ensure the local bridge script is running in your terminal terminal node: <code style={{ fontFamily: 'monospace' }}>npm run bridge</code>.
                </div>
              </div>
            )}

            {activeTab === 'continue' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ color: '#9ca3af', margin: 0, fontSize: '0.9rem' }}>Add your custom harness inside Continue's config block:</p>
                <div className="code-block-wrapper">
                  <div className="code-block-header">
                    <span>~/.continue/config.json</span>
                  </div>
                  <pre style={{ margin: 0 }}>{continueJson}</pre>
                </div>
              </div>
            )}

            {activeTab === 'curl' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ color: '#9ca3af', margin: 0, fontSize: '0.9rem' }}>Integrate custom harnesses into your backend services using HTTP cURL triggers:</p>
                <div className="code-block-wrapper">
                  <div className="code-block-header">
                    <span>Shell Terminal Command</span>
                  </div>
                  <pre style={{ margin: 0, overflowX: 'auto' }}>{curlSnippet}</pre>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
export default BridgeSettings;
