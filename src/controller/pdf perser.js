import fs from "fs";
import path from "path";
import archiver from "archiver";
import { createCanvas } from "@napi-rs/canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import pdfSchema from "../model/pdfSchema.js";
import { textToLatexAgent } from "../service/textLatexService.js";
import generateLayout from "../service/principalAgent.js";

// CanvasFactory for PDF.js compatibility with @napi-rs/canvas
const NodeCanvasFactory = {
    create(width, height) {
        const canvas = createCanvas(width, height);
        const context = canvas.getContext("2d");
        return { canvas, context };
    },

    reset(canvasAndContext, width, height) {
        if (!canvasAndContext.canvas) throw new Error("Canvas is not specified");
        canvasAndContext.canvas.width = width;
        canvasAndContext.canvas.height = height;
    },

    destroy(canvasAndContext) {
        if (!canvasAndContext.canvas) throw new Error("Canvas is not specified");
        canvasAndContext.canvas.width = 0;
        canvasAndContext.canvas.height = 0;
        canvasAndContext.canvas = null;
        canvasAndContext.context = null;
    },
};

export default class pdfController {

    /* ---------------- PDF PARSER (Metadata Only) ---------------- */
    static async parsePdf(req, res) {

        const filePath = req.file.path;
        const fileName = req.file.originalname;
        const data = new Uint8Array(fs.readFileSync(filePath));

        const pdf = await pdfjsLib.getDocument({ data, disableWorker: true }).promise;

        const documentData = {
            fileName,
            uploadedAt: new Date(),
            metadata: { title: "", author: "", totalPages: pdf.numPages },
            pages: []
        };

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const viewport = page.getViewport({ scale: 1 });

            const blocks = textContent.items.map(item => ({
                type: "text",
                bbox: {
                    x: item.transform[4],
                    y: item.transform[5],
                    width: item.width,
                    height: item.height
                },
                text: item.str,
                font: { name: item.fontName, size: item.height }
            }));

            documentData.pages.push({
                pageNumber: i,
                width: viewport.width,
                height: viewport.height,
                blocks
            });
        }

        const savedDoc = await pdfSchema.create(documentData);
        res.status(201).json({ success: true, documentId: savedDoc._id });
    }

    /* ---------------- FULL PIPELINE ---------------- */
    static async buildLatexPackage(req, res) {
        console.log("\n=========== PIPELINE START ===========\n");

        if (!req.file || !req.file.path) throw new Error("No PDF uploaded");

        const filePath = req.file.path;

        // Create temp working directories
        const tempDir = "temp";
        const tempImagesDir = path.join(tempDir, "images");
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);
        if (!fs.existsSync(tempImagesDir)) fs.mkdirSync(tempImagesDir);

        const data = new Uint8Array(fs.readFileSync(filePath));
        const pdf = await pdfjsLib.getDocument({ data, disableWorker: true }).promise;

        console.log(`[PIPELINE] Total pages: ${pdf.numPages}`);

        const pagesLatex = [];
        const pageImages = [];  // absolute local paths for cleanup
        const pageImageNames = []; // relative names for zip + latex references

        // ---------- PAGE LOOP ----------
        for (let i = 1; i <= pdf.numPages; i++) {
            console.log(`[PIPELINE] Processing page ${i}`);

            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 2 });
            const canvasAndContext = NodeCanvasFactory.create(viewport.width, viewport.height);

            await page.render({
                canvasContext: canvasAndContext.context,
                viewport,
                canvasFactory: NodeCanvasFactory,
            }).promise;

            // Save page screenshot into temp/images/
            const imageName = `page_${i}.png`;
            const imagePath = path.join(tempImagesDir, imageName);
            fs.writeFileSync(imagePath, canvasAndContext.canvas.toBuffer("image/png"));
            NodeCanvasFactory.destroy(canvasAndContext);

            pageImages.push(imagePath);
            pageImageNames.push(imageName);

            console.log(`[PIPELINE] Screenshot saved: ${imagePath}`);

            // Extract text blocks and convert each to LaTeX
            const textContent = await page.getTextContent();
            console.log(`[PIPELINE] Text blocks: ${textContent.items.length}`);

            const latexBlocks = [];

            for (const item of textContent.items) {
                if (!item.str || item.str.trim().length === 0) continue;

                console.log(`[PIPELINE] textToLatexAgent: ${item.str.slice(0, 40)}`);

                const latex = await textToLatexAgent(item.str);
                latexBlocks.push({
                    bbox: {
                        x: item.transform[4],
                        y: item.transform[5],
                        width: item.width,
                        height: item.height
                    },
                    latex
                });
            }

            console.log(`[PIPELINE] Running layout reconstruction agent for page ${i}`);

            // Pass the image name so the agent can reference it as images/page_N.png in LaTeX
            const pageLatex = await generateLayout(imagePath, latexBlocks, imageName);
            pagesLatex.push(pageLatex);
        }

        // ---------- ASSEMBLE FINAL LaTeX ----------
        // \graphicspath tells LaTeX compiler to look inside the images/ folder
        const finalLatex = `\\documentclass{article}
\\usepackage[utf8]{inputenc}
\\usepackage{amsmath}
\\usepackage{graphicx}
\\usepackage{multicol}
\\graphicspath{{images/}}

\\begin{document}

${pagesLatex.join("\n\n\\newpage\n\n")}

\\end{document}`;

        console.log("\n[PIPELINE] Building final LaTeX");

        const texFile = path.join(tempDir, "main.tex");
        fs.writeFileSync(texFile, finalLatex);
        console.log("[PIPELINE] LaTeX written:", texFile);

        // ---------- ZIP ----------
        // Structure inside zip:
        //   main.tex
        //   images/page_1.png
        //   images/page_2.png  ...
        console.log("[PIPELINE] Creating ZIP package");

        const zipName = "latex_output.zip";
        const output = fs.createWriteStream(zipName);
        const archive = archiver("zip");

        archive.pipe(output);

        // Add the .tex file at zip root
        archive.file(texFile, { name: "main.tex" });

        // Add every page image under images/ folder inside the zip
        for (let i = 0; i < pageImages.length; i++) {
            archive.file(pageImages[i], { name: `images/${pageImageNames[i]}` });
        }

        await archive.finalize();

        output.on("close", () => {
            console.log("[PIPELINE] ZIP created");

            // Cleanup temp files
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            if (fs.existsSync(texFile)) fs.unlinkSync(texFile);
            pageImages.forEach(img => { if (fs.existsSync(img)) fs.unlinkSync(img); });

            console.log("[PIPELINE] Cleanup done");
            console.log("\n=========== PIPELINE END ===========\n");

            res.download(zipName, () => {
                if (fs.existsSync(zipName)) fs.unlinkSync(zipName);
            });
        });
    }
}