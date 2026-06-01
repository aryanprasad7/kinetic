import React, { useState } from 'react';
import { useWorkout } from '../WorkoutContext';
import { TrendingUp, Award, Activity, Calendar } from 'lucide-react';
import { MuscleHeatmap } from './MuscleHeatmap';

export const AnalyticsPanel: React.FC = () => {
  const { history, exercises, convertKgToDisplay, unitPreference } = useWorkout();
  
  // Set default exercise to "Bench Press (Barbell)" (id: '1')
  const [selectedExerciseId, setSelectedExerciseId] = useState('1');
  const [metric, setMetric] = useState<'volume' | 'oneRepMax'>('volume');
  const [hoveredPoint, setHoveredPoint] = useState<{ index: number; x: number; y: number; val: number; dateStr: string } | null>(null);
  
  // Muscle Heatmap States
  const [selectedMuscleCategory, setSelectedMuscleCategory] = useState('Chest');

  const handleSelectMuscle = (category: string) => {
    setSelectedMuscleCategory(category);
    
    // Find the first exercise in this category that has history, or any exercise in this category
    const matchedEx = availableExercisesForDropdown.find(ex => ex.category === category);
    if (matchedEx) {
      setSelectedExerciseId(matchedEx.id);
    } else {
      const fallback = exercises.find(ex => ex.category === category);
      if (fallback) {
        setSelectedExerciseId(fallback.id);
      }
    }
  };

  // Calculate Weekly Set Volume Split
  const getWeeklySetSplit = () => {
    const counts: Record<string, number> = {
      Chest: 0,
      Back: 0,
      Legs: 0,
      Shoulders: 0,
      Arms: 0,
      Core: 0
    };
    
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentWorkouts = history.filter(h => h.startTime >= sevenDaysAgo);
    let totalSets = 0;

    recentWorkouts.forEach(workout => {
      workout.exercises.forEach(ex => {
        const details = exercises.find(e => e.id === ex.exerciseId);
        if (details && counts[details.category] !== undefined) {
          const cnt = ex.sets.filter(s => s.type !== 'W').length; // exclude warmups
          counts[details.category] += cnt;
          totalSets += cnt;
        }
      });
    });
    
    return { counts, totalSets };
  };

  const { counts: weeklyCounts, totalSets: weeklyTotalSets } = getWeeklySetSplit();

  // Get list of exercises that have actually been performed at least once
  const loggedExerciseIds = Array.from(
    new Set(
      history.flatMap((w) => w.exercises.map((ex) => ex.exerciseId))
    )
  );

  const availableExercisesForDropdown = exercises.filter(
    (ex) => loggedExerciseIds.includes(ex.id) || ex.id === '1' // Make sure Bench Press is always selectable
  );

  // Compile history data points for selected exercise
  const getDataPoints = () => {
    const points: { date: Date; value: number; detailStr: string }[] = [];

    // Sort history chronologically (oldest first) for graphing
    const chronologicalHistory = [...history].sort((a, b) => a.startTime - b.startTime);

    chronologicalHistory.forEach((workout) => {
      const match = workout.exercises.find((ex) => ex.exerciseId === selectedExerciseId);
      if (match && match.sets.length > 0) {
        let val = 0;
        let detailStr = '';

        if (metric === 'volume') {
          // Volume = sum(weight * reps)
          const volKg = match.sets.reduce((sum, s) => sum + (s.weightKg * s.reps), 0);
          val = convertKgToDisplay(volKg);
          detailStr = `${match.sets.length} sets logged`;
        } else {
          // Est 1RM = max(weight * (1 + reps / 30))
          let max1RMKg = 0;
          let bestSet = match.sets[0];
          
          match.sets.forEach((set) => {
            // Epley 1RM formula
            const oneRepMax = set.weightKg * (1 + set.reps / 30);
            if (oneRepMax > max1RMKg) {
              max1RMKg = oneRepMax;
              bestSet = set;
            }
          });

          val = convertKgToDisplay(max1RMKg);
          const displayW = Math.round(convertKgToDisplay(bestSet.weightKg) * 10) / 10;
          detailStr = `Best set: ${displayW} ${unitPreference} x ${bestSet.reps}`;
        }

        points.push({
          date: new Date(workout.startTime),
          value: Math.round(val * 10) / 10,
          detailStr
        });
      }
    });

    return points;
  };

  const dataPoints = getDataPoints();

  // SVG Chart Dimensions
  const paddingX = 40;
  const paddingY = 30;
  const width = 380;
  const height = 180;

  // Render SVG elements if we have at least 2 data points
  let chartContent = null;
  if (dataPoints.length >= 2) {
    const values = dataPoints.map((p) => p.value);
    const maxVal = Math.max(...values) * 1.05; // 5% ceiling padding
    const minVal = Math.min(...values) * 0.95; // 5% floor padding
    const valRange = maxVal - minVal || 1;

    // Coordinate mappings
    const getX = (idx: number) => {
      return paddingX + (idx / (dataPoints.length - 1)) * (width - 2 * paddingX);
    };
    const getY = (val: number) => {
      return height - paddingY - ((val - minVal) / valRange) * (height - 2 * paddingY);
    };

    // Build line path details
    let pathD = `M ${getX(0)} ${getY(dataPoints[0].value)}`;
    let areaD = `M ${getX(0)} ${height - paddingY} L ${getX(0)} ${getY(dataPoints[0].value)}`;

    for (let i = 1; i < dataPoints.length; i++) {
      const x = getX(i);
      const y = getY(dataPoints[i].value);
      pathD += ` L ${x} ${y}`;
      areaD += ` L ${x} ${y}`;
    }

    areaD += ` L ${getX(dataPoints.length - 1)} ${height - paddingY} Z`;

    chartContent = (
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-success)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--accent-success)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const val = minVal + ratio * valRange;
          const y = getY(val);
          return (
            <g key={idx}>
              <line
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth={1}
              />
              <text
                x={paddingX - 8}
                y={y + 4}
                fill="var(--text-muted)"
                fontSize="9"
                textAnchor="end"
                fontWeight="500"
              >
                {Math.round(val).toLocaleString()}
              </text>
            </g>
          );
        })}

        {/* X-axis date labels */}
        {dataPoints.map((pt, idx) => {
          if (idx === 0 || idx === dataPoints.length - 1 || dataPoints.length <= 4 || (idx % Math.floor(dataPoints.length / 3) === 0)) {
            const x = getX(idx);
            const dateStr = pt.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            return (
              <text
                key={idx}
                x={x}
                y={height - 8}
                fill="var(--text-muted)"
                fontSize="9"
                textAnchor="middle"
                fontWeight="500"
              >
                {dateStr}
              </text>
            );
          }
          return null;
        })}

        {/* Gradient fill under curve */}
        <path d={areaD} fill="url(#chartGradient)" />

        {/* Main line path */}
        <path
          d={pathD}
          fill="none"
          stroke="var(--accent-success)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points glowing dots */}
        {dataPoints.map((pt, idx) => {
          const x = getX(idx);
          const y = getY(pt.value);
          const isHovered = hoveredPoint?.index === idx;
          const dateStr = pt.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
          
          return (
            <g key={idx}>
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 6 : 4}
                fill={isHovered ? 'var(--accent-blue)' : 'var(--bg-secondary)'}
                stroke="var(--accent-success)"
                strokeWidth={2}
                style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
                onMouseEnter={() => setHoveredPoint({ index: idx, x, y, val: pt.value, dateStr })}
                onMouseLeave={() => setHoveredPoint(null)}
                onClick={() => setHoveredPoint({ index: idx, x, y, val: pt.value, dateStr })}
              />
            </g>
          );
        })}
      </svg>
    );
  } else if (dataPoints.length === 1) {
    chartContent = (
      <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
        <Activity size={24} color="var(--accent-blue)" style={{ marginBottom: '8px' }} />
        <p>1 workout logged for this exercise.</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px' }}>
          Log at least 2 sessions to render the performance graph.
        </p>
      </div>
    );
  } else {
    chartContent = (
      <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
        No historical logs found for this exercise.
      </div>
    );
  }

  // Calculate highest record in history
  const getPersonalRecord = () => {
    if (dataPoints.length === 0) return 0;
    return Math.max(...dataPoints.map((p) => p.value));
  };

  const personalRecord = getPersonalRecord();

  return (
    <div className="animate-fade-in">
      <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.5px', marginBottom: '20px' }}>Analytics</h1>

      {/* SVG Human Muscle Balance Heatmap */}
      <MuscleHeatmap selectedMuscle={selectedMuscleCategory} onSelectMuscle={handleSelectMuscle} />

      {/* Weekly Set Split Progress Bars */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px' }}>Weekly Set Volume Split</h3>
        {weeklyTotalSets === 0 ? (
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', padding: '10px 0' }}>
            No working sets logged in the last 7 days.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {Object.entries(weeklyCounts)
              .sort((a, b) => b[1] - a[1]) // Sort by set count descending
              .map(([cat, count]) => {
                const pct = weeklyTotalSets > 0 ? Math.round((count / weeklyTotalSets) * 100) : 0;
                if (count === 0) return null; // Hide categories with 0 sets
                return (
                  <div key={cat} className="animate-fade-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{cat}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{count} sets ({pct}%)</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, var(--accent-blue) 0%, var(--accent-success) 100%)',
                          borderRadius: '3px',
                          boxShadow: '0 0 6px rgba(0, 210, 255, 0.3)'
                        }}
                      />
                    </div>
                  </div>
                );
              })
            }
          </div>
        )}
      </div>

      {/* Select Exercise Dropdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '16px' }}>
        <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Select Exercise</label>
        <select
          value={selectedExerciseId}
          onChange={(e) => setSelectedExerciseId(e.target.value)}
          style={{ width: '100%', padding: '12px', fontSize: '14px', borderRadius: 'var(--border-radius-md)' }}
        >
          {availableExercisesForDropdown.map((ex) => (
            <option key={ex.id} value={ex.id}>{ex.name}</option>
          ))}
        </select>
      </div>

      {/* Chart Box */}
      <div className="chart-card">
        <div className="chart-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TrendingUp size={16} color="var(--accent-kinetic)" />
            <span style={{ fontSize: '14px', fontWeight: '700' }}>Performance Chart</span>
          </div>
          <div className="chart-metric-toggle">
            <button
              className={`chart-toggle-btn ${metric === 'volume' ? 'active' : ''}`}
              onClick={() => setMetric('volume')}
            >
              Volume
            </button>
            <button
              className={`chart-toggle-btn ${metric === 'oneRepMax' ? 'active' : ''}`}
              onClick={() => setMetric('oneRepMax')}
            >
              Est 1RM
            </button>
          </div>
        </div>

        {/* SVG Container */}
        <div className="chart-svg-container" style={{ minHeight: '180px' }}>
          {chartContent}
        </div>

        {/* Hover Tooltip display */}
        {hoveredPoint ? (
          <div className="chart-tooltip animate-fade-in">
            <div style={{ fontWeight: '700', color: 'var(--accent-blue)' }}>{hoveredPoint.val} {unitPreference}</div>
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>{hoveredPoint.dateStr}</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{dataPoints[hoveredPoint.index].detailStr}</div>
          </div>
        ) : dataPoints.length > 0 ? (
          <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)', marginTop: '12px' }}>
            Hover or tap on dots to view values
          </div>
        ) : null}
      </div>

      {/* PR Card Summary */}
      {personalRecord > 0 && (
        <div className="routine-card" style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', color: 'var(--accent-success)', flexShrink: 0, justifyContent: 'center' }}>
            <Award size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase' }}>
              Personal Record ({metric === 'volume' ? 'Volume' : 'Est. 1RM'})
            </div>
            <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '2px' }}>
              {personalRecord} <span style={{ fontSize: '12px', fontWeight: '500' }}>{unitPreference}</span>
            </div>
          </div>
        </div>
      )}

      {/* Chronological history list for the exercise */}
      <div className="section-header">Workout Logs</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {dataPoints.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            No logs available. Use this exercise in a workout session.
          </div>
        ) : (
          [...dataPoints].reverse().map((pt, idx) => (
            <div
              key={idx}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-glass)',
                padding: '12px 16px',
                borderRadius: 'var(--border-radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={14} color="var(--text-muted)" />
                <span style={{ fontSize: '13px', fontWeight: '500' }}>
                  {pt.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-kinetic)' }}>
                  {pt.value} {unitPreference}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{pt.detailStr}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
