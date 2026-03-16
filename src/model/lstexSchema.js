import mongoose from "mongoose";

const latexBlockSchema = new mongoose.Schema(
{
  blockId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  type: {
    type: String,
    enum: ["text","equation","image","diagram"]
  },

  bbox: {
    x: Number,
    y: Number,
    width: Number,
    height: Number
  },

  latex: {
    type: String,
    required: true
  },

  agent: {
    type: String,
    enum: [
      "text_to_latex",
      "equation_to_latex",
      "image_to_latex"
    ]
  },

  confidence: {
    type: Number,
    default: null
  }

},
{ _id:false }
);

export default mongoose.mode("latexModel", latexBlockSchema);