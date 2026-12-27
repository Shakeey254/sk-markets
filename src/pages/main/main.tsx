import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { useLocation, useNavigate } from 'react-router-dom';
import ChunkLoader from '@/components/loader/chunk-loader';
import { generateOAuthURL } from '@/components/shared';
import DesktopWrapper from '@/components/shared_ui/desktop-wrapper';
import Dialog from '@/components/shared_ui/dialog';
import MobileWrapper from '@/components/shared_ui/mobile-wrapper';
import Tabs from '@/components/shared_ui/tabs/tabs';
import TradeTypeConfirmationModal from '@/components/trade-type-confirmation-modal';
import TradingViewModal from '@/components/trading-view-chart/trading-view-modal';
import { DBOT_TABS, TAB_IDS } from '@/constants/bot-contents';
import { api_base, load, updateWorkspaceName } from '@/external/bot-skeleton';
import { save_types } from '@/external/bot-skeleton/constants/save-type';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { isDbotRTL } from '@/external/bot-skeleton/utils/workspace';
import { useApiBase } from '@/hooks/useApiBase';
import { useStore } from '@/hooks/useStore';
import { disableUrlParameterApplication, enableUrlParameterApplication, setupTradeTypeChangeListener } from '@/utils/blockly-url-param-handler';
import { checkAndShowTradeTypeModal, getModalState, handleTradeTypeCancel, handleTradeTypeConfirm, resetUrlParamProcessing, setModalStateChangeCallback } from '@/utils/trade-type-modal-handler';
import { Localize, localize } from '@deriv-com/translations';
import { useDevice } from '@deriv-com/ui';
import RunPanel from '../../components/run-panel';
import ChartModal from '../chart/chart-modal';
import Dashboard from '../dashboard';
import RunStrategy from '../dashboard/run-strategy';
import WelcomeScreen from './welcome-screen';
import './bulk-trading.scss';
import './copy-trading.css';
import './free-bots.scss';
import './main.scss';

