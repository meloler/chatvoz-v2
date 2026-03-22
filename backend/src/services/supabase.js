import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder_key';

// Utilizamos Service Role Key para operaciones de sistema backend
// que validan lógicas de soft-lock saltándose el RLS común.
export const supabase = createClient(supabaseUrl, supabaseKey);
