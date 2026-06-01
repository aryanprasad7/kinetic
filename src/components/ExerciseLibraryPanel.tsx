import React, { useState } from 'react';
import { useWorkout } from '../WorkoutContext';
import { Search, Plus, Check } from 'lucide-react';

export const ExerciseLibraryPanel: React.FC = () => {
  const { exercises, activeWorkout, addExerciseToActive, createCustomExercise } = useWorkout();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Chest');
  const [addedExercises, setAddedExercises] = useState<Record<string, boolean>>({});

  const categories = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

  // Filter exercises based on search query and category selection
  const filteredExercises = exercises.filter((ex) => {
    const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || ex.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    createCustomExercise(customName.trim(), customCategory);
    setCustomName('');
    setIsCreatingCustom(false);
  };

  const handleAddToActive = (id: string) => {
    addExerciseToActive(id);
    setAddedExercises(prev => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setAddedExercises(prev => ({ ...prev, [id]: false }));
    }, 1500); // Reset indicator after 1.5s
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.5px', margin: 0 }}>Exercises</h1>
        <button
          className="btn-secondary"
          style={{ padding: '6px 12px', fontSize: '12px' }}
          onClick={() => setIsCreatingCustom(!isCreatingCustom)}
        >
          {isCreatingCustom ? 'Cancel' : 'Create Custom'}
        </button>
      </div>

      {/* Create Custom Exercise Form */}
      {isCreatingCustom && (
        <form
          onSubmit={handleAddCustom}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
            padding: '16px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
          className="animate-slide-up"
        >
          <h3 style={{ fontSize: '15px', fontWeight: '700' }}>Create Custom Exercise</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>EXERCISE NAME</label>
            <input
              type="text"
              placeholder="e.g. Incline Bench Press (Barbell)"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>MUSCLE GROUP</label>
            <select
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
            >
              {categories.filter(c => c !== 'All').map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '6px' }}>
            Save Exercise
          </button>
        </form>
      )}

      {/* Search Input */}
      <div className="search-bar">
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="search-input"
            placeholder="Search exercises..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '40px' }}
          />
        </div>
      </div>

      {/* Category Filters Badge Scroll Row */}
      <div className="filter-row">
        {categories.map((category) => (
          <button
            key={category}
            className={`filter-badge ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Active Workout Hint */}
      {activeWorkout && (
        <div
          style={{
            background: 'rgba(0, 210, 255, 0.1)',
            border: '1px solid rgba(0, 210, 255, 0.2)',
            padding: '10px 14px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '12px',
            fontSize: '12px',
            color: 'var(--text-primary)',
            textAlign: 'center'
          }}
        >
          Workout Active: Tap <span style={{ color: 'var(--accent-blue)', fontWeight: 'bold' }}>+ Add</span> to add to session.
        </div>
      )}

      {/* Exercise List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {filteredExercises.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '14px' }}>
            No exercises found matching your search.
          </div>
        ) : (
          filteredExercises.map((ex) => (
            <div key={ex.id} className="exercise-item">
              <div className="exercise-info">
                <span className="exercise-title">{ex.name}</span>
                <span className="exercise-sub">{ex.category} {ex.isCustom ? '• Custom' : ''}</span>
              </div>
              
              {activeWorkout && (
                <button
                  className={`minimized-btn ${addedExercises[ex.id] ? 'accent' : ''}`}
                  onClick={() => handleAddToActive(ex.id)}
                  style={{
                    backgroundColor: addedExercises[ex.id] ? 'var(--accent-success)' : 'var(--bg-secondary)',
                    borderColor: addedExercises[ex.id] ? 'var(--accent-success)' : 'var(--border-glass)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    width: 'auto',
                    borderRadius: '20px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                  title="Add to active workout"
                >
                  {addedExercises[ex.id] ? (
                    <>
                      <Check size={12} strokeWidth={3} /> Added
                    </>
                  ) : (
                    <>
                      <Plus size={12} /> Add
                    </>
                  )}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
