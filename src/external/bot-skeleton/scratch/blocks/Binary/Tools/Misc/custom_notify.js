import { localize } from '@deriv-com/translations';
import { config } from '../../../../../constants/config';
import { emptyTextValidator, modifyContextMenu } from '../../../../utils';

window.Blockly.Blocks.custom_notify = {
    init() {
        this.jsonInit(this.definition());
    },
    definition() {
        return {
            message0: 'Custom Notify %1 Title %2 Message %3',
            args0: [
                {
                    type: 'field_dropdown',
                    name: 'NOTIFICATION_TYPE',
                    options: config().lists.NOTIFICATION_TYPE,
                },
                {
                    type: 'input_value',
                    name: 'TITLE',
                    check: null,
                },
                {
                    type: 'input_value',
                    name: 'MESSAGE',
                    check: null,
                },
            ],
            colour: window.Blockly.Colours.Special3.colour,
            colourSecondary: window.Blockly.Colours.Special3.colourSecondary,
            colourTertiary: window.Blockly.Colours.Special3.colourTertiary,
            previousStatement: null,
            nextStatement: null,
            tooltip: localize('Displays a custom notification with title and message'),
            category: window.Blockly.Categories.Miscellaneous,
        };
    },
    customContextMenu(menu) {
        modifyContextMenu(menu);
    },
    meta() {
        return {
            display_name: localize('Custom Notify'),
            description: localize('Displays a custom notification with title and message.'),
        };
    },
    getRequiredValueInputs() {
        return {
            MESSAGE: emptyTextValidator,
        };
    },
};

window.Blockly.JavaScript.javascriptGenerator.forBlock.custom_notify = block => {
    const notificationType = block.getFieldValue('NOTIFICATION_TYPE');
    const title =
        window.Blockly.JavaScript.javascriptGenerator.valueToCode(
            block,
            'TITLE',
            window.Blockly.JavaScript.javascriptGenerator.ORDER_ATOMIC
        ) || `'Shakeey 254'`;
    const message =
        window.Blockly.JavaScript.javascriptGenerator.valueToCode(
            block,
            'MESSAGE',
            window.Blockly.JavaScript.javascriptGenerator.ORDER_ATOMIC
        ) || `'<empty message>'`;

    return `Bot.notify({ className: 'journal__text--${notificationType}', message: ${title} + ': ' + ${message}, sound: 'silent', block_id: '${block.id}', variable_name: 'null' });\n`;
};
