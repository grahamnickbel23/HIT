// services/agentRouter.service.js

import TextLatexService from "./textLatex.service.js";
import ImageLatexService from "./imageLatex.service.js";
import EquationLatexService from "./equationLatex.service.js";

export default class AgentRouterService {

    static async processBlocks(blocks) {

        const outputs = [];

        for (const block of blocks) {

            if (block.type === "text") {

                const latex = await TextLatexService.convert([block]);
                outputs.push(latex);

            }

            if (block.type === "image") {

                const latex = await ImageLatexService.convert(block);
                outputs.push(latex);

            }

            if (block.type === "equation") {

                const latex = await EquationLatexService.convert(block.imagePath);
                outputs.push(latex);

            }

        }

        return outputs;

    }

}