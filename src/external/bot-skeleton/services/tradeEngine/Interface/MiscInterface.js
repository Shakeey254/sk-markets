import { localize } from '@deriv-com/translations';
import { observer as globalObserver } from '../../../utils/observer';
import { notify } from '../utils/broadcast';

const getMiscInterface = tradeEngine => {
    return {
        notify: args => globalObserver.emit('ui.log.notify', args),
        console: ({ type, message }) => console[type](message),
        notifyTelegram: (access_token, chat_id, text) => {
            const url = `https://api.telegram.org/bot${access_token}/sendMessage`;
            const onError = () => notify('warn', localize('The Telegram notification could not be sent'));
            fetch(url, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id, text }),
            })
                .then(response => {
                    if (!response.ok) onError();
                })
                .catch(onError);
        },
        getTotalRuns: () => tradeEngine.getTotalRuns(),
        getBalance: type => tradeEngine.getBalance(type),
        getTotalProfit: toString => tradeEngine.getTotalProfit(toString, tradeEngine.tradeOptions.currency),
        setVirtualHookEnabled: enabled => {
            const was_enabled = !!tradeEngine.virtual_hook_enabled;
            tradeEngine.virtual_hook_enabled = !!enabled;
            window.__virtual_hook_enabled = !!enabled;
            if (!tradeEngine.virtual_hook) {
                tradeEngine.virtual_hook = {
                    target_losses: 2,
                    target_wins: 1,
                    real_loss_count: 0,
                    virtual_win_count: 0,
                    mode: 'real',
                };
            }
            if (enabled && !was_enabled) {
                tradeEngine.virtual_hook.mode = 'real';
                tradeEngine.virtual_hook.real_loss_count = 0;
                tradeEngine.virtual_hook.virtual_win_count = 0;
            }
            window.__virtual_hook = tradeEngine.virtual_hook;
        },
        setVirtualHook: (losses_before_virtual, virtual_wins_before_real) => {
            if (!tradeEngine.virtual_hook) {
                tradeEngine.virtual_hook = {
                    target_losses: Number(losses_before_virtual) || 2,
                    target_wins: Number(virtual_wins_before_real) || 1,
                    real_loss_count: 0,
                    virtual_win_count: 0,
                    mode: 'real',
                };
            } else {
                tradeEngine.virtual_hook.target_losses = Number(losses_before_virtual) || 2;
                tradeEngine.virtual_hook.target_wins = Number(virtual_wins_before_real) || 1;
            }
            window.__virtual_hook = tradeEngine.virtual_hook;
        },
    };
};

export default getMiscInterface;
