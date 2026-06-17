import React, { useState, useEffect } from 'react';
import { History, Search, ThumbsUp, ThumbsDown, Filter, Calendar, Cpu, ArrowUpRight } from 'lucide-react';
import { AgentLog, Harness } from '../db/types';
import { getLogs, getHarnesses, updateLogRating } from '../db/index';

export const LogsViewer: React.FC = () => {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  
  // Selection
  const [selectedLog, setSelectedLog] = useState<AgentLog | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterHarness, setFilterHarness] = useState('all');
  const [filterRating, setFilterRating] = useState('all');
  const [filterSource, setFilterSource] = useState('all');

  // Rating editing state
  const [feedback, setFeedback] = useState('');
  const [isSavingRating, setIsSavingRating] = useState(false);

  // Toggle raw trace view
  const [showRawPrompt, setShowRawPrompt] = useState(false);

  useEffect(() => {
    const loadLogs = async () => {
      const lList = await getLogs();
      const hList = await getHarnesses();
      setLogs(lList);
      setHarnesses(hList);
      if (lList.length > 0) {
        setSelectedLog(lList[0]);
        setFeedback(lList[0].userFeedback || '');
      }
    };
    loadLogs();
  }, []);

  const handleSelectLog = (log: AgentLog) => {
    setSelectedLog(log);
    setFeedback(log.userFeedback || '');
    setShowRawPrompt(false);
  };

  const handleSaveRating = async (rating: 'good' | 'bad') => {
    if (!selectedLog) return;
    setIsSavingRating(true);
    await updateLogRating(selectedLog.id, rating, feedback);
    
    // Refresh log list
    const updatedLogs = await getLogs();
    setLogs(updatedLogs);
    
    // Refresh selected log display
    const updatedSelected = updatedLogs.find(l => l.id === selectedLog.id);
    if (updatedSelected) {
      setSelectedLog(updatedSelected);
    }
    setIsSavingRating(false);
    alert(`Rating updated to [${rating.toUpperCase()}]!`);
  };

  // Filter logic
  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.prompt.toLowerCase().includes(search.toLowerCase()) || 
                          log.response.toLowerCase().includes(search.toLowerCase());
    
    const matchesHarness = filterHarness === 'all' || log.harnessId === filterHarness;
    const matchesRating = filterRating === 'all' || log.rating === filterRating;
    const matchesSource = filterSource === 'all' || log.clientSource === filterSource;

    return matchesSearch && matchesHarness && matchesRating && matchesSource;
  });

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="title-group">
          <h1>Observability Logs</h1>
          <p>Inspect compiled traces, evaluate model responses, and audit prompt structures.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '24px', height: 'calc(100vh - 180px)' }}>
        
        {/* Left Side: Filter and Timeline List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minHeight: 0 }}>
          <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            
            {/* Search */}
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '0 10px' }}>
              <Search size={16} className="text-muted" />
              <input 
                type="text" 
                placeholder="Search queries or responses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  border: 'none', background: 'none', color: '#f3f4f6', padding: '10px 8px', width: '100%', fontSize: '0.85rem', outline: 'none'
                }}
              />
            </div>

            {/* Filter selectors */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <select 
                value={filterHarness} 
                onChange={(e) => setFilterHarness(e.target.value)}
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: '#9ca3af', padding: '6px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
              >
                <option value="all">All Harnesses</option>
                {harnesses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>

              <select 
                value={filterRating} 
                onChange={(e) => setFilterRating(e.target.value)}
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: '#9ca3af', padding: '6px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
              >
                <option value="all">All Ratings</option>
                <option value="good">Good</option>
                <option value="bad">Bad</option>
                <option value="unrated">Unrated</option>
              </select>

              <select 
                value={filterSource} 
                onChange={(e) => setFilterSource(e.target.value)}
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: '#9ca3af', padding: '6px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
              >
                <option value="all">All Sources</option>
                <option value="Cursor Bridge">Cursor Bridge</option>
                <option value="Playground">Playground</option>
                <option value="API">API Gateway</option>
              </select>
            </div>
          </div>

          {/* Logs List Area */}
          <div style={{ flexGrow: 1, overflowY: 'auto', paddingRight: '4px' }}>
            {filteredLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280', fontSize: '0.85rem' }}>
                No telemetry logs match filters.
              </div>
            ) : (
              <div className="logs-list">
                {filteredLogs.map((log) => {
                  const isActive = selectedLog?.id === log.id;
                  const h = harnesses.find(ha => ha.id === log.harnessId);
                  return (
                    <div 
                      key={log.id} 
                      onClick={() => handleSelectLog(log)}
                      className={`log-item ${isActive ? 'log-selected' : ''}`}
                    >
                      <div className="log-meta-row">
                        <div className="log-left">
                          <span className="log-source">{log.clientSource}</span>
                          <span className="log-model" style={{ color: isActive ? '#00f2fe' : '' }}>
                            {h?.name || log.harnessId}
                          </span>
                        </div>
                        <div className="log-right">
                          <span>v{log.harnessVersion}</span>
                          <span>•</span>
                          <span className={log.rating === 'good' ? 'text-emerald' : log.rating === 'bad' ? 'text-rose' : 'text-muted'}>
                            {log.rating.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="log-query-preview">
                        {log.prompt}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Log Trace Detail Inspector */}
        <div style={{ overflowY: 'auto', minHeight: 0 }}>
          {selectedLog ? (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '100%' }}>
              
              {/* Header */}
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px' }}>
                <div className="flex-between" style={{ marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Cpu size={16} className="text-cyan" />
                    <span style={{ fontSize: '0.85rem', fontFamily: 'monospace', color: '#6b7280' }}>ID: {selectedLog.id}</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} />
                    {new Date(selectedLog.timestamp).toLocaleString()}
                  </span>
                </div>
                
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{selectedLog.prompt}</h3>
                
                <div style={{ display: 'flex', gap: '24px', marginTop: '12px', fontSize: '0.85rem', color: '#9ca3af' }}>
                  <div>Model Target: <span style={{ color: '#f3f4f6', fontFamily: 'monospace' }}>{selectedLog.model}</span></div>
                  <div>Latency: <span style={{ color: '#f3f4f6', fontFamily: 'monospace' }}>{selectedLog.latencyMs}ms</span></div>
                  <div>Tokens: <span style={{ color: '#f3f4f6', fontFamily: 'monospace' }}>{selectedLog.tokensUsed.total} (p: {selectedLog.tokensUsed.prompt}, c: {selectedLog.tokensUsed.completion})</span></div>
                </div>
              </div>

              {/* View toggle (Raw compiled instructions vs formatted AI output) */}
              <div>
                <div className="flex-between" style={{ marginBottom: '10px' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Compiled Response Trace</h4>
                  <button 
                    onClick={() => setShowRawPrompt(!showRawPrompt)}
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    {showRawPrompt ? 'View Output Text' : 'View Raw Prompt Sent'}
                    <ArrowUpRight size={12} />
                  </button>
                </div>

                {showRawPrompt ? (
                  <div className="code-block-wrapper">
                    <div className="code-block-header">
                      <span>Full system wraps & few-shots sent to LLM</span>
                    </div>
                    <pre style={{ whiteSpace: 'pre-wrap' }}>{selectedLog.rawPromptSent}</pre>
                  </div>
                ) : (
                  <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '8px', padding: '16px', color: '#cbd5e1', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    <div dangerouslySetInnerHTML={{ __html: formatLogsMarkdown(selectedLog.response) }} />
                  </div>
                )}
              </div>

              {/* Quality Audit Rating Panel */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: 0 }}>Harness Quality Audit</h4>
                
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.75rem' }}>Auditor Comments / Expected Behavior Details</label>
                  <textarea 
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Write observations about code correctness, syntax styles, or missing requirements..."
                    style={{ height: '70px', fontSize: '0.8rem' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button 
                    onClick={() => handleSaveRating('good')}
                    disabled={isSavingRating}
                    className={`btn ${selectedLog.rating === 'good' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flexGrow: 1, justifyContent: 'center' }}
                  >
                    <ThumbsUp size={16} />
                    Approve Response (Good)
                  </button>
                  <button 
                    onClick={() => handleSaveRating('bad')}
                    disabled={isSavingRating}
                    className={`btn ${selectedLog.rating === 'bad' ? 'btn-danger' : 'btn-secondary'}`}
                    style={{ flexGrow: 1, justifyContent: 'center' }}
                  >
                    <ThumbsDown size={16} />
                    Flag Failure (Bad)
                  </button>
                </div>
                
                {selectedLog.rating === 'bad' && (
                  <div style={{ background: 'rgba(244, 63, 94, 0.05)', border: '1px dashed rgba(244, 63, 94, 0.2)', borderRadius: '6px', padding: '10px', fontSize: '0.8rem', color: '#f43f5e' }}>
                    ⚠️ Flagged failures serve as training燃料 (evaluation fuel) for prompt optimizations in the Evolution Loop.
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="glass-card flex-center" style={{ height: '100%', color: '#6b7280' }}>
              Select a query log from the timeline to inspect trace outputs.
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

// Help format code blocks inside the log responses
function formatLogsMarkdown(text: string): string {
  let formatted = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  formatted = formatted.replace(/```(tsx|typescript|javascript|python|css)?\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<div class="code-block-wrapper" style="margin: 12px 0;">
      <div class="code-block-header"><span>${lang || 'code'}</span></div>
      <pre style="margin: 0; padding: 12px; font-size: 0.8rem; overflow-x: auto; background: #06090f; color: #cbd5e1;">${code}</pre>
    </div>`;
  });
  return formatted;
}
export default LogsViewer;
