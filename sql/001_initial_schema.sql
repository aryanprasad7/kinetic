-- ============================================================================
-- KINETIC WORKOUT TRACKER - SUPABASE DATABASE SCHEMA (INITIAL)
-- ============================================================================
-- Enable gen_random_uuid() support
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLES CREATION

-- 2.1 User Profiles (Extends auth.users for app settings)
CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    unit_preference VARCHAR(3) NOT NULL DEFAULT 'lbs' CHECK (unit_preference IN ('lbs', 'kg')),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.2 Exercises (Global defaults + custom user-created exercises)
CREATE TABLE public.exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio')),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_custom BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.3 Routines (Workout templates created by users)
CREATE TABLE public.routines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.4 Routine Exercises (Mapping exercises to routine templates)
CREATE TABLE public.routine_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
    sequence_order INT NOT NULL
);

-- 2.5 Workouts (Logged workout sessions)
CREATE TABLE public.workouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2.6 Workout Sets (The weights/reps completed during a workout)
CREATE TABLE public.workout_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
    set_number INT NOT NULL,
    weight_kg NUMERIC NOT NULL,
    reps INT NOT NULL,
    set_type VARCHAR(1) NOT NULL DEFAULT 'N' CHECK (set_type IN ('N', 'W', 'D', 'F')),
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;

-- 4. ROW LEVEL SECURITY (RLS) POLICIES

-- 4.1 User Profiles Policies
CREATE POLICY "Users can view their own profile settings."
    ON public.user_profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile settings."
    ON public.user_profiles FOR UPDATE
    USING (auth.uid() = id);

-- 4.2 Exercises Policies
CREATE POLICY "Users can view global exercises or their own custom ones."
    ON public.exercises FOR SELECT
    USING (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Users can insert their own custom exercises."
    ON public.exercises FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own custom exercises."
    ON public.exercises FOR DELETE
    USING (auth.uid() = user_id);

-- 4.3 Routines Policies
CREATE POLICY "Users can manage their own routines."
    ON public.routines FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 4.4 Routine Exercises Policies
CREATE POLICY "Users can manage exercises inside their own routines."
    ON public.routine_exercises FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.routines 
            WHERE public.routines.id = public.routine_exercises.routine_id 
            AND public.routines.user_id = auth.uid()
        )
    );

-- 4.5 Workouts Policies
CREATE POLICY "Users can manage their own workout history."
    ON public.workouts FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 4.6 Workout Sets Policies
CREATE POLICY "Users can manage sets inside their own workouts."
    ON public.workout_sets FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.workouts 
            WHERE public.workouts.id = public.workout_sets.workout_id 
            AND public.workouts.user_id = auth.uid()
        )
    );

-- 5. TRIGGER FOR AUTO-CREATING USER PROFILE
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (id, unit_preference)
    VALUES (new.id, 'lbs');
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. POPULATE GLOBAL DEFAULT EXERCISES
INSERT INTO public.exercises (name, category, user_id, is_custom) VALUES
    ('Bench Press (Barbell)', 'Chest', NULL, FALSE),
    ('Squat (Barbell)', 'Legs', NULL, FALSE),
    ('Deadlift (Barbell)', 'Back', NULL, FALSE),
    ('Pull-up', 'Back', NULL, FALSE),
    ('Overhead Press (Barbell)', 'Shoulders', NULL, FALSE),
    ('Barbell Row', 'Back', NULL, FALSE),
    ('Dumbbell Bicep Curl', 'Arms', NULL, FALSE),
    ('Tricep Pushdown (Cable)', 'Arms', NULL, FALSE),
    ('Lateral Raise (Dumbbell)', 'Shoulders', NULL, FALSE),
    ('Incline Dumbbell Press', 'Chest', NULL, FALSE),
    ('Leg Press', 'Legs', NULL, FALSE),
    ('Plank', 'Core', NULL, FALSE);
