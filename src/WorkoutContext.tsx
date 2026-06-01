import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

// --- Type Definitions ---
export interface Exercise {
  id: string;
  name: string;
  category: string; // e.g., 'Chest', 'Legs', 'Back', 'Shoulders', 'Arms', 'Core'
  isCustom?: boolean;
}

export type SetType = 'N' | 'W' | 'D' | 'F'; // Normal, Warmup, Drop set, Failure

export interface WorkoutSet {
  type: SetType;
  weight: string; // Keep as string for typing inputs, represents display weight (lbs or kg)
  reps: string;   // Keep as string for typing inputs
  isCompleted: boolean;
  previousPlaceholder?: string; // string showing previous session weight & reps
}

export interface ActiveExercise {
  exerciseId: string;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  name: string;
  startTime: number;
  exercises: ActiveExercise[];
}

export interface HistorySet {
  type: SetType;
  weightKg: number; // Stored in KG internally
  reps: number;
}

export interface HistoryExercise {
  exerciseId: string;
  sets: HistorySet[];
}

export interface WorkoutHistoryItem {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  durationSeconds: number;
  exercises: HistoryExercise[];
  notes?: string;
}

export interface RoutineExerciseTemplate {
  exerciseId: string;
  sets: {
    type: SetType;
    defaultWeightKg: number;
    defaultReps: number;
  }[];
}

export interface Routine {
  id: string;
  name: string;
  notes?: string;
  exercises: RoutineExerciseTemplate[];
}

interface WorkoutContextType {
  exercises: Exercise[];
  routines: Routine[];
  history: WorkoutHistoryItem[];
  unitPreference: 'lbs' | 'kg';
  
  // Personalization State
  fullName: string;
  username: string;
  
  // Auth State
  user: any; // User object from Supabase Auth
  isSupabaseConfigured: boolean;
  
  // Active Workout State
  activeWorkout: ActiveWorkout | null;
  isActiveSheetMinimized: boolean;
  activeWorkoutDuration: number;
  
  // Rest Timer State
  restTimerSeconds: number | null; // null if timer is not active
  restTimerTarget: number; // Configured rest time in seconds (e.g. 90)
  
  // Methods
  toggleUnitPreference: () => void;
  createCustomExercise: (name: string, category: string) => Promise<Exercise | null>;
  createRoutine: (name: string, notes: string, exercises: RoutineExerciseTemplate[]) => Promise<Routine | null>;
  deleteRoutine: (id: string) => Promise<void>;
  deleteHistoryItem: (id: string) => Promise<void>;
  updateProfile: (name: string, username: string) => Promise<void>;
  
