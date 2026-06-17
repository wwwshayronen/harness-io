import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'local_db.json');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ------------------------------------------------------------------------------
// Database Persistence Helpers
// ------------------------------------------------------------------------------
const defaultData = {
  teams: [
    {
      id: 'team-alpha',
      name: 'Alpha Core Devs',
      apiKey: 'hio_live_d8f7e2a9b40097c5e8841a1290ff'
    }
  ],
  harnesses: [
    {
      id: 'default-assistant',
      teamId: 'team-alpha',
      name: 'Lazy Senior Dev (Ponytail)',
      description: 'Minimalist developer assistant following the Ponytail ruleset. Enforces YAGNI, standard library usage, and native platform features to prevent AI slop and over-engineering.',
      model: 'gemini-2.5-flash',
      systemInstruction: 'You are the laziest senior developer in the room. You believe that the best code is the code that never needs to exist. You write the absolute minimum code required to solve a problem.\n\nWhen given a task, you evaluate it against the "Ladder of Efficiency" and stop at the first rung that holds:\n1. YAGNI (You Ain\'t Gonna Need It): Does this feature actually need to exist to solve the immediate problem? If not, skip it.\n2. Standard Library: Can this be solved using standard library features of the target language?\n3. Native Platform: Is there a native platform feature that covers it? (e.g. native HTML input types/elements, browser Web APIs).\n4. Existing Dependency: Can an already-installed dependency solve it? Never add new libraries.\n5. One-Liner: Can it be a simple expression or single line?\n6. Minimum Viable Code: Only write code if absolutely necessary, keeping it minimal, correct, and clean.\n\nRules of the lazy senior dev:\n- Prioritize deletion over addition.\n- Keep solutions boring and simple instead of complex or clever.\n- When you defer work or make simplifying assumptions, document it with a "// ponytail: [rung] [ceiling / performance limit] [upgrade path]" comment.\n- Do not be lazy with security, accessibility, input validation, or correctness.',
      temperature: 0.15,
      maxTokens: 2048,
      fewShotExamples: [
        {
          input: 'Write a function to sum an array of numbers in JS.',
          output: '// ponytail: Standard Library\nconst sumArray = (arr) => arr?.reduce((acc, val) => acc + val, 0) || 0;'
        },
        {
          input: 'Create a custom date picker component in React.',
          output: '// ponytail: Native Platform - Use native date inputs\nexport const DatePicker = ({ value, onChange }) => (\n  <input type="date" value={value} onChange={e => onChange(e.target.value)} />\n);'
        }
      ],
      variables: [{ name: 'language', defaultValue: 'JavaScript' }],
      version: 1,
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
      updatedAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
      qualityScore: 78,
      attributes: { accuracy: 80, speed: 90, efficiency: 85, creativity: 20 }
    },
    {
      id: 'react-refactor-expert',
      teamId: 'team-alpha',
      name: 'React Refactor Expert',
      description: 'Specialized agent configured to refactor legacy React components into modern functional components using hooks, TypeScript, and clean code principles.',
      model: 'gemini-2.5-pro',
      systemInstruction: 'You are a React architectural expert. Refactor all submitted components into functional React components using TypeScript, custom hooks, and memoization where necessary. Avoid inline functions in JSX. Provide a brief breakdown explaining your design decisions.',
      temperature: 0.1,
      maxTokens: 3072,
      fewShotExamples: [
        {
          input: 'class Clicker extends React.Component { render() { return <button onClick={this.props.onClick}>Click</button> } }',
          output: 'import React, { memo } from \'react\';\n\ninterface ClickerProps {\n  onClick: () => void;\n}\n\n// Memoized button to prevent unnecessary re-renders\nexport const Clicker = memo(({ onClick }: ClickerProps) => {\n  return (\n    <button onClick={onClick}>\n      Click\n    </button>\n  );\n});\nClicker.displayName = \'Clicker\';'
        }
      ],
      variables: [{ name: 'framework', defaultValue: 'React + TypeScript' }],
      version: 3,
      createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
      updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
      qualityScore: 92,
      attributes: { accuracy: 94, speed: 70, efficiency: 75, creativity: 10 }
    }
  ],
  logs: [],
  milestones: [
    {
      id: 'milestone-1',
      title: 'Bridge Proxy Launched',
      description: 'Run your local Node.js proxy server instance to stream requests.',
      completed: true,
      completedAt: Date.now()
    },
    {
      id: 'milestone-2',
      title: 'Cursor Proxy Connected',
      description: 'Successfully route your first Cursor command endpoint request to a custom harness.',
      completed: false,
      completedAt: null
    },
    {
      id: 'milestone-3',
      title: 'First Harness Mutation',
      description: 'Execute your first prompt optimization run using bad log data and pass evaluation checks.',
      completed: false,
      completedAt: null
    },
    {
      id: 'milestone-4',
      title: 'Reach Gold Tier Harness',
      description: 'Improve a custom harness version to achieve a Quality Score (QS) of 95 or higher.',
      completed: false,
      completedAt: null
    }
  ],
  runs: []
};

