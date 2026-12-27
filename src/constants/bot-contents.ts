type TTabsTitle = { [key: string]: string | number };
type TDashboardTabIndex = { [key: string]: number };

export const tabs_title: TTabsTitle = Object.freeze({
    WORKSPACE: 'Workspace',
    CHART: 'Chart',
});

export const DBOT_TABS: TDashboardTabIndex = Object.freeze({
    DASHBOARD: 0,
    FREE_BOTS: 1,
    BOT_BUILDER: 2,
    QUICK_BOT: 3,
    ANALYSIS_TOOL: 4,
    BULK_TRADING: 5,
    HEDGING_TOOL: 6,
    TRADING_HUB: 7,
    DTRADER: 8,
    SIGNALS: 9,
    CHART: 10,
    COPY_TRADING: 11,
    TUTORIAL: 12,
});

export const MAX_STRATEGIES = 10;

export const TAB_IDS = [
    'id-dbot-dashboard',
    'id-free-bots',
    'id-bot-builder',
    'id-quick-bot',
    'id-analysis-tool',
    'id-bulk-trading',
    'id-hedging-tool',
    'id-trading-hub',
    'id-dtrader',
    'id-signals',
    'id-charts',
    'id-copy-trading',
    'id-tutorials',
];

export const DEBOUNCE_INTERVAL_TIME = 500;
