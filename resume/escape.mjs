// Escaping helpers for the resume build, kept apart from build.mjs so tests can import them without running the build.

// HTML text and attribute values. `&` first, so the entities added after it are not escaped again.
// Straight apostrophes in the PDFs: some applicant-tracking systems misread the curly one.
export const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/[‘’]/g, "'");

// LaTeX. Every special character is escaped in one pass, so the braces in `\textbackslash{}` are never escaped again.
const TEX_SPECIAL = {
  '\\': '\\textbackslash{}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
  '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '{': '\\{', '}': '\\}',
};
export const tex = (s) => String(s)
  .replace(/[\\&%$#_{}~^]/g, (ch) => TEX_SPECIAL[ch])
  .replace(/®/g, '\\textsuperscript{\\textregistered}')
  .replace(/[‘’]/g, "'")
  .replace(/“/g, '``')
  .replace(/”/g, "''")
  .replace(/ – /g, ' -- ')
  .replace(/–/g, '--');
