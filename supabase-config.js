/* Configuración del proyecto EduSex Villa Victoria.
   La publishable key es pública por diseño; la seguridad depende de RLS.
   Nunca colocar aquí service_role, secret keys ni contraseñas.
*/
window.EDUSEX_SUPABASE_URL = "https://jsjvqxvcvsdbyxiubtxo.supabase.co";
window.EDUSEX_SUPABASE_ANON_KEY = "sb_publishable_zTs_UA8vQqe2I2H9UU6nPA_fNQl5bm9";
window.edusexSupabaseReady = Boolean(window.EDUSEX_SUPABASE_URL.startsWith("https://") && window.EDUSEX_SUPABASE_ANON_KEY.startsWith("sb_publishable_"));
if (window.edusexSupabaseReady && window.supabase?.createClient) {
  window.edusexDb = window.supabase.createClient(window.EDUSEX_SUPABASE_URL, window.EDUSEX_SUPABASE_ANON_KEY, {
    auth: { storage: window.localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}
