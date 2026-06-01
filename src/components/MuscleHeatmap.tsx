import React from 'react';
import { useWorkout } from '../WorkoutContext';

interface MuscleHeatmapProps {
  selectedMuscle: string;
  onSelectMuscle: (muscle: string) => void;
}

export const MuscleHeatmap: React.FC<MuscleHeatmapProps> = ({ selectedMuscle, onSelectMuscle }) => {
  const { history, exercises } = useWorkout();

  // 1. Calculate sets per muscle group in the last 7 days
  const getWeeklyMuscleScores = (): Record<string, number> => {
    const scores: Record<string, number> = {
      Chest: 0,
      Back: 0,
      Legs: 0,
      Shoulders: 0,
      Arms: 0,
      Core: 0,
    };

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentWorkouts = history.filter(h => h.startTime >= sevenDaysAgo);

    recentWorkouts.forEach(workout => {
      workout.exercises.forEach(ex => {
        const exerciseDetails = exercises.find(e => e.id === ex.exerciseId);
        if (exerciseDetails) {
          const category = exerciseDetails.category;
          if (scores[category] !== undefined) {
            const completedSetsCount = ex.sets.filter(s => s.type !== 'W').length; // exclude warmups
            scores[category] += completedSetsCount;
          }
        }
      });
    });

    return scores;
  };

  const muscleScores = getWeeklyMuscleScores();

  // 2. Color mapping based on set count (applied to fills)
  const getMuscleColor = (muscle: string) => {
    const score = muscleScores[muscle] || 0;
    if (score === 0) return 'rgba(0, 210, 255, 0.0)'; // Transparent by default
    if (score <= 3) return 'rgba(0, 210, 255, 0.35)'; // Low volume (kinetic cyan fill)
    if (score <= 8) return 'rgba(0, 210, 255, 0.65)'; // Moderate volume
    return 'rgba(16, 185, 129, 0.65)'; // High volume (glowing emerald green fill)
  };

  const getStroke = (muscle: string) => {
    if (selectedMuscle === muscle) return '#ffffff';
    const score = muscleScores[muscle] || 0;
    return score > 0 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.05)';
  };

  const getStrokeWidth = (muscle: string) => {
    return selectedMuscle === muscle ? '3.5' : '1';
  };

  const getFilter = (muscle: string) => {
    return selectedMuscle === muscle ? 'url(#glow-heavy)' : undefined;
  };

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(15, 15, 18, 0.98) 100%)', 
      border: '1px solid var(--border-glass)', 
      borderRadius: 'var(--border-radius-md)', 
      padding: '16px', 
      marginBottom: '16px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <style>{`
        .interactive-muscle {
          cursor: pointer;
          transition: fill 0.2s ease, stroke 0.2s ease, filter 0.2s ease;
        }
        .interactive-muscle:hover {
          fill: rgba(0, 210, 255, 0.25) !important;
          stroke: var(--accent-blue) !important;
          stroke-width: 2.5px !important;
          filter: drop-shadow(0 0 6px var(--accent-blue));
        }
      `}</style>

      <div style={{ textAlign: 'center', marginBottom: '14px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '0.5px' }}>
          Anatomical Muscle Heatmap
        </h3>
        <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Select a muscle region below to view progress charts
        </p>
      </div>

      <div style={{ 
        position: 'relative', 
        width: '100%', 
        maxWidth: '350px',
        aspectRatio: '1/1',
        margin: '0 auto',
        backgroundColor: '#000000',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8), 0 4px 12px rgba(0, 0, 0, 0.5)',
        overflow: 'hidden'
      }}>
        {/* Grayscale Realistic 3D Muscle Figurines Background */}
        <img 
          src="/muscle_body_model.png" 
          alt="Muscular Figurine Anatomy"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none',
            opacity: 0.9
          }}
        />

        {/* Dynamic Scan Line */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '2px',
          background: 'linear-gradient(90deg, transparent, rgba(0, 210, 255, 0.3), transparent)',
          animation: 'scan-line 6s linear infinite',
          pointerEvents: 'none'
        }} />

        <style>{`
          @keyframes scan-line {
            0% { transform: translateY(0); }
            100% { transform: translateY(350px); }
          }
        `}</style>

        {/* Interactive SVG Overlay (1024x1024 coordinates align with figures) */}
        <svg 
          viewBox="0 0 1024 1024" 
          style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            width: '100%', 
            height: '100%',
            pointerEvents: 'auto'
          }}
        >
          <defs>
            <filter id="glow-heavy" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="10" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ==================== ANTERIOR / FRONT (Left Figure, center ~ 275) ==================== */}
          <g>
            {/* Chest */}
            <path 
              className="interactive-muscle"
              d="M 271,195 L 210,200 C 194,215 192,250 205,280 C 220,285 250,288 271,280 Z" 
              fill={getMuscleColor('Chest')} 
              stroke={getStroke('Chest')} 
              strokeWidth={getStrokeWidth('Chest')}
              filter={getFilter('Chest')}
              onClick={() => onSelectMuscle('Chest')} 
            />
            <path 
              className="interactive-muscle"
              d="M 279,195 L 340,200 C 356,215 358,250 345,280 C 330,285 300,288 279,280 Z" 
              fill={getMuscleColor('Chest')} 
              stroke={getStroke('Chest')} 
              strokeWidth={getStrokeWidth('Chest')}
              filter={getFilter('Chest')}
              onClick={() => onSelectMuscle('Chest')} 
            />

            {/* Shoulders */}
            <path 
              className="interactive-muscle"
              d="M 210,200 C 175,185 152,210 138,240 C 132,260 145,275 170,270 C 185,260 200,230 210,200 Z" 
              fill={getMuscleColor('Shoulders')} 
              stroke={getStroke('Shoulders')} 
              strokeWidth={getStrokeWidth('Shoulders')}
              filter={getFilter('Shoulders')}
              onClick={() => onSelectMuscle('Shoulders')} 
            />
            <path 
              className="interactive-muscle"
              d="M 340,200 C 375,185 398,210 412,240 C 418,260 405,275 380,270 C 365,260 350,230 340,200 Z" 
              fill={getMuscleColor('Shoulders')} 
              stroke={getStroke('Shoulders')} 
              strokeWidth={getStrokeWidth('Shoulders')}
              filter={getFilter('Shoulders')}
              onClick={() => onSelectMuscle('Shoulders')} 
            />

            {/* Core / Abs */}
            <path 
              className="interactive-muscle"
              d="M 205,282 L 345,282 C 355,320 358,400 355,460 C 352,490 348,500 345,505 C 315,515 295,515 275,512 C 255,515 235,515 205,505 C 202,500 198,490 195,460 C 192,400 195,320 205,282 Z" 
              fill={getMuscleColor('Core')} 
              stroke={getStroke('Core')} 
              strokeWidth={getStrokeWidth('Core')}
              filter={getFilter('Core')}
              onClick={() => onSelectMuscle('Core')} 
            />

            {/* Upper Arms */}
            <path 
              className="interactive-muscle"
              d="M 150,275 C 138,295 125,320 125,355 C 125,375 130,385 140,380 C 148,370 152,325 152,275 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />
            <path 
              className="interactive-muscle"
              d="M 400,275 C 412,295 425,320 425,355 C 425,375 420,385 410,380 C 402,370 398,325 398,275 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />

            {/* Forearms */}
            <path 
              className="interactive-muscle"
              d="M 145,380 C 125,395 102,420 91,450 C 85,475 90,510 100,515 C 112,515 132,470 142,425 C 148,400 148,390 145,380 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />
            <path 
              className="interactive-muscle"
              d="M 405,380 C 425,395 448,420 459,450 C 465,475 460,510 450,515 C 438,515 418,470 408,425 C 402,400 402,390 405,380 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />

            {/* Legs (Quads) */}
            <path 
              className="interactive-muscle"
              d="M 260,510 C 230,510 190,515 178,550 C 172,600 178,660 188,720 C 205,730 225,730 248,720 C 255,670 262,590 260,510 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
            <path 
              className="interactive-muscle"
              d="M 290,510 C 320,510 360,515 372,550 C 378,600 372,660 362,720 C 345,730 325,730 302,720 C 295,670 288,590 290,510 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />

            {/* Calves (Front) */}
            <path 
              className="interactive-muscle"
              d="M 220,730 C 215,750 185,760 182,800 C 180,840 188,890 196,920 C 210,925 220,920 232,890 C 240,850 240,780 236,730 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
            <path 
              className="interactive-muscle"
              d="M 330,730 C 335,750 365,760 368,800 C 370,840 362,890 354,920 C 340,925 330,920 318,890 C 310,850 310,780 314,730 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
          </g>

          {/* ==================== POSTERIOR / BACK (Right Figure, center ~ 763) ==================== */}
          <g>
            {/* Shoulders (Rear delts) */}
            <path 
              className="interactive-muscle"
              d="M 703,200 C 665,185 640,210 625,240 C 618,260 630,275 660,270 C 675,260 690,230 703,200 Z" 
              fill={getMuscleColor('Shoulders')} 
              stroke={getStroke('Shoulders')} 
              strokeWidth={getStrokeWidth('Shoulders')}
              filter={getFilter('Shoulders')}
              onClick={() => onSelectMuscle('Shoulders')} 
            />
            <path 
              className="interactive-muscle"
              d="M 823,200 C 861,185 886,210 901,240 C 908,260 896,275 866,270 C 851,260 836,230 823,200 Z" 
              fill={getMuscleColor('Shoulders')} 
              stroke={getStroke('Shoulders')} 
              strokeWidth={getStrokeWidth('Shoulders')}
              filter={getFilter('Shoulders')}
              onClick={() => onSelectMuscle('Shoulders')} 
            />

            {/* Upper Back (Lats / Traps) */}
            <path 
              className="interactive-muscle"
              d="M 759,185 L 700,185 C 675,190 655,225 645,260 C 638,300 648,335 660,345 C 685,355 730,350 759,345 Z" 
              fill={getMuscleColor('Back')} 
              stroke={getStroke('Back')} 
              strokeWidth={getStrokeWidth('Back')}
              filter={getFilter('Back')}
              onClick={() => onSelectMuscle('Back')} 
            />
            <path 
              className="interactive-muscle"
              d="M 767,185 L 826,185 C 851,190 871,225 881,260 C 888,300 878,335 866,345 C 841,355 796,350 767,345 Z" 
              fill={getMuscleColor('Back')} 
              stroke={getStroke('Back')} 
              strokeWidth={getStrokeWidth('Back')}
              filter={getFilter('Back')}
              onClick={() => onSelectMuscle('Back')} 
            />

            {/* Lower Back */}
            <path 
              className="interactive-muscle"
              d="M 670,350 L 856,350 C 846,385 840,415 836,495 L 690,495 C 686,415 680,385 670,350 Z" 
              fill={getMuscleColor('Back')} 
              stroke={getStroke('Back')} 
              strokeWidth={getStrokeWidth('Back')}
              filter={getFilter('Back')}
              onClick={() => onSelectMuscle('Back')} 
            />

            {/* Arms (Triceps) */}
            <path 
              className="interactive-muscle"
              d="M 640,275 C 625,295 612,320 612,355 C 612,375 622,385 632,380 C 642,370 650,325 650,275 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />
            <path 
              className="interactive-muscle"
              d="M 886,275 C 901,295 914,320 914,355 C 914,375 894,380 894,380 C 876,370 876,325 876,275 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />

            {/* Forearms (Back) */}
            <path 
              className="interactive-muscle"
              d="M 632,380 C 612,395 590,420 578,450 C 572,475 578,510 588,515 C 600,515 620,470 630,425 C 636,400 636,390 632,380 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />
            <path 
              className="interactive-muscle"
              d="M 894,380 C 914,395 936,420 948,450 C 954,475 948,510 938,515 C 926,515 906,470 896,425 C 890,400 890,390 894,380 Z" 
              fill={getMuscleColor('Arms')} 
              stroke={getStroke('Arms')} 
              strokeWidth={getStrokeWidth('Arms')}
              filter={getFilter('Arms')}
              onClick={() => onSelectMuscle('Arms')} 
            />

            {/* Glutes */}
            <path 
              className="interactive-muscle"
              d="M 759,500 L 675,500 C 660,525 662,575 675,585 C 695,590 730,590 759,585 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
            <path 
              className="interactive-muscle"
              d="M 767,500 L 851,500 C 866,525 864,575 851,585 C 831,590 796,590 767,585 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />

            {/* Hamstrings */}
            <path 
              className="interactive-muscle"
              d="M 748,590 C 740,640 735,700 735,770 L 675,770 C 660,700 660,640 675,590 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
            <path 
              className="interactive-muscle"
              d="M 778,590 C 786,640 791,700 791,770 L 851,770 C 866,700 866,640 851,590 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />

            {/* Calves (Back) */}
            <path 
              className="interactive-muscle"
              d="M 732,775 C 730,810 720,870 718,925 C 700,935 690,930 682,920 C 670,890 668,840 670,775 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
            <path 
              className="interactive-muscle"
              d="M 794,775 C 796,810 806,870 808,925 C 826,935 836,930 844,920 C 856,890 858,840 856,775 Z" 
              fill={getMuscleColor('Legs')} 
              stroke={getStroke('Legs')} 
              strokeWidth={getStrokeWidth('Legs')}
              filter={getFilter('Legs')}
              onClick={() => onSelectMuscle('Legs')} 
            />
          </g>
        </svg>
      </div>

      {/* Legend */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: '16px', 
        marginTop: '16px', 
        fontSize: '10px', 
        color: 'var(--text-secondary)',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        paddingTop: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)' }}></div>
          <span>0 sets</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'rgba(0, 210, 255, 0.35)', boxShadow: '0 0 4px rgba(0, 210, 255, 0.2)' }}></div>
          <span>1-3 sets</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'rgba(0, 210, 255, 0.65)', boxShadow: '0 0 6px rgba(0, 210, 255, 0.4)' }}></div>
          <span>4-8 sets</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'rgba(16, 185, 129, 0.7)', boxShadow: '0 0 6px rgba(16, 185, 129, 0.4)' }}></div>
          <span>9+ sets</span>
        </div>
      </div>
    </div>
  );
};
