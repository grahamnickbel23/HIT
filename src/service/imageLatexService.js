export default class ImageLatexService {

    static async convert(imageBlock) {

        const imagePath = imageBlock.imagePath;

        return `
\\begin{figure}[h]
\\centering
\\includegraphics[width=0.8\\linewidth]{${imagePath}}
\\caption{Generated figure}
\\end{figure}

`;
    }

}