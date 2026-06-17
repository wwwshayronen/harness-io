import { Team, Harness, AgentLog, IntegrationMilestone, EvaluationDataset, OptimizationRun } from './types';

// Mock active team
export const mockTeams: Team[] = [
  {
    id: 'team-alpha',
    name: 'Alpha Core Devs',
    apiKey: 'hio_live_d8f7e2a9b40097c5e8841a1290ff'
  },
  {
    id: 'team-beta',
    name: 'Beta Frontend Team',
    apiKey: 'hio_live_400cf9b3d1f0578e99e2a9b4c02f'
  }
];

// Helper to get timestamp in milliseconds relative to current date
const daysAgo = (num: number) => Date.now() - num * 24 * 60 * 60 * 1000;
const hoursAgo = (num: number) => Date.now() - num * 60 * 60 * 1000;
const minsAgo = (num: number) => Date.now() - num * 60 * 1000;

// Mock Harnesses
export const mockHarnesses: Harness[] = [
  {
    id: 'default-assistant',
    teamId: 'team-alpha',
    name: 'Default Developer Helper',
    description: 'The standard general-purpose engineering assistant. Tailored to help write clean, comment-rich code, fix formatting, and solve algorithm questions.',
    model: 'gemini-2.5-flash',
    systemInstruction: 'You are an elite software engineering assistant. Provide highly optimized, correct, and self-documenting code in response to user requests. Always check edge cases and handle errors explicitly.',
    temperature: 0.2,
    maxTokens: 2048,
    fewShotExamples: [
      {
        input: 'Write a function to sum an array of numbers in JS.',
        output: '// Sums all elements in an array. Returns 0 if empty.\nfunction sumArray(arr) {\n  if (!Array.isArray(arr)) return 0;\n  return arr.reduce((acc, val) => acc + val, 0);\n}'
      }
    ],
    variables: [
      { name: 'language', defaultValue: 'JavaScript' }
    ],
    version: 1,
    createdAt: daysAgo(30),
    updatedAt: daysAgo(30),
    qualityScore: 78,
    attributes: {
      accuracy: 80,
      speed: 90,
      efficiency: 85,
      creativity: 20
    }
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
    variables: [
      { name: 'framework', defaultValue: 'React + TypeScript' }
    ],
    version: 3,
    createdAt: daysAgo(20),
    updatedAt: daysAgo(2),
    qualityScore: 92,
    attributes: {
      accuracy: 94,
      speed: 70,
      efficiency: 75,
      creativity: 10
    }
  },
  {
    id: 'docstring-generator',
    teamId: 'team-alpha',
    name: 'Python Docstring Synthesizer',
    description: 'Automatically scans Python files, processes function definitions, and generates standard Google-style or Sphinx docstrings matching function details.',
    model: 'claude-3-5-sonnet',
    systemInstruction: 'You are a technical documentation engineer. Parse Python function/class definitions and generate detailed Google-style docstrings. Include Args, Returns, and Raises sections with accurate type descriptors. Do not change the original code logic, only output the updated code with docstrings.',
    temperature: 0.1,
    maxTokens: 1536,
    fewShotExamples: [],
    variables: [],
    version: 2,
    createdAt: daysAgo(15),
    updatedAt: daysAgo(5),
    qualityScore: 68,
    attributes: {
      accuracy: 70,
      speed: 60,
      efficiency: 65,
      creativity: 10
    }
  }
];

