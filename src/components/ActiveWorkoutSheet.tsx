import React, { useState } from 'react';
import { useWorkout } from '../WorkoutContext';
import { ChevronDown, Plus, Trash2, Check, Play, X, Search } from 'lucide-react';

export const ActiveWorkoutSheet: React.FC = () => {
  const {
    activeWorkout,
    isActiveSheetMinimized,
    activeWorkoutDuration,
    exercises,
    unitPreference,
    minimizeActiveWorkout,
    maximizeActiveWorkout,
    cancelActiveWorkout,
    finishActiveWorkout,
    addExerciseToActive,
    removeExerciseFromActive,
    addSetToActiveExercise,
    removeSetFromActiveExercise,
    updateSetInActiveExercise,
    toggleSetCompletion,
    addWarmupSetsToActiveExercise
  } = useWorkout();

  const [workoutNotes, setWorkoutNotes] = useState('');
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState('');
  
  // Warmup Calculator States
  const [warmupExIndex, setWarmupExIndex] = useState<number | null>(null);
  const [warmupWeight, setWarmupWeight] = useState('');
  const [warmupProtocol, setWarmupProtocol] = useState<'standard' | 'quick'>('standard');

  if (!activeWorkout) return null;

  // Format workout duration into MM:SS or HH:MM:SS
  const formatDuration = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    const minStr = mins.toString().padStart(2, '0');
    const secStr = secs.toString().padStart(2, '0');
    
    if (hrs > 0) {
      return `${hrs}:${minStr}:${secStr}`;
    }
    return `${minStr}:${secStr}`;
  };

  const handleFinish = () => {
    const countCompleted = activeWorkout.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.isCompleted).length,
      0
    );

    if (countCompleted === 0) {
      alert('Log at least one completed set to finish the workout, or cancel the workout.');
      return;
    }

    finishActiveWorkout(workoutNotes);
    setWorkoutNotes('');
  };

  const handleCancel = () => {
    if (confirm('Cancel active workout? All logged data for this session will be lost.')) {
      cancelActiveWorkout();
      setWorkoutNotes('');
    }
  };

  const cycleSetType = (exIdx: number, setIdx: number, currentType: string) => {
    const types: ('N' | 'W' | 'D' | 'F')[] = ['N', 'W', 'D', 'F'];
    const nextIdx = (types.indexOf(currentType as any) + 1) % types.length;
    updateSetInActiveExercise(exIdx, setIdx, 'type', types[nextIdx]);
  };

  // Filter exercises for insertion modal
  const filteredExercises = exercises.filter((ex) =>
    ex.name.toLowerCase().includes(exerciseSearchQuery.toLowerCase())
  );

  // --- RENDERING MINIMIZED FLOATING BAR ---
  if (isActiveSheetMinimized) {
    return (
      <div className="minimized-workout-bar glass-panel animate-slide-up" onClick={maximizeActiveWorkout} style={{ cursor: 'pointer' }}>
        <div className="minimized-workout-info">
          <span className="minimized-workout-title">{activeWorkout.name}</span>
          <span className="minimized-workout-timer">{formatDuration(activeWorkoutDuration)}</span>
        </div>
        <div className="minimized-workout-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className="minimized-btn accent"
            onClick={maximizeActiveWorkout}
            title="Resume session"
          >
            <Play size={14} fill="currentColor" />
          </button>
          <button
            className="minimized-btn"
            style={{ borderColor: 'rgba(239,68,68,0.3)', color: 'var(--accent-danger)' }}
            onClick={handleCancel}
            title="Cancel session"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  // --- RENDERING FULL SCREEN LOGGER SHEET ---
  return (
    <div className="active-workout-sheet glass-panel animate-slide-up" style={{ backgroundColor: 'var(--bg-secondary)', height: '100%', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header */}
      <div className="workout-sheet-header">
        <div className="workout-sheet-header-left">
          <span className="workout-sheet-timer">{formatDuration(activeWorkoutDuration)}</span>
          <input
            type="text"
            className="workout-sheet-title-input"
            value={activeWorkout.name}
            onChange={(e) => {
              // Directly update name via mock mutation of active workout
              activeWorkout.name = e.target.value;
            }}
            placeholder="Workout Name"
          />
        </div>
        <button
          className="minimized-btn"
          onClick={minimizeActiveWorkout}
          title="Minimize workout tracker"
        >
          <ChevronDown size={18} />
        </button>
      </div>

      {/* Body List */}
      <div className="workout-sheet-body">
        {activeWorkout.exercises.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
            <p>Your workout is empty.</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>
              Add exercises below to begin logging.
            </p>
          </div>
        ) : (
          activeWorkout.exercises.map((ex, exIdx) => {
            const exerciseDetails = exercises.find((e) => e.id === ex.exerciseId);
            const exerciseName = exerciseDetails?.name || 'Exercise';
            const exerciseCategory = exerciseDetails?.category || 'General';

            return (
              <div key={exIdx} className="exercise-log-card animate-fade-in">
                
                {/* Exercise Header */}
                <div className="exercise-log-card-header">
                  <div>
                    <h4 className="exercise-log-name">{exerciseName}</h4>
                    <span className="exercise-log-category">{exerciseCategory}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setWarmupExIndex(exIdx);
                        const firstSet = ex.sets[0];
                        let initialW = '';
                        if (firstSet && firstSet.weight) {
                          initialW = firstSet.weight;
                        } else if (firstSet && firstSet.previousPlaceholder) {
                          const match = firstSet.previousPlaceholder.match(/^([0-9.]+)/);
                          if (match) initialW = match[1];
                        }
                        setWarmupWeight(initialW || '135');
                      }}
                      style={{
                        fontSize: '10px',
                        color: 'var(--accent-blue)',
                        marginLeft: '8px',
                        border: '1px solid rgba(0, 210, 255, 0.2)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: 'rgba(0, 210, 255, 0.05)',
                        fontWeight: '600'
                      }}
                      title="Open warmup calculator"
                    >
                      Warmup Calc
                    </button>
                  </div>
                  <button
                    onClick={() => removeExerciseFromActive(exIdx)}
                    style={{ color: 'var(--text-muted)' }}
                    title="Remove exercise from workout"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* Table */}
                <table className="sets-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }} className="center">Set</th>
                      <th style={{ width: '50px' }} className="center">Type</th>
                      <th>Previous</th>
                      <th style={{ width: '76px' }} className="center">{unitPreference.toUpperCase()}</th>
                      <th style={{ width: '76px' }} className="center">Reps</th>
                      <th style={{ width: '40px' }} className="center">Done</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ex.sets.map((set, setIdx) => {
                      return (
                        <tr key={setIdx} className={`set-row ${set.isCompleted ? 'completed' : ''}`}>
                          {/* Set number / delete button toggle */}
                          <td className="center">
                            <button
                              onClick={() => removeSetFromActiveExercise(exIdx, setIdx)}
                              style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '24px' }}
                              title="Delete set"
                            >
                              {setIdx + 1}
                            </button>
                          </td>

                          {/* Set Type badge click cycle */}
                          <td className="center">
                            <button
                              type="button"
                              className={`set-indicator-btn ${set.type.toLowerCase()}`}
                              onClick={() => cycleSetType(exIdx, setIdx, set.type)}
                              title={`Set type: ${set.type}. Tap to cycle.`}
                            >
                              {set.type}
                            </button>
                          </td>

                          {/* Previous placeholder */}
                          <td>
                            <span className="previous-text">{set.previousPlaceholder || '—'}</span>
                          </td>

                          {/* Weight input */}
                          <td className="center">
                            <input
                              type="text"
                              pattern="[0-9]*\.?[0-9]*"
                              inputMode="decimal"
                              className="set-input"
                              placeholder="0"
                              value={set.weight}
                              onChange={(e) => updateSetInActiveExercise(exIdx, setIdx, 'weight', e.target.value)}
                              disabled={set.isCompleted}
                            />
                          </td>

                          {/* Reps input */}
                          <td className="center">
                            <input
                              type="number"
                              pattern="[0-9]*"
                              inputMode="numeric"
                              className="set-input"
                              placeholder="0"
                              value={set.reps}
                              onChange={(e) => updateSetInActiveExercise(exIdx, setIdx, 'reps', e.target.value)}
                              disabled={set.isCompleted}
                            />
                          </td>

                          {/* Completion checkbox */}
                          <td className="center">
                            <button
                              type="button"
                              className={`chk-box ${set.isCompleted ? 'active' : ''}`}
                              onClick={() => toggleSetCompletion(exIdx, setIdx)}
                              disabled={!set.weight || !set.reps} // Prevent checking incomplete values
                              title="Toggle completed state"
                            >
                              <Check size={16} strokeWidth={3} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Add Set button */}
                <button
                  className="btn-secondary"
                  onClick={() => addSetToActiveExercise(exIdx)}
                  style={{ width: '100%', marginTop: '12px', padding: '6px', fontSize: '12px', background: 'var(--bg-secondary)', borderStyle: 'dashed' }}
                >
                  + Add Set
                </button>
              </div>
            );
          })
        )}

        {/* Workout Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '16px' }}>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Workout Notes</label>
          <textarea
            placeholder="Add a comment, energy level, general feelings..."
            rows={2}
            value={workoutNotes}
            onChange={(e) => setWorkoutNotes(e.target.value)}
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--border-radius-md)', color: '#fff', padding: '12px', fontFamily: 'inherit', resize: 'none', fontSize: '13px' }}
          />
        </div>

        {/* Add Exercise Trigger Button */}
        <button
          className="btn-secondary"
          onClick={() => setShowAddExerciseModal(true)}
          style={{ width: '100%', marginTop: '20px', padding: '12px', borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}
        >
          <Plus size={16} /> Add Exercise
        </button>
      </div>

      {/* Footer Actions */}
      <div className="workout-sheet-footer">
        <button
          className="btn-secondary"
          onClick={handleCancel}
          style={{ flex: 1, borderColor: 'rgba(239,68,68,0.2)', color: 'var(--accent-danger)' }}
        >
          Cancel Workout
        </button>
        <button
          className="btn-primary"
          onClick={handleFinish}
          style={{ flex: 1 }}
        >
          Finish Workout
        </button>
      </div>

      {/* ADD EXERCISE POPUP OVERLAY */}
      {showAddExerciseModal && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'var(--bg-secondary)',
            zIndex: 250,
            display: 'flex',
            flexDirection: 'column'
          }}
          className="animate-slide-up"
        >
          {/* Header */}
          <div className="workout-sheet-header">
            <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Add Exercise</h3>
            <button
              className="minimized-btn"
              onClick={() => {
                setShowAddExerciseModal(false);
                setExerciseSearchQuery('');
              }}
              title="Close list"
            >
              <X size={16} />
            </button>
          </div>

          {/* Search bar inside overlay */}
          <div style={{ padding: '10px 20px', background: 'var(--bg-secondary)' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="search-input"
                placeholder="Search..."
                value={exerciseSearchQuery}
                onChange={(e) => setExerciseSearchQuery(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          {/* Search List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px 20px 20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filteredExercises.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No exercises found
                </div>
              ) : (
                filteredExercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="exercise-item"
                    style={{ background: 'var(--bg-card)' }}
                    onClick={() => {
                      addExerciseToActive(ex.id);
                      setShowAddExerciseModal(false);
                      setExerciseSearchQuery('');
                    }}
                  >
                    <div className="exercise-info">
                      <span className="exercise-title" style={{ fontSize: '14px' }}>{ex.name}</span>
                      <span className="exercise-sub" style={{ fontSize: '11px' }}>{ex.category}</span>
                    </div>
                    <Plus size={16} color="var(--accent-blue)" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* WARMUP CALCULATOR POPUP OVERLAY */}
      {warmupExIndex !== null && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(9, 9, 11, 0.95)',
            zIndex: 300,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          className="animate-fade-in"
        >
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-glass)',
              borderRadius: 'var(--border-radius-md)',
              padding: '20px',
              width: '100%',
              maxWidth: '340px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)'
            }}
            className="animate-slide-up"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Warmup Calculator</h3>
              <button className="minimized-btn" style={{ width: '24px', height: '24px' }} onClick={() => setWarmupExIndex(null)}>
                <X size={12} />
              </button>
            </div>
            
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.4' }}>
              Automatically calculate and insert warmup sets based on your target work weight.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700' }}>TARGET WORK WEIGHT ({unitPreference.toUpperCase()})</label>
              <input
                type="number"
                value={warmupWeight}
                onChange={(e) => setWarmupWeight(e.target.value)}
                placeholder="e.g. 135"
                style={{ width: '100%', padding: '10px' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '20px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700' }}>WARMUP PROTOCOL</label>
              <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: '8px', padding: '2px', border: '1px solid var(--border-glass)' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1, padding: '6px', fontSize: '12px', border: 'none', background: warmupProtocol === 'standard' ? 'var(--bg-card)' : 'transparent', color: warmupProtocol === 'standard' ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                  onClick={() => setWarmupProtocol('standard')}
                >
                  Standard (4 sets)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1, padding: '6px', fontSize: '12px', border: 'none', background: warmupProtocol === 'quick' ? 'var(--bg-card)' : 'transparent', color: warmupProtocol === 'quick' ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                  onClick={() => setWarmupProtocol('quick')}
                >
                  Quick (3 sets)
                </button>
              </div>
            </div>

            {/* Calculation Preview */}
            <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px', fontSize: '11px', textTransform: 'uppercase' }}>Preview Generated Sets</div>
              {(() => {
                const targetVal = parseFloat(warmupWeight) || 0;
                const steps = warmupProtocol === 'standard'
                  ? [{ pct: 0.50, reps: 10 }, { pct: 0.60, reps: 8 }, { pct: 0.75, reps: 5 }, { pct: 0.90, reps: 2 }]
                  : [{ pct: 0.50, reps: 8 }, { pct: 0.70, reps: 4 }, { pct: 0.90, reps: 2 }];
                const stepVal = unitPreference === 'lbs' ? 5 : 2.5;
                
                return steps.map((step, sIdx) => {
                  const calcW = Math.round((targetVal * step.pct) / stepVal) * stepVal;
                  return (
                    <div key={sIdx} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                      <span>Set {sIdx + 1} ({Math.round(step.pct * 100)}%)</span>
                      <span style={{ fontWeight: '700', color: 'var(--accent-blue)' }}>{calcW} {unitPreference} x {step.reps} reps</span>
                    </div>
                  );
                });
              })()}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setWarmupExIndex(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  const targetVal = parseFloat(warmupWeight) || 0;
                  const steps = warmupProtocol === 'standard'
                    ? [{ pct: 0.50, reps: 10 }, { pct: 0.60, reps: 8 }, { pct: 0.75, reps: 5 }, { pct: 0.90, reps: 2 }]
                    : [{ pct: 0.50, reps: 8 }, { pct: 0.70, reps: 4 }, { pct: 0.90, reps: 2 }];
                  const stepVal = unitPreference === 'lbs' ? 5 : 2.5;

                  const warmups = steps.map(step => ({
                    type: 'W' as const,
                    weight: (Math.round((targetVal * step.pct) / stepVal) * stepVal).toString(),
                    reps: step.reps.toString(),
                    isCompleted: false
                  }));

                  if (warmupExIndex !== null) {
                    addWarmupSetsToActiveExercise(warmupExIndex, warmups);
                  }
                  setWarmupExIndex(null);
                }}
              >
                Apply Sets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
