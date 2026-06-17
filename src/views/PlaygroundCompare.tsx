import React, { useState, useEffect, useRef } from 'react';
import { Cpu, Send, Info, ChevronRight, Zap, RefreshCw } from 'lucide-react';
import { Harness, AgentLog } from '../db/types';
import { getHarnesses, addLog } from '../db/index';

interface PlaygroundCompareProps {
  initialHarnessId: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const PlaygroundCompare: React.FC<PlaygroundCompareProps> = ({ initialHarnessId }) => {
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  const [harnessA, setHarnessA] = useState<Harness | null>(null);
  const [harnessB, setHarnessB] = useState<Harness | null>(null);

  // Chat states
  const [chatA, setChatA] = useState<Message[]>([]);
  const [chatB, setChatB] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  // Run telemetry states
  const [telemetryA, setTelemetryA] = useState({ latency: 0, tokens: 0, cost: 0.0, speedGlow: false });
  const [telemetryB, setTelemetryB] = useState({ latency: 0, tokens: 0, cost: 0.0, speedGlow: false });
  const [winnerMessage, setWinnerMessage] = useState<string | null>(null);

  // Stream refs for scroll locks
  const chatEndARef = useRef<HTMLDivElement | null>(null);
  const chatEndBRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const loadHarnesses = async () => {
      const list = await getHarnesses();
      setHarnesses(list);
      
      const a = list.find(h => h.id === initialHarnessId) || list[0];
      setHarnessA(a || null);
      
      // Default Harness B to the second harness, or baseline assistant
      const b = list.find(h => h.id !== a?.id) || list[0];
      setHarnessB(b || null);
    };
    loadHarnesses();
  }, [initialHarnessId]);

  useEffect(() => {
    chatEndARef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatA]);

  useEffect(() => {
    chatEndBRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatB]);

  // Direct fetch Gemini API if key exists
  const runLiveAPI = async (harness: Harness, query: string): Promise<{ text: string; latency: number; tokens: number }> => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    const start = Date.now();
    
    if (apiKey && apiKey !== 'your-gemini-api-key-here') {
      try {
        // Construct standard prompt wrapping system instruction and few shots
        const fewShotsStr = harness.fewShotExamples.length > 0
          ? harness.fewShotExamples.map(ex => `Input: ${ex.input}\nOutput: ${ex.output}`).join('\n\n') + '\n\n'
          : '';
          
        const promptCompiled = `${harness.systemInstruction}\n\n${fewShotsStr}Input: ${query}\nOutput:`;

        const response = await fetch(`https://generativelink.googleapis.com/v1alpha/models/gemini-pro:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptCompiled }] }],
            generationConfig: {
              temperature: harness.temperature,
              maxOutputTokens: harness.maxTokens
            }
          })
        });

        const data = await response.json();
        const output = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No candidate response returned from Gemini.';
        const latency = Date.now() - start;
        
        // Mock token calculation (average 4 chars per token)
        const promptTokens = Math.round(promptCompiled.length / 4);
        const completionTokens = Math.round(output.length / 4);

        return {
          text: output,
          latency,
          tokens: promptTokens + completionTokens
        };
      } catch (e) {
        console.error('API Call failed, falling back to simulation:', e);
      }
    }

    // High quality simulation fallback (simulates typing speed and generates realistic developer replies)
    return new Promise((resolve) => {
      setTimeout(() => {
        let simulatedReply = '';
        if (query.toLowerCase().includes('refactor')) {
          simulatedReply = `Here is an optimized refactor of the submitted code using ${harness.id === 'react-refactor-expert' ? 'TypeScript functional hooks' : 'clean architectural structures'}:\n\n\`\`\`tsx\nimport React, { useMemo } from 'react';\n\ninterface ComponentProps {\n  title: string;\n  items: string[];\n}\n\nexport const RefactoredView = ({ title, items }: ComponentProps) => {\n  const sortedItems = useMemo(() => [...items].sort(), [items]);\n  return (\n    <div className="card-container">\n      <h3>{title}</h3>\n      <ul>{sortedItems.map(i => <li key={i}>{i}</li>)}</ul>\n    </div>\n  );\n};\n\`\`\``;
        } else {
          simulatedReply = `Successfully processed query inside **${harness.name}**. System instruction parsed version v${harness.version}.\n\nOutput formatting matches few-shot configuration metrics.\n\n\`\`\`javascript\n// Execution block\nconst harness = "${harness.id}";\nconsole.log(\`Running ${harness.model} config\`);\n\`\`\``;
        }

        const latency = Math.round(600 + Math.random() * 800);
        const tokens = Math.round(query.length / 4 + simulatedReply.length / 4);
        resolve({ text: simulatedReply, latency, tokens });
      }, 1200 + Math.random() * 500);
    });
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !harnessA || !harnessB || isRequesting) return;

    const query = inputValue.trim();
    setChatA(prev => [...prev, { role: 'user', content: query }]);
    setChatB(prev => [...prev, { role: 'user', content: query }]);
    setInputValue('');
    setIsRequesting(true);
    setWinnerMessage(null);

    // Set typing indicators
    setChatA(prev => [...prev, { role: 'assistant', content: 'Processing prompt...' }]);
    setChatB(prev => [...prev, { role: 'assistant', content: 'Processing prompt...' }]);

    try {
      const [resA, resB] = await Promise.all([
        runLiveAPI(harnessA, query),
        runLiveAPI(harnessB, query)
      ]);

      // Calculate relative costs
      const costA = parseFloat((resA.tokens * 0.0000015).toFixed(5));
      const costB = parseFloat((resB.tokens * 0.0000015).toFixed(5));

      setTelemetryA({ latency: resA.latency, tokens: resA.tokens, cost: costA, speedGlow: resA.latency < resB.latency });
      setTelemetryB({ latency: resB.latency, tokens: resB.tokens, cost: costB, speedGlow: resB.latency < resA.latency });

      // Declare winner
      const fasterStr = resA.latency < resB.latency ? `${harnessA.name} [FASTER]` : `${harnessB.name} [FASTER]`;
      const diffMs = Math.abs(resA.latency - resB.latency);
      setWinnerMessage(`Duel finished. ${fasterStr} by ${diffMs}ms.`);

      // Update chat bubbles
      setChatA(prev => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'assistant', content: resA.text };
        return copy;
      });

      setChatB(prev => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'assistant', content: resB.text };
        return copy;
      });

      // Write Logs to DB asynchronously
      const logA: AgentLog = {
        id: `log-${Date.now()}-a`,
        teamId: 'team-alpha',
        harnessId: harnessA.id,
        harnessVersion: harnessA.version,
        prompt: query,
        rawPromptSent: `SYSTEM: ${harnessA.systemInstruction}\nUSER: ${query}`,
        response: resA.text,
        model: harnessA.model,
        latencyMs: resA.latency,
        tokensUsed: { prompt: Math.round(query.length/4), completion: Math.round(resA.text.length/4), total: resA.tokens },
        rating: 'unrated',
        clientSource: 'Playground',
        timestamp: Date.now()
      };

      const logB: AgentLog = {
        id: `log-${Date.now()}-b`,
        teamId: 'team-alpha',
        harnessId: harnessB.id,
        harnessVersion: harnessB.version,
        prompt: query,
        rawPromptSent: `SYSTEM: ${harnessB.systemInstruction}\nUSER: ${query}`,
        response: resB.text,
        model: harnessB.model,
        latencyMs: resB.latency,
        tokensUsed: { prompt: Math.round(query.length/4), completion: Math.round(resB.text.length/4), total: resB.tokens },
        rating: 'unrated',
        clientSource: 'Playground',
        timestamp: Date.now() + 10 // small offset
      };

      await addLog(logA);
      await addLog(logB);

    } catch (e) {
      console.error(e);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="fade-in">
      {/* Title */}
      <div className="page-header">
        <div className="title-group">
          <h1>Playground Duel</h1>
          <p>Battle-test prompt harnesses side-by-side to audit performance metrics and output syntax in real-time.</p>
        </div>
      </div>

      <div className="duel-layout">
        {/* Split Screens */}
        <div className="duel-boards">
          
          {/* Harness A Panel */}
          <div className="duel-panel">
            <div className="duel-panel-header">
              <div className="panel-info">
                <Cpu size={16} className="text-cyan" />
                <select 
                  value={harnessA?.id || ''} 
                  onChange={(e) => setHarnessA(harnesses.find(h => h.id === e.target.value) || null)}
                  style={{
                    background: 'none', border: 'none', color: '#f3f4f6', fontWeight: 700, fontSize: '1.05rem', cursor: 'pointer', outline: 'none'
                  }}
                >
                  {harnesses.map(h => (
                    <option key={h.id} value={h.id} style={{ background: '#0b0f17' }}>Harness A: {h.name}</option>
                  ))}
                </select>
              </div>
              <span className="status-badge status-online">v{harnessA?.version}</span>
            </div>

            {/* Chat list */}
            <div className="duel-chat-area">
              {chatA.length === 0 ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '0.85rem' }}>
                  Harness A sandbox awaiting queries.
                </div>
              ) : (
                chatA.map((msg, idx) => (
                  <div key={idx} className={`chat-msg ${msg.role === 'user' ? 'msg-user' : 'msg-agent'}`}>
                    {msg.content.startsWith('Here is') || msg.content.includes('```') ? (
                      <div dangerouslySetInnerHTML={{ __html: formatMarkdownCode(msg.content) }} />
                    ) : (
                      msg.content
                    )}
                  </div>
                ))
              )}
              <div ref={chatEndARef} />
            </div>

            {/* Telemetry */}
            {telemetryA.latency > 0 && (
              <div className={`duel-panel-stats ${telemetryA.speedGlow ? 'text-cyan' : ''}`} style={{ border: telemetryA.speedGlow ? '1px solid rgba(0, 242, 254, 0.2)' : 'none' }}>
                <div>Latency: <span className="stat-val">{telemetryA.latency}ms</span> {telemetryA.speedGlow && <Zap size={10} style={{ display: 'inline' }} />}</div>
                <div>Tokens: <span className="stat-val">{telemetryA.tokens}</span></div>
                <div>Cost: <span className="stat-val">${telemetryA.cost}</span></div>
              </div>
            )}
          </div>

          {/* Harness B Panel */}
          <div className="duel-panel">
            <div className="duel-panel-header">
              <div className="panel-info">
                <Cpu size={16} className="text-violet" />
                <select 
                  value={harnessB?.id || ''} 
                  onChange={(e) => setHarnessB(harnesses.find(h => h.id === e.target.value) || null)}
                  style={{
                    background: 'none', border: 'none', color: '#f3f4f6', fontWeight: 700, fontSize: '1.05rem', cursor: 'pointer', outline: 'none'
                  }}
                >
                  {harnesses.map(h => (
                    <option key={h.id} value={h.id} style={{ background: '#0b0f17' }}>Harness B: {h.name}</option>
                  ))}
                </select>
              </div>
              <span className="status-badge status-online">v{harnessB?.version}</span>
            </div>

            {/* Chat list */}
            <div className="duel-chat-area">
              {chatB.length === 0 ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '0.85rem' }}>
                  Harness B sandbox awaiting queries.
                </div>
              ) : (
                chatB.map((msg, idx) => (
                  <div key={idx} className={`chat-msg ${msg.role === 'user' ? 'msg-user' : 'msg-agent'}`}>
                    {msg.content.startsWith('Here is') || msg.content.includes('```') ? (
                      <div dangerouslySetInnerHTML={{ __html: formatMarkdownCode(msg.content) }} />
                    ) : (
                      msg.content
                    )}
                  </div>
                ))
              )}
              <div ref={chatEndBRef} />
            </div>

            {/* Telemetry */}
            {telemetryB.latency > 0 && (
              <div className={`duel-panel-stats ${telemetryB.speedGlow ? 'text-violet' : ''}`} style={{ border: telemetryB.speedGlow ? '1px solid rgba(138, 43, 226, 0.2)' : 'none' }}>
                <div>Latency: <span className="stat-val">{telemetryB.latency}ms</span> {telemetryB.speedGlow && <Zap size={10} style={{ display: 'inline' }} />}</div>
                <div>Tokens: <span className="stat-val">{telemetryB.tokens}</span></div>
                <div>Cost: <span className="stat-val">${telemetryB.cost}</span></div>
              </div>
            )}
          </div>

        </div>

        {/* AI Judge banner */}
        {winnerMessage && (
          <div style={{
            background: 'rgba(0, 242, 254, 0.05)',
            border: '1px solid rgba(0, 242, 254, 0.15)',
            borderRadius: '8px',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#f3f4f6'
          }}>
            <Zap size={16} className="text-cyan animate-pulse" />
            <span>{winnerMessage}</span>
          </div>
        )}

        {/* Input Bar */}
        <div className="duel-input-row">
          <input 
            type="text" 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type developer query here to audit and compare model response patterns (e.g. Refactor a fetch request)..."
            disabled={isRequesting}
          />
          <button 
            className="btn btn-primary" 
            onClick={handleSend}
            disabled={!inputValue.trim() || isRequesting}
            style={{ padding: '14px 24px', flexShrink: 0 }}
          >
            {isRequesting ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
            Compare Run
          </button>
        </div>
      </div>
    </div>
  );
};

// Quick helper to format markdown code blocks inside the simulation
function formatMarkdownCode(text: string): string {
  let formatted = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  
  // Replace triple codeblocks
  formatted = formatted.replace(/```(tsx|typescript|javascript|python|css)?\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<div class="code-block-wrapper" style="margin: 8px 0;">
      <div class="code-block-header"><span>${lang || 'code'}</span></div>
      <pre style="margin: 0; padding: 12px; font-size: 0.8rem; overflow-x: auto; background: #06090f; color: #cbd5e1;">${code}</pre>
    </div>`;
  });
  
  return formatted;
}
export default PlaygroundCompare;
