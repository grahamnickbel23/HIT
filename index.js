import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import connectDB from './connectDB.js';
import pdfUplaod from './src/route/pdf upload.js'

const app = express();

app.use(express.json());
connectDB();


const PORT = process.env.PORT;

app.get("/home", (req, res) => {
    return res.status(200).json({
        success: true,
        message: `it's all a process`
    })
})

// set the apis
app.use("/api", pdfUplaod);

app.listen(PORT, () => {
    console.log(`server running at port: ${PORT}`);
})