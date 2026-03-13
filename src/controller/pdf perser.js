import fs from "fs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfSchema from "../model/pdfSchema.js";

export default class pdfController {

    static async parsePdf(req, res) {

        const filePath = req.file.path;
        const fileName = req.file.originalname;

        const data = new Uint8Array(fs.readFileSync(filePath));

        const pdf = await pdfjsLib.getDocument({ data }).promise;

        const documentData = {
            fileName: fileName,
            uploadedAt: new Date(),
            metadata: {
                title: "",
                author: "",
                totalPages: pdf.numPages
            },
            pages: []
        };

        // iterate through pages
        for (let i = 1; i <= pdf.numPages; i++) {

            const page = await pdf.getPage(i);

            const viewport = page.getViewport({ scale: 1 });

            const textContent = await page.getTextContent();

            const blocks = textContent.items.map((item) => {

                return {
                    type: "text",

                    bbox: {
                        x: item.transform[4],
                        y: item.transform[5],
                        width: item.width,
                        height: item.height
                    },

                    text: item.str,

                    font: {
                        name: item.fontName,
                        size: item.height
                    },

                    imagePath: null
                };
            });

            documentData.pages.push({
                pageNumber: i,
                width: viewport.width,
                height: viewport.height,
                blocks
            });
        }

        // save to MongoDB
        const savedDoc = await pdfSchema.create(documentData);

        return res.status(201).json({
            success: true,
            message: "PDF parsed successfully",
            documentId: savedDoc._id
        });


    }

    static async getPdfJson(req, res) {

        const { id } = req.body;
        const document = await pdfSchema.findById(id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: document
        });
    }
}