-- ============================================================================
-- MIGRATION: ADD SETS COLUMN TO ROUTINE EXERCISES
-- ============================================================================
-- Run this script if you have already set up the initial schema (001).
-- This adds template sets capability to routine mapping records.
-- ============================================================================

ALTER TABLE public.routine_exercises 
ADD COLUMN IF NOT EXISTS sets JSONB DEFAULT '[]'::jsonb;
