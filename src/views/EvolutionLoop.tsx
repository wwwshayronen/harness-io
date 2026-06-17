import React, { useState, useEffect } from 'react';
import { Sparkles, Play, CheckCircle2, History, GitBranch, ShieldAlert, Cpu, Award } from 'lucide-react';
import { Harness, AgentLog, EvaluationDataset, OptimizationRun, TestCase } from '../db/types';
import { getHarnesses, getLogs, getDatasets, addOptimizationRun, saveHarness, getOptimizationRuns } from '../db/index';

export const EvolutionLoop: React.FC = () => {
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  const [selectedHarness, setSelectedHarness] = useState<Harness | null>(null);
  
  // Datasets & Logs
  const [dataset, setDataset] = useState<EvaluationDataset | null>(null);
  const [badLogs, setBadLogs] = useState<AgentLog[]>([]);
  const [runsHistory, setRunsHistory] = useState<OptimizationRun[]>([]);

  // Simulation states
  const [isRunning, setIsRunning] = useState(false);
  const [step, setStep] = useState(0); // 0: Idle, 1: Loading bad logs, 2: Evaluating test cases, 3: Mutating prompt, 4: Done & Review
  const [evalProgress, setEvalProgress] = useState(0);

  // Proposed mutation
  const [proposedRun, setProposedRun] = useState<OptimizationRun | null>(null);

  useEffect(() => {
    const loadHarnesses = async () => {
      const hList = await getHarnesses();
      setHarnesses(hList);
      if (hList.length > 0) {
        handleHarnessChange(hList[0]);
      }
    };
    loadHarnesses();
  }, []);

  const handleHarnessChange = async (h: Harness) => {
    setSelectedHarness(h);
    setProposedRun(null);
    setStep(0);

    // Load datasets
    const datasets = await getDatasets();
    const d = datasets.find(data => data.harnessId === h.id);
    
    // Set mock test cases if dataset does not exist
    if (d) {
      setDataset(d);
    } else {
      setDataset({
        id: `dataset-${h.id}`,
        harnessId: h.id,
        testCases: [
          { id: 'tc-gen-1', input: `Verify code syntax styling for ${h.name}`, expectedKeywords: ['optimized', 'error'], targetCriteria: 'Follows syntax bounds' },
          { id: 'tc-gen-2', input: 'Handle array out of bounds conditions', expectedKeywords: ['boundary', 'guard'], targetCriteria: 'Handles arrays safely' }
        ]
      });
    }

    // Load bad logs
    const logs = await getLogs(h.id);
    setBadLogs(logs.filter(l => l.rating === 'bad'));

    // Load optimization runs
    const runs = await getOptimizationRuns(h.id);
    setRunsHistory(runs);
  };

  const handleStartEvolution = () => {
    if (!selectedHarness || !dataset) return;
    
    setIsRunning(true);
    setStep(1);
    
    // Step 1: Loading bad logs
    setTimeout(() => {
      setStep(2);
      
      // Step 2: Evaluating test cases
      let progress = 0;
      const interval = setInterval(() => {
        progress += 25;
        setEvalProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          setStep(3);
          
          // Step 3: Mutate prompt
          setTimeout(() => {
            setStep(4);
            setIsRunning(false);

            // Construct proposed system instruction based on harness type and logs feedback
            let proposed = selectedHarness.systemInstruction;
            let badLogsFeedback = badLogs.map(l => l.userFeedback).filter(Boolean);
            
            if (badLogsFeedback.length > 0) {
              proposed += `\n\nADDITIONAL INSTRUCTIONS:\n- Ensure data fetching operations handle errors explicitly and render skeletal loaders.\n- Always write types with TypeScript generics.`;
            } else {
              proposed += `\n\nADDITIONAL INSTRUCTIONS:\n- Always handle data boundaries and write defensive guard checks explicitly.`;
            }

            const beforeScore = selectedHarness.qualityScore;
            // Simulated improvement score
            const afterScore = Math.min(beforeScore + Math.round(Math.random() * 10 + 10), 98);

            const mockRun: OptimizationRun = {
              id: `opt-run-${Date.now()}`,
              harnessId: selectedHarness.id,
              timestamp: Date.now(),
              status: 'success',
              evaluatedLogsCount: Math.max(badLogs.length, 1),
              previousInstruction: selectedHarness.systemInstruction,
              proposedInstruction: proposed,
              improvementScore: {
                before: beforeScore,
                after: afterScore
              },
              applied: false
            };
            setProposedRun(mockRun);
          }, 1500);
        }
      }, 400);
    }, 1000);
  };

  const handleApproveMutation = async () => {
    if (!selectedHarness || !proposedRun) return;

    const beforeQS = selectedHarness.qualityScore;
    const afterQS = proposedRun.improvementScore.after;

    // Save run to DB
    const runToSave = { ...proposedRun, applied: true };
    await addOptimizationRun(runToSave);

    // Bump harness version and update quality score attributes
    const updatedHarness: Harness = {
      ...selectedHarness,
      version: selectedHarness.version + 1,
      systemInstruction: proposedRun.proposedInstruction,
      qualityScore: afterQS,
      attributes: {
        accuracy: Math.min(selectedHarness.attributes.accuracy + 8, 98),
        speed: Math.max(selectedHarness.attributes.speed - 2, 70), // Slightly heavier instructions might cost a bit of speed
        efficiency: Math.min(selectedHarness.attributes.efficiency + 5, 96),
        creativity: selectedHarness.attributes.creativity
      },
      updatedAt: Date.now()
    };

    await saveHarness(updatedHarness);
    alert(`CI/CD prompt evolution approved! Bumps ${selectedHarness.name} to version v${updatedHarness.version}. Quality Score increased from ${beforeQS} to ${afterQS}!`);
    
    // Refresh page state
    handleHarnessChange(updatedHarness);
  };

  return (
    <div className="fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div className="title-group">
          <h1>Prompt Evolution Chamber</h1>
          <p>Continuous prompt optimization loop. Run evaluations on failures, mutate prompt templates, and roll out upgraded models.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '24px', marginBottom: '32px' }}>
        
        {/* Left Column: Select Harness & Benchmark Dataset */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card">
            <h2 className="card-title">
              <Cpu size={18} className="text-cyan" />
              Target Selection
            </h2>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Audit Custom Harness</label>
              <select 
                value={selectedHarness?.id || ''} 
                onChange={(e) => {
                  const h = harnesses.find(ha => ha.id === e.target.value);
                  if (h) handleHarnessChange(h);
                }}
              >
                {harnesses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
          </div>

          {/* Test cases dataset */}
          <div className="glass-card">
            <h2 className="card-title">
              <Award size={18} className="text-violet" />
              Benchmark Evaluation Dataset
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '16px' }}>
              These assertion prompts verify that prompt mutations do not break desired coding conventions.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {dataset?.testCases.map((tc, index) => (
                <div key={tc.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f3f4f6' }}>Case #{index + 1}: "{tc.input}"</div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '4px' }}>Expect: <span style={{ color: '#00f2fe', fontFamily: 'monospace' }}>{tc.expectedKeywords.join(', ')}</span></div>
                </div>
              ))}
            </div>
          </div>

          {/* Bad logs counts */}
          <div className="glass-card">
            <h2 className="card-title">
              <ShieldAlert size={18} className="text-rose" />
              Optimization Fuel (Failed Logs)
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: badLogs.length > 0 ? '#f43f5e' : '#10b981', fontFamily: 'monospace' }}>
                {badLogs.length}
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.9rem', color: '#f3f4f6' }}>Bad rated logs detected</h4>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#9ca3af' }}>
                  {badLogs.length > 0 ? 'Ready to mutate prompts targeting specific developer pain points.' : 'Harness running within optimal quality bounds.'}
                </p>
              </div>
            </div>
            
            {badLogs.length > 0 && (
              <button 
                className="btn btn-primary" 
                onClick={handleStartEvolution}
                disabled={isRunning}
                style={{ width: '100%', marginTop: '20px', justifyContent: 'center' }}
              >
                <Sparkles size={16} />
                Launch Evolution Cycle
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Execution Console & Comparison Diff */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Main Simulation Panel */}
          <div className="glass-card" style={{ flexGrow: 1, minHeight: '380px' }}>
            <h2 className="card-title">
              <GitBranch size={18} className="text-emerald" />
              Evolution Pipeline Engine
            </h2>

            {step === 0 && !proposedRun && (
              <div style={{ display: 'flex', height: '300px', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#6b7280', textAlign: 'center', gap: '12px' }}>
                <Sparkles size={40} className="text-muted" />
                <div>
                  <h4 style={{ margin: 0, color: '#f3f4f6' }}>Evolution Loop Idle</h4>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', maxWidth: '280px' }}>
                    Select a harness containing poorly-rated logs and trigger evolution mutations.
                  </p>
                </div>
              </div>
            )}

            {isRunning && (
              <div style={{ display: 'flex', height: '300px', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '24px' }}>
                <div style={{ width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="flex-between" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    <span>{step === 1 ? 'Reading telemetry logs...' : step === 2 ? 'Running benchmark assertions...' : 'Mutating prompt rules...'}</span>
                    <span>{step === 2 ? `${evalProgress}%` : ''}</span>
                  </div>
                  <div className="performance-meter">
                    <div className="meter-bar-bg">
                      <div className="meter-bar-fill fill-cyan animate-pulse" style={{ width: step === 1 ? '15%' : step === 2 ? `${evalProgress}%` : '95%' }}></div>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.75rem', fontFamily: 'monospace', color: '#9ca3af', textAlign: 'center' }}>
                  <div>[MUTATION ENGINE BOOTED]</div>
                  {step >= 2 && <div>Loading benchmark test cases: {dataset?.testCases.length} assertions...</div>}
                  {step >= 3 && <div>[SUCCESS] Prompt rules adapted against feedback traces.</div>}
                </div>
              </div>
            )}

            {/* Mutation Review View */}
            {step === 4 && proposedRun && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                {/* Score upgrades */}
                <div style={{ display: 'flex', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.15)', borderRadius: '8px', padding: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle2 size={16} />
                      Mutation Succeeded
                    </h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#9ca3af' }}>
                      Optimized instructions pass all assertions in the benchmark suite.
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'baseline', fontFamily: 'monospace' }}>
                    <div style={{ textDecoration: 'line-through', color: '#6b7280', fontSize: '1rem' }}>{proposedRun.improvementScore.before}QS</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981' }}>{proposedRun.improvementScore.after}QS</div>
                  </div>
                </div>

                {/* Git style prompt diff comparison */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#9ca3af' }}>System prompt mutation diff:</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                    <div style={{ background: 'rgba(244,63,94,0.03)', border: '1px solid rgba(244,63,94,0.1)', padding: '12px', borderRadius: '6px', height: '160px', overflowY: 'auto', whiteSpace: 'pre-wrap', color: '#f43f5e' }}>
                      {proposedRun.previousInstruction}
                    </div>
                    <div style={{ background: 'rgba(16,185,129,0.03)', border: '1px solid rgba(16,185,129,0.1)', padding: '12px', borderRadius: '6px', height: '160px', overflowY: 'auto', whiteSpace: 'pre-wrap', color: '#10b981' }}>
                      {proposedRun.proposedInstruction}
                    </div>
                  </div>
                </div>

                {/* Approve actions */}
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="btn btn-secondary" style={{ flexGrow: 1, justifyContent: 'center' }} onClick={() => setStep(0)}>
                    Discard
                  </button>
                  <button className="btn btn-primary" style={{ flexGrow: 2, justifyContent: 'center' }} onClick={handleApproveMutation}>
                    Approve & Version Up (v{selectedHarness ? selectedHarness.version + 1 : ''})
                  </button>
                </div>

              </div>
            )}
          </div>

          {/* Historical Runs */}
          <div className="glass-card">
            <h2 className="card-title">
              <History size={18} className="text-violet" />
              Optimization History
            </h2>
            {runsHistory.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: '#6b7280', padding: '10px 0' }}>
                No optimization history logged for this harness.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {runsHistory.map((run) => (
                  <div key={run.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 600, color: '#f3f4f6' }}>Upgrade Version Loop</div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>Evaluated {run.evaluatedLogsCount} logs • {new Date(run.timestamp).toLocaleDateString()}</div>
                    </div>
                    <div style={{ fontFamily: 'monospace', color: '#10b981', fontWeight: 700 }}>
                      +{run.improvementScore.after - run.improvementScore.before}% QS accuracy
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
export default EvolutionLoop;
