import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, addDoc, getDoc, updateDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { Team, Harness, AgentLog, IntegrationMilestone, EvaluationDataset, OptimizationRun } from './types';
import { mockTeams, mockHarnesses, mockLogs, mockMilestones, mockDatasets, mockOptimizationRuns } from './mockData';

// Firebase configuration from environment
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const hasFirebaseConfig = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId
);

let dbInstance: any = null;
export let isFirebaseMode = false;

// Attempt initializing Firebase
if (hasFirebaseConfig) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    dbInstance = getFirestore(app);
    isFirebaseMode = true;
    console.log('Harness.io running in [FIREBASE MODE]');
  } catch (error) {
    console.error('Firebase initialization failed, falling back to LocalStorage Mode:', error);
    dbInstance = null;
    isFirebaseMode = false;
  }
} else {
  console.log('No Firebase credentials found. Harness.io running in [LOCAL MOCK MODE]');
}

// ------------------------------------------------------------------------------
// Local DB / Express Server Sync & LocalStorage Fallback Storage Implementation
// ------------------------------------------------------------------------------
const LOCAL_API = 'http://localhost:3000/api';
export let isLocalServerMode = false;

const STORAGE_KEYS = {
  TEAMS: 'hio_teams',
  HARNESSES: 'hio_harnesses',
  LOGS: 'hio_logs',
  MILESTONES: 'hio_milestones',
  DATASETS: 'hio_datasets',
  RUNS: 'hio_runs'
};

// Check if Express Server is active
const checkLocalServer = async (): Promise<boolean> => {
  if (isFirebaseMode) return false;
  try {
    const res = await fetch(`${LOCAL_API}/harnesses`, { signal: AbortSignal.timeout && AbortSignal.timeout(800) });
    if (res.ok) {
      isLocalServerMode = true;
      return true;
    }
  } catch (e) {
    // Server not running yet
  }
  isLocalServerMode = false;
  return false;
};

// Initialize LocalStorage with seeds if empty
const initLocalStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.TEAMS)) {
    localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(mockTeams));
  }
  if (!localStorage.getItem(STORAGE_KEYS.HARNESSES)) {
    localStorage.setItem(STORAGE_KEYS.HARNESSES, JSON.stringify(mockHarnesses));
  }
  if (!localStorage.getItem(STORAGE_KEYS.LOGS)) {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(mockLogs));
  }
  if (!localStorage.getItem(STORAGE_KEYS.MILESTONES)) {
    localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(mockMilestones));
  }
  if (!localStorage.getItem(STORAGE_KEYS.DATASETS)) {
    localStorage.setItem(STORAGE_KEYS.DATASETS, JSON.stringify(mockDatasets));
  }
  if (!localStorage.getItem(STORAGE_KEYS.RUNS)) {
    localStorage.setItem(STORAGE_KEYS.RUNS, JSON.stringify(mockOptimizationRuns));
  }
};

const setupData = async () => {
  if (!isFirebaseMode) {
    const isServerActive = await checkLocalServer();
    if (!isServerActive) {
      initLocalStorage();
    } else {
      console.log('Harness.io synced with local Bridge database server on port 3000');
    }
  }
};

setupData();

const getLocalData = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const saveLocalData = <T>(key: string, data: T[]): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// ------------------------------------------------------------------------------
// CRUD API Operations
// ------------------------------------------------------------------------------

// Teams
export const getTeams = async (): Promise<Team[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const snap = await getDocs(collection(dbInstance, 'teams'));
      return snap.docs.map(doc => doc.data() as Team);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/teams`);
      if (res.ok) return await res.json();
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  return getLocalData<Team>(STORAGE_KEYS.TEAMS);
};

// Harnesses
export const getHarnesses = async (): Promise<Harness[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const snap = await getDocs(collection(dbInstance, 'harnesses'));
      return snap.docs.map(doc => doc.data() as Harness);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/harnesses`);
      if (res.ok) return await res.json();
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  return getLocalData<Harness>(STORAGE_KEYS.HARNESSES);
};

export const saveHarness = async (harness: Harness): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      await setDoc(doc(dbInstance, 'harnesses', harness.id), harness);
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/harnesses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(harness)
      });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const harnesses = getLocalData<Harness>(STORAGE_KEYS.HARNESSES);
  const idx = harnesses.findIndex(h => h.id === harness.id);
  if (idx > -1) {
    harnesses[idx] = { ...harness, updatedAt: Date.now() };
  } else {
    harnesses.push({ ...harness, createdAt: Date.now(), updatedAt: Date.now() });
  }
  saveLocalData(STORAGE_KEYS.HARNESSES, harnesses);
};

