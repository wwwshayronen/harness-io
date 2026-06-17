import React, { useState, useEffect } from 'react';
import { Cpu, ArrowLeft, Save, Plus, Trash2, HelpCircle } from 'lucide-react';
import { Harness } from '../db/types';
import { getHarnesses, saveHarness } from '../db/index';

interface HarnessEditorProps {
  harnessId: string;
  onViewChange: (view: string) => void;
}

export const HarnessEditor: React.FC<HarnessEditorProps> = ({ harnessId, onViewChange }) => {
  const [harness, setHarness] = useState<Harness | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [model, setModel] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [temperature, setTemperature] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [fewShotExamples, setFewShotExamples] = useState<{ input: string; output: string }[]>([]);
  
  // Few-Shot additions
  const [newInput, setNewInput] = useState('');
  const [newOutput, setNewOutput] = useState('');

  useEffect(() => {
    const loadHarness = async () => {
      const list = await getHarnesses();
      const item = list.find(h => h.id === harnessId);
      if (item) {
        setHarness(item);
        setName(item.name);
        setDescription(item.description);
        setModel(item.model);
        setSystemInstruction(item.systemInstruction);
        setTemperature(item.temperature);
        setMaxTokens(item.maxTokens);
        setFewShotExamples(item.fewShotExamples || []);
      }
    };
    loadHarness();
  }, [harnessId]);

  const handleAddExample = () => {
    if (!newInput.trim() || !newOutput.trim()) return;
    setFewShotExamples([...fewShotExamples, { input: newInput, output: newOutput }]);
    setNewInput('');
    setNewOutput('');
  };

  const handleRemoveExample = (idx: number) => {
    setFewShotExamples(fewShotExamples.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!harness) return;

    // Detect if system instruction changed, which triggers version increment
    const isInstructionChanged = systemInstruction.trim() !== harness.systemInstruction.trim();
    const nextVersion = isInstructionChanged ? harness.version + 1 : harness.version;

    // Recalculate temperature indicator attribute
    const creativity = Math.round(temperature * 100);

    const updated: Harness = {
      ...harness,
      name,
      description,
      model,
      systemInstruction,
      temperature,
      maxTokens,
      fewShotExamples,
      version: nextVersion,
      updatedAt: Date.now(),
      attributes: {
        ...harness.attributes,
        creativity
      }
    };

    await saveHarness(updated);
    alert(`Harness saved successfully! ${isInstructionChanged ? `Bumped to version v${nextVersion}.` : ''}`);
    onViewChange('harnesses');
  };

  if (!harness) {
    return <div className="text-center mt-24">Loading custom harness data...</div>;
  }

  return (
    <div className="fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-secondary" style={{ padding: '8px' }} onClick={() => onViewChange('harnesses')}>
            <ArrowLeft size={16} />
          </button>
          <div className="title-group">
            <h1>Configure: {harness.name}</h1>
            <p>Customize system rules, seed few-shots, and select core model endpoints.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={18} />
          Save Changes
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '24px' }}>
        {/* Left Side: Parameters Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card">
            <h2 className="card-title">
              <SlidersIcon size={18} className="text-cyan" />
              Execution Parameters
            </h2>

            <div className="form-group">
              <label>Harness Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Description</label>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Famous Model Link</label>
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default)</option>
                <option value="gemini-2.5-pro">Gemini 2.5 Pro (High Reasoning)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                <option value="gpt-4o">GPT-4o</option>
              </select>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label>Temperature</label>
                <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#00f2fe' }}>{temperature}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1.2" 
                step="0.05"
                value={temperature} 
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                style={{ cursor: 'pointer', width: '100%' }}
              />
              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                Lower values yield focused, deterministic code. Higher values yield creative variation.
              </span>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Max Return Tokens</label>
              <input type="number" value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value))} />
            </div>
          </div>
        </div>

        {/* Right Side: System Prompt & Few-Shots */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* System Instruction */}
          <div className="glass-card">
            <h2 className="card-title">
              <Cpu size={18} className="text-violet" />
              System Instructions
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '12px' }}>
              Define the AI agent's personality, boundary parameters, and syntax rules. Bumps harness version on change.
            </p>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <textarea 
                value={systemInstruction} 
                onChange={(e) => setSystemInstruction(e.target.value)} 
                placeholder="Enter system prompt instruction directives here..."
                style={{ height: '200px' }}
              />
            </div>
          </div>

          {/* Few-Shot Context */}
          <div className="glass-card">
            <h2 className="card-title">
              <Plus size={18} className="text-emerald" />
              Few-Shot Training Context
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '16px' }}>
              Provide examples of inputs and desired structured outputs. This seeds the model's understanding of formatting.
            </p>

            {/* List existing */}
            {fewShotExamples.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                {fewShotExamples.map((ex, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px', position: 'relative' }}>
                    <button 
                      onClick={() => handleRemoveExample(idx)}
                      style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', color: '#f43f5e', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                    </button>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                      <div>
                        <span style={{ color: '#00f2fe', fontWeight: 600 }}>Input:</span>
                        <pre style={{ whiteSpace: 'pre-wrap', color: '#9ca3af', marginTop: '4px' }}>{ex.input}</pre>
                      </div>
                      <div>
                        <span style={{ color: '#8a2be2', fontWeight: 600 }}>Output:</span>
                        <pre style={{ whiteSpace: 'pre-wrap', color: '#9ca3af', marginTop: '4px' }}>{ex.output}</pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add new example form */}
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '8px', padding: '16px' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px', color: '#f3f4f6' }}>Add Training Pair</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.75rem' }}>Example Query</label>
                  <textarea 
                    value={newInput} 
                    onChange={(e) => setNewInput(e.target.value)} 
                    placeholder="e.g. Write a sum function"
                    style={{ height: '80px', fontSize: '0.8rem' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '0.75rem' }}>Expected Response</label>
                  <textarea 
                    value={newOutput} 
                    onChange={(e) => setNewOutput(e.target.value)} 
                    placeholder="e.g. function sum(a,b) { return a+b; }"
                    style={{ height: '80px', fontSize: '0.8rem' }}
                  />
                </div>
              </div>
              <button className="btn btn-secondary" onClick={handleAddExample} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                <Plus size={14} />
                Inject Training Example
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Internal icon wrapper
const SlidersIcon: React.FC<{ size: number; className: string }> = ({ size, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="2" y1="14" x2="6" y2="14" />
    <line x1="10" y1="8" x2="14" y2="8" />
    <line x1="18" y1="16" x2="22" y2="16" />
  </svg>
);
export default HarnessEditor;