// Seed logs mapping user interaction
export const mockLogs: AgentLog[] = [
  {
    id: 'log-1',
    teamId: 'team-alpha',
    harnessId: 'react-refactor-expert',
    harnessVersion: 3,
    prompt: 'Refactor this simple counter class component',
    rawPromptSent: 'SYSTEM: You are a React architectural expert...\nUSER: Refactor this simple counter class component',
    response: 'Here is the refactored counter using React state hook and TypeScript:\n\n```tsx\nimport React, { useState, useCallback } from \'react\';\n\nexport const Counter = () => {\n  const [count, setCount] = useState(0);\n  const increment = useCallback(() => setCount(c => c + 1), []);\n  return <button onClick={increment}>Count: {count}</button>;\n};\n```',
    model: 'gemini-2.5-pro',
    latencyMs: 1420,
    tokensUsed: { prompt: 210, completion: 120, total: 330 },
    rating: 'good',
    clientSource: 'Cursor Bridge',
    timestamp: minsAgo(15)
  },
  {
    id: 'log-2',
    teamId: 'team-alpha',
    harnessId: 'react-refactor-expert',
    harnessVersion: 3,
    prompt: 'Refactor a component that fetches user profiles from api',
    rawPromptSent: 'SYSTEM: You are a React architectural expert...\nUSER: Refactor a component that fetches user profiles from api',
    response: '```tsx\nimport React, { useState, useEffect } from \'react\';\n\nexport const UserProfile = ({ userId }) => {\n  const [user, setUser] = useState(null);\n  useEffect(() => {\n    fetch(`/api/users/${userId}`).then(res => res.json()).then(setUser);\n  }, [userId]);\n  return <div>{user?.name}</div>;\n};\n```',
    model: 'gemini-2.5-pro',
    latencyMs: 1890,
    tokensUsed: { prompt: 280, completion: 150, total: 430 },
    rating: 'bad',
    userFeedback: 'It did not use TypeScript generics for the data fetch, and has no error boundary handling or loading skeleton indicators.',
    clientSource: 'Cursor Bridge',
    timestamp: minsAgo(45)
  },
  {
    id: 'log-3',
    teamId: 'team-alpha',
    harnessId: 'docstring-generator',
    harnessVersion: 2,
    prompt: 'def add_user(username, email):\n  db.execute("INSERT...", username, email)',
    rawPromptSent: 'SYSTEM: You are a technical documentation engineer...\nUSER: def add_user(username, email)...',
    response: '```python\ndef add_user(username: str, email: str) -> None:\n    \"\"\"Inserts a new user record into the database.\n\n    Args:\n        username (str): The unique name of the user account.\n        email (str): The email address corresponding to the user.\n\n    Returns:\n        None\n    \"\"\"\n    db.execute("INSERT...", username, email)\n```',
    model: 'claude-3-5-sonnet',
    latencyMs: 2200,
    tokensUsed: { prompt: 180, completion: 140, total: 320 },
    rating: 'good',
    clientSource: 'API',
    timestamp: hoursAgo(2)
  },
  {
    id: 'log-4',
    teamId: 'team-alpha',
    harnessId: 'default-assistant',
    harnessVersion: 1,
    prompt: 'Write a rapid sorting algorithm',
    rawPromptSent: 'SYSTEM: You are an elite software engineering assistant...\nUSER: Write a rapid sorting algorithm',
    response: 'Here is a TypeScript implementation of Quicksort, which is highly efficient:\n\n```typescript\nfunction quicksort<T>(arr: T[]): T[] {\n  if (arr.length <= 1) return arr;\n  const pivot = arr[arr.length - 1];\n  const left: T[] = [];\n  const right: T[] = [];\n  for (let i = 0; i < arr.length - 1; i++) {\n    if (arr[i] < pivot) left.push(arr[i]);\n    else right.push(arr[i]);\n  }\n  return [...quicksort(left), pivot, ...quicksort(right)];\n}\n```',
    model: 'gemini-2.5-flash',
    latencyMs: 850,
    tokensUsed: { prompt: 110, completion: 190, total: 300 },
    rating: 'unrated',
    clientSource: 'Playground',
    timestamp: hoursAgo(5)
  },
  {
    id: 'log-5',
    teamId: 'team-alpha',
    harnessId: 'react-refactor-expert',
    harnessVersion: 2,
    prompt: 'Refactor this hook component using abortcontroller',
    rawPromptSent: 'SYSTEM: You are a React architectural expert...\nUSER: Refactor this hook component using abortcontroller',
    response: '```tsx\nimport React, { useEffect } from \'react\';\n\nexport const FetchHook = () => {\n  useEffect(() => {\n    fetch(\'/data\');\n  }, []);\n  return <div>Loaded</div>;\n};\n```',
    model: 'gemini-2.5-pro',
    latencyMs: 1650,
    tokensUsed: { prompt: 310, completion: 80, total: 390 },
    rating: 'bad',
    userFeedback: 'It ignored the AbortController requirement entirely. Did not build cleanup hooks.',
    clientSource: 'Cursor Bridge',
    timestamp: daysAgo(1)
  }
];

// Integration Milestones
export const mockMilestones: IntegrationMilestone[] = [
  {
    id: 'milestone-1',
    title: 'Bridge Proxy Launched',
    description: 'Run your local Node.js proxy server instance to stream requests.',
    completed: true,
    completedAt: daysAgo(5)
  },
  {
    id: 'milestone-2',
    title: 'Cursor Proxy Connected',
    description: 'Successfully route your first Cursor command endpoint request to a custom harness.',
    completed: true,
    completedAt: daysAgo(4)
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
];

// Evals datasets matching the harnesses
export const mockDatasets: EvaluationDataset[] = [
  {
    id: 'dataset-react',
    harnessId: 'react-refactor-expert',
    testCases: [
      {
        id: 'tc-1',
        input: 'class Simple extends React.Component { render() { return <div>{this.props.title}</div> } }',
        expectedKeywords: ['memo', 'FC', 'interface', 'displayName'],
        targetCriteria: 'Generates functional TS component with display name and optimization hooks'
      },
      {
        id: 'tc-2',
        input: 'const Fetch = () => { useEffect(() => { fetch(\'/url\') }, []); return <div/> }',
        expectedKeywords: ['AbortController', 'cleanup', 'catch', 'error'],
        targetCriteria: 'Implements fetch requests with network cleanup controllers and handles error arrays'
      }
    ]
  }
];

// Previous Optimization Runs
export const mockOptimizationRuns: OptimizationRun[] = [
  {
    id: 'opt-run-1',
    harnessId: 'react-refactor-expert',
    timestamp: daysAgo(2),
    status: 'success',
    evaluatedLogsCount: 2,
    previousInstruction: 'You are a React expert assistant. Convert class components to functional components.',
    proposedInstruction: 'You are a React architectural expert. Refactor all submitted components into functional React components using TypeScript, custom hooks, and memoization where necessary. Avoid inline functions in JSX. Provide a brief breakdown explaining your design decisions.',
    improvementScore: {
      before: 65,
      after: 92
    },
    applied: true
  }
];
