const { Client } = require('pg');

async function fix() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Applying final fixes to mentor record...");
    
    await client.query(`
      UPDATE auth.users 
      SET 
        confirmation_token = COALESCE(confirmation_token, ''),
        recovery_token = COALESCE(recovery_token, ''),
        email_change_token_new = COALESCE(email_change_token_new, ''),
        email_change = COALESCE(email_change, ''),
        phone_change = COALESCE(phone_change, ''),
        phone_change_token = COALESCE(phone_change_token, ''),
        email_change_token_current = COALESCE(email_change_token_current, ''),
        reauthentication_token = COALESCE(reauthentication_token, ''),
        is_super_admin = COALESCE(is_super_admin, false),
        email_change_confirm_status = COALESCE(email_change_confirm_status, 0)
      WHERE email = 'nischay@theboringpeople.in';
    `);

    // Also ensure raw_app_meta_data is valid JSONB if it was somehow stored as a string literal
    await client.query(`
      UPDATE auth.users 
      SET raw_app_meta_data = '{"provider": "email", "providers": ["email"]}'::jsonb
      WHERE email = 'nischay@theboringpeople.in' AND (raw_app_meta_data IS NULL OR raw_app_meta_data::text = '{}');
    `);

    console.log("Fixes applied!");

  } catch (err) {
     console.error("Fix failed:", err);
  } finally {
    await client.end();
  }
}

fix();
