const { Client } = require('pg');

async function check() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Checking public.users...");
    const res = await client.query(`SELECT id, email, display_name, role FROM public.users`);
    console.log(res.rows);

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

check();
