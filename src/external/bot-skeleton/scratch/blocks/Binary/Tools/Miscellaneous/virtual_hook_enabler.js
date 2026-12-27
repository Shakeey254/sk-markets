import { localize } from '@deriv-com/translations';
import { modifyContextMenu } from '../../../../utils';

window.Blockly.Blocks.virtual_hook_enabler = {
    init() {
        this.jsonInit(this.definition());
    },
    definition() {
        return {
            message0: localize('%1 Virtual Hook'),
            args0: [
                {
                    type: 'field_dropdown',
                    name: 'VH_STATE',
                    options: [
                        [localize('enable'), 'enable'],
                        [localize('disable'), 'disable'],
                    ],
                },
            ],
            inputsInline: true,
            colour: window.Blockly.Colours.Special3.colour,
            colourSecondary: window.Blockly.Colours.Special3.colourSecondary,
            colourTertiary: window.Blockly.Colours.Special3.colourTertiary,
            previousStatement: null,
            nextStatement: null,
            tooltip: localize('Enable or disable Virtual Hook'),
            category: window.Blockly.Categories.Virtual_Hook,
        };
    },
    customContextMenu(menu) {
        modifyContextMenu(menu);
    },
    meta() {
        return {
            display_name: localize('Virtual Hook Enabler'),
            description: localize('Enable or disable Virtual Hook.'),
        };
    },
};

window.Blockly.JavaScript.javascriptGenerator.forBlock.virtual_hook_enabler = block => {
    const state = block.getFieldValue('VH_STATE');
    return `Bot.setVirtualHookEnabled(${state === 'enable'});\n`;
};