export const deleteHarness = async (id: string): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      await deleteDoc(doc(dbInstance, 'harnesses', id));
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/harnesses/${id}`, { method: 'DELETE' });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const harnesses = getLocalData<Harness>(STORAGE_KEYS.HARNESSES);
  saveLocalData(STORAGE_KEYS.HARNESSES, harnesses.filter(h => h.id !== id));
};

// AgentLogs
export const getLogs = async (harnessId?: string): Promise<AgentLog[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      let q = query(collection(dbInstance, 'logs'), orderBy('timestamp', 'desc'));
      if (harnessId) {
        q = query(collection(dbInstance, 'logs'), where('harnessId', '==', harnessId), orderBy('timestamp', 'desc'));
      }
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.data() as AgentLog);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/logs`);
      if (res.ok) {
        const data: AgentLog[] = await res.json();
        const sorted = data.sort((a, b) => b.timestamp - a.timestamp);
        return harnessId ? sorted.filter(l => l.harnessId === harnessId) : sorted;
      }
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const logs = getLocalData<AgentLog>(STORAGE_KEYS.LOGS);
  const sorted = logs.sort((a, b) => b.timestamp - a.timestamp);
  if (harnessId) {
    return sorted.filter(l => l.harnessId === harnessId);
  }
  return sorted;
};

export const addLog = async (log: AgentLog): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      await setDoc(doc(dbInstance, 'logs', log.id), log);
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log)
      });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const logs = getLocalData<AgentLog>(STORAGE_KEYS.LOGS);
  logs.unshift(log);
  saveLocalData(STORAGE_KEYS.LOGS, logs);
};

export const updateLogRating = async (id: string, rating: 'good' | 'bad', feedback?: string): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const docRef = doc(dbInstance, 'logs', id);
      await updateDoc(docRef, { rating, userFeedback: feedback || '' });
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/logs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, userFeedback: feedback || '' })
      });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const logs = getLocalData<AgentLog>(STORAGE_KEYS.LOGS);
  const idx = logs.findIndex(l => l.id === id);
  if (idx > -1) {
    logs[idx].rating = rating;
    if (feedback !== undefined) {
      logs[idx].userFeedback = feedback;
    }
    saveLocalData(STORAGE_KEYS.LOGS, logs);
  }
};

// IntegrationMilestones
export const getMilestones = async (): Promise<IntegrationMilestone[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const snap = await getDocs(collection(dbInstance, 'milestones'));
      return snap.docs.map(doc => doc.data() as IntegrationMilestone);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/milestones`);
      if (res.ok) return await res.json();
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  return getLocalData<IntegrationMilestone>(STORAGE_KEYS.MILESTONES);
};

export const completeMilestone = async (id: string): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const docRef = doc(dbInstance, 'milestones', id);
      await updateDoc(docRef, { completed: true, completedAt: Date.now() });
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/milestones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true })
      });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const milestones = getLocalData<IntegrationMilestone>(STORAGE_KEYS.MILESTONES);
  const idx = milestones.findIndex(m => m.id === id);
  if (idx > -1) {
    milestones[idx].completed = true;
    milestones[idx].completedAt = Date.now();
    saveLocalData(STORAGE_KEYS.MILESTONES, milestones);
  }
};

// Optimization Runs
export const getOptimizationRuns = async (harnessId?: string): Promise<OptimizationRun[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      let q = query(collection(dbInstance, 'runs'), orderBy('timestamp', 'desc'));
      if (harnessId) {
        q = query(collection(dbInstance, 'runs'), where('harnessId', '==', harnessId), orderBy('timestamp', 'desc'));
      }
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.data() as OptimizationRun);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/runs`);
      if (res.ok) {
        const data: OptimizationRun[] = await res.json();
        const sorted = data.sort((a, b) => b.timestamp - a.timestamp);
        return harnessId ? sorted.filter(r => r.harnessId === harnessId) : sorted;
      }
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const runs = getLocalData<OptimizationRun>(STORAGE_KEYS.RUNS);
  const sorted = runs.sort((a, b) => b.timestamp - a.timestamp);
  if (harnessId) {
    return sorted.filter(r => r.harnessId === harnessId);
  }
  return sorted;
};

export const addOptimizationRun = async (run: OptimizationRun): Promise<void> => {
  if (isFirebaseMode && dbInstance) {
    try {
      await setDoc(doc(dbInstance, 'runs', run.id), run);
      return;
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(run)
      });
      if (res.ok) return;
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  const runs = getLocalData<OptimizationRun>(STORAGE_KEYS.RUNS);
  runs.unshift(run);
  saveLocalData(STORAGE_KEYS.RUNS, runs);
};

// Evaluation Datasets
export const getDatasets = async (): Promise<EvaluationDataset[]> => {
  if (isFirebaseMode && dbInstance) {
    try {
      const snap = await getDocs(collection(dbInstance, 'datasets'));
      return snap.docs.map(doc => doc.data() as EvaluationDataset);
    } catch (e) {
      console.error(e);
    }
  }
  if (isLocalServerMode) {
    try {
      const res = await fetch(`${LOCAL_API}/datasets`); // datasets is read-only in seeds, or local database copy
      if (res.ok) return await res.json();
    } catch (e) {
      isLocalServerMode = false;
    }
  }
  return getLocalData<EvaluationDataset>(STORAGE_KEYS.DATASETS);
};
