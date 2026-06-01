import React from 'react';
import { useWorkout } from '../WorkoutContext';
import { Clock, Plus, Minus } from 'lucide-react';

export const RestTimerOverlay: React.FC = () => {
  const { restTimerSeconds, skipRestTimer, adjustRestTimer } = useWorkout();

  if (restTimerSeconds === null) return null;

  // Format seconds into MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rest-timer-overlay animate-slide-up">
      <div className="rest-timer-info">
        <Clock size={16} color="var(--accent-blue)" />
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Rest Timer</span>
          <span className="rest-timer-time">{formatTime(restTimerSeconds)}</span>
        </div>
      </div>
      
      <div className="rest-timer-actions">
        <button
          className="rest-timer-btn"
          onClick={() => adjustRestTimer(-30)}
          title="Decrease rest by 30 seconds"
          style={{ padding: '4px 8px', display: 'flex', alignItems: 'center' }}
        >
          <Minus size={12} />30s
        </button>
        <button
          className="rest-timer-btn"
          onClick={() => adjustRestTimer(30)}
          title="Increase rest by 30 seconds"
          style={{ padding: '4px 8px', display: 'flex', alignItems: 'center' }}
        >
          <Plus size={12} />30s
        </button>
        <button
          className="rest-timer-btn skip"
          onClick={skipRestTimer}
          title="Skip rest timer"
        >
          Skip
        </button>
      </div>
    </div>
  );
};
