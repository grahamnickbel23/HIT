// services/composer.service.js

export default class ComposerService {

    static compose(blockLatexArray) {

        let document = `
\\documentclass{article}
\\usepackage{graphicx}

\\begin{document}

`;

        for (const section of blockLatexArray) {
            document += section + "\n";
        }

        document += "\n\\end{document}";

        return document;
    }

}