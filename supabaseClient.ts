import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lptcqoekmhlmypgiibtv.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwdGNxb2VrbWhsbXlwZ2lpYnR2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5OTM1NzEsImV4cCI6MjA3ODU2OTU3MX0.rvjutEhDlTVzkslf4-Q5N2AJnkEZZEwKnzsHWj0_X0s';

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase URL and Anon Key must be provided.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
