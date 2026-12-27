import { LogTypes } from '../../../constants/messages';
import { api_base } from '../../api/api-base';
import { contractStatus, info, log } from '../utils/broadcast';
import { doUntilDone, getUUID, recoverFromError, tradeOptionToBuy } from '../utils/helpers';
import { purchaseSuccessful, sell } from './state/actions';
import { BEFORE_PURCHASE } from './state/constants';

let delayIndex = 0;
let purchase_reference;

const getLastPrice = async symbol => {
    try {
        const res = await api_base.api.send({ ticks_history: symbol, end: 'latest', count: 1, style: 'ticks' });
        const prices = res?.history?.prices || [];
        return Number(prices[prices.length - 1]);
    } catch (e) {
        return NaN;
    }
};

const lastDigit = price => {
    const s = String(price).replace(/[^0-9]/g, '');
    return Number(s[s.length - 1]);
};

export default Engine =>
    class Purchase extends Engine {
        async virtualPurchase(contract_type) {
            const hook = this.virtual_hook;
            const amount = Number(this.tradeOptions.amount) || 1;
            const symbol = this.tradeOptions.symbol;
            const duration = Number(this.tradeOptions.duration) || 1;
            const unit = this.tradeOptions.duration_unit || this.tradeOptions.durationType || 't';
            const wait_ms = unit === 'm' ? duration * 60000 : duration * 1000;
            const barrier = Number(
                this.tradeOptions.barrier ?? this.tradeOptions.prediction ?? this.tradeOptions.selected_digit ?? 5
            );

            this.isSold = false;
            this.contractId = `virtual_${Date.now()}`;
            contractStatus({ id: 'contract.purchase_sent', data: amount });
            this.store.dispatch(purchaseSuccessful());

            const entry = await getLastPrice(symbol);
            await new Promise(r => setTimeout(r, wait_ms));
            const exit = await getLastPrice(symbol);
            const digit = lastDigit(exit);

            let is_win = false;
            if (contract_type === 'CALL' || contract_type === 'CALLE') is_win = exit > entry;
            else if (contract_type === 'PUT' || contract_type === 'PUTE') is_win = exit < entry;
            else if (contract_type === 'DIGITEVEN') is_win = digit % 2 === 0;
            else if (contract_type === 'DIGITODD') is_win = digit % 2 === 1;
            else if (contract_type === 'DIGITOVER') is_win = digit > barrier;
            else if (contract_type === 'DIGITUNDER') is_win = digit < barrier;
            else if (contract_type === 'DIGITMATCH') is_win = digit === barrier;
            else if (contract_type === 'DIGITDIFF') is_win = digit !== barrier;
            else is_win = exit > entry;

            const profit = is_win ? +(amount * 0.95).toFixed(2) : -amount;
            const contract = {
                contract_id: this.contractId,
                contract_type,
                buy_price: amount,
                sell_price: is_win ? amount + profit : 0,
                bid_price: is_win ? amount + profit : 0,
                profit,
                is_sold: 1,
                is_expired: 1,
                entry_tick: entry,
                exit_tick: exit,
                transaction_ids: { buy: this.contractId, sell: this.contractId },
                currency: this.tradeOptions.currency,
            };

            if (is_win) {
                hook.virtual_loss_count = 0;
            } else {
                hook.virtual_loss_count += 1;
                if (hook.virtual_loss_count >= hook.target_losses) {
                    hook.mode = 'real';
                    hook.virtual_loss_count = 0;
                    hook.real_win_count = 0;
                }
            }
            window.__virtual_hook = hook;

            this.data.contract = contract;
            this.isSold = true;
            this.isSellAvailable = false;
            this.isExpired = true;
            contractStatus({ id: 'contract.sold', data: contract.transaction_ids.sell, contract });
            log(LogTypes.PURCHASE, { transaction_id: contract.contract_id });
            if (this.afterPromise) this.afterPromise();
            this.store.dispatch(sell());
            this.contractId = '';
        }

        purchase(contract_type) {
            if (this.store.getState().scope !== BEFORE_PURCHASE) {
                return Promise.resolve();
            }

            if (this.virtual_hook_enabled && this.virtual_hook?.mode === 'virtual') {
                return this.virtualPurchase(contract_type);
            }

            const onSuccess = response => {
                const { buy } = response;
                contractStatus({
                    id: 'contract.purchase_received',
                    data: buy.transaction_id,
                    buy,
                });
                this.contractId = buy.contract_id;
                this.store.dispatch(purchaseSuccessful());
                if (this.is_proposal_subscription_required) {
                    this.renewProposalsOnPurchase();
                }
                delayIndex = 0;
                log(LogTypes.PURCHASE, { transaction_id: buy.transaction_id });
                info({
                    accountID: this.accountInfo.loginid,
                    totalRuns: this.updateAndReturnTotalRuns(),
                    transaction_ids: { buy: buy.transaction_id },
                    contract_type,
                    buy_price: buy.buy_price,
                });
            };

            if (this.is_proposal_subscription_required) {
                const { id, askPrice } = this.selectProposal(contract_type);
                const action = () => api_base.api.send({ buy: id, price: askPrice });
                this.isSold = false;
                contractStatus({
                    id: 'contract.purchase_sent',
                    data: askPrice,
                });
                if (!this.options.timeMachineEnabled) {
                    return doUntilDone(action).then(onSuccess);
                }
                return recoverFromError(
                    action,
                    (errorCode, makeDelay) => {
                        if (errorCode !== 'DisconnectError') {
                            this.renewProposalsOnPurchase();
                        } else {
                            this.clearProposals();
                        }
                        const unsubscribe = this.store.subscribe(() => {
                            const { scope, proposalsReady } = this.store.getState();
                            if (scope === BEFORE_PURCHASE && proposalsReady) {
                                makeDelay().then(() => this.observer.emit('REVERT', 'before'));
                                unsubscribe();
                            }
                        });
                    },
                    ['PriceMoved', 'InvalidContractProposal'],
                    delayIndex++
                ).then(onSuccess);
            }
            const trade_option = tradeOptionToBuy(contract_type, this.tradeOptions);
            const action = () => api_base.api.send(trade_option);
            this.isSold = false;
            contractStatus({
                id: 'contract.purchase_sent',
                data: this.tradeOptions.amount,
            });
            if (!this.options.timeMachineEnabled) {
                return doUntilDone(action).then(onSuccess);
            }
            return recoverFromError(
                action,
                (errorCode, makeDelay) => {
                    if (errorCode === 'DisconnectError') {
                        this.clearProposals();
                    }
                    const unsubscribe = this.store.subscribe(() => {
                        const { scope } = this.store.getState();
                        if (scope === BEFORE_PURCHASE) {
                            makeDelay().then(() => this.observer.emit('REVERT', 'before'));
                            unsubscribe();
                        }
                    });
                },
                ['PriceMoved', 'InvalidContractProposal'],
                delayIndex++
            ).then(onSuccess);
        }
        getPurchaseReference = () => purchase_reference;
        regeneratePurchaseReference = () => {
            purchase_reference = getUUID();
        };
    };
