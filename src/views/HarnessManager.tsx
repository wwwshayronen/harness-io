import React, { useState, useEffect } from 'react';
import { Cpu, Plus, Sliders, Play, Trash2, ArrowRight } from 'lucide-react';
import { Harness } from '../db/types';
import { getHarnesses, deleteHarness, saveHarness } from '../db/index';

interface HarnessManagerProps {
  onViewChange: (view: string) => void;
  setSelectedHarnessId: (id: string) => void;
}

export const HarnessManager: React.FC<HarnessManagerProps> = ({ onViewChange, setSelectedHarnessId }) => {
  const [harnesses, setHarnesses] = useState<Harness[]>([]);

  useEffect(() => {
    const loadHarnesses = async () => {
      const list = await getHarnesses();
      setHarnesses(list);
    };
    loadHarnesses();
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this custom harness?')) {
      await deleteHarness(id);
      const list = await getHarnesses();
      setHarnesses(list);
    }
  };

  const handleCreateNew = async () => {
    const name = prompt('Enter a name for your custom harness:');
    if (!name) return;

    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newHarness: Harness = {
      id,
      teamId: 'team-alpha',
      name,
      description: 'A newly created custom model harness waiting for prompt instructions and specifications.',
      model: 'gemini-2.5-flash',
      systemInstruction: 'You are an AI assistant wrapped inside a custom harness. Be concise, clear, and helpful.',
      temperature: 0.3,
      maxTokens: 2048,
      fewShotExamples: [],
      variables: [],
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      qualityScore: 50,
      attributes: {
        accuracy: 50,
        speed: 80,
        efficiency: 75,
        creativity: 30
      }
    };

    await saveHarness(newHarness);
    const list = await getHarnesses();
    setHarnesses(list);
    setSelectedHarnessId(newHarness.id);
    onViewChange('harness-editor');
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="title-group">
          <h1>Agent Harnesses</h1>
          <p>Deploy, customize, and audit prompt rules mapped to target language models.</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreateNew}>
          <Plus size={18} />
          Create Harness
        </button>
      </div>

      <div className="harness-grid">
        {harnesses.map((h) => (
          <div 
            key={h.id} 
            className="harness-card"
            onClick={() => {
              setSelectedHarnessId(h.id);
              onViewChange('harness-editor');
            }}
            style={{ cursor: 'pointer' }}
          >
            <div className="harness-card-header">
              <div className="harness-title-group">
                <h3>{h.name}</h3>
                <span className="harness-model-tag">{h.model}</span>
              </div>
              <div className="quality-badge" title="Overall Harness Quality Score">
                {h.qualityScore}
              </div>
            </div>

            <p className="harness-description">{h.description}</p>

            <div className="harness-metrics">
              <div className="harness-metric-item">
                <span className="lbl">Accuracy</span>
                <span className="val text-emerald">{h.attributes.accuracy}%</span>
              </div>
              <div className="harness-metric-item">
                <span className="lbl">Agility</span>
                <span className="val text-cyan">{h.attributes.speed}%</span>
              </div>
              <div className="harness-metric-item">
                <span className="lbl">Efficiency</span>
                <span className="val text-violet">{h.attributes.efficiency}%</span>
              </div>
              <div className="harness-metric-item">
                <span className="lbl">Version</span>
                <span className="val text-amber">v{h.version}</span>
              </div>
            </div>

            <div className="harness-card-actions">
              <button 
                className="btn btn-secondary" 
                style={{ flexGrow: 1, padding: '8px 12px', fontSize: '0.8rem' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedHarnessId(h.id);
                  onViewChange('harness-editor');
                }}
              >
                <Sliders size={14} />
                Configure
              </button>
              <button 
                className="btn btn-outline-cyan"
                style={{ padding: '8px 12px', fontSize: '0.8rem' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedHarnessId(h.id);
                  onViewChange('playground');
                }}
              >
                <Play size={14} />
                Test
              </button>
              <button 
                className="btn btn-danger"
                style={{ padding: '8px' }}
                onClick={(e) => handleDelete(h.id, e)}
                title="Delete Harness"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {/* Empty Dashed Card for creation */}
        <div 
          className="harness-card"
          onClick={handleCreateNew}
          style={{
            borderStyle: 'dashed',
            borderColor: 'rgba(255, 255, 255, 0.15)',
            background: 'rgba(255, 255, 255, 0.01)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            minHeight: '260px',
            textAlign: 'center'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: 'rgba(0, 242, 254, 0.08)',
              border: '1px solid rgba(0, 242, 254, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#00f2fe',
              boxShadow: '0 0 15px rgba(0, 242, 254, 0.05)'
            }}>
              <Plus size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f3f4f6', margin: '0 0 4px 0' }}>Build New Custom Harness</h3>
              <p style={{ fontSize: '0.8rem', color: '#6b7280', margin: 0, maxWidth: '220px' }}>
                Define your rules, seed templates and connect to top AI systems.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
export default HarnessManager;
