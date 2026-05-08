const { Client } = require('pg');

async function checkRLS() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Fetching policies for public.users...");
    const res = await client.query(`
      SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check 
      FROM pg_policies 
      WHERE tablename = 'users' AND schemaname = 'public'
    `);
    console.log(JSON.stringify(res.rows, null, 2));

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

checkRLS();