  // Auth Methods
  signUp: (email: string, password: string, name: string, userNm: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  
  // Active Workout Actions
  startWorkout: (routineId?: string | null) => void;
  minimizeActiveWorkout: () => void;
  maximizeActiveWorkout: () => void;
  cancelActiveWorkout: () => void;
  finishActiveWorkout: (notes?: string) => void;
  addExerciseToActive: (exerciseId: string) => void;
  removeExerciseFromActive: (exerciseIndex: number) => void;
  addSetToActiveExercise: (exerciseIndex: number) => void;
  removeSetFromActiveExercise: (exerciseIndex: number, setIndex: number) => void;
  addWarmupSetsToActiveExercise: (exerciseIndex: number, warmupSets: WorkoutSet[]) => void;
  updateSetInActiveExercise: (
    exerciseIndex: number,
    setIndex: number,
    field: 'weight' | 'reps' | 'type',
    value: string
  ) => void;
  toggleSetCompletion: (exerciseIndex: number, setIndex: number) => void;
  
  // Rest Timer Actions
  startRestTimer: (seconds: number) => void;
  skipRestTimer: () => void;
  adjustRestTimer: (seconds: number) => void;
  
  // Unit Helpers
  convertKgToDisplay: (kg: number) => number;
  convertDisplayToKg: (val: number) => number;
}

// --- Conversion Helpers ---
const LBS_TO_KG = 0.45359237;
const KG_TO_LBS = 2.20462262;

// --- Initial Seed Data ---
const DEFAULT_EXERCISES: Exercise[] = [
  { id: '1', name: 'Bench Press (Barbell)', category: 'Chest' },
  { id: '2', name: 'Squat (Barbell)', category: 'Legs' },
  { id: '3', name: 'Deadlift (Barbell)', category: 'Back' },
  { id: '4', name: 'Pull-up', category: 'Back' },
  { id: '5', name: 'Overhead Press (Barbell)', category: 'Shoulders' },
  { id: '6', name: 'Barbell Row', category: 'Back' },
  { id: '7', name: 'Dumbbell Bicep Curl', category: 'Arms' },
  { id: '8', name: 'Tricep Pushdown (Cable)', category: 'Arms' },
  { id: '9', name: 'Lateral Raise (Dumbbell)', category: 'Shoulders' },
  { id: '10', name: 'Incline Dumbbell Press', category: 'Chest' },
  { id: '11', name: 'Leg Press', category: 'Legs' },
  { id: '12', name: 'Plank', category: 'Core' },
];

const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'r1',
    name: 'Upper Body A',
    notes: 'Focus on compound press and pull movements',
    exercises: [
      {
        exerciseId: '1',
        sets: [
          { type: 'N', defaultWeightKg: 60, defaultReps: 8 },
          { type: 'N', defaultWeightKg: 60, defaultReps: 8 },
          { type: 'N', defaultWeightKg: 60, defaultReps: 8 },
        ],
      },
      {
        exerciseId: '4',
        sets: [
          { type: 'N', defaultWeightKg: 0, defaultReps: 8 },
          { type: 'N', defaultWeightKg: 0, defaultReps: 8 },
          { type: 'N', defaultWeightKg: 0, defaultReps: 8 },
        ],
      },
      {
        exerciseId: '5',
        sets: [
          { type: 'N', defaultWeightKg: 40, defaultReps: 8 },
          { type: 'N', defaultWeightKg: 40, defaultReps: 8 },
        ],
      },
    ],
  },
  {
    id: 'r2',
    name: 'Lower Body A',
    notes: 'Leg intensity session',
    exercises: [
      {
        exerciseId: '2',
        sets: [
          { type: 'N', defaultWeightKg: 80, defaultReps: 6 },
          { type: 'N', defaultWeightKg: 80, defaultReps: 6 },
          { type: 'N', defaultWeightKg: 80, defaultReps: 6 },
        ],
      },
      {
        exerciseId: '11',
        sets: [
          { type: 'N', defaultWeightKg: 140, defaultReps: 10 },
          { type: 'N', defaultWeightKg: 140, defaultReps: 10 },
        ],
      },
    ],
  },
];

