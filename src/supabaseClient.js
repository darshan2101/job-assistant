import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * DATABASE SCHEMA HELP:
 * 
 * -- Create jobs table
 * create table jobs (
 *   id bigint primary key generated always as identity,
 *   title text not null,
 *   company text not null,
 *   location text,
 *   url text,
 *   description text,
 *   matchScore int,
 *   addedDate timestamp with time zone default now(),
 *   keywords text[],
 *   salary text,
 *   remote boolean,
 *   aiAnalyzed boolean default true
 * );
 * 
 * -- Create applications table
 * create table applications (
 *   id bigint primary key generated always as identity,
 *   job_id bigint references jobs(id),
 *   status text default 'applied',
 *   date timestamp with time zone default now()
 * );
 */
