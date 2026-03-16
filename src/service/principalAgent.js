import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import { execSync } from "child_process";
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-pro"
});

export default async function generateLayout(pageImagePath, blocks) {

  const image = fs.readFileSync(pageImagePath);

  const prompt = `
You are a LaTeX document reconstruction engine.

You are given:
1. A screenshot of a PDF page
2. A list of LaTeX fragments extracted from the page
3. Their bounding boxes

Reconstruct a FULL LaTeX document that visually matches the page.

Rules:
- Do NOT modify fragment content
- Only reorder or group them
- Preserve all fragments
- Detect columns, captions, headings, equations
- Ensure the output compiles

Fragments:
${JSON.stringify(blocks)}

Return ONLY LaTeX code.
`;

  const result = await model.generateContent([
    { text: prompt },
    {
      inlineData: {
        mimeType: "image/png",
        data: image.toString("base64")
      }
    }
  ]);

  const response = await result.response;
  return cleanLatex(response.text());
}

function cleanLatex(text) {
  return text
    .replace(/```latex/g, "")
    .replace(/```/g, "")
    .trim();
}