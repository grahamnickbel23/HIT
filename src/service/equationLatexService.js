// services/equationLatex.service.js

export default class EquationLatexService {

    static async convert(imagePath) {

        // placeholder until OCR model added
        const latexEquation = "E = mc^2";

        return `
\\begin{equation}
${latexEquation}
\\end{equation}

`;
    }

}