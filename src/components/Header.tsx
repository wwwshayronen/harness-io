import React from 'react';
import { Database, ShieldAlert, Layers } from 'lucide-react';
import { Team } from '../db/types';

interface HeaderProps {
  teams: Team[];
  activeTeam: Team | null;
  onTeamChange: (team: Team) => void;
  isFirebaseMode: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  teams,
  activeTeam,
  onTeamChange,
  isFirebaseMode
}) => {
  return (
    <header className="header">
      <div className="header-left">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={18} className="text-violet" />
          <span style={{ fontSize: '0.9rem', color: '#9ca3af', fontWeight: 600 }}>Active Team:</span>
        </div>
        <select
          value={activeTeam?.id || ''}
          onChange={(e) => {
            const team = teams.find(t => t.id === e.target.value);
            if (team) onTeamChange(team);
          }}
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '6px',
            color: '#f3f4f6',
            padding: '6px 12px',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          {teams.map(t => (
            <option key={t.id} value={t.id} style={{ background: '#0b0f17', color: '#f3f4f6' }}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="header-right">
        {isFirebaseMode ? (
          <div className="status-badge status-online" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Database size={12} />
            <span>Firebase Connected</span>
          </div>
        ) : (
          <div className="status-badge status-offline" style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'help' }} title="Running locally using browser storage. Configure Firebase credentials in .env to connect live database.">
            <ShieldAlert size={12} />
            <span>Demo Storage Mode</span>
          </div>
        )}
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #00f2fe, #8a2be2)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', color: '#0b0f17', fontWeight: 800, fontSize: '0.8rem' }}>
            AD
          </div>
        </div>
      </div>
    </header>
  );
};
export default Header;
