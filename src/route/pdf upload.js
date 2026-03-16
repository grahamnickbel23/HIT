import express from "express";
import multer from "multer";
import { asyncHandeller } from "../utils/asyncHandeller.js";
import pdfController from "../controller/pdf perser.js";

const route = express.Router();

const upload = multer({
  dest: "uploads/"
});

route.post(
  "/upload",
  upload.single("pdf"),
  asyncHandeller(pdfController.parsePdf, "parsing uploaded pdf")
);

route.post("/read", asyncHandeller(pdfController.getPdfJson, "reading uploaded pdf"));

route.post("/convert", upload.single("pdf"), asyncHandeller(pdfController.buildLatexPackage, "converting pdf to latex"));

export default route;