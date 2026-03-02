-- First, remove the foreign key constraint from classes table
ALTER TABLE public.classes DROP CONSTRAINT IF EXISTS classes_department_id_fkey;

-- Remove the department_id column from classes table
ALTER TABLE public.classes DROP COLUMN IF EXISTS department_id;

-- Remove the department_id column from profiles table
ALTER TABLE public.profiles DROP COLUMN IF EXISTS department_id;

-- Remove the foreign key constraint from document_shares table
ALTER TABLE public.document_shares DROP CONSTRAINT IF EXISTS document_shares_department_id_fkey;

-- Remove the department_id column from document_shares table
ALTER TABLE public.document_shares DROP COLUMN IF EXISTS department_id;

-- Drop the departments table
DROP TABLE IF EXISTS public.departments;