import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.API_KEY);

export async function textToLatexAgent(text) {

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash"
  });

  const prompt = `
You are a LaTeX conversion engine.

Convert the given text into LaTeX.

Rules:
- Output ONLY valid LaTeX
- Do NOT include \\documentclass or \\begin{document}
- Preserve paragraph breaks
- Detect headings and convert them to \\section or \\subsection
- Convert bullet lists into \\begin{itemize}
- Convert numbered lists into \\begin{enumerate}
- Preserve inline math expressions
- Do not explain anything

TEXT:
${text}
`;

  const result = await model.generateContent(prompt);
  const response = await result.response;

  return response.text().trim();
}