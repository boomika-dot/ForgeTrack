const { Client } = require('pg');

async function check() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Checking auth.users timestamps...");
    const res = await client.query(`SELECT email, created_at, updated_at FROM auth.users`);
    console.log(res.rows);

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

check();
