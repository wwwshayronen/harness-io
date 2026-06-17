import React from 'react';
import { LayoutDashboard, Shield, Cpu, Split, History, Sparkles, Terminal } from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Console Overview', icon: LayoutDashboard },
    { id: 'harnesses', label: 'Agent Harnesses', icon: Cpu },
    { id: 'playground', label: 'Playground (Duel)', icon: Split },
    { id: 'logs', label: 'Observability Logs', icon: History },
    { id: 'optimizer', label: 'Prompt Evolution', icon: Sparkles },
    { id: 'bridge', label: 'Bridge Settings', icon: Terminal },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Shield size={24} className="text-cyan" />
        <span>Harness.io</span>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`nav-item ${isActive ? 'active' : ''}`}
              style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></div>
          <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontWeight: 500 }}>API Gateway Active</span>
        </div>
      </div>
    </aside>
  );
};
export default Sidebar;
