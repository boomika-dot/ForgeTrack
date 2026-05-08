const { Client } = require('pg');

async function checkMetadata() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Checking auth.users metadata...");
    const res = await client.query(`
      SELECT id, email, raw_user_meta_data 
      FROM auth.users
    `);
    console.log(JSON.stringify(res.rows, null, 2));

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

checkMetadata();
