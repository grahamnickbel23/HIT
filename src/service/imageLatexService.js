import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.API_KEY);

export async function imageToLatexAgent(imagePath, imageType) {

    const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash"
    });

    const image = fs.readFileSync(imagePath);

    const prompt = `
You are a document conversion engine.

Your task is to convert the content of an image into LaTeX.

The image type is: ${imageType}

Rules:

If the image contains a mathematical equation:
- Output ONLY LaTeX math
- Use \\begin{equation} ... \\end{equation}

If the image contains plain text:
- Convert it into normal LaTeX text
- Preserve structure such as headings and lists

General rules:
- Output ONLY LaTeX
- No explanations
- No markdown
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

function cleanLatex(output) {

    return output
        .replace(/```latex/g, "")
        .replace(/```/g, "")
        .trim();
}