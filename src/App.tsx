import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './views/Dashboard';
import { HarnessManager } from './views/HarnessManager';
import { HarnessEditor } from './views/HarnessEditor';
import { PlaygroundCompare } from './views/PlaygroundCompare';
import { LogsViewer } from './views/LogsViewer';
import { EvolutionLoop } from './views/EvolutionLoop';
import { BridgeSettings } from './views/BridgeSettings';
import { Team } from './db/types';
import { getTeams, isFirebaseMode } from './db/index';

function App() {
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [selectedHarnessId, setSelectedHarnessId] = useState<string>('react-refactor-expert');
  const [teams, setTeams] = useState<Team[]>([]);
  const [activeTeam, setActiveTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const list = await getTeams();
        setTeams(list);
        if (list.length > 0) {
          setActiveTeam(list[0]);
        }
      } catch (e) {
        console.error('Failed to retrieve teams:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchTeams();
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0b0f17',
        color: '#f3f4f6',
        fontFamily: 'sans-serif'
      }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '1px', color: '#00f2fe' }}>HARNESS.IO</div>
          <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Initializing observability gateways...</div>
        </div>
      </div>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <Dashboard 
            onViewChange={setCurrentView} 
            setSelectedHarnessId={setSelectedHarnessId} 
          />
        );
      case 'harnesses':
        return (
          <HarnessManager 
            onViewChange={setCurrentView} 
            setSelectedHarnessId={setSelectedHarnessId} 
          />
        );
      case 'harness-editor':
        return (
          <HarnessEditor 
            harnessId={selectedHarnessId} 
            onViewChange={setCurrentView} 
          />
        );
      case 'playground':
        return (
          <PlaygroundCompare 
            initialHarnessId={selectedHarnessId} 
          />
        );
      case 'logs':
        return <LogsViewer />;
      case 'optimizer':
        return <EvolutionLoop />;
      case 'bridge':
        return <BridgeSettings activeTeam={activeTeam} />;
      default:
        return <Dashboard onViewChange={setCurrentView} setSelectedHarnessId={setSelectedHarnessId} />;
    }
  };

  return (
    <div className="app-layout">
      {/* Background Cyberpunk scanline effect */}
      <div className="scanlines"></div>

      <Sidebar 
        currentView={currentView === 'harness-editor' ? 'harnesses' : currentView} 
        onViewChange={setCurrentView} 
      />

      <Header 
        teams={teams}
        activeTeam={activeTeam}
        onTeamChange={setActiveTeam}
        isFirebaseMode={isFirebaseMode}
      />

      <main className="main-content">
        {renderView()}
      </main>
    </div>
  );
}

export default App;
