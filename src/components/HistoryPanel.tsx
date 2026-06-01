import React from 'react';
import { useWorkout } from '../WorkoutContext';
import { Clock, Dumbbell, Trash2, MessageSquare, History as HistoryIcon } from 'lucide-react';

export const HistoryPanel: React.FC = () => {
  const { history, exercises, deleteHistoryItem, convertKgToDisplay, unitPreference } = useWorkout();

  // Sort history descending by startTime
  const sortedHistory = [...history].sort((a, b) => b.startTime - a.startTime);

  // Helper to format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  };

  // Helper to format date
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Helper to format set type label
  const getSetTypeClass = (type: string) => {
    switch (type) {
      case 'W': return 'w';
      case 'D': return 'd';
      case 'F': return 'f';
      default: return '';
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.5px', marginBottom: '20px' }}>History</h1>

      {sortedHistory.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
          <HistoryIcon size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px' }}>No workouts yet</h3>
          <p style={{ fontSize: '14px' }}>Completed workouts will show up here. Go hit the weights!</p>
        </div>
      ) : (
        sortedHistory.map((item) => (
          <div key={item.id} className="history-card">
            {/* Header */}
            <div className="history-card-header">
              <div>
                <h3 className="history-card-title">{item.name}</h3>
                <span className="history-card-date">{formatDate(item.startTime)}</span>
              </div>
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to delete this workout from your history?')) {
                    deleteHistoryItem(item.id);
                  }
                }}
                style={{ color: 'var(--text-muted)' }}
                className="minimized-btn"
                title="Delete workout record"
              >
                <Trash2 size={14} color="var(--accent-danger)" />
              </button>
            </div>

            {/* Meta (Duration & Weight summary) */}
            <div className="history-meta">
              <div className="history-meta-item">
                <Clock size={14} color="var(--accent-blue)" />
                <span>{formatDuration(item.durationSeconds)}</span>
              </div>
              <div className="history-meta-item">
                <Dumbbell size={14} color="var(--accent-kinetic)" />
                <span>
                  {Math.round(
                    item.exercises.reduce((total, ex) => {
                      return total + ex.sets.reduce((setTotal, s) => {
                        // Volume sum
                        return setTotal + (s.weightKg * s.reps);
                      }, 0);
                    }, 0) * (unitPreference === 'lbs' ? 2.20462262 : 1)
                  ).toLocaleString()}{' '}
                  {unitPreference} Lifted
                </span>
              </div>
            </div>

            {/* Workout Notes */}
            {item.notes && (
              <div style={{ display: 'flex', gap: '6px', background: 'rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: '8px', marginBottom: '12px', borderLeft: '2px solid var(--accent-blue)' }}>
                <MessageSquare size={14} color="var(--text-secondary)" style={{ marginTop: '2px' }} />
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', lineHeight: '1.4' }}>
                  {item.notes}
                </p>
              </div>
            )}

            {/* Exercises List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {item.exercises.map((histEx, exIdx) => {
                const exerciseName = exercises.find((e) => e.id === histEx.exerciseId)?.name || 'Deleted Exercise';
                return (
                  <div key={exIdx} style={{ fontSize: '13px' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {exerciseName}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {histEx.sets.map((set, setIdx) => {
                        const displayWeight = Math.round(convertKgToDisplay(set.weightKg) * 10) / 10;
                        const typeClass = getSetTypeClass(set.type);
                        
                        return (
                          <div
                            key={setIdx}
                            style={{
                              background: 'var(--bg-secondary)',
                              border: '1px solid var(--border-glass)',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span style={{ color: 'var(--text-muted)', fontWeight: 'bold' }}>{setIdx + 1}</span>
                            {set.type !== 'N' && (
                              <span
                                className={`set-indicator-btn ${typeClass}`}
                                style={{ width: '14px', height: '14px', fontSize: '8px', border: 'none', background: 'transparent', padding: '0', display: 'inline-flex' }}
                              >
                                {set.type}
                              </span>
                            )}
                            <span style={{ fontWeight: '500' }}>
                              {displayWeight} {unitPreference} × {set.reps}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
