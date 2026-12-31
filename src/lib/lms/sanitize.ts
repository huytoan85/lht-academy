/**
 * Server-safe HTML sanitizer for lesson text/assignment content.
 * Strips dangerous tags (<script>, <iframe>, <object>, <embed>, <style>)
 * and inline event handlers (on*) or javascript: URIs.
 */
export function sanitizeLessonHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) return "";

  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}
