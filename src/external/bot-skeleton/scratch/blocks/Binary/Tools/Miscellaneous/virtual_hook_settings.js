import { localize } from '@deriv-com/translations';
import { modifyContextMenu } from '../../../../utils';

window.Blockly.Blocks.virtual_hook_settings = {
    init() {
        this.jsonInit(this.definition());
    },
    definition() {
        return {
            message0: localize(
                'set Virtual Hook Settings %1 Real losses before Virtual: %2 Virtual wins before Real: %3'
            ),
            args0: [
                { type: 'input_dummy' },
                { type: 'input_value', name: 'VIRTUAL_LOSSES', check: 'Number' },
                { type: 'input_value', name: 'REAL_WINS', check: 'Number' },
            ],
            inputsInline: false,
            colour: window.Blockly.Colours.Special3.colour,
            colourSecondary: window.Blockly.Colours.Special3.colourSecondary,
            colourTertiary: window.Blockly.Colours.Special3.colourTertiary,
            previousStatement: null,
            nextStatement: null,
            tooltip: localize('After real losses, trade virtual until virtual wins'),
            category: window.Blockly.Categories.Virtual_Hook,
        };
    },
    customContextMenu(menu) {
        modifyContextMenu(menu);
    },
    meta() {
        return {
            display_name: localize('Virtual Hook Settings'),
            description: localize('Set real losses before virtual and virtual wins before real.'),
        };
    },
};

window.Blockly.JavaScript.javascriptGenerator.forBlock.virtual_hook_settings = block => {
    const gen = window.Blockly.JavaScript.javascriptGenerator;
    const losses = gen.valueToCode(block, 'VIRTUAL_LOSSES', gen.ORDER_ATOMIC) || '2';
    const wins = gen.valueToCode(block, 'REAL_WINS', gen.ORDER_ATOMIC) || '1';
    return `Bot.setVirtualHook(${losses}, ${wins});\n`;
};
