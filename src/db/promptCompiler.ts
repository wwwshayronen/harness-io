/**
 * Compiles a user query with system instruction templates, variable mapping,
 * and few-shot examples into the final prompt sent to target AI models.
 */
export function compilePrompt(
  systemInstruction: string,
  fewShots: { input: string; output: string }[],
  query: string,
  variables: { name: string; defaultValue: string }[] = []
): string {
  let result = systemInstruction;

  // Replace variable placeholders: {{variableName}} -> value
  if (Array.isArray(variables)) {
    variables.forEach(v => {
      const regex = new RegExp(`\\{\\{${v.name}\\}\\}`, 'g');
      result = result.replace(regex, v.defaultValue);
    });
  }

  // Compile few-shots list
  if (Array.isArray(fewShots) && fewShots.length > 0) {
    const fewShotBlocks = fewShots.map(ex => `Input: ${ex.input}\nOutput: ${ex.output}`).join('\n\n');
    result += `\n\nFEW-SHOT EXAMPLES:\n${fewShotBlocks}`;
  }

  result += `\n\nInput: ${query}\nOutput:`;
  return result;
}

/**
 * Assesses response accuracy score by checking for target expected keyword presence.
 */
export function evaluateOutput(
  output: string,
  expectedKeywords: string[]
): { score: number; failedKeywords: string[] } {
  if (!Array.isArray(expectedKeywords) || expectedKeywords.length === 0) {
    return { score: 100, failedKeywords: [] };
  }

  const failedKeywords = expectedKeywords.filter(kw => {
    // Case insensitive matching boundary check
    const regex = new RegExp(kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i');
    return !regex.test(output);
  });

  const passedCount = expectedKeywords.length - failedKeywords.length;
  const score = Math.round((passedCount / expectedKeywords.length) * 100);

  return { score, failedKeywords };
}

/**
 * Prompt mutation helper. Appends custom instructions based on feedback logs.
 */
export function mutatePrompt(
  originalInstruction: string,
  feedbackList: string[]
): string {
  if (!Array.isArray(feedbackList) || feedbackList.length === 0) {
    return originalInstruction;
  }

  // Clear duplicates and empty items
  const cleanFeedback = Array.from(new Set(feedbackList.filter(f => f && f.trim().length > 0)));

  if (cleanFeedback.length === 0) {
    return originalInstruction;
  }

  const additions = cleanFeedback.map(f => `- Ensure response handles: ${f.trim()}`).join('\n');
  return `${originalInstruction.trim()}\n\nADDITIONAL INSTRUCTIONS:\n${additions}`;
}
export default compilePrompt;
