/**
 * A utility designed to safely handle, extract, and parse JSON returned from
 * generic generative AI models where output tokens may unpredictably wrap
 * in markdown codeblocks (e.g. ```json ... ```).
 */
export function safeParseJSON<T>(jsonString: string, fallback: T | null = null): T | null {
  try {
    // Attempt standard parse first 
    return JSON.parse(jsonString) as T;
  } catch (initialError) {
    // If standard parsing fails, it's very likely wrapped in markdown codeblocks.
    // Try to strip the formatting and re-parse.
    try {
      let cleanedString = jsonString.trim();
      
      // Remove leading markdown block if present
      if (cleanedString.startsWith('```')) {
        // Find the first newline after the leading ``` (ignoring language tags like `json`)
        const firstNewLineIndex = cleanedString.indexOf('\n');
        if (firstNewLineIndex !== -1) {
          cleanedString = cleanedString.substring(firstNewLineIndex + 1);
        } else {
          // rare case where there is no newline, just strip the backticks
          cleanedString = cleanedString.replace(/^```[a-z]*\s*/i, '');
        }
      }

      // Remove trailing markdown block if present
      if (cleanedString.endsWith('```')) {
        // Find the last newline before the trailing ```
         const lastNewLineIndex = cleanedString.lastIndexOf('\n', cleanedString.length - 4);
         if (lastNewLineIndex !== -1) {
            cleanedString = cleanedString.substring(0, lastNewLineIndex);
         } else {
            // rare case where there is no newline
            cleanedString = cleanedString.replace(/\s*```$/, '');
         }
      }

      // Try parsing the cleaned, aggressively-stripped string one more time
      return JSON.parse(cleanedString.trim()) as T;
      
    } catch (fallbackError) {
      console.error("[SafeParseJSON] Critical failure converting AI string to object:", fallbackError);
      return fallback;
    }
  }
}
