```tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api_base } from '@/external/bot-skeleton/services/api/api-base';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { useApiBase } from '@/hooks/useApiBase';
import { Localize, localize } from '@deriv-com/translations';
import './analysis-tool.scss';

const DEFAULT_DIGIT_SYMBOLS = [
    { value: '1HZ10V', label: 'Volatility 10 (1s) Index' },
    { value: '1HZ25V', label: 'Volatility 25 (1s) Index' },
    { value: '1HZ50V', label: 'Volatility 50 (1s) Index' },
    { value: '1HZ75V', label: 'Volatility 75 (1s) Index' },
    { value: '1HZ100V', label: 'Volatility 100 (1s) Index' },
    { value: '1HZ15V', label: 'Volatility 15 (1s) Index' },
    { value: '1HZ30V', label: 'Volatility 30 (1s) Index' },
    { value: '1HZ90V', label: 'Volatility 90 (1s) Index' },
    { value: 'R_10', label: 'Volatility 10 Index' },
    { value: 'R_25', label: 'Volatility 25 Index' },
    { value: 'R_50', label: 'Volatility 50 Index' },
    { value: 'R_75', label: 'Volatility 75 Index' },
    { value: 'R_100', label: 'Volatility 100 Index' },
];

const DEFAULT_TICK_COUNT = 500;
const MIN_TICK_COUNT = 50;
const MAX_TICK_COUNT = 5000;
const DEFAULT_PIP_SIZE = 2;

type TTick = { epoch: number; quote: number };
type TSymbol = { value: string; label: string };
type TResponse = {
    error?: { message?: string };
    subscription?: { id: string };
    history?: { prices: number[]; times: number[] };
    active_symbols?: Array<{
        underlying_symbol?: string;
        underlying_symbol_name?: string;
    }>;
};

type TApi = {
    send: (request: Record<string, unknown>) => Promise<TResponse>;
    onMessage: () => {
        subscribe: (callback: (message: { data: any }) => void) => {
            unsubscribe: () => void;
        };
    };
};

const getApi = (): TApi | null => (api_base.api as unknown as TApi) ?? null;

const lastDigitOf = (quote: number, pipSize: number): number => {
    const fixed = quote.toFixed(pipSize);
    return Number(fixed.charAt(fixed.length - 1));
};

const AnalysisTool: React.FC = () => {
    const { connectionStatus } = useApiBase();

    const [symbol, setSymbol] = useState('1HZ100V');
    const [marketOptions, setMarketOptions] = useState<TSymbol[]>(DEFAULT_DIGIT_SYMBOLS);
    const [tickCount, setTickCount] = useState(DEFAULT_TICK_COUNT);
    const [tickCountInput, setTickCountInput] = useState(String(DEFAULT_TICK_COUNT));
    const [ticks, setTicks] = useState<TTick[]>([]);
    const [analyzedTickCount, setAnalyzedTickCount] = useState(DEFAULT_TICK_COUNT);
    const [selectedDigit, setSelectedDigit] = useState<number | null>(null);
    const [tradeMode, setTradeMode] = useState<'matches' | 'differs'>('matches');
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isLoadingMarkets, setIsLoadingMarkets] = useState(false);
    const [history, setHistory] = useState<Array<{
        time: number;
        symbol: string;
        ticks: number;
        hot: number;
        cold: number;
    }>>([]);

    const subscriptionIdRef = useRef<string | null>(null);
    const symbolRef = useRef(symbol);
    const pipSizeRef = useRef(DEFAULT_PIP_SIZE);
    const tickCountRef = useRef(tickCount);
    const requestIdRef = useRef(0);

    tickCountRef.current = tickCount;

    const clampTickCount = (value: string): number => {
        const parsed = Number(value);
        if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TICK_COUNT;
        return Math.min(MAX_TICK_COUNT, Math.max(MIN_TICK_COUNT, Math.round(parsed)));
    };

    const forgetSubscription = useCallback(() => {
        const id = subscriptionIdRef.current;
        const api = getApi();

        if (id && api) {
            api.send({ forget: id }).catch(() => undefined);
        }

        subscriptionIdRef.current = null;
    }, []);

    const requestTickHistory = useCallback(async (targetSymbol: string) => {
        const api = getApi();
        if (!api) {
            setErrorMessage(localize('Deriv connection is unavailable.'));
            setIsLoading(false);
            return;
        }

        const requestId = ++requestIdRef.current;

        setIsLoading(true);
        setErrorMessage(null);
        forgetSubscription();

        const requestedCount = tickCountRef.current;
        setAnalyzedTickCount(requestedCount);

        const pipSizes = (api_base.pip_sizes ?? {}) as Record<string, number>;
        const pipSize = pipSizes[targetSymbol] ?? DEFAULT_PIP_SIZE;
        pipSizeRef.current = pipSize;

        try {
            const response = await api.send({
                ticks_history: targetSymbol,
                adjust_start_time: 1,
                count: requestedCount,
                end: 'latest',
                start: 1,
                style: 'ticks',
                subscribe: 1,
            });

            if (requestId !== requestIdRef.current) {
                if (response?.subscription?.id) {
                    getApi()?.send({ forget: response.subscription.id }).catch(() => undefined);
                }
                return;
            }

            if (response?.error) {
                setErrorMessage(response.error.message || localize('Unable to load tick history.'));
                setIsLoading(false);
                return;
            }

            const prices = response?.history?.prices ?? [];
            const times = response?.history?.times ?? [];

            const historyTicks = prices.map((quote, index) => ({
                quote: Number(quote),
                epoch: Number(times[index]),
            }));

            subscriptionIdRef.current = response?.subscription?.id ?? null;
            setTicks(historyTicks.slice(-requestedCount));
            setIsLoading(false);
        } catch (error: any) {
            if (requestId !== requestIdRef.current) return;
            setErrorMessage(error?.error?.message || localize('Connection error while loading ticks.'));
            setIsLoading(false);
        }
    }, [forgetSubscription]);

    useEffect(() => {
        const api = getApi();
        if (connectionStatus !== CONNECTION_STATUS.OPENED || !api) return;

        let cancelled = false;
        setIsLoadingMarkets(true);

        api.send({ active_symbols: 'brief' })
            .then(response => {
                if (cancelled) return;

                const markets = (response.active_symbols ?? [])
                    .filter(item =>
                        item.underlying_symbol &&
                        /^Volatility\s+\d+/i.test(item.underlying_symbol_name ?? '')
                    )
                    .map(item => ({
                        value: item.underlying_symbol as string,
                        label: item.underlying_symbol_name as string,
                    }))
                    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

                if (markets.length) {
                    setMarketOptions(markets);
                    setSymbol(current =>
                        markets.some(item => item.value === current) ? current : markets[0].value
                    );
                }

                setIsLoadingMarkets(false);
            })
            .catch(() => {
                if (!cancelled) setIsLoadingMarkets(false);
            });

        return () => {
            cancelled = true;
        };
    }, [connectionStatus]);

    useEffect(() => {
        symbolRef.current = symbol;

        if (connectionStatus === CONNECTION_STATUS.OPENED && getApi()) {
            requestTickHistory(symbol);
        }

        return () => {
            requestIdRef.current += 1;
        };
    }, [symbol, connectionStatus, requestTickHistory]);

    useEffect(() => {
        const api = getApi();
        if (!api) return undefined;

        const subscription = api.onMessage().subscribe(({ data }) => {
            if (data?.msg_type !== 'tick') return;
            if (!data.tick || data.tick.id !== subscriptionIdRef.current) return;

            const newTick = {
                quote: Number(data.tick.quote),
                epoch: Number(data.tick.epoch),
            };

            setTicks(previous => [...previous, newTick].slice(-tickCountRef.current));
        });

        return () => subscription.unsubscribe();
    }, [connectionStatus]);

    useEffect(() => {
        return () => {
            requestIdRef.current += 1;
            forgetSubscription();
        };
    }, [forgetSubscription]);

    const handleAnalyze = () => {
        const normalized = clampTickCount(tickCountInput);

        setTickCountInput(String(normalized));
        setTickCount(normalized);
        tickCountRef.current = normalized;

        requestTickHistory(symbol);
    };

    const digitCounts = useMemo(() => {
        const counts = Array(10).fill(0) as number[];

        ticks.forEach(tick => {
            const digit = lastDigitOf(tick.quote, pipSizeRef.current);
            if (digit >= 0 && digit <= 9) counts[digit] += 1;
        });

        return counts;
    }, [ticks]);

    const total = ticks.length;

    const percentages = digitCounts.map(count =>
        total ? (count / total) * 100 : 0
    );

    const rankedDigits = digitCounts
        .map((count, digit) => ({ digit, count, percentage: percentages[digit] }))
        .sort((a, b) => b.count - a.count || a.digit - b.digit);

    const hotDigit = total ? rankedDigits[0].digit : null;
    const coldDigit = total ? rankedDigits[rankedDigits.length - 1].digit : null;

    const evenCount = digitCounts.reduce(
        (sum, count, digit) => sum + (digit % 2 === 0 ? count : 0), 0
    );

    const oddCount = total - evenCount;

    const overCount = digitCounts.reduce(
        (sum, count, digit) => sum + (digit > 4 ? count : 0), 0
    );

    const underCount = digitCounts.reduce(
        (sum, count, digit) => sum + (digit < 5 ? count : 0), 0
    );

    const digitSequence = ticks.map(tick =>
        lastDigitOf(tick.quote, pipSizeRef.current)
    );

    let longestStreak = 0;
    let currentStreak = 0;
    let previousDigit: number | null = null;

    digitSequence.forEach(digit => {
        currentStreak = digit === previousDigit ? currentStreak + 1 : 1;
        longestStreak = Math.max(longestStreak, currentStreak);
        previousDigit = digit;
    });

    const lastTick = ticks.length ? ticks[ticks.length - 1] : null;
    const lastDigit = lastTick ? lastDigitOf(lastTick.quote, pipSizeRef.current) : null;

    const selectedStats = selectedDigit === null
        ? null
        : {
            count: digitCounts[selectedDigit],
            percentage: percentages[selectedDigit],
        };

    const handleSaveAnalysis = () => {
        if (!total || hotDigit === null || coldDigit === null) return;

        setHistory(previous => [
            {
                time: Date.now(),
                symbol,
                ticks: total,
                hot: hotDigit,
                cold: coldDigit,
            },
            ...previous,
        ].slice(0, 10));
    };

    const formatPercentage = (value: number) => `${value.toFixed(1)}%`;

    return (
        <div className='analysis-tool'>
            <div className='analysis-tool__header'>
                <h3><Localize i18n_default_text='SK MARKETS Advanced Analysis' /></h3>
            </div>

            <div className='analysis-tool__controls'>
                <label className='analysis-tool__market-select'>
                    <span><Localize i18n_default_text='Volatility market' /> ({marketOptions.length})</span>

                    <select
                        className='analysis-tool__symbol-select'
                        value={symbol}
                        onChange={event => setSymbol(event.target.value)}
                    >
                        {marketOptions.map(item => (
                            <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                    </select>

                    {isLoadingMarkets && <small><Localize i18n_default_text='Loading markets…' /></small>}
                </label>

                <label className='analysis-tool__tick-count'>
                    <span><Localize i18n_default_text='Ticks to analyze' /></span>

                    <input
                        type='number'
                        min={MIN_TICK_COUNT}
                        max={MAX_TICK_COUNT}
                        step='50'
                        value={tickCountInput}
                        onChange={event => setTickCountInput(event.target.value)}
                        onBlur={() => {
                            const normalized = clampTickCount(tickCountInput);
                            setTickCountInput(String(normalized));
                        }}
                    />
                </label>

                <button
                    type='button'
                    className='analysis-tool__analyze-button'
                    onClick={handleAnalyze}
                    disabled={isLoading}
                >
                    <Localize i18n_default_text='Analyze ticks' />
                </button>

                <div className='analysis-tool__toggle'>
                    <button
                        type='button'
                        className={tradeMode === 'matches' ? 'active' : ''}
                        onClick={() => setTradeMode('matches')}
                    >
                        <Localize i18n_default_text='Matches' />
                    </button>

                    <button
                        type='button'
                        className={tradeMode === 'differs' ? 'active' : ''}
                        onClick={() => setTradeMode('differs')}
                    >
                        <Localize i18n_default_text='Differs' />
                    </button>
                </div>
            </div>

            <div className='analysis-tool__status'>
                {isLoading && <span><Localize i18n_default_text='Loading tick history…' /></span>}

                {!isLoading && errorMessage && (
                    <span className='analysis-tool__error'>{errorMessage}</span>
                )}

                {!isLoading && !errorMessage && (
                    <>
                        <span>
                            <Localize
                                i18n_default_text='{{count}}/{{window}} ticks analyzed'
                                values={{ count: total, window: analyzedTickCount }}
                            />
                        </span>

                        {lastTick && (
                            <span className='analysis-tool__spot'>
                                <Localize i18n_default_text='Spot' />: {lastTick.quote.toFixed(pipSizeRef.current)}
                                <strong className='analysis-tool__last-digit'> ({lastDigit})</strong>
                            </span>
                        )}
                    </>
                )}
            </div>

            <section className='analysis-tool__prediction-panel'>
                <h4><Localize i18n_default_text='Digit Frequency Statistics' /></h4>

                <div className='analysis-tool__digits'>
                    {digitCounts.map((count, digit) => {
                        const isSelected = selectedDigit === digit;
                        const isHot = total > 0 && digit === hotDigit;
                        const isCold = total > 0 && digit === coldDigit;

                        return (
                            <button
                                type='button'
                                key={digit}
                                className={[
                                    'analysis-tool__digit',
                                    isSelected ? 'analysis-tool__digit--selected' : '',
                                    isHot ? 'analysis-tool__digit--hot' : '',
                                    isCold ? 'analysis-tool__digit--cold' : '',
                                ].join(' ')}
                                onClick={() => setSelectedDigit(current =>
                                    current === digit ? null : digit
                                )}
                            >
                                <span className='analysis-tool__digit-value'>{digit}</span>
                                <span className='analysis-tool__digit-pct'>
                                    {total ? formatPercentage(percentages[digit]) : '—'}
                                </span>
                                <span className='analysis-tool__digit-count'>{count}</span>
                            </button>
                        );
                    })}
                </div>

                {selectedStats && (
                    <div className='analysis-tool__selected-info'>
                        <strong><Localize i18n_default_text='Selected digit' />: {selectedDigit}</strong>
                        <span>{selectedStats.count} occurrences</span>
                        <span>{formatPercentage(selectedStats.percentage)}</span>
                    </div>
                )}
            </section>

            <section className='analysis-tool__statistics'>
                <h4><Localize i18n_default_text='Market Distribution' /></h4>

                <div className='analysis-tool__stat-grid'>
                    <div className='analysis-tool__stat-card'>
                        <span>🔥 <Localize i18n_default_text='Hot digit' /></span>
                        <strong>{hotDigit ?? '—'}</strong>
                        <small>{hotDigit !== null ? formatPercentage(percentages[hotDigit]) : '—'}</small>
                    </div>

                    <div className='analysis-tool__stat-card'>
                        <span>❄️ <Localize i18n_default_text='Cold digit' /></span>
                        <strong>{coldDigit ?? '—'}</strong>
                        <small>{coldDigit !== null ? formatPercentage(percentages[coldDigit]) : '—'}</small>
                    </div>

                    <div className='analysis-tool__stat-card'>
                        <span><Localize i18n_default_text='Even digits' /></span>
                        <strong>{total ? formatPercentage((evenCount / total) * 100) : '—'}</strong>
                        <small>{evenCount} occurrences</small>
                    </div>

                    <div className='analysis-tool__stat-card'>
                        <span><Localize i18n_default_text='Odd digits' /></span>
                        <strong>{total ? formatPercentage((oddCount / total) * 100) : '—'}</strong>
                        <small>{oddCount} occurrences</small>
                    </div>

                    <div className='analysis-tool__stat-card'>
                        <span><Localize i18n_default_text='Over 4 (5–9)' /></span>
                        <strong>{total ? formatPercentage((overCount / total) * 100) : '—'}</strong>
                        <small>{overCount} occurrences</small>
                    </div>

                    <div className='analysis-tool__stat-card'>
                        <span><Localize i18n_default_text='Under 5 (0–4)' /></span>
                        <strong>{total ? formatPercentage((underCount / total) * 100) : '—'}</strong>
                        <small>{underCount} occurrences</small>
                    </div>
                </div>
            </section>

            <section className='analysis-tool__statistics'>
                <h4><Localize i18n_default_text='Digit Streak Analysis' /></h4>

                <div className='analysis-tool__stat-card'>
                    <span><Localize i18n_default_text='Longest consecutive identical digit streak' /></span>
                    <strong>{total ? longestStreak : '—'}</strong>
                    <small><Localize i18n_default_text='Within the analyzed tick window' /></small>
                </div>
            </section>

            <section className='analysis-tool__statistics'>
                <div className='analysis-tool__history-header'>
                    <h4><Localize i18n_default_text='Analysis History' /></h4>

                    <button
                        type='button'
                        onClick={handleSaveAnalysis}
                        disabled={!total || isLoading}
                    >
                        <Localize i18n_default_text='Save analysis' />
                    </button>
                </div>

                {history.length === 0 ? (
                    <p><Localize i18n_default_text='No saved analyses yet.' /></p>
                ) : (
                    history.map((item, index) => (
                        <div className='analysis-tool__history-item' key={`${item.time}-${index}`}>
                            <span>{item.symbol}</span>
                            <span>{item.ticks} ticks</span>
                            <span>Hot: {item.hot}</span>
                            <span>Cold: {item.cold}</span>
                            <small>{new Date(item.time).toLocaleTimeString()}</small>
                        </div>
                    ))
                )}
            </section>

            <p className='analysis-tool__disclaimer'>
                <Localize i18n_default_text='Statistics describe historical tick data only. They do not predict or guarantee the next result.' />
            </p>

            <div className='analysis-tool__trade-mode'>
                <strong><Localize i18n_default_text='Contract mode' />:</strong>
                {' '}
                {tradeMode === 'matches' ? 'Matches' : 'Differs'}
                {selectedDigit !== null && (
                    <span> — {tradeMode === 'matches' ? 'Matches' : 'Differs'} {selectedDigit}</span>
                )}
            </div>
        </div>
    );
};

export default AnalysisTool;
```
