import React, { useState, useEffect } from 'react';
import { Cpu, History, Clock, FileText, CheckCircle2, Circle, ArrowRight, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Harness, AgentLog, IntegrationMilestone } from '../db/types';
import { getHarnesses, getLogs, getMilestones, completeMilestone, updateLogRating } from '../db/index';
import PerformanceMeter from '../components/PerformanceMeter';

interface DashboardProps {
  onViewChange: (view: string) => void;
  setSelectedHarnessId: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onViewChange, setSelectedHarnessId }) => {
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [milestones, setMilestones] = useState<IntegrationMilestone[]>([]);
  const [stats, setStats] = useState({
    totalRequests: 0,
    avgLatency: 0,
    avgTokens: 0,
    qualityScore: 0
  });

  useEffect(() => {
    const loadData = async () => {
      const hList = await getHarnesses();
      const lList = await getLogs();
      const mList = await getMilestones();
      setHarnesses(hList);
      setLogs(lList);
      setMilestones(mList);

      // Compute statistics
      if (lList.length > 0) {
        const totalReq = lList.length;
        const totalLat = lList.reduce((acc, log) => acc + log.latencyMs, 0);
        const totalTok = lList.reduce((acc, log) => acc + log.tokensUsed.total, 0);
        const avgLat = Math.round(totalLat / totalReq);
        const avgTok = Math.round(totalTok / totalReq);
        
        // Calculate average Quality Score
        const avgQS = hList.length > 0 
          ? Math.round(hList.reduce((acc, h) => acc + h.qualityScore, 0) / hList.length) 
          : 0;

        setStats({
          totalRequests: totalReq,
          avgLatency: avgLat,
          avgTokens: avgTok,
          qualityScore: avgQS
        });
      }
    };
    loadData();
  }, []);

  const handleMilestoneToggle = async (id: string, completed: boolean) => {
    if (!completed) {
      await completeMilestone(id);
      const updated = await getMilestones();
      setMilestones(updated);
    }
  };

  const handleQuickRate = async (id: string, rating: 'good' | 'bad') => {
    await updateLogRating(id, rating);
    const updated = await getLogs();
    setLogs(updated);
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="title-group">
          <h1>Engineering Console</h1>
          <p>Real-time analytics and quality control metrics for your AI agent harnesses.</p>
        </div>
      </div>

      {/* High Level Metrics Panel */}
      <div className="metrics-row">
        <div className="metric-card metric-cyan">
          <div className="metric-header">
            <span>Total Requests</span>
            <FileText size={16} className="text-cyan" />
          </div>
          <div className="metric-value">
            {stats.totalRequests}
            <span className="unit">calls</span>
          </div>
          <div className="metric-trend trend-up">
            <span>+12.4% vs last week</span>
          </div>
        </div>

        <div className="metric-card metric-violet">
          <div className="metric-header">
            <span>Average Latency</span>
            <Clock size={16} className="text-violet" />
          </div>
          <div className="metric-value">
            {stats.avgLatency}
            <span className="unit">ms</span>
          </div>
          <div className="metric-trend trend-down">
            <span>-4.2% optimization index</span>
          </div>
        </div>

        <div className="metric-card metric-emerald">
          <div className="metric-header">
            <span>Token Economy</span>
            <History size={16} className="text-emerald" />
          </div>
          <div className="metric-value">
            {stats.avgTokens}
            <span className="unit">tokens/req</span>
          </div>
          <div className="metric-trend trend-up">
            <span>-15% cost optimization</span>
          </div>
        </div>

        <div className="metric-card metric-amber">
          <div className="metric-header">
            <span>Average Quality Score</span>
            <Cpu size={16} className="text-amber" />
          </div>
          <div className="metric-value">
            {stats.qualityScore}
            <span className="unit">QS</span>
          </div>
          <div className="metric-trend trend-up">
            <span>+3 pts this version</span>
          </div>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="dashboard-grid">
        {/* Left Side: Harness Performance & Log Ticker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Harness Performance Board */}
          <div className="glass-card">
            <h2 className="card-title">
              <Cpu size={18} className="text-cyan" />
              Active Harness Performance Indices
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {harnesses.map((h) => (
                <div key={h.id} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 4px 0' }}>{h.name}</h3>
                    <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#00f2fe' }}>v{h.version} • {h.model}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <PerformanceMeter label="Accuracy" value={h.attributes.accuracy} color="emerald" />
                    <PerformanceMeter label="Cost Index" value={h.attributes.efficiency} color="violet" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Logs Ticker */}
          <div className="glass-card">
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h2 className="card-title" style={{ margin: 0 }}>
                <History size={18} className="text-violet" />
                Live Feed & Quality Controls
              </h2>
              <button 
                onClick={() => onViewChange('logs')}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Inspect Traces
                <ArrowRight size={14} />
              </button>
            </div>
            
            <div className="logs-list">
              {logs.slice(0, 3).map((log) => {
                const harness = harnesses.find(h => h.id === log.harnessId);
                return (
                  <div key={log.id} className="log-item" style={{ cursor: 'default' }}>
                    <div className="log-meta-row">
                      <div className="log-left">
                        <span className="log-source">{log.clientSource}</span>
                        <span className="log-model">{harness?.name || log.harnessId} (v{log.harnessVersion})</span>
                      </div>
                      <div className="log-right">
                        <span>{log.latencyMs}ms</span>
                        <span>•</span>
                        <span>{log.tokensUsed.total} tokens</span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
                      <div style={{ flexGrow: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f3f4f6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          "{log.prompt}"
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {log.response.replace(/```[a-z]*\n?/gi, '')}
                        </div>
                      </div>
                      
                      {/* Interactive rate controls */}
                      <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                        <button
                          onClick={() => handleQuickRate(log.id, 'good')}
                          className={`btn ${log.rating === 'good' ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '6px', borderRadius: '6px' }}
                          title="Thumbs Up"
                        >
                          <ThumbsUp size={14} className={log.rating === 'good' ? 'text-bg' : 'text-emerald'} />
                        </button>
                        <button
                          onClick={() => handleQuickRate(log.id, 'bad')}
                          className={`btn ${log.rating === 'bad' ? 'btn-danger' : 'btn-secondary'}`}
                          style={{ padding: '6px', borderRadius: '6px' }}
                          title="Thumbs Down"
                        >
                          <ThumbsDown size={14} className={log.rating === 'bad' ? 'text-bg' : 'text-rose'} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Side: Milestones */}
        <div>
          <div className="glass-card" style={{ height: '100%' }}>
            <h2 className="card-title">
              <CheckCircle2 size={18} className="text-emerald" />
              Onboarding Checklist
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '20px' }}>
              Complete milestones to unlock full platform optimization power.
            </p>
            
            <div className="milestones-list">
              {milestones.map((m) => (
                <div 
                  key={m.id} 
                  className={`milestone-item ${m.completed ? 'completed' : ''}`}
                  onClick={() => handleMilestoneToggle(m.id, m.completed)}
                  style={{ cursor: m.completed ? 'default' : 'pointer' }}
                >
                  <div className="milestone-icon">
                    {m.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </div>
                  <div className="milestone-details">
                    <span className="milestone-title">{m.title}</span>
                    <span className="milestone-desc">{m.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
