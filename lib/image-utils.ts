const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rnoytfvlqswuzmgnsads.supabase.co";

export function getSupabaseImageUrl(path: string): string {
  if (!path || typeof path !== "string") return "";
  
  if (path.startsWith("http")) {
    if (path.includes("supabase")) {
      return path;
    }
    if (path.includes("localhost") || path.startsWith("/uploads/")) {
      return path;
    }
  }
  
  let cleanPath = path.trim();
  
  if (cleanPath.startsWith("/storage/v1/object/")) {
    cleanPath = cleanPath.replace("/storage/v1/object/public/", "").replace("/storage/v1/object/", "");
  }
  
  cleanPath = cleanPath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!cleanPath) return "";
  
  const fullPath = cleanPath.startsWith("products/") ? cleanPath : `products/${cleanPath}`;
  
  const finalUrl = `${SUPABASE_URL}/storage/v1/object/public/${fullPath}`;
  return finalUrl;
}

export function getPublicUrl(bucket: string, filename: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${filename}`;
}