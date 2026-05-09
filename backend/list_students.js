const { Client } = require('pg');

async function listStudents() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Fetching students...");
    const res = await client.query(`SELECT id, name, usn FROM public.students`);
    console.log(`Found ${res.rows.length} students:`);
    console.log(JSON.stringify(res.rows, null, 2));

  } catch (err) {
     console.error("Failed:", err);
  } finally {
    await client.end();
  }
}

listStudents();
