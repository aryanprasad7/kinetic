import React, { useState } from 'react';
import { useWorkout, type RoutineExerciseTemplate, type SetType } from '../WorkoutContext';
import { Play, Flame, Calendar, Plus, X, Search, Trash2 } from 'lucide-react';

export const HomePanel: React.FC = () => {
  const { routines, history, exercises, startWorkout, createRoutine, deleteRoutine } = useWorkout();

  // Template Creator UI State
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateNotes, setTemplateNotes] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<{ exerciseId: string; setsCount: number }[]>([]);
  const [showAddExModal, setShowAddExModal] = useState(false);
  const [exSearchQuery, setExSearchQuery] = useState('');

  // Generate last 28 days for the streak grid
  const getStreakData = () => {
    const cells = [];
    const today = new Date();
    for (let i = 27; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateString = date.toDateString();
      const hasWorkout = history.some(h => new Date(h.startTime).toDateString() === dateString);

      cells.push({
        date,
        hasWorkout,
        isToday: date.toDateString() === today.toDateString()
      });
    }
    return cells;
  };

  const streakCells = getStreakData();
  
  // Calculate current streak
  const calculateStreak = () => {
    let streak = 0;
    const today = new Date();
    const checkedDates = new Set<string>();

    let testDate = new Date(today);
    testDate.setHours(0, 0, 0, 0);

    const hasWorkoutToday = history.some(h => new Date(h.startTime).toDateString() === today.toDateString());
    if (!hasWorkoutToday) {
      testDate.setDate(testDate.getDate() - 1);
    }

    while (true) {
      const testDateString = testDate.toDateString();
      const didWorkout = history.some(h => new Date(h.startTime).toDateString() === testDateString);
      
      if (didWorkout && !checkedDates.has(testDateString)) {
        streak++;
        checkedDates.add(testDateString);
        testDate.setDate(testDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  // --- Template Creation Logics ---
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      alert('Please enter a routine name.');
      return;
    }
    if (selectedExercises.length === 0) {
      alert('Please add at least one exercise to your routine.');
      return;
    }

    // Map selected exercises to database format
    const routineExs: RoutineExerciseTemplate[] = selectedExercises.map((se) => {
      // Generate default sets
      const sets = Array.from({ length: se.setsCount }).map(() => ({
        type: 'N' as SetType,
        defaultWeightKg: 0,
        defaultReps: 0,
      }));

      return {
        exerciseId: se.exerciseId,
        sets,
      };
    });

    await createRoutine(templateName.trim(), templateNotes.trim(), routineExs);

    // Reset fields
    setTemplateName('');
    setTemplateNotes('');
    setSelectedExercises([]);
    setIsCreatingTemplate(false);
  };

  const handleAddExerciseToTemplate = (exId: string) => {
    // Check if already added
    if (selectedExercises.some(se => se.exerciseId === exId)) return;
    
    setSelectedExercises(prev => [...prev, { exerciseId: exId, setsCount: 3 }]);
    setShowAddExModal(false);
    setExSearchQuery('');
  };

  const handleRemoveExerciseFromTemplate = (idx: number) => {
    setSelectedExercises(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSetCountChange = (idx: number, delta: number) => {
    setSelectedExercises(prev => {
      const updated = [...prev];
      const nextCount = updated[idx].setsCount + delta;
      if (nextCount > 0 && nextCount <= 12) {
        updated[idx].setsCount = nextCount;
      }
      return updated;
    });
  };

  const filteredExercises = exercises.filter(ex => 
    ex.name.toLowerCase().includes(exSearchQuery.toLowerCase())
  );

  return (
    <div className="animate-fade-in" style={{ position: 'relative' }}>
      
      {/* Header Profile Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.5px', margin: '0' }}>Kinetic</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Build strength, log consistency.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255, 95, 31, 0.1)', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(255, 95, 31, 0.25)' }}>
          <Flame size={16} fill="#ff5f1f" color="#ff5f1f" />
          <span style={{ color: 'var(--text-primary)', fontWeight: '700', fontSize: '14px' }}>{currentStreak} Day Streak</span>
        </div>
      </div>

      {/* Quick Start Card */}
      <div className="routine-card" style={{ border: '1px solid rgba(0, 210, 255, 0.3)', background: 'linear-gradient(135deg, rgba(28, 28, 30, 0.9) 0%, rgba(0, 210, 255, 0.05) 100%)' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>Quick Start</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>Start an empty workout on the fly. You can add and configure exercises as you lift.</p>
        <button className="btn-primary" style={{ width: '100%' }} onClick={() => startWorkout(null)}>
          <Play size={16} fill="currentColor" /> Start an Empty Workout
        </button>
      </div>

      {/* Consistency Streak Grid */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', padding: '16px', borderRadius: 'var(--border-radius-md)', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Calendar size={16} color="var(--accent-blue)" />
          <h3 style={{ fontSize: '14px', fontWeight: '700' }}>Consistency Calendar</h3>
        </div>
        <div className="streak-grid">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div key={i} className="streak-day-label">{d}</div>
          ))}
          {streakCells.map((cell, idx) => (
            <div
              key={idx}
              className={`streak-day-cell ${cell.hasWorkout ? 'active' : ''} ${cell.isToday ? 'today' : ''}`}
              title={cell.date.toDateString()}
            />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span>27 days ago</span>
          <span>Today</span>
        </div>
      </div>

      {/* Routines Templates Header Section */}
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Routines</span>
        <button
          className="btn-secondary"
          style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}
          onClick={() => setIsCreatingTemplate(true)}
        >
          <Plus size={12} /> New Template
        </button>
      </div>

      {/* Routines Templates Display */}
      {routines.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-secondary)', fontSize: '13px' }}>
          No workout routines saved. Click "+ New Template" to create one.
        </div>
      ) : (
        routines.map((routine) => (
          <div key={routine.id} className="routine-card">
            <div className="routine-header">
              <span className="routine-title">{routine.name}</span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  className="minimized-btn"
                  style={{ width: '28px', height: '28px' }}
                  onClick={() => {
                    if (confirm(`Delete the template "${routine.name}"?`)) {
                      deleteRoutine(routine.id);
                    }
                  }}
                  title="Delete routine template"
                >
                  <Trash2 size={12} color="var(--accent-danger)" />
                </button>
                <button
                  className="minimized-btn accent"
                  style={{ width: '28px', height: '28px' }}
                  onClick={() => startWorkout(routine.id)}
                  title="Start template workout session"
                >
                  <Play size={12} fill="currentColor" />
                </button>
              </div>
            </div>
            {routine.notes && (
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '8px', fontStyle: 'italic' }}>
                {routine.notes}
              </p>
            )}
            <div className="routine-exercises">
              {routine.exercises.map((templateEx, idx) => {
                const exerciseName = exercises.find((e) => e.id === templateEx.exerciseId)?.name || 'Exercise';
                return (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span>{idx + 1}. {exerciseName}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{templateEx.sets.length} sets</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {/* CREATE NEW ROUTINE TEMPLATE FULL PANEL OVERLAY */}
      {isCreatingTemplate && (
        <div
          style={{
            position: 'absolute',
            top: -20,
            left: -20,
            right: -20,
            bottom: -100,
            background: 'var(--bg-secondary)',
            zIndex: 150,
            display: 'flex',
            flexDirection: 'column',
            padding: '20px'
          }}
          className="animate-slide-up"
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800' }}>Create Workout Template</h3>
            <button
              className="minimized-btn"
              onClick={() => {
                setIsCreatingTemplate(false);
                setSelectedExercises([]);
              }}
              title="Close template builder"
            >
              <X size={16} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSaveTemplate} style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700' }}>TEMPLATE NAME</label>
              <input
                type="text"
                placeholder="e.g. Push Day A"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                required
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '16px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700' }}>NOTES / DESCRIPTION</label>
              <input
                type="text"
                placeholder="e.g. Warm up rotator cuffs, heavy focus on incline chest"
                value={templateNotes}
                onChange={(e) => setTemplateNotes(e.target.value)}
              />
            </div>

            {/* Selected Exercises list for routine */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '700' }}>Exercises</h4>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '11px', borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}
                onClick={() => setShowAddExModal(true)}
              >
                + Add Exercise
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', marginBottom: '20px' }}>
              {selectedExercises.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '12px', border: '1px dashed var(--border-glass)', borderRadius: '10px' }}>
                  No exercises added. Click "+ Add Exercise" to start building your template.
                </div>
              ) : (
                selectedExercises.map((se, idx) => {
                  const name = exercises.find((e) => e.id === se.exerciseId)?.name || 'Exercise';
                  return (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-glass)',
                        padding: '12px 14px',
                        borderRadius: 'var(--border-radius-md)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                      className="animate-fade-in"
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '600' }}>{name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleSetCountChange(idx, -1)}
                            style={{ width: '22px', height: '22px', borderRadius: '4px', background: 'var(--bg-input)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold' }}
                          >
                            -
                          </button>
                          <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 'bold' }}>{se.setsCount} Sets</span>
                          <button
                            type="button"
                            onClick={() => handleSetCountChange(idx, 1)}
                            style={{ width: '22px', height: '22px', borderRadius: '4px', background: 'var(--bg-input)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold' }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExerciseFromTemplate(idx)}
                        style={{ color: 'var(--text-muted)' }}
                        title="Remove from template"
                      >
                        <Trash2 size={14} color="var(--accent-danger)" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Submit */}
            <div style={{ display: 'flex', gap: '10px', marginTop: 'auto' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  setIsCreatingTemplate(false);
                  setSelectedExercises([]);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                Save Template
              </button>
            </div>
          </form>

          {/* CHOOSE EXERCISE DIALOG MODAL (within template creation overlay) */}
          {showAddExModal && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'var(--bg-secondary)',
                zIndex: 180,
                display: 'flex',
                flexDirection: 'column'
              }}
              className="animate-slide-up"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-glass)' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800' }}>Select Exercise</h3>
                <button className="minimized-btn" onClick={() => setShowAddExModal(false)} title="Close select modal">
                  <X size={16} />
                </button>
              </div>

              <div style={{ padding: '10px 20px' }}>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={14}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search..."
                    value={exSearchQuery}
                    onChange={(e) => setExSearchQuery(e.target.value)}
                    style={{ paddingLeft: '40px', padding: '8px 12px' }}
                  />
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px 20px 20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {filteredExercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="exercise-item"
                      style={{ cursor: 'pointer', padding: '10px 14px' }}
                      onClick={() => handleAddExerciseToTemplate(ex.id)}
                    >
                      <div className="exercise-info">
                        <span className="exercise-title" style={{ fontSize: '13px' }}>{ex.name}</span>
                        <span className="exercise-sub" style={{ fontSize: '11px' }}>{ex.category}</span>
                      </div>
                      <Plus size={14} color="var(--accent-blue)" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