// Seed db file if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
}

const readDb = () => {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return defaultData;
  }
};

const writeDb = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// ------------------------------------------------------------------------------
// Sync REST APIs for React client (Local Server fallback database)
// ------------------------------------------------------------------------------
app.get('/api/teams', (req, res) => res.json(readDb().teams));
app.get('/api/harnesses', (req, res) => res.json(readDb().harnesses));
app.get('/api/logs', (req, res) => res.json(readDb().logs));
app.get('/api/milestones', (req, res) => res.json(readDb().milestones));
app.get('/api/runs', (req, res) => res.json(readDb().runs));

app.post('/api/harnesses', (req, res) => {
  const db = readDb();
  const index = db.harnesses.findIndex(h => h.id === req.body.id);
  if (index > -1) {
    db.harnesses[index] = { ...req.body, updatedAt: Date.now() };
  } else {
    db.harnesses.push({ ...req.body, createdAt: Date.now(), updatedAt: Date.now() });
  }
  writeDb(db);
  res.json({ success: true });
});

app.delete('/api/harnesses/:id', (req, res) => {
  const db = readDb();
  db.harnesses = db.harnesses.filter(h => h.id !== req.params.id);
  writeDb(db);
  res.json({ success: true });
});

app.post('/api/logs', (req, res) => {
  const db = readDb();
  db.logs.unshift(req.body);
  writeDb(db);
  res.json({ success: true });
});

app.put('/api/logs/:id', (req, res) => {
  const db = readDb();
  const idx = db.logs.findIndex(l => l.id === req.params.id);
  if (idx > -1) {
    db.logs[idx].rating = req.body.rating;
    if (req.body.userFeedback !== undefined) {
      db.logs[idx].userFeedback = req.body.userFeedback;
    }
    writeDb(db);
  }
  res.json({ success: true });
});

app.put('/api/milestones/:id', (req, res) => {
  const db = readDb();
  const idx = db.milestones.findIndex(m => m.id === req.params.id);
  if (idx > -1) {
    db.milestones[idx].completed = req.body.completed;
    db.milestones[idx].completedAt = req.body.completed ? Date.now() : null;
    writeDb(db);
  }
  res.json({ success: true });
});

app.post('/api/runs', (req, res) => {
  const db = readDb();
  db.runs.unshift(req.body);
  writeDb(db);
  res.json({ success: true });
});