const getSeedHistory = (): WorkoutHistoryItem[] => {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  return [
    {
      id: 'h1',
      name: 'Upper Body Blast',
      startTime: now - 6 * dayMs,
      endTime: now - 6 * dayMs + 45 * 60 * 1000,
      durationSeconds: 45 * 60,
      notes: 'Felt strong today on bench press.',
      exercises: [
        {
          exerciseId: '1', // Bench Press
          sets: [
            { type: 'N', weightKg: 60, reps: 10 },
            { type: 'N', weightKg: 65, reps: 8 },
            { type: 'N', weightKg: 70, reps: 6 }
          ]
        },
        {
          exerciseId: '5', // OHP
          sets: [
            { type: 'N', weightKg: 40, reps: 8 },
            { type: 'N', weightKg: 40, reps: 8 }
          ]
        },
        {
          exerciseId: '7', // Curl
          sets: [
            { type: 'N', weightKg: 12, reps: 12 },
            { type: 'N', weightKg: 12, reps: 12 }
          ]
        }
      ]
    },
    {
      id: 'h2',
      name: 'Back & Core Day',
      startTime: now - 4 * dayMs,
      endTime: now - 4 * dayMs + 50 * 60 * 1000,
      durationSeconds: 50 * 60,
      notes: 'Deadlift felt smooth.',
      exercises: [
        {
          exerciseId: '3', // Deadlift
          sets: [
            { type: 'N', weightKg: 80, reps: 8 },
            { type: 'N', weightKg: 100, reps: 5 },
            { type: 'N', weightKg: 110, reps: 5 }
          ]
        },
        {
          exerciseId: '4', // Pull-up
          sets: [
            { type: 'N', weightKg: 0, reps: 8 },
            { type: 'N', weightKg: 0, reps: 6 }
          ]
        },
        {
          exerciseId: '12', // Plank
          sets: [
            { type: 'N', weightKg: 0, reps: 60 }
          ]
        }
      ]
    },
    {
      id: 'h3',
      name: 'Legs & Triceps Focus',
      startTime: now - 2 * dayMs,
      endTime: now - 2 * dayMs + 40 * 60 * 1000,
      durationSeconds: 40 * 60,
      notes: 'Good depth on squats.',
      exercises: [
        {
          exerciseId: '2', // Squat
          sets: [
            { type: 'N', weightKg: 60, reps: 10 },
            { type: 'N', weightKg: 70, reps: 8 },
            { type: 'N', weightKg: 80, reps: 6 }
          ]
        },
        {
          exerciseId: '8', // Tricep Pushdown
          sets: [
            { type: 'N', weightKg: 18, reps: 12 },
            { type: 'N', weightKg: 22, reps: 10 }
          ]
        }
      ]
    },
    {
      id: 'h4',
      name: 'Push Routine',
      startTime: now - 1 * dayMs,
      endTime: now - 1 * dayMs + 35 * 60 * 1000,
      durationSeconds: 35 * 60,
      notes: 'Pump was incredible.',
      exercises: [
        {
          exerciseId: '1', // Bench Press
          sets: [
            { type: 'N', weightKg: 65, reps: 10 },
            { type: 'N', weightKg: 70, reps: 8 },
            { type: 'N', weightKg: 75, reps: 5 }
          ]
        },
        {
          exerciseId: '9', // Lateral Raise
          sets: [
            { type: 'N', weightKg: 6, reps: 15 },
            { type: 'N', weightKg: 6, reps: 15 }
          ]
        }
      ]
    }
  ];
};

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

