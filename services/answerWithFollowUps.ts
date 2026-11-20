export type AnswerWithFollowUps = { analysis: string; followUpQuestions: [string, string, string] };

export function parseAnswerWithFollowUps(content: string): AnswerWithFollowUps {
  const parsed = JSON.parse(
    content
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
  );
  if (
    typeof parsed?.analysis !== 'string' ||
    !parsed.analysis.trim() ||
    !Array.isArray(parsed.followUpQuestions) ||
    parsed.followUpQuestions.length !== 3 ||
    !parsed.followUpQuestions.every((question: unknown) => typeof question === 'string' && question.trim()) ||
    new Set(parsed.followUpQuestions.map((question: string) => question.trim().toLowerCase())).size !== 3
  )
    throw new Error('Invalid answer or follow-up questions');
  return { analysis: parsed.analysis.trim(), followUpQuestions: parsed.followUpQuestions.map((question: string) => question.trim()) };
}