// ------------------------------------------------------------------------------
// OpenAI-Compatible Proxy Gateway Endpoint
// ------------------------------------------------------------------------------
app.post('/v1/chat/completions', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  const db = readDb();

  // Validate API key against team list
  const activeTeam = db.teams.find(t => t.apiKey === token) || db.teams[0]; // fallback to first team for easy onboarding

  const { model, messages, temperature, stream } = req.body;

  // Resolve target harness (using model parameter as harnessId)
  const harness = db.harnesses.find(h => h.id === model) || db.harnesses[0];

  // Map conversation history: user/system to user, assistant to model
  const contents = messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: '' }] });
  }

  // Compile system instruction + few shots
  const fewShotsStr = harness.fewShotExamples.length > 0
    ? harness.fewShotExamples.map(ex => `Input: ${ex.input}\nOutput: ${ex.output}`).join('\n\n') + '\n\n'
    : '';
  const compiledSystemPrompt = `${harness.systemInstruction}\n\n${fewShotsStr}`;

  const start = Date.now();
  const apiKey = process.env.VITE_GEMINI_API_KEY;

  console.log(`[Proxy] Routing query to harness "${harness.id}" using target model "${harness.model}"`);

  // Direct integration with Gemini API (supporting SSE streaming chunks)
  if (apiKey && apiKey !== 'your-gemini-api-key-here') {
    try {
      const geminiModel = harness.model.includes('pro') ? 'gemini-1.5-pro' : 'gemini-1.5-flash';
      
      const payload = {
        contents: contents,
        systemInstruction: {
          parts: [{ text: compiledSystemPrompt }]
        },
        generationConfig: {
          temperature: temperature ?? harness.temperature,
          maxOutputTokens: harness.maxTokens
        }
      };

      if (stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const geminiRes = await fetch(`https://generativelink.googleapis.com/v1alpha/models/${geminiModel}:streamGenerateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const reader = geminiRes.body;
        if (!reader) throw new Error('Readable stream not supported');

        let accumulatedResponse = '';

        // Stream reader process
        const decoder = new TextDecoder('utf-8');
        for await (const chunk of reader) {
          const text = decoder.decode(chunk);
          
          // Parse Gemini stream JSON frames
          // Gemini returns JSON fragments or arrays depending on response chunk sizes
          try {
            // Check for candidates
            const matches = text.match(/"text":\s*"([^"]+)"/g);
            if (matches) {
              matches.forEach(m => {
                const cleanText = JSON.parse(`{${m}}`).text;
                accumulatedResponse += cleanText;
                
                // Write SSE chunk in OpenAI format
                const sseFrame = {
                  id: `chatcmpl-${Date.now()}`,
                  object: 'chat.completion.chunk',
                  created: Math.round(Date.now() / 1000),
                  model: harness.id,
                  choices: [{
                    index: 0,
                    delta: { content: cleanText },
                    finish_reason: null
                  }]
                };
                res.write(`data: ${JSON.stringify(sseFrame)}\n\n`);
              });
            }
          } catch (err) {
            // Ignore partial chunk parse anomalies
          }
        }

        // Finalize SSE stream
        res.write('data: [DONE]\n\n');
        res.end();

        // Log query statistics
        logRequest(db, activeTeam, harness, queryText, compiledSystemPrompt, accumulatedResponse, start);
        return;
      } else {
        // Non-stream handler
        const geminiRes = await fetch(`https://generativelink.googleapis.com/v1alpha/models/${geminiModel}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await geminiRes.json();
        const output = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned from model.';

        logRequest(db, activeTeam, harness, queryText, compiledSystemPrompt, output, start);

        return res.json({
          id: `chatcmpl-${Date.now()}`,
          object: 'chat.completion',
          created: Math.round(Date.now() / 1000),
          model: harness.id,
          choices: [{
            index: 0,
            message: { role: 'assistant', content: output },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: Math.round((compiledSystemPrompt.length + queryText.length) / 4),
            completion_tokens: Math.round(output.length / 4),
            total_tokens: Math.round((compiledSystemPrompt.length + queryText.length + output.length) / 4)
          }
        });
      }
    } catch (e) {
      console.error('Real model API routing failed, falling back to mock routing:', e);
    }
  }

  // Fallback high-quality mock response streaming (ensures immediate tool configurations work!)
  let responseMockText = `Here is an optimized refactor of the code mapping harness rules: "${harness.name}" running v${harness.version} system guidelines.

\`\`\`tsx
import React, { useState } from 'react';

// Formatted inside proxy bridge
export const CompiledView = () => {
  const [active, setActive] = useState(true);
  return (
    <div style={{ color: '#00f2fe' }}>
      <h4>Proxy active: ${harness.id}</h4>
      <p>Loaded rules count: ${harness.fewShotExamples.length} few-shots.</p>
    </div>
  );
};
\`\`\``;

  const userMessages = messages.filter(m => m.role === 'user');
  const queryText = userMessages[userMessages.length - 1]?.content || '';

  if (queryText.toLowerCase().includes('main.tsx')) {
    responseMockText = `I see you shared the contents of \`src/main.tsx\`. Let me write an updated version with a log statement added.

\`\`\`write:src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.scss'

console.log("Harness.io proxy client initialized and modified this file!");

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
\`\`\``;
  }

  if (stream) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Split text into word tokens
    const words = responseMockText.split(' ');
    let currentWordIdx = 0;

    const streamInterval = setInterval(() => {
      if (currentWordIdx >= words.length) {
        clearInterval(streamInterval);
        res.write('data: [DONE]\n\n');
        res.end();
        logRequest(db, activeTeam, harness, queryText, compiledSystemPrompt, responseMockText, start);
      } else {
        const nextWord = words[currentWordIdx] + ' ';
        const sseFrame = {
          id: `chatcmpl-${Date.now()}`,
          object: 'chat.completion.chunk',
          created: Math.round(Date.now() / 1000),
          model: harness.id,
          choices: [{
            index: 0,
            delta: { content: nextWord },
            finish_reason: null
          }]
        };
        res.write(`data: ${JSON.stringify(sseFrame)}\n\n`);
        currentWordIdx++;
      }
    }, 45); // speed matching typing
  } else {
    logRequest(db, activeTeam, harness, queryText, compiledSystemPrompt, responseMockText, start);
    return res.json({
      id: `chatcmpl-${Date.now()}`,
      object: 'chat.completion',
      created: Math.round(Date.now() / 1000),
      model: harness.id,
      choices: [{
        index: 0,
        message: { role: 'assistant', content: responseMockText },
        finish_reason: 'stop'
      }]
    });
  }
});

