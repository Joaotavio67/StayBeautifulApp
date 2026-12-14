/**
 * Reads an environment variable, dropping a leading byte-order mark and
 * surrounding whitespace. Values pasted or piped on Windows can carry an
 * invisible BOM, which breaks HTTP headers built from them (for example the
 * Supabase service-role key). Returns undefined when unset or empty.
 */
export function readEnv(name: string): string | undefined {
  const value = process.env[name]?.replace(/^\uFEFF/, '').trim()
  return value || undefined
}
