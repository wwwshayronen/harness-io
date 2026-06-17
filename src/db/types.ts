export interface Team {
  id: string;
  name: string;
  apiKey: string;
}

export interface Harness {
  id: string;
  teamId: string;
  name: string;
  description: string;
  model: string; // e.g. 'gemini-2.5-flash', 'gemini-2.5-pro', 'claude-3-5-sonnet', 'gpt-4o'
  systemInstruction: string;
  temperature: number;
  maxTokens: number;
  fewShotExamples: { input: string; output: string }[];
  variables: { name: string; defaultValue: string }[];
  version: number;
  createdAt: number;
  updatedAt: number;
  qualityScore: number; // 0-100 overall score
  attributes: {
    accuracy: number;  // Driven by evals
    speed: number;     // Latency indicator
    efficiency: number; // Token utilization
    creativity: number; // Temp indicator
  };
}

export interface AgentLog {
  id: string;
  teamId: string;
  harnessId: string;
  harnessVersion: number;
  prompt: string;
  rawPromptSent: string;      // Compiled output sent to LLM
  response: string;
  model: string;
  latencyMs: number;
  tokensUsed: {
    prompt: number;
    completion: number;
    total: number;
  };
  rating: 'good' | 'bad' | 'unrated';
  userFeedback?: string;
  clientSource: string;       // 'Playground', 'Cursor Bridge', 'API'
  timestamp: number;
}

export interface IntegrationMilestone {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  completedAt: number | null;
}

export interface TestCase {
  id: string;
  input: string;
  expectedKeywords: string[];
  targetCriteria: string;
}

export interface EvaluationDataset {
  id: string;
  harnessId: string;
  testCases: TestCase[];
}

export interface OptimizationRun {
  id: string;
  harnessId: string;
  timestamp: number;
  status: 'running' | 'success' | 'failed';
  evaluatedLogsCount: number;
  previousInstruction: string;
  proposedInstruction: string;
  improvementScore: {
    before: number;
    after: number;
  };
  applied: boolean;
}