export const WorkoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

  // --- States ---
  const [user, setUser] = useState<any>(null);
  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  
  const [exercises, setExercises] = useState<Exercise[]>(() => {
    const saved = localStorage.getItem('kinetic_exercises');
    return saved ? JSON.parse(saved) : DEFAULT_EXERCISES;
  });

  const [routines, setRoutines] = useState<Routine[]>(() => {
    const saved = localStorage.getItem('kinetic_routines');
    return saved ? JSON.parse(saved) : DEFAULT_ROUTINES;
  });

  const [history, setHistory] = useState<WorkoutHistoryItem[]>([]);

  const [unitPreference, setUnitPreference] = useState<'lbs' | 'kg'>('lbs');

  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(() => {
    const saved = localStorage.getItem('kinetic_active_workout');
    return saved ? JSON.parse(saved) : null;
  });

  const [isActiveSheetMinimized, setIsActiveSheetMinimized] = useState<boolean>(() => {
    const saved = localStorage.getItem('kinetic_sheet_minimized');
    return saved ? JSON.parse(saved) === true : false;
  });

  const [activeWorkoutDuration, setActiveWorkoutDuration] = useState<number>(0);
  const [restTimerSeconds, setRestTimerSeconds] = useState<number | null>(null);
  const [restTimerTarget] = useState<number>(90);

  // --- Auth State Listener ---
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [isSupabaseConfigured]);

  // --- Load Data from Cloud/Local ---
  useEffect(() => {
    const loadData = async () => {
      if (isSupabaseConfigured && user) {
        try {
          // 1. Fetch Profile Settings (Including name & username)
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('id', user.id)
            .single();
          if (profile) {
            setUnitPreference(profile.unit_preference as 'lbs' | 'kg');
            setFullName(profile.full_name || '');
            setUsername(profile.username || '');
          } else {
            setFullName('');
            setUsername('');
          }

          // 2. Fetch Exercises
          const { data: cloudEx } = await supabase
            .from('exercises')
            .select('*')
            .or(`user_id.eq.${user.id},user_id.is.null`);
          if (cloudEx) {
            setExercises(cloudEx);
          }

          // 3. Fetch Routines
          const { data: cloudRoutines } = await supabase
            .from('routines')
            .select(`
              id,
              name,
              notes,
              routine_exercises (
                exercise_id,
                sets
              )
            `)
            .eq('user_id', user.id);
          
          if (cloudRoutines) {
            const parsedRoutines = cloudRoutines.map((r: any) => ({
              id: r.id,
              name: r.name,
              notes: r.notes,
              exercises: (r.routine_exercises || []).map((re: any) => ({
                exerciseId: re.exercise_id,
                sets: Array.isArray(re.sets) ? re.sets : []
              }))
            }));
            setRoutines(parsedRoutines);
          }

          // 4. Fetch Workouts History
          const { data: cloudWorkouts } = await supabase
            .from('workouts')
            .select('*')
            .eq('user_id', user.id)
            .order('start_time', { ascending: true });

          if (cloudWorkouts && cloudWorkouts.length > 0) {
            const workoutIds = cloudWorkouts.map((w: any) => w.id);
            const { data: cloudSets } = await supabase
               .from('workout_sets')
               .select('*')
               .in('workout_id', workoutIds);

            const parsedHistory = cloudWorkouts.map((w: any) => {
              const matchingSets = (cloudSets || []).filter((s: any) => s.workout_id === w.id);
              
              const exerciseMap = new Map<string, any[]>();
              matchingSets.forEach((s: any) => {
                if (!exerciseMap.has(s.exercise_id)) {
                  exerciseMap.set(s.exercise_id, []);
                }
                exerciseMap.get(s.exercise_id)!.push({
                  type: s.set_type,
                  weightKg: Number(s.weight_kg),
                  reps: Number(s.reps)
                });
              });

              return {
                id: w.id,
                name: w.name,
                startTime: new Date(w.start_time).getTime(),
                endTime: w.end_time ? new Date(w.end_time).getTime() : Date.now(),
                durationSeconds: w.end_time ? Math.floor((new Date(w.end_time).getTime() - new Date(w.start_time).getTime()) / 1000) : 0,
                notes: w.notes,
                exercises: Array.from(exerciseMap.entries()).map(([exerciseId, sets]) => ({
                  exerciseId,
                  sets
                }))
              };
            });
            setHistory(parsedHistory);
          } else {
            setHistory([]);
          }

        } catch (error) {
          console.error("Error loading data from Supabase:", error);
        }
      } else {
        // Local-First Fallbacks
        const savedEx = localStorage.getItem('kinetic_exercises');
        setExercises(savedEx ? JSON.parse(savedEx) : DEFAULT_EXERCISES);

        const savedRoutines = localStorage.getItem('kinetic_routines');
        setRoutines(savedRoutines ? JSON.parse(savedRoutines) : DEFAULT_ROUTINES);

        const savedHistory = localStorage.getItem('kinetic_history');
        let initialHistory = [];
        if (savedHistory) {
          try {
            initialHistory = JSON.parse(savedHistory);
          } catch (e) {
            console.error("Failed to parse history:", e);
          }
        }
        if (!initialHistory || initialHistory.length === 0) {
          initialHistory = getSeedHistory();
        }
        setHistory(initialHistory);

        const savedUnit = localStorage.getItem('kinetic_unit');
        setUnitPreference((savedUnit as 'lbs' | 'kg') || 'lbs');

        const savedName = localStorage.getItem('kinetic_fullname');
        const savedUserNm = localStorage.getItem('kinetic_username');
        setFullName(savedName || '');
        setUsername(savedUserNm || '');
      }
    };

    loadData();
  }, [user, isSupabaseConfigured]);

  // --- Local Syncs ---
  useEffect(() => {
    if (!user) {
      localStorage.setItem('kinetic_exercises', JSON.stringify(exercises));
    }
  }, [exercises, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('kinetic_routines', JSON.stringify(routines));
    }
  }, [routines, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('kinetic_history', JSON.stringify(history));
    }
  }, [history, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('kinetic_unit', unitPreference);
    }
  }, [unitPreference, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('kinetic_fullname', fullName);
      localStorage.setItem('kinetic_username', username);
    }
  }, [fullName, username, user]);

  useEffect(() => {
    if (activeWorkout) {
      localStorage.setItem('kinetic_active_workout', JSON.stringify(activeWorkout));
    } else {
      localStorage.removeItem('kinetic_active_workout');
    }
  }, [activeWorkout]);

  useEffect(() => {
    localStorage.setItem('kinetic_sheet_minimized', JSON.stringify(isActiveSheetMinimized));
  }, [isActiveSheetMinimized]);

  // --- Active Workout Duration Timer ---
  useEffect(() => {
    let interval: any = null;
    if (activeWorkout) {
      const tick = () => {
        const elapsed = Math.floor((Date.now() - activeWorkout.startTime) / 1000);
        setActiveWorkoutDuration(elapsed > 0 ? elapsed : 0);
      };
      tick();
      interval = setInterval(tick, 1000);
    } else {
      setActiveWorkoutDuration(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeWorkout]);

  // --- Rest Timer ---
  useEffect(() => {
    let interval: any = null;
    if (restTimerSeconds !== null && restTimerSeconds > 0) {
      interval = setInterval(() => {
        setRestTimerSeconds((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
      }, 1000);
    } else if (restTimerSeconds === 0) {
      setRestTimerSeconds(null);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [restTimerSeconds]);

  // --- Conversion Helpers ---
  const convertKgToDisplay = (kg: number) => {
    if (unitPreference === 'lbs') return kg * KG_TO_LBS;
    return kg;
  };

  const convertDisplayToKg = (val: number) => {
    if (unitPreference === 'lbs') return val * LBS_TO_KG;
    return val;
  };

  const toggleUnitPreference = async () => {
    const nextUnit = unitPreference === 'lbs' ? 'kg' : 'lbs';
    setUnitPreference(nextUnit);
    
    if (isSupabaseConfigured && user) {
      try {
        await supabase
          .from('user_profiles')
          .upsert({
            id: user.id,
            unit_preference: nextUnit,
            full_name: fullName,
            username: username,
            updated_at: new Date().toISOString()
          });
      } catch (err) {
        console.error("Error updating profile preference:", err);
      }
    }
  };

  const getPreviousWorkoutData = (exerciseId: string): string => {
    for (let i = history.length - 1; i >= 0; i--) {
      const pastWorkout = history[i];
      const match = pastWorkout.exercises.find((e) => e.exerciseId === exerciseId);
      if (match && match.sets.length > 0) {
        const set = match.sets[0];
        const displayW = Math.round(convertKgToDisplay(set.weightKg) * 10) / 10;
        return `${displayW} ${unitPreference} x ${set.reps}`;
      }
    }
    return '';
  };

  // --- Auth SDK Methods ---
  const signUp = async (email: string, password: string, name: string, userNm: string) => {
    return await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          username: userNm
        }
      }
    });
  };

  const signIn = async (email: string, password: string) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setFullName('');
    setUsername('');
  };

  const updateProfile = async (nextName: string, nextUsername: string) => {
    setFullName(nextName);
    setUsername(nextUsername);

    if (isSupabaseConfigured && user) {
      try {
        await supabase
          .from('user_profiles')
          .upsert({
            id: user.id,
            full_name: nextName,
            username: nextUsername,
            unit_preference: unitPreference,
            updated_at: new Date().toISOString()
          });
      } catch (err) {
        console.error("Error updating profile in Supabase:", err);
      }
    }
  };

  // --- Data Mutations ---

  const createCustomExercise = async (name: string, category: string) => {
    const newEx: Exercise = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      category,
      isCustom: true,
    };

    if (isSupabaseConfigured && user) {
      try {
        const { data, error } = await supabase
          .from('exercises')
          .insert({
            name,
            category,
            user_id: user.id,
            is_custom: true
          })
          .select()
          .single();
        if (data) {
          setExercises((prev) => [...prev, data]);
          return data;
        }
        if (error) throw error;
      } catch (err) {
        console.error("Error creating custom exercise in Supabase:", err);
      }
    } else {
      setExercises((prev) => [...prev, newEx]);
      return newEx;
    }
    return null;
  };

  const createRoutine = async (name: string, notes: string, routineExercises: RoutineExerciseTemplate[]) => {
    const newRoutine: Routine = {
      id: 'routine_' + Math.random().toString(36).substr(2, 9),
      name,
      notes,
      exercises: routineExercises,
    };

    if (isSupabaseConfigured && user) {
      try {
        const { data: routineData, error: routineError } = await supabase
          .from('routines')
          .insert({ name, notes, user_id: user.id })
          .select()
          .single();

        if (routineError) throw routineError;

        if (routineData && routineExercises.length > 0) {
          const routineExData = routineExercises.map((re, idx) => ({
            routine_id: routineData.id,
            exercise_id: re.exerciseId,
            sequence_order: idx,
            sets: re.sets
          }));

          const { error: mappingError } = await supabase
            .from('routine_exercises')
            .insert(routineExData);

          if (mappingError) throw mappingError;
        }

        const parsedNewRoutine = {
          id: routineData.id,
          name: routineData.name,
          notes: routineData.notes,
          exercises: routineExercises
        };
        setRoutines((prev) => [...prev, parsedNewRoutine]);
        return parsedNewRoutine;
      } catch (err) {
        console.error("Error creating routine in Supabase:", err);
      }
    } else {
      setRoutines((prev) => [...prev, newRoutine]);
      return newRoutine;
    }
    return null;
  };

  const deleteRoutine = async (id: string) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
    
    if (isSupabaseConfigured && user) {
      try {
        await supabase.from('routines').delete().eq('id', id);
      } catch (err) {
        console.error("Error deleting routine from Supabase:", err);
      }
    }
  };

  const deleteHistoryItem = async (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));

    if (isSupabaseConfigured && user) {
      try {
        await supabase.from('workouts').delete().eq('id', id);
      } catch (err) {
        console.error("Error deleting workout from history:", err);
      }
    }
  };

  // --- Active Workout Actions ---
  const startWorkout = (routineId?: string | null) => {
    if (activeWorkout) return;

    let workoutName = 'Workout';
    let exercisesToLoad: ActiveExercise[] = [];

    if (routineId) {
      const routine = routines.find((r) => r.id === routineId);
      if (routine) {
        workoutName = routine.name;
        exercisesToLoad = routine.exercises.map((templateEx) => {
          const prevPlaceholder = getPreviousWorkoutData(templateEx.exerciseId);
          return {
            exerciseId: templateEx.exerciseId,
            sets: templateEx.sets.map((set) => ({
              type: set.type,
              weight: set.defaultWeightKg > 0 ? (Math.round(convertKgToDisplay(set.defaultWeightKg) * 10) / 10).toString() : '',
              reps: set.defaultReps > 0 ? set.defaultReps.toString() : '',
              isCompleted: false,
              previousPlaceholder: prevPlaceholder || undefined,
            })),
          };
        });
      }
    } else {
      workoutName = 'Empty Workout';
    }

    setActiveWorkout({
      name: workoutName,
      startTime: Date.now(),
      exercises: exercisesToLoad,
    });
    setIsActiveSheetMinimized(false);
  };

  const minimizeActiveWorkout = () => setIsActiveSheetMinimized(true);
  const maximizeActiveWorkout = () => setIsActiveSheetMinimized(false);
  const cancelActiveWorkout = () => {
    setActiveWorkout(null);
    setIsActiveSheetMinimized(false);
    setRestTimerSeconds(null);
  };

  const finishActiveWorkout = async (notes?: string) => {
    if (!activeWorkout) return;

    const historyExercises: HistoryExercise[] = activeWorkout.exercises
      .map((ex) => {
        const completedSets = ex.sets
          .filter((set) => set.isCompleted)
          .map((set) => {
            const weightVal = parseFloat(set.weight) || 0;
            const repsVal = parseInt(set.reps) || 0;
            return {
              type: set.type,
              weightKg: convertDisplayToKg(weightVal),
              reps: repsVal,
            };
          });

        return {
          exerciseId: ex.exerciseId,
          sets: completedSets,
        };
      })
      .filter((ex) => ex.sets.length > 0);

    if (historyExercises.length > 0) {
      const elapsed = Math.floor((Date.now() - activeWorkout.startTime) / 1000);
      const newHistoryItem: WorkoutHistoryItem = {
        id: 'hist_' + Math.random().toString(36).substr(2, 9),
        name: activeWorkout.name,
        startTime: activeWorkout.startTime,
        endTime: Date.now(),
        durationSeconds: elapsed,
        exercises: historyExercises,
        notes,
      };

      if (isSupabaseConfigured && user) {
        try {
          const { data: workoutData, error: workoutErr } = await supabase
            .from('workouts')
            .insert({
              name: activeWorkout.name,
              start_time: new Date(activeWorkout.startTime).toISOString(),
              end_time: new Date().toISOString(),
              notes,
              user_id: user.id
            })
            .select()
            .single();

          if (workoutErr) throw workoutErr;

          if (workoutData) {
            const setsToInsert: any[] = [];

            historyExercises.forEach((ex) => {
              ex.sets.forEach((set, setIdx) => {
                setsToInsert.push({
                  workout_id: workoutData.id,
                  exercise_id: ex.exerciseId,
                  set_number: setIdx + 1,
                  weight_kg: set.weightKg,
                  reps: set.reps,
                  set_type: set.type,
                  is_completed: true
                });
              });
            });

            const { error: setsErr } = await supabase
              .from('workout_sets')
              .insert(setsToInsert);

            if (setsErr) throw setsErr;

            const dbHistoryItem = {
              ...newHistoryItem,
              id: workoutData.id
            };
            setHistory((prev) => [...prev, dbHistoryItem]);
          }

        } catch (err) {
          console.error("Error saving completed workout to Supabase:", err);
          setHistory((prev) => [...prev, newHistoryItem]);
        }
      } else {
        setHistory((prev) => [...prev, newHistoryItem]);
      }
    }

    setActiveWorkout(null);
    setIsActiveSheetMinimized(false);
    setRestTimerSeconds(null);
  };

  const addExerciseToActive = (exerciseId: string) => {
    if (!activeWorkout) return;

    const prevPlaceholder = getPreviousWorkoutData(exerciseId);
    const newEx: ActiveExercise = {
      exerciseId,
      sets: [
        {
          type: 'N',
          weight: '',
          reps: '',
          isCompleted: false,
          previousPlaceholder: prevPlaceholder || undefined,
        },
      ],
    };

    setActiveWorkout((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: [...prev.exercises, newEx],
      };
    });
  };

  const removeExerciseFromActive = (exerciseIndex: number) => {
    if (!activeWorkout) return;

    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      updated.splice(exerciseIndex, 1);
      return { ...prev, exercises: updated };
    });
  };

  const addSetToActiveExercise = (exerciseIndex: number) => {
    if (!activeWorkout) return;

    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      const targetEx = updated[exerciseIndex];
      
      const lastSet = targetEx.sets[targetEx.sets.length - 1];
      const newSet: WorkoutSet = lastSet
        ? { ...lastSet, isCompleted: false }
        : { type: 'N', weight: '', reps: '', isCompleted: false };

      targetEx.sets = [...targetEx.sets, newSet];
      return { ...prev, exercises: updated };
    });
  };

  const addWarmupSetsToActiveExercise = (exerciseIndex: number, warmupSets: WorkoutSet[]) => {
    if (!activeWorkout) return;
    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      const targetEx = updated[exerciseIndex];
      targetEx.sets = [...warmupSets, ...targetEx.sets];
      return { ...prev, exercises: updated };
    });
  };

  const removeSetFromActiveExercise = (exerciseIndex: number, setIndex: number) => {
    if (!activeWorkout) return;

    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      const targetEx = updated[exerciseIndex];
      targetEx.sets.splice(setIndex, 1);
      
      if (targetEx.sets.length === 0) {
        updated.splice(exerciseIndex, 1);
      }
      return { ...prev, exercises: updated };
    });
  };

  const updateSetInActiveExercise = (
    exerciseIndex: number,
    setIndex: number,
    field: 'weight' | 'reps' | 'type',
    value: string
  ) => {
    if (!activeWorkout) return;

    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      const targetEx = updated[exerciseIndex];
      const targetSet = { ...targetEx.sets[setIndex] };

      if (field === 'weight') targetSet.weight = value;
      if (field === 'reps') targetSet.reps = value;
      if (field === 'type') targetSet.type = value as SetType;

      targetEx.sets[setIndex] = targetSet;
      return { ...prev, exercises: updated };
    });
  };

  const toggleSetCompletion = (exerciseIndex: number, setIndex: number) => {
    if (!activeWorkout) return;
    let triggerTimer = false;

    setActiveWorkout((prev) => {
      if (!prev) return null;
      const updated = [...prev.exercises];
      const targetEx = updated[exerciseIndex];
      const targetSet = { ...targetEx.sets[setIndex] };
      
      const newCompleted = !targetSet.isCompleted;
      targetSet.isCompleted = newCompleted;

      if (newCompleted) {
        triggerTimer = true;
      }

      targetEx.sets[setIndex] = targetSet;
      return { ...prev, exercises: updated };
    });

    if (triggerTimer) {
      startRestTimer(restTimerTarget);
    }
  };

  const startRestTimer = (seconds: number) => setRestTimerSeconds(seconds);
  const skipRestTimer = () => setRestTimerSeconds(null);
  const adjustRestTimer = (seconds: number) => {
    setRestTimerSeconds((prev) => {
      if (prev === null) return seconds;
      const newVal = prev + seconds;
      return newVal > 0 ? newVal : null;
    });
  };

  return (
    <WorkoutContext.Provider
      value={{
        exercises,
        routines,
        history,
        unitPreference,
        fullName,
        username,
        user,
        isSupabaseConfigured,
        activeWorkout,
        isActiveSheetMinimized,
        activeWorkoutDuration,
        restTimerSeconds,
        restTimerTarget,
        toggleUnitPreference,
        createCustomExercise,
        createRoutine,
        deleteRoutine,
        deleteHistoryItem,
        updateProfile,
        signUp,
        signIn,
        signOut,
        startWorkout,
        minimizeActiveWorkout,
        maximizeActiveWorkout,
        cancelActiveWorkout,
        finishActiveWorkout,
        addExerciseToActive,
        removeExerciseFromActive,
        addSetToActiveExercise,
        removeSetFromActiveExercise,
        addWarmupSetsToActiveExercise,
        updateSetInActiveExercise,
        toggleSetCompletion,
        startRestTimer,
        skipRestTimer,
        adjustRestTimer,
        convertKgToDisplay,
        convertDisplayToKg,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
};

export const useWorkout = () => {
  const context = useContext(WorkoutContext);
  if (context === undefined) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
};
