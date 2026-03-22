import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkBookings() {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, status, start_time, customers(phone)')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Últimas reservas encontradas:', JSON.stringify(data, null, 2));
    if(data.length === 0) console.log("La tabla de reservas sigue vacía.");
  }
}

checkBookings();