const SOCIAL_LINKS = [
    { label: 'WhatsApp', href: 'https://wa.me/254740460062' },
    { label: 'Telegram', href: 'https://t.me/shakeeyfx_EAs' },
    { label: 'YouTube', href: 'https://www.youtube.com/channel/UCQj8d9GpyKMRqQV6CzZq45w' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@shakeeykimanzi' },
];
const BOT_ASSET_PATH = '/bots/';
const BULK_TRADING_BOT_FILE = 'BULK_TRADING_APOLLO_DIGITS.xml';
type TBot = { title: string; image: string; filePath: string; xmlContent: string };
type TBotGroup = { label: string; bots: TBot[] };
const FREE_BOT_GROUPS: { label: string; files: string[] }[] = [
    { label: 'Over / Under', files: ['UNDER_9_5_OVER_3.xml','UNDER_WITH_ENTRY.xml','OVER_2_WITH_ENTRY.xml','OVER_UNDER_WITH_ENTRYPOINT_.xml','MAXXIEY_UNDER_BOT.xml','MAXXIEY_UNDER_PRO_BOT.xml'] },
    { label: 'Differs', files: ['diff_v3.xml','DIFF_SMART_BOT__1_.xml','DIFFERS_GPT.xml','DIFFERS_2_TICKS_10S_DELAY.xml','DIFFERS_DIGIT_SWITCH_PRO__SMALLL_SCALE_TRADER_.xml','exitspot__DIFFER_MASTER.xml'] },
    { label: 'General', files: ['GREEN_AND_RED_BAR.xml','maxxiey.xml','maxxiey__NEW_GPT_CONDITIONS_.xml','MAXXIEY_EVEN_ODD_SWITCH_BOT.xml','Nick_Wealth_Gen.xml','ant.xml','percentage_Even_Odd_Bot.xml','EMA_SMA__Sniper_Trend__v5__1_.xml'] },
];
const PREMIUM_BOT_GROUPS: { label: string; files: string[] }[] = [];
const MARKETS = [
    ['R_10','Volatility 10'],['R_25','Volatility 25'],['R_50','Volatility 50'],['R_75','Volatility 75'],['R_100','Volatility 100'],
    ['1HZ10V','Volatility 10 (1s)'],['1HZ25V','Volatility 25 (1s)'],['1HZ50V','Volatility 50 (1s)'],['1HZ75V','Volatility 75 (1s)'],['1HZ100V','Volatility 100 (1s)'],
];
const Icon = ({ d }: { d: string }) => (<svg width='18' height='18' viewBox='0 0 24 24' fill='none'><path d={d} stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' /></svg>);
const DashboardIcon = () => <Icon d='M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z' />;
const FreeBotsIcon = () => <Icon d='M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' />;
const BotBuilderIcon = () => <Icon d='M4 4h6v6H4zM14 4h6v6h-6zM9 14h6v6H9z' />;
const QuickBotIcon = () => <Icon d='M13 2L4 14h6l-1 8 9-12h-6z' />;
const DTraderIcon = () => <Icon d='M4 19V5M4 19h16M6 15l4-4 3 3 5-6' />;
const ChartsIcon = () => <Icon d='M4 19h16M4 19V5M6 15l3-3 3 2 5-6' />;
const TutorialsIcon = () => <Icon d='M10 8l6 4-6 4z' />;
const AnalysisToolIcon = () => <Icon d='M6 5v14M12 5v14M18 5v14' />;
const BulkTradingIcon = () => <Icon d='M4 6h16l-2 12H6z' />;
const HedgingIcon = () => <Icon d='M12 3v18M5 7l7-4 7 4M5 7v6a7 7 0 0014 0V7' />;
const CopyTradingIcon = () => <Icon d='M8 8h12v12H8zM4 16V4h12' />;
const SignalsIcon = () => <Icon d='M4 7h16M4 12h16M4 17h16' />;
const TradingHubIcon = () => <Icon d='M12 12h.01M5 7h.01M19 7h.01M5 17h.01M19 17h.01' />;
const ChartWrapper = lazy(() => import('../chart/chart-wrapper'));
const Tutorial = lazy(() => import('../tutorials'));
const AnalysisTool = lazy(() => import('../analysis-tool/analysis-tool'));
const box: React.CSSProperties = { maxWidth: 760, margin: '24px 440px 24px 24px', padding: 20, borderRadius: 16, background: '#0f172a', color: '#fff', maxHeight: 'calc(100vh - 180px)', overflowY: 'auto' };
const inp: React.CSSProperties = { width: '100%', padding: 12, margin: '6px 0 14px', borderRadius: 10, border: '1px solid #334155', background: '#020617', color: '#fff' };
const btn: React.CSSProperties = { width: '100%', padding: 14, border: 0, borderRadius: 12, background: '#00c853', color: '#04150a', fontWeight: 900, cursor: 'pointer', position: 'sticky', bottom: 0, zIndex: 999 };

async function buyContract(symbol: string, contract_type: string, stake: number, ticks: number, barrier?: string) {
    const req: any = { proposal: 1, amount: stake, basis: 'stake', contract_type, currency: 'USD', duration: ticks, duration_unit: 't', symbol };
    if (barrier !== undefined) req.barrier = barrier;
    const p = await api_base.api?.send(req);
    if (p?.error) throw new Error(p.error.message);
    if (!p?.proposal?.id) throw new Error('No proposal. Login / reconnect first.');
    const b = await api_base.api?.send({ buy: p.proposal.id, price: p.proposal.ask_price });
    if (b?.error) throw new Error(b.error.message);
    return b.buy;
}

const QuickBot = () => {
    const [symbol, setSymbol] = useState('R_100');
    const [type, setType] = useState('DIGITOVER');
    const [barrier, setBarrier] = useState('5');
    const [stake, setStake] = useState('0.35');
    const [tp, setTp] = useState('5');
    const [sl, setSl] = useState('10');
    const [martingale, setMartingale] = useState('2');
    const [ticks, setTicks] = useState('5');
    const [initMode, setInitMode] = useState('percentage');
    const [initPattern, setInitPattern] = useState('0,1,2');
    const [initDigit, setInitDigit] = useState('5');
    const [initOp, setInitOp] = useState('<');
    const [initPct, setInitPct] = useState('10');
    const [initTicks, setInitTicks] = useState('100');
    const [recMode, setRecMode] = useState('percentage');
    const [recPattern, setRecPattern] = useState('9,8,7');
    const [recDigit, setRecDigit] = useState('5');
    const [recOp, setRecOp] = useState('>');
    const [recPct, setRecPct] = useState('10');
    const [recTicks, setRecTicks] = useState('100');
    const [recType, setRecType] = useState('same');
    const [recBarrier, setRecBarrier] = useState('5');
    const [running, setRunning] = useState(false);
    const [status, setStatus] = useState('Stopped');
    const [profit, setProfit] = useState(0);
    const [digits, setDigits] = useState<number[]>([]);
    const stopRef = React.useRef(false);
    const pipRef = React.useRef(2);
    const needBarrier = (t: string) => ['DIGITOVER','DIGITUNDER','DIGITMATCH','DIGITDIFF'].includes(t);
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    const getDigits = async (count: number) => {
        const a = await api_base.api?.send({ active_symbols: 'brief' });
        const sym = a?.active_symbols?.find((s: any) => s.symbol === symbol);
        if (sym?.pip) pipRef.current = Math.max(0, Math.round(-Math.log10(sym.pip)));
        const h = await api_base.api?.send({ ticks_history: symbol, count, end: 'latest', style: 'ticks' });
        if (h?.error) throw new Error(h.error.message);
        const ds = (h.history.prices as number[]).map(p => Number(p.toFixed(pipRef.current).slice(-1)));
        setDigits(ds.slice(-20));
        return ds;
    };
    const conditionMet = (ds: number[], mode: string, pattern: string, digit: string, op: string, pct: string) => {
        if (mode === 'none') return true;
        if (mode === 'pattern') {
            const pat = pattern.split(/[,\s]+/).filter(Boolean).map(Number);
            if (!pat.length || ds.length < pat.length) return false;
            return pat.every((d, i) => ds[ds.length - pat.length + i] === d);
        }
        const p = (ds.filter(x => x === Number(digit)).length / ds.length) * 100;
        return op === '<' ? p < Number(pct) : op === '>' ? p > Number(pct) : Math.abs(p - Number(pct)) < 0.01;
    };
    const waitResult = async (contract_id: number) => {
        while (!stopRef.current) {
            const r = await api_base.api?.send({ proposal_open_contract: 1, contract_id });
            const c = r?.proposal_open_contract;
            if (c?.is_sold) return Number(c.profit || 0);
            await sleep(1000);
        }
        return 0;
    };
    const run = async () => {
        stopRef.current = false; setRunning(true); setProfit(0);
        let total = 0, currentStake = Number(stake), recovery = false;
        try {
            while (!stopRef.current) {
                if (total >= Number(tp)) { setStatus(`🎯 Take Profit hit: $${total.toFixed(2)}`); break; }
                if (total <= -Math.abs(Number(sl))) { setStatus(`🛑 Stop Loss hit: $${total.toFixed(2)}`); break; }
                const count = Number(recovery ? recTicks : initTicks) || 100;
                setStatus(recovery ? '🔎 Waiting recovery condition...' : '🔎 Waiting initial condition...');
                const ds = await getDigits(Math.max(count, 20));
                const ok = recovery
                    ? conditionMet(ds.slice(-count), recMode, recPattern, recDigit, recOp, recPct)
                    : conditionMet(ds.slice(-count), initMode, initPattern, initDigit, initOp, initPct);
                if (!ok) { await sleep(1000); continue; }
                const useType = recovery && recType !== 'same' ? recType : type;
                const useBarrier = recovery && recType !== 'same' ? recBarrier : barrier;
                setStatus(`Buying ${useType} stake $${currentStake.toFixed(2)}...`);
                const b = await buyContract(symbol, useType, Number(currentStake.toFixed(2)), Number(ticks), needBarrier(useType) ? useBarrier : undefined);
                setStatus(`⏳ Contract ${b.contract_id} running...`);
                const p = await waitResult(b.contract_id);
                total += p; setProfit(total);
                if (p > 0) { recovery = false; currentStake = Number(stake); setStatus(`✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`); }
                else { recovery = true; currentStake = currentStake * Number(martingale || 1); setStatus(`❌ Loss $${p.toFixed(2)} | Next stake $${currentStake.toFixed(2)}`); }
                await sleep(500);
            }
        } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
        setRunning(false);
    };
    const Analysis = ({ title, mode, setMode, pattern, setPattern, digit, setDigit, op, setOp, pct, setPct, count, setCount }: any) => (
        <div style={{ border: '1px solid #334155', borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <h3>{title}</h3>
            <label>Analysis Type</label>
            <select style={inp} value={mode} onChange={e => setMode(e.target.value)}>
                <option value='none'>No Analysis (buy immediately)</option>
                <option value='pattern'>Pattern Analysis</option>
                <option value='percentage'>Percentage Analysis</option>
            </select>
            {mode === 'pattern' && <><label>Last Digits Pattern (e.g. 0,1,2)</label><input style={inp} value={pattern} onChange={e => setPattern(e.target.value)} /></>}
            {mode === 'percentage' && <>
                <label>Digit</label><select style={inp} value={digit} onChange={e => setDigit(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select>
                <label>Condition</label><select style={inp} value={op} onChange={e => setOp(e.target.value)}><option value='<'>Less than</option><option value='>'>Greater than</option><option value='='>Equal to</option></select>
                <label>Percentage %</label><input style={inp} type='number' value={pct} onChange={e => setPct(e.target.value)} />
                <label>Analyze Last Ticks</label><input style={inp} type='number' value={count} onChange={e => setCount(e.target.value)} />
            </>}
        </div>
    );
    return (<div style={box}><h2>⚡ Quick Bot</h2>
        <h3>Trade Parameters</h3>
        <label>Market</label><select style={inp} value={symbol} onChange={e => setSymbol(e.target.value)}>{MARKETS.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</select>
        <label>Contract Type</label><select style={inp} value={type} onChange={e => setType(e.target.value)}>
            <option value='DIGITOVER'>Over</option><option value='DIGITUNDER'>Under</option><option value='DIGITEVEN'>Even</option>
            <option value='DIGITODD'>Odd</option><option value='DIGITMATCH'>Matches</option><option value='DIGITDIFF'>Differs</option></select>
        {needBarrier(type) && <><label>Prediction</label><select style={inp} value={barrier} onChange={e => setBarrier(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select></>}
        <h3>Bot Parameters</h3>
        <label>Stake (USD)</label><input style={inp} type='number' step='0.01' value={stake} onChange={e => setStake(e.target.value)} />
        <label>Take Profit (USD)</label><input style={inp} type='number' step='0.01' value={tp} onChange={e => setTp(e.target.value)} />
        <label>Stop Loss (USD)</label><input style={inp} type='number' step='0.01' value={sl} onChange={e => setSl(e.target.value)} />
        <label>Martingale Multiplier</label><input style={inp} type='number' step='0.1' value={martingale} onChange={e => setMartingale(e.target.value)} />
        <label>Duration (ticks)</label><input style={inp} type='number' value={ticks} onChange={e => setTicks(e.target.value)} />
        <Analysis title='Initial Purchase' mode={initMode} setMode={setInitMode} pattern={initPattern} setPattern={setInitPattern} digit={initDigit} setDigit={setInitDigit} op={initOp} setOp={setInitOp} pct={initPct} setPct={setInitPct} count={initTicks} setCount={setInitTicks} />
        <Analysis title='Recovery Purchase' mode={recMode} setMode={setRecMode} pattern={recPattern} setPattern={setRecPattern} digit={recDigit} setDigit={setRecDigit} op={recOp} setOp={setRecOp} pct={recPct} setPct={setRecPct} count={recTicks} setCount={setRecTicks} />
        <label>Recovery Contract</label><select style={inp} value={recType} onChange={e => setRecType(e.target.value)}>
            <option value='same'>Same as Initial</option><option value='DIGITOVER'>Over</option><option value='DIGITUNDER'>Under</option>
            <option value='DIGITEVEN'>Even</option><option value='DIGITODD'>Odd</option><option value='DIGITMATCH'>Matches</option><option value='DIGITDIFF'>Differs</option></select>
        {recType !== 'same' && needBarrier(recType) && <><label>Recovery Prediction</label><select style={inp} value={recBarrier} onChange={e => setRecBarrier(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select></>}
        {!!digits.length && <p>Last digits: {digits.join(' ')}</p>}
        <p>Session Profit: <b style={{ color: profit >= 0 ? '#00e676' : '#ff5252' }}>${profit.toFixed(2)}</b></p>
        <p>{status}</p>
        {!running
            ? <button style={btn} onClick={run}>▶ RUN BOT</button>
            : <button style={{ ...btn, background: '#ff1744', color: '#fff' }} onClick={() => { stopRef.current = true; setStatus('Stopping...'); }}>■ STOP BOT</button>}
    </div>);
};

const HedgingTool = () => {
    const [symbol, setSymbol] = useState('R_100'); const [pair, setPair] = useState('5,4');
    const [stake, setStake] = useState('1'); const [ticks, setTicks] = useState('5'); const [status, setStatus] = useState('');
    const [over, under] = pair.split(',');
    const run = async () => { setStatus('Executing both legs...'); try {
        const [a, b] = await Promise.all([buyContract(symbol, 'DIGITOVER', Number(stake), Number(ticks), over), buyContract(symbol, 'DIGITUNDER', Number(stake), Number(ticks), under)]);
        setStatus(`✅ Over ${over}: ${a.contract_id} | Under ${under}: ${b.contract_id}`);
    } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); } };
    return (<div style={box}><h2>🛡️ Hedging Tool</h2><p>Buy both sides at the same time.</p>
        <label>Market</label><select style={inp} value={symbol} onChange={e => setSymbol(e.target.value)}>{MARKETS.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</select>
        <label>Strategy</label><select style={inp} value={pair} onChange={e => setPair(e.target.value)}>
            <option value='5,4'>Over 5 / Under 4</option><option value='4,5'>Over 4 / Under 5</option>
            <option value='6,3'>Over 6 / Under 3</option><option value='3,6'>Over 3 / Under 6</option>
            <option value='7,2'>Over 7 / Under 2</option><option value='2,7'>Over 2 / Under 7</option></select>
        <label>Stake per leg (USD)</label><input style={inp} type='number' step='0.01' value={stake} onChange={e => setStake(e.target.value)} />
        <label>Duration (ticks)</label><input style={inp} type='number' value={ticks} onChange={e => setTicks(e.target.value)} />
        <p>Total stake: ${(Number(stake || 0) * 2).toFixed(2)}</p>
        {status && <p>{status}</p>}
        <button style={btn} onClick={run}>EXECUTE HEDGE</button></div>);
};

const AppWrapper = observer(() => {
    const { connectionStatus } = useApiBase();
    const { dashboard, load_modal, run_panel, quick_strategy, summary_card, blockly_store } = useStore();
    const { is_loading } = blockly_store;
    const { active_tab, active_tour, is_chart_modal_visible, is_trading_view_modal_visible, setActiveTab, setWebSocketState, setActiveTour, setTourDialogVisibility } = dashboard;
    const { dashboard_strategies, onEntered } = load_modal;
    const { is_dialog_open, is_drawer_open, dialog_options, onCancelButtonClick, onCloseDialog, onOkButtonClick, stopBot } = run_panel;
    const { is_open } = quick_strategy;
    const { cancel_button_text, ok_button_text, title, message, dismissable, is_closed_on_cancel } = dialog_options as { [key: string]: string };
    const { clear } = summary_card;
    const { DASHBOARD } = DBOT_TABS;
    const BOT_BUILDER_TAB = 2;
    const init_render = React.useRef(true);
    const hash = ['dashboard','free_bots','bot_builder','quick_bot','analysis_tool','bulk_trading','hedging_tool','trading_hub','manual_trader','signals','chart','copy_trading','tutorials'];
    const { isDesktop } = useDevice(); const location = useLocation(); const navigate = useNavigate();
    const [left_tab_shadow, setLeftTabShadow] = useState(false); const [right_tab_shadow, setRightTabShadow] = useState(false);
    const [botGroups, setBotGroups] = useState<TBotGroup[]>([]); const [premiumBotGroups, setPremiumBotGroups] = useState<TBotGroup[]>([]);
    const [bot_type, setBotType] = useState<'free' | 'premium'>('free'); const [isWelcomeVisible, setIsWelcomeVisible] = useState(true);
    const [showSocials, setShowSocials] = useState(false);
    type TCopyEntry = { id: number; token: string; label: string; active: boolean; status: { type: 'success' | 'error' | 'info'; message: string } | null };
    const [copyEntries, setCopyEntries] = useState<TCopyEntry[]>([{ id: 1, token: '', label: '', active: false, status: null }]);
    const nextIdRef = React.useRef(2); const [tradeTypeModalState, setTradeTypeModalState] = useState(getModalState());
    const getTradeTypeModalProps = () => { const { tradeTypeData } = tradeTypeModalState; return {
        is_visible: tradeTypeModalState.isVisible, trade_type_display_name: tradeTypeData?.displayName || '',
        current_trade_type: tradeTypeData?.currentTradeType ? `${tradeTypeData.currentTradeType.tradeTypeCategory}/${tradeTypeData.currentTradeType.tradeType}` : 'N/A',
        current_trade_type_display_name: tradeTypeData?.currentTradeTypeDisplayName || 'N/A',
        onConfirm: handleTradeTypeConfirm, onCancel: handleTradeTypeCancel }; };
    const tab_value = location.hash?.split('#')[1];
    const active_hash_tab = tab_value ? hash.indexOf(String(tab_value)) : active_tab;
    React.useEffect(() => { setModalStateChangeCallback(s => setTradeTypeModalState(s)); }, [is_loading]);
    React.useEffect(() => { resetUrlParamProcessing(); }, [location.search]);
    React.useEffect(() => {
        const a = document.getElementById('id-dbot-dashboard'); const b = document.getElementById('id-tutorials');
        if (!a || !b) return;
        const o1 = new window.IntersectionObserver(([e]) => setLeftTabShadow(!e.isIntersecting), { threshold: 0.5 });
        const o2 = new window.IntersectionObserver(([e]) => setRightTabShadow(!e.isIntersecting), { threshold: 0.5 });
        o1.observe(a); o2.observe(b); return () => { o1.disconnect(); o2.disconnect(); };
    }, [isWelcomeVisible]);
    React.useEffect(() => { if (connectionStatus !== CONNECTION_STATUS.OPENED && document.getElementById('db-animation__stop-button')) { clear(); stopBot(); api_base.setIsRunning(false); setWebSocketState(false); } }, [clear, connectionStatus, setWebSocketState, stopBot]);
    React.useEffect(() => { let poll: ReturnType<typeof setTimeout> | null = null;
        if (active_tab === BOT_BUILDER_TAB) requestAnimationFrame(() => { disableUrlParameterApplication(); setupTradeTypeChangeListener();
            const run = () => checkAndShowTradeTypeModal(() => enableUrlParameterApplication(), () => {});
            if (!blockly_store.is_loading) setTimeout(run, 500);
            else { let n = 0; const check = () => { if (!blockly_store.is_loading) run(); else if (n++ < 10) poll = setTimeout(check, 500); }; check(); } });
        return () => { if (poll) clearTimeout(poll); }; }, [active_tab, is_loading]);
    React.useEffect(() => { if (is_open) setTourDialogVisibility(false);
        if (init_render.current) { const t = active_hash_tab >= 0 ? Number(active_hash_tab) : 0; setActiveTab(t); if (!isDesktop) handleTabChange(t); init_render.current = false; }
        else navigate(`${window.location.search}#${hash[active_tab] || hash[0]}`);
        if (active_tour !== '') setActiveTour('');
        const mainElement = document.querySelector('.main__container');
        if (active_tab === 12 && !isDesktop) { document.body.style.overflow = 'hidden'; mainElement?.classList.add('no-scroll'); }
        else { document.body.style.overflow = ''; mainElement?.classList.remove('no-scroll'); } }, [active_tab]);
    React.useEffect(() => { const t = setTimeout(() => { if (active_tab === BOT_BUILDER_TAB && Blockly?.derivWorkspace?.trashcan) {
        const y = window.innerHeight - 250;
        const x = is_drawer_open ? (isDbotRTL() ? 380 : window.innerWidth - 460) : (isDbotRTL() ? 20 : window.innerWidth - 100);
        Blockly.derivWorkspace.trashcan.setTrashcanPosition(x, y); } }, 100); return () => clearTimeout(t); }, [active_tab, is_drawer_open]);
    useEffect(() => { if (dashboard_strategies.length > 0) { const t = setTimeout(() => updateWorkspaceName()); return () => clearTimeout(t); } }, [dashboard_strategies, active_tab]);
    React.useEffect(() => { const loadGroups = async (groups: typeof FREE_BOT_GROUPS): Promise<TBotGroup[]> => {
        const results = await Promise.all(groups.map(async group => {
            const bots = (await Promise.all(group.files.map(async fileName => { try {
                const r = await fetch(`${BOT_ASSET_PATH}${fileName}`); if (!r.ok) return null;
                return { title: fileName.replace(/\.xml$/i, '').replace(/_/g, ' '), image: '', filePath: `${BOT_ASSET_PATH}${fileName}`, xmlContent: await r.text() } as TBot;
            } catch { return null; } }))).filter((b): b is TBot => b !== null);
            return { label: group.label, bots }; }));
        return results.filter(g => g.bots.length > 0); };
        loadGroups(FREE_BOT_GROUPS).then(setBotGroups); loadGroups(PREMIUM_BOT_GROUPS).then(setPremiumBotGroups); }, []);
    const handleBotClick = useCallback(async (bot: TBot) => { try {
        const workspace = window.Blockly?.derivWorkspace; if (!workspace) return alert('Workspace not ready. Please try again.');
        await load({ block_string: bot.xmlContent, file_name: bot.title, workspace, from: save_types.GOOGLE_DRIVE, show_snackbar: true, drop_event: null, strategy_id: null, showIncompatibleStrategyDialog: () => Promise.resolve(false) });
        setActiveTab(BOT_BUILDER_TAB); onEntered?.(); } catch { alert('Failed to load bot. Please try again.'); } }, [setActiveTab, onEntered]);
    const handleBulkTradingBotClick = useCallback(async () => { try {
        const r = await fetch(`${BOT_ASSET_PATH}${BULK_TRADING_BOT_FILE}`); if (!r.ok) return alert('Bulk Trading Bot file not found.');
        const workspace = window.Blockly?.derivWorkspace; if (!workspace) return alert('Workspace not ready. Please try again.');
        await load({ block_string: await r.text(), file_name: 'BULK_TRADING_APOLLO_DIGITS', workspace, from: save_types.LOCAL, show_snackbar: true, drop_event: null, strategy_id: null, showIncompatibleStrategyDialog: () => Promise.resolve(false) });
        setActiveTab(BOT_BUILDER_TAB); onEntered?.(); } catch { alert('Failed to load Bulk Trading Bot.'); } }, [setActiveTab, onEntered]);
    const updateEntry = (id: number, patch: Partial<TCopyEntry>) => setCopyEntries(p => p.map(e => e.id === id ? { ...e, ...patch } : e));
    const handleAddToken = () => setCopyEntries(p => [...p, { id: nextIdRef.current++, token: '', label: '', active: false, status: null }]);
    const handleRemoveEntry = async (entry: TCopyEntry) => { if (entry.active) { try { await api_base.api?.send({ copy_stop: entry.token.trim() }); } catch {} } setCopyEntries(p => p.filter(e => e.id !== entry.id)); };
    const handleToggleCopy = useCallback(async (entry: TCopyEntry) => {
        if (!entry.active) { if (!entry.token.trim()) return updateEntry(entry.id, { status: { type: 'error', message: 'Enter a Read-Only token first.' } });
            updateEntry(entry.id, { status: { type: 'info', message: 'Connecting…' } });
            try { const res = await api_base.api?.send({ copy_start: entry.token.trim() });
                updateEntry(entry.id, res?.error ? { status: { type: 'error', message: res.error.message } } : { active: true, status: { type: 'success', message: '✅ Copying active' } });
            } catch (err: any) { updateEntry(entry.id, { status: { type: 'error', message: err?.message || 'Error' } }); }
        } else { updateEntry(entry.id, { status: { type: 'info', message: 'Stopping…' } });
            try { const res = await api_base.api?.send({ copy_stop: entry.token.trim() });
                updateEntry(entry.id, res?.error ? { status: { type: 'error', message: res.error.message } } : { active: false, status: { type: 'info', message: 'Stopped.' } });
            } catch (err: any) { updateEntry(entry.id, { status: { type: 'error', message: err?.message || 'Error' } }); } } }, []);
    const handleTabChange = React.useCallback((tab_index: number) => { setActiveTab(tab_index);
        const el = TAB_IDS[tab_index] && document.getElementById(TAB_IDS[tab_index]);
        if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' }), 10); }, [active_tab]);
    const handleLoginGeneration = async () => { const url = await generateOAuthURL(); if (url) window.location.replace(url); };
    if (isWelcomeVisible) return <WelcomeScreen onContinue={() => setIsWelcomeVisible(false)} />;
    const shownGroups = bot_type === 'free' ? botGroups : premiumBotGroups;
    return (<React.Fragment>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', position: 'fixed', top: 6, left: '50%', transform: 'translateX(-50%)', zIndex: 10000 }}>
            <button onClick={() => setShowSocials(!showSocials)} style={{ padding: '6px 14px', borderRadius: 999, background: '#00c853', color: '#04150a', border: 0, fontWeight: 900, cursor: 'pointer', position: 'relative', zIndex: 10000 }}>Socials ▾</button>
            {showSocials && SOCIAL_LINKS.map(s => <a key={s.label} href={s.href} target='_blank' rel='noreferrer' style={{ padding: '6px 12px', borderRadius: 999, background: '#111827', color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 700, position: 'relative', zIndex: 10000 }}>{s.label}</a>)}
        </div>
        <div className='main'><div className={classNames('main__container', { 'main__container--active': active_tour && active_tab === DASHBOARD && !isDesktop })}><div>
        {!isDesktop && left_tab_shadow && <span className='tabs-shadow tabs-shadow--left' />}
        <Tabs active_index={active_tab} className='main__tabs' onTabItemClick={handleTabChange} top>
            <div label={<><DashboardIcon /><Localize i18n_default_text='Dashboard' /></>} id='id-dbot-dashboard'><Dashboard handleTabChange={handleTabChange} /></div>
            <div label={<><FreeBotsIcon /><Localize i18n_default_text='Free Bots' /></>} id='id-free-bots'><div className='free-bots'><h2 className='free-bots__heading'><Localize i18n_default_text='Bots' /></h2>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', margin: '16px 0 24px', flexWrap: 'wrap' }}>
                    <button onClick={() => setBotType('free')} style={{ padding: '12px 28px', borderRadius: '999px', border: '1px solid #00c853', cursor: 'pointer', fontWeight: 900, background: bot_type === 'free' ? '#00c853' : 'transparent', color: bot_type === 'free' ? '#04150a' : '#00e676' }}>Free Bots</button>
                    <button onClick={() => setBotType('premium')} style={{ padding: '12px 28px', borderRadius: '999px', border: '1px solid #f5c518', cursor: 'pointer', fontWeight: 900, background: bot_type === 'premium' ? '#f5c518' : 'transparent', color: bot_type === 'premium' ? '#1a1400' : '#f5c518' }}>Premium Bots</button></div>
                <div className='free-bots__content-wrapper'>{shownGroups.length ? shownGroups.map(group => (
                    <div className='free-bots__group' key={group.label}><h3 className='free-bots__group-label'>{group.label}</h3>
                    <ul className='free-bots__content'>{group.bots.map(bot => (<li className='free-bot' key={bot.filePath} onClick={() => handleBotClick(bot)}><div className='free-bot__details'><h3 className='free-bot__title'>{bot.title}</h3><div className='free-bot__description'><Localize i18n_default_text='Quick-load XML' /></div></div></li>))}</ul></div>
                )) : <div className='free-bots__empty'>{bot_type === 'premium' ? 'Premium Bots coming soon.' : 'Loading curated strategies…'}</div>}</div></div></div>
            <div label={<><BotBuilderIcon /><Localize i18n_default_text='Bot Builder' /></>} id='id-bot-builder' />
            <div label={<><QuickBotIcon /><Localize i18n_default_text='Quick Bot' /></>} id='id-quick-bot'><QuickBot /></div>
            <div label={<><AnalysisToolIcon /><Localize i18n_default_text='Analysis Tool' /></>} id='id-analysis-tool'><Suspense fallback={<ChunkLoader message={localize('Please wait, loading analysis tool...')} />}><AnalysisTool /></Suspense></div>
            <div label={<><BulkTradingIcon /><Localize i18n_default_text='Bulk Trading' /></>} id='id-bulk-trading'><div className='bulk-trading'><h2 className='bulk-trading__heading'><Localize i18n_default_text='Bulk Trading Bot' /></h2>
                <div className='bulk-trading__content-wrapper'><div className='bulk-trading__bot-preview'><h3><Localize i18n_default_text='Pre-built Bulk Trading Strategy' /></h3>
                <ul className='bulk-trading__features'><li>✅ Purchases 5 contracts simultaneously</li><li>✅ Risk diversification across multiple positions</li><li>✅ Automated profit/loss management</li><li>✅ Customizable contract types and amounts</li></ul>
                <button className='bulk-trading__load-btn' onClick={handleBulkTradingBotClick}><Localize i18n_default_text='Load Bulk Trading Bot' /></button></div></div></div></div>
            <div label={<><HedgingIcon /><Localize i18n_default_text='Hedging Tool' /></>} id='id-hedging-tool'><HedgingTool /></div>
            <div label={<><TradingHubIcon /><Localize i18n_default_text='Trading Hub' /></>} id='id-trading-hub'><div className='dashboard__chart-wrapper'><iframe src='https://mekop.netlify.app' width='100%' height={600} title='Trading Hub' frameBorder={0} style={{ border: 'none' }} /></div></div>
            <div label={<><DTraderIcon /><Localize i18n_default_text='Manual Trader' /></>} id='id-dtrader'><div style={{ width: '100%', height: 'calc(100vh - 56px)', overflow: 'hidden', position: 'relative' }}>
                <iframe src='https://ddtrader.netlify.app/' width='100%' style={{ border: 'none', display: 'block', position: 'absolute', top: '-60px', left: 0, width: '100%', height: 'calc(100% + 60px)' }} title='Manual Trader' frameBorder={0} allow='clipboard-read; clipboard-write' /></div></div>
            <div label={<><SignalsIcon /><Localize i18n_default_text='Signals' /></>} id='id-signals'><div className='dashboard__chart-wrapper'><iframe src='signals' width='100%' height={600} title='Signals' frameBorder={0} /></div></div>
            <div label={<><ChartsIcon /><Localize i18n_default_text='Charts' /></>} id={is_chart_modal_visible || is_trading_view_modal_visible ? 'id-charts--disabled' : 'id-charts'}><Suspense fallback={<ChunkLoader message={localize('Please wait, loading chart...')} />}><ChartWrapper show_digits_stats={false} /></Suspense></div>
            <div label={<><CopyTradingIcon /><Localize i18n_default_text='Copy Trading' /></>} id='id-copy-trading'><div className='copy-trading'>
                <div className='copy-trading__header'><div><h2 className='copy-trading__heading'>Copy Trading</h2><p className='copy-trading__description'>Add one or more trader Read-Only tokens to mirror their live trades.</p></div>
                <button className='copy-trading__add-btn' onClick={handleAddToken}>+ Add Trader</button></div>
                <div className='copy-trading__entries'>{copyEntries.map((entry, idx) => (
                    <div key={entry.id} className={`copy-trading__entry ${entry.active ? 'copy-trading__entry--active' : ''}`}>
                        <div className='copy-trading__entry-header'><span className='copy-trading__entry-num'>Trader {idx + 1}</span>{entry.active && <span className='copy-trading__live-dot' />}
                        {copyEntries.length > 1 && <button className='copy-trading__remove-btn' onClick={() => handleRemoveEntry(entry)}>✕</button>}</div>
                        <input className='copy-trading__token-input' type='text' placeholder='Read-Only API token' value={entry.token} onChange={e => updateEntry(entry.id, { token: e.target.value })} disabled={entry.active} />
                        <input className='copy-trading__label-input' type='text' placeholder='Label (optional)' value={entry.label} onChange={e => updateEntry(entry.id, { label: e.target.value })} disabled={entry.active} />
                        <div className='copy-trading__entry-footer'>{entry.status && <span className={`copy-trading__status copy-trading__status--${entry.status.type}`}>{entry.status.message}</span>}
                        <button className={`copy-trading__action-btn ${entry.active ? 'copy-trading__action-btn--stop' : 'copy-trading__action-btn--start'}`} onClick={() => handleToggleCopy(entry)} disabled={!entry.token.trim() && !entry.active}>{entry.active ? 'Stop' : 'Start Copying'}</button></div>
                    </div>))}</div></div></div>
            <div label={<><TutorialsIcon /><Localize i18n_default_text='Tutorials' /></>} id='id-tutorials'><div className='tutorials-wrapper'><Suspense fallback={<ChunkLoader message={localize('Please wait, loading tutorials...')} />}><Tutorial handleTabChange={handleTabChange} /></Suspense></div></div>
        </Tabs>
        {!isDesktop && right_tab_shadow && <span className='tabs-shadow tabs-shadow--right' />}
    </div></div></div>
    <DesktopWrapper><div className='main__run-strategy-wrapper' style={{ top: '110px' }}><RunStrategy /><RunPanel /></div><ChartModal /><TradingViewModal /></DesktopWrapper>
    <MobileWrapper>{!is_open && <RunPanel />}</MobileWrapper>
    <Dialog cancel_button_text={cancel_button_text || localize('Cancel')} className='dc-dialog__wrapper--fixed' confirm_button_text={ok_button_text || localize('Ok')} has_close_icon is_mobile_full_width={false} is_visible={is_dialog_open} onCancel={onCancelButtonClick} onClose={onCloseDialog} onConfirm={onOkButtonClick || onCloseDialog} portal_element_id='modal_root' title={title} login={handleLoginGeneration} dismissable={dismissable} is_closed_on_cancel={is_closed_on_cancel}>{message}</Dialog>
    {(() => { const p = getTradeTypeModalProps(); return <TradeTypeConfirmationModal is_visible={p.is_visible} trade_type_display_name={p.trade_type_display_name} current_trade_type={p.current_trade_type} current_trade_type_display_name={p.current_trade_type_display_name} onConfirm={p.onConfirm} onCancel={p.onCancel} />; })()}
    </React.Fragment>);
});
export default AppWrapper;
