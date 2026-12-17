import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ফ্রন্টএন্ড ড্যাশবোর্ডের জন্য
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ব্যাকএন্ড API / Webhook-এর জন্য (শুধু সার্ভারে চালু হবে, ব্রাউজারে এরর দেবে না)
export const supabaseAdmin =
  typeof window === 'undefined' && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : (null as unknown as ReturnType<typeof createClient>);