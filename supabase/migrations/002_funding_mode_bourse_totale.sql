-- Add bourse_totale and migrate away from autofinancement
-- Run in Supabase SQL Editor if the project already exists

alter type public.funding_mode add value if not exists 'bourse_totale';

-- Optional: remapper les anciennes fiches autofinancement vers bourse_totale
-- (à exécuter seulement après l'ajout de la valeur)
-- update public.students
-- set funding_mode = 'bourse_totale'
-- where funding_mode::text = 'autofinancement';
