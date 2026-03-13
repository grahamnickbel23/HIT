import mongoose from "mongoose";

const blockSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["text", "image", "drawing", "equation"],
      default: "text"
    },

    bbox: {
      x: { type: Number },
      y: { type: Number },
      width: { type: Number },
      height: { type: Number }
    },

    text: {
      type: String,
      default: null
    },

    font: {
      name: { type: String },
      size: { type: Number }
    },

    imagePath: {
      type: String,
      default: null
    }
  },
  { _id: false }
);


const pageSchema = new mongoose.Schema(
  {
    pageNumber: { type: Number },
    width: { type: Number },
    height: { type: Number },

    blocks: {
      type: [blockSchema],
      default: []
    }
  },
  { _id: false }
);


const pdfSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },

  uploadedAt: {
    type: Date,
    default: Date.now
  },

  metadata: {
    title: String,
    author: String,
    totalPages: Number
  },

  pages: {
    type: [pageSchema],
    default: []
  }
});

export default mongoose.model("pdfModel", pdfSchema);