export default class TextLatexService {

    static async convert(textBlocks) {

        let latex = "";

        for (const block of textBlocks) {

            const text = block.text.trim();

            if (!text) continue;

            // naive structure detection
            if (text.length < 50) {
                latex += `\\section{${text}}\n\n`;
            } else {
                latex += `${text}\n\n`;
            }

        }

        return latex;
    }

}