import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkIDs() {
  console.log("Comprobando business...");
  const { data: business, error: err1 } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', '550e8400-e29b-41d4-a716-446655440000');
  
  if (err1) console.error("Error en businesses:", err1.message);
  else {
      console.log("Businesses encontrados:", business.length);
      console.log(business);
  }

  console.log("Comprobando service...");
  const { data: service, error: err2 } = await supabase
    .from('services')
    .select('*')
    .eq('id', '04071850-8b9a-4e1b-b79e-727878347895');
  
  if (err2) console.error("Error en services:", err2.message);
  else {
      console.log("Services encontrados:", service.length);
      console.log(service);
  }
}

checkIDs();