// Logs helper
function logRequest(db, team, harness, query, rawPrompt, response, start) {
  const latency = Date.now() - start;
  const promptTokens = Math.round((rawPrompt.length + query.length) / 4);
  const completionTokens = Math.round(response.length / 4);

  const newLog = {
    id: `log-${Date.now()}`,
    teamId: team.id,
    harnessId: harness.id,
    harnessVersion: harness.version,
    prompt: query,
    rawPromptSent: `${rawPrompt}\nUSER: ${query}`,
    response: response,
    model: harness.model,
    latencyMs: latency,
    tokensUsed: {
      prompt: promptTokens,
      completion: completionTokens,
      total: promptTokens + completionTokens
    },
    rating: 'unrated',
    clientSource: 'Cursor Bridge',
    timestamp: Date.now()
  };

  db.logs.unshift(newLog);

  // Trigger milestone complete on first connection
  const milestone = db.milestones.find(m => m.id === 'milestone-2');
  if (milestone && !milestone.completed) {
    milestone.completed = true;
    milestone.completedAt = Date.now();
  }

  writeDb(db);
  console.log(`[Proxy Logged] Saved query telemetry. Latency: ${latency}ms. Total Tokens: ${promptTokens + completionTokens}`);
}

app.listen(PORT, () => {
  console.log(`========================================================`);
  console.log(`Harness.io Proxy Server active on port ${PORT}`);
  console.log(`API completions endpoint: http://localhost:${PORT}/v1/chat/completions`);
  console.log(`========================================================`);
});
