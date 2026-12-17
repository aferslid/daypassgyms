import "server-only";

// All directory queries run in Server Components, metadata routes or handlers.
// Never make a privileged Supabase client available to the browser.
export { supabaseAdmin as supabase } from "./supabaseAdmin";
