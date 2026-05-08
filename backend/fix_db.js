const { Client } = require('pg');

async function fix() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Fixing auth.users timestamps and identities...");
    
    await client.query(`
      UPDATE auth.users 
      SET created_at = NOW(), updated_at = NOW()
      WHERE created_at IS NULL;
    `);

    await client.query(`
      UPDATE auth.identities 
      SET created_at = NOW(), updated_at = NOW()
      WHERE created_at IS NULL;
    `);
    
    console.log("Fixed!");

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

fix();
