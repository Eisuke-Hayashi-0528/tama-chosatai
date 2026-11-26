// 回答の表記ゆれを吸収：全角半角(NFKC)・カタカナ→ひらがな・大文字小文字・空白
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[\s　]+/g, '')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[ー－―‐-]/g, 'ー');
}
export function isCorrect(input: string, answers: string[]): boolean {
  const n = normalizeAnswer(input);
  if (!n) return false;
  return answers.some((a) => normalizeAnswer(a) === n);
}
