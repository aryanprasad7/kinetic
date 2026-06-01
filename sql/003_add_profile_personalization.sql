-- ============================================================================
-- MIGRATION: ADD USER PROFILE PERSONALIZATION
-- ============================================================================
-- Run this script to add full_name and username columns to profiles,
-- and update the trigger function to capture them at registration.
-- ============================================================================

-- 1. Alter user_profiles table to support personalization
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS username TEXT;

-- 2. Update trigger function to extract metadata when a user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (id, full_name, username, unit_preference)
    VALUES (
        new.id, 
        COALESCE(new.raw_user_meta_data->>'full_name', ''), 
        COALESCE(new.raw_user_meta_data->>'username', ''), 
        'lbs'
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
