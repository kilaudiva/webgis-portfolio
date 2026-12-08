import { supabase } from "./supabase";

/** Upload to the public geodata bucket and return the public URL */
export async function uploadPublic(file: File, folder: string, contentType?: string): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("geodata")
    .upload(path, file, { contentType: contentType || file.type || undefined });
  if (error) throw error;
  return supabase.storage.from("geodata").getPublicUrl(path).data.publicUrl;
}
