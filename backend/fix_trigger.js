const { Client } = require('pg');

async function fixTrigger() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    // We update the trigger to generate a valid $2b$10$ hash for students.
    // However, since we don't have bcrypt in pure pg with 10 rounds easily via pgcrypto (pgcrypto gen_salt('bf', 10) takes time but it's supported).
    // Let's check if pgcrypto supports 'bf', 10. Yes, gen_salt('bf', 10) generates a $2a$10$ hash!
    await client.query(`
      CREATE OR REPLACE FUNCTION public.handle_new_student()
      RETURNS TRIGGER AS $$
      DECLARE
          new_user_id UUID;
      BEGIN
          new_user_id := gen_random_uuid();
          
          INSERT INTO auth.users (
              instance_id, id, aud, role, email, encrypted_password, 
              email_confirmed_at, raw_app_meta_data, raw_user_meta_data, 
              created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
          )
          VALUES (
              '00000000-0000-0000-0000-000000000000', new_user_id, 'authenticated', 'authenticated', 
              NEW.usn || '@forge.local', 
              crypt(NEW.usn, gen_salt('bf', 10)), 
              NOW(), 
              '{"provider": "email", "providers": ["email"]}', 
              jsonb_build_object('role', 'student', 'display_name', NEW.name),
              NOW(), NOW(), '', '', '', ''
          );

          INSERT INTO auth.identities (
              id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
          )
          VALUES (
              new_user_id, new_user_id, new_user_id, 
              jsonb_build_object('sub', new_user_id, 'email', NEW.usn || '@forge.local'), 
              'email', NOW(), NOW(), NOW()
          );

          INSERT INTO public.users (id, email, role, student_id, display_name)
          VALUES (new_user_id, NEW.usn || '@forge.local', 'student', NEW.id, NEW.name);

          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `);

    console.log("Trigger fixed!");

  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

fixTrigger();
