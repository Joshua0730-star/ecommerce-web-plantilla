const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rnoytfvlqswuzmgnsads.supabase.co";

export function getSupabaseImageUrl(path: string): string {
  if (!path) return "";
  
  if (path.startsWith("http")) {
    return path;
  }
  
  if (path.startsWith("/storage/v1/object/")) {
    return `${SUPABASE_URL}${path}`;
  }
  
  return `${SUPABASE_URL}/storage/v1/object/public/products/${path}`;
}

export function getPublicUrl(bucket: string, filename: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${filename}`;
}