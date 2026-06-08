import type { Screen } from '../types';
import './BottomNav.css';

interface BottomNavProps {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
}

const TABS: { id: Screen; label: string; icon: string }[] = [
  { id: 'home', label: 'New task', icon: '✦' },
  { id: 'history', label: 'History', icon: '◷' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export function BottomNav({ screen, onNavigate }: BottomNavProps) {
  const active = screen === 'task' ? 'home' : screen;

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`bottom-nav-item ${active === tab.id ? 'active' : ''}`}
          onClick={() => onNavigate(tab.id)}
          aria-current={active === tab.id ? 'page' : undefined}
        >
          <span className="bottom-nav-icon" aria-hidden>
            {tab.icon}
          </span>
          <span className="bottom-nav-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
