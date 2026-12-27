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
import { CONNECTION_STATUS } from '@/external/bot-skeleton/constants/connection-status';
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

const SUPABASE_URL = 'https://YOURPROJECT.supabase.co';
const SUPABASE_KEY = 'YOUR_ANON_KEY';
const SOCIAL_LINKS = [
    { label: 'WhatsApp', href: 'https://wa.me/254740460062' },
    { label: 'Telegram', href: 'https://t.me/shakeeyfx_EAs' },
    { label: 'YouTube', href: 'https://www.youtube.com/channel/UCQj8d9GpyKMRqQV6CzZq45w' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@shakeeykimanzi' },
];
const BOT_ASSET_PATH = '/bots/';
type TBot = { title: string; image: string; filePath: string; xmlContent: string };
type TBotGroup = { label: string; bots: TBot[] };
const FREE_BOT_GROUPS = [
    { label: 'Over / Under', files: ['UNDER_9_5_OVER_3.xml','UNDER_WITH_ENTRY.xml','OVER_2_WITH_ENTRY.xml','OVER_UNDER_WITH_ENTRYPOINT_.xml','MAXXIEY_UNDER_BOT.xml','MAXXIEY_UNDER_PRO_BOT.xml'] },
    { label: 'Differs', files: ['diff_v3.xml','DIFF_SMART_BOT__1_.xml','DIFFERS_GPT.xml','DIFFERS_2_TICKS_10S_DELAY.xml','DIFFERS_DIGIT_SWITCH_PRO__SMALLL_SCALE_TRADER_.xml','exitspot__DIFFER_MASTER.xml'] },
    { label: 'General', files: ['GREEN_AND_RED_BAR.xml','maxxiey.xml','maxxiey__NEW_GPT_CONDITIONS_.xml','MAXXIEY_EVEN_ODD_SWITCH_BOT.xml','Nick_Wealth_Gen.xml','ant.xml','percentage_Even_Odd_Bot.xml','EMA_SMA__Sniper_Trend__v5__1_.xml'] },
];
const PREMIUM_BOT_GROUPS = [
    { label: 'Premium Over / Under', files: ['UNDER_9_5_OVER_3.xml','OVER_UNDER_WITH_ENTRYPOINT_.xml','MAXXIEY_UNDER_PRO_BOT.xml'] },
    { label: 'Premium Differs', files: ['DIFF_SMART_BOT__1_.xml','DIFFERS_GPT.xml','exitspot__DIFFER_MASTER.xml'] },
    { label: 'Premium General', files: ['maxxiey__NEW_GPT_CONDITIONS_.xml','MAXXIEY_EVEN_ODD_SWITCH_BOT.xml','EMA_SMA__Sniper_Trend__v5__1_.xml'] },
];
const MARKETS = [
    ['R_10','Volatility 10'],['R_25','Volatility 25'],['R_50','Volatility 50'],['R_75','Volatility 75'],['R_100','Volatility 100'],
    ['1HZ10V','Volatility 10 (1s)'],['1HZ25V','Volatility 25 (1s)'],['1HZ50V','Volatility 50 (1s)'],['1HZ75V','Volatility 75 (1s)'],['1HZ100V','Volatility 100 (1s)'],
    ['JD10','Jump 10'],['JD25','Jump 25'],['JD50','Jump 50'],['JD75','Jump 75'],['JD100','Jump 100'],
    ['CRASH500','Crash 500'],['CRASH1000','Crash 1000'],['BOOM500','Boom 500'],['BOOM1000','Boom 1000'],['stpRNG','Step Index'],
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
const box: React.CSSProperties = { width: 'min(760px, calc(100vw - 32px))', margin: '16px auto', padding: 20, borderRadius: 16, background: '#0f172a', color: '#fff', maxHeight: 'calc(100vh - 180px)', overflowY: 'auto', boxSizing: 'border-box' };
const inp: React.CSSProperties = { width: '100%', padding: 12, margin: '6px 0 14px', borderRadius: 10, border: '1px solid #334155', background: '#020617', color: '#fff', boxSizing: 'border-box' };
const btn: React.CSSProperties = { width: '100%', padding: 14, border: 0, borderRadius: 12, background: '#00c853', color: '#04150a', fontWeight: 900, cursor: 'pointer', position: 'sticky', bottom: 0, zIndex: 999 };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const needBarrier = (t: string) => ['DIGITOVER','DIGITUNDER','DIGITMATCH','DIGITDIFF'].includes(t);
function logJournal(text: string) { try { const old = JSON.parse(localStorage.getItem('sk_journal') || '[]'); localStorage.setItem('sk_journal', JSON.stringify([`${new Date().toLocaleTimeString()} ${text}`, ...old].slice(0, 100))); } catch {} }
async function buyContract(symbol: string, contract_type: string, stake: number, ticks: number, barrier?: string) {
    const req: any = { proposal: 1, amount: stake, basis: 'stake', contract_type, currency: 'USD', duration: ticks, duration_unit: 't', symbol };
    if (barrier !== undefined) req.barrier = barrier;
    const p = await api_base.api?.send(req);
    if (p?.error) throw new Error(p.error.message);
    if (!p?.proposal?.id) throw new Error('No proposal. Login / reconnect first.');
    const b = await api_base.api?.send({ buy: p.proposal.id, price: p.proposal.ask_price });
    if (b?.error) throw new Error(b.error.message);
    logJournal(`${symbol} ${contract_type}${barrier ? ' ' + barrier : ''} $${stake} #${b.buy.contract_id}`);
    return b.buy;
}
async function waitProfit(contract_id: number, stopRef?: React.MutableRefObject<boolean>) {
    while (!stopRef?.current) {
        const r = await api_base.api?.send({ proposal_open_contract: 1, contract_id });
        if (r?.proposal_open_contract?.is_sold) return Number(r.proposal_open_contract.profit || 0);
        await sleep(700);
    }
    return 0;
}
async function getDigits(symbol: string, count: number) {
    const a = await api_base.api?.send({ active_symbols: 'brief' });
    const sym = a?.active_symbols?.find((s: any) => s.symbol === symbol);
    const pip = sym?.pip ? Math.max(0, Math.round(-Math.log10(sym.pip))) : 2;
    const h = await api_base.api?.send({ ticks_history: symbol, count, end: 'latest', style: 'ticks' });
    if (h?.error) throw new Error(h.error.message);
    return (h.history.prices as number[]).map(p => Number(p.toFixed(pip).slice(-1)));
}
const contractOptions = (<><option value='DIGITOVER'>Over</option><option value='DIGITUNDER'>Under</option><option value='DIGITEVEN'>Even</option><option value='DIGITODD'>Odd</option><option value='DIGITMATCH'>Matches</option><option value='DIGITDIFF'>Differs</option><option value='CALL'>Rise</option><option value='PUT'>Fall</option></>);
const MarketSelect = ({ value, set }: any) => (<><label>Market</label><select style={inp} value={value} onChange={e => set(e.target.value)}>{MARKETS.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</select></>);
const ContractSelect = ({ type, setType, barrier, setBarrier }: any) => (<>
    <label>Contract Type</label><select style={inp} value={type} onChange={e => setType(e.target.value)}>{contractOptions}</select>
    {needBarrier(type) && <><label>Prediction</label><select style={inp} value={barrier} onChange={e => setBarrier(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select></>}
</>);
const Num = ({ label, value, set, step = '0.01' }: any) => (<><label>{label}</label><input style={inp} type='number' step={step} value={value} onChange={e => set(e.target.value)} /></>);

type TRule = { enabled: boolean; check: string; count: string; value: string; contract: string; barrier: string };
const emptyRule = (contract = 'DIGITOVER', barrier = '5'): TRule => ({ enabled: false, check: 'allGreater', count: '3', value: '5', contract, barrier });
const QuickBot = () => {
    const [symbol, setSymbol] = useState('R_100'); const [type, setType] = useState('DIGITOVER'); const [barrier, setBarrier] = useState('5');
    const [stake, setStake] = useState('0.35'); const [tp, setTp] = useState('5'); const [sl, setSl] = useState('10');
    const [martingale, setMartingale] = useState('2'); const [maxStake, setMaxStake] = useState('10'); const [maxRuns, setMaxRuns] = useState('0'); const [ticks, setTicks] = useState('5');
    const [initMode, setInitMode] = useState('percentage'); const [initPattern, setInitPattern] = useState('0,1,2'); const [initDigit, setInitDigit] = useState('5');
    const [initOp, setInitOp] = useState('<'); const [initPct, setInitPct] = useState('10'); const [initTicks, setInitTicks] = useState('100');
    const [recMode, setRecMode] = useState('percentage'); const [recPattern, setRecPattern] = useState('9,8,7'); const [recDigit, setRecDigit] = useState('5');
    const [recOp, setRecOp] = useState('>'); const [recPct, setRecPct] = useState('10'); const [recTicks, setRecTicks] = useState('100');
    const [recType, setRecType] = useState('same'); const [recBarrier, setRecBarrier] = useState('5');
    const [initRule1, setInitRule1] = useState<TRule>(emptyRule('DIGITUNDER','5')); const [initRule2, setInitRule2] = useState<TRule>(emptyRule('DIGITOVER','4'));
    const [recRule1, setRecRule1] = useState<TRule>(emptyRule('DIGITUNDER','5')); const [recRule2, setRecRule2] = useState<TRule>(emptyRule('DIGITOVER','4'));
    const [running, setRunning] = useState(false); const [status, setStatus] = useState('Stopped'); const [profit, setProfit] = useState(0);
    const [digits, setDigits] = useState<number[]>([]); const [runs, setRuns] = useState(0); const stopRef = React.useRef(false);
    const conditionMet = (ds: number[], mode: string, pattern: string, digit: string, op: string, pct: string) => {
        if (mode === 'none') return true;
        if (mode === 'pattern') { const pat = pattern.split(/[,\s]+/).filter(Boolean).map(Number); return pat.length > 0 && ds.length >= pat.length && pat.every((d,i) => ds[ds.length-pat.length+i] === d); }
        const p = (ds.filter(x => x === Number(digit)).length / ds.length) * 100;
        return op === '<' ? p < Number(pct) : op === '>' ? p > Number(pct) : Math.abs(p - Number(pct)) < 0.01;
    };
    const ruleMet = (ds: number[], rule: TRule) => {
        const n = Math.max(1, Number(rule.count) || 1); const last = ds.slice(-n); const v = Number(rule.value);
        if (last.length < n) return false;
        switch (rule.check) {
            case 'allGreater': return last.every(d => d > v); case 'allLess': return last.every(d => d < v);
            case 'allEven': return last.every(d => d % 2 === 0); case 'allOdd': return last.every(d => d % 2 === 1);
            case 'sumGreater': return last.reduce((a,b) => a+b,0) > v; case 'sumLess': return last.reduce((a,b) => a+b,0) < v;
            case 'contains': return last.includes(v); case 'notContains': return !last.includes(v);
            case 'lastEquals': return last[last.length-1] === v; case 'lastGreater': return last[last.length-1] > v;
            case 'lastLess': return last[last.length-1] < v; default: return false;
        }
    };
    const run = async () => {
        stopRef.current = false; setRunning(true); setProfit(0); setRuns(0);
        let total = 0, currentStake = Number(stake), recovery = false, runCount = 0;
        try { while (!stopRef.current) {
            if (total >= Number(tp)) { setStatus(`🎯 Take Profit hit: $${total.toFixed(2)}`); break; }
            if (total <= -Math.abs(Number(sl))) { setStatus(`🛑 Stop Loss hit: $${total.toFixed(2)}`); break; }
            if (Number(maxRuns) > 0 && runCount >= Number(maxRuns)) { setStatus(`🏁 Max runs reached: ${runCount}`); break; }
            if (currentStake > Number(maxStake)) { setStatus(`🛑 Max stake reached: $${currentStake.toFixed(2)}`); break; }
            const count = Number(recovery ? recTicks : initTicks) || 100;
            setStatus(recovery ? '🔎 Waiting recovery condition...' : '🔎 Waiting initial condition...');
            const ds = await getDigits(symbol, Math.max(count, 20)); setDigits(ds.slice(-20));
            const r1 = recovery ? recRule1 : initRule1; const r2 = recovery ? recRule2 : initRule2;
            const hasRules = r1.enabled || r2.enabled;
            const rule = r1.enabled && ruleMet(ds,r1) ? r1 : r2.enabled && ruleMet(ds,r2) ? r2 : null;
            if (hasRules && !rule) { await sleep(1000); continue; }
            if (!hasRules) { const ok = recovery ? conditionMet(ds.slice(-count),recMode,recPattern,recDigit,recOp,recPct) : conditionMet(ds.slice(-count),initMode,initPattern,initDigit,initOp,initPct); if (!ok) { await sleep(1000); continue; } }
            const useType = rule ? rule.contract : (recovery && recType !== 'same' ? recType : type);
            const useBarrier = rule ? rule.barrier : (recovery && recType !== 'same' ? recBarrier : barrier);
            setStatus(`Buying ${useType} stake $${currentStake.toFixed(2)}...`);
            const b = await buyContract(symbol, useType, Number(currentStake.toFixed(2)), Number(ticks), needBarrier(useType) ? useBarrier : undefined);
            runCount++; setRuns(runCount); setStatus(`⏳ Contract ${b.contract_id} running...`);
            const p = await waitProfit(b.contract_id, stopRef); total += p; setProfit(total);
            if (p > 0) { recovery = false; currentStake = Number(stake); setStatus(`✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`); }
            else { recovery = true; currentStake *= Number(martingale || 1); setStatus(`❌ Loss $${p.toFixed(2)} | Next stake $${currentStake.toFixed(2)}`); }
            await sleep(500);
        } } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
        setRunning(false);
    };
    const Analysis = ({ title, mode, setMode, pattern, setPattern, digit, setDigit, op, setOp, pct, setPct, count, setCount }: any) => (
        <div style={{ border: '1px solid #334155', borderRadius: 12, padding: 14, marginBottom: 14 }}><h3>{title}</h3>
            <label>Analysis Type</label><select style={inp} value={mode} onChange={e => setMode(e.target.value)}>
                <option value='none'>No Analysis (buy immediately)</option><option value='pattern'>Pattern Analysis</option><option value='percentage'>Percentage Analysis</option></select>
            {mode === 'pattern' && <><label>Last Digits Pattern (e.g. 0,1,2)</label><input style={inp} value={pattern} onChange={e => setPattern(e.target.value)} /></>}
            {mode === 'percentage' && <><label>Digit</label><select style={inp} value={digit} onChange={e => setDigit(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select>
                <label>Condition</label><select style={inp} value={op} onChange={e => setOp(e.target.value)}><option value='<'>Less than</option><option value='>'>Greater than</option><option value='='>Equal to</option></select>
                <Num label='Percentage %' value={pct} set={setPct} /><Num label='Analyze Last Ticks' value={count} set={setCount} step='1' /></>}
        </div>);
    const RuleEditor = ({ title, rule, setRule }: { title: string; rule: TRule; setRule: (r: TRule) => void }) => (
        <div style={{ border: '1px solid #00c853', borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <label style={{ fontWeight: 900 }}><input type='checkbox' checked={rule.enabled} onChange={e => setRule({ ...rule, enabled: e.target.checked })} /> {title}</label>
            {rule.enabled && <><Num label='IF last' value={rule.count} set={(v: string) => setRule({ ...rule, count: v })} step='1' />
                <label>Digits condition</label><select style={inp} value={rule.check} onChange={e => setRule({ ...rule, check: e.target.value })}>
                    <option value='allGreater'>All greater than</option><option value='allLess'>All less than</option><option value='allEven'>All Even</option><option value='allOdd'>All Odd</option>
                    <option value='sumGreater'>Sum greater than</option><option value='sumLess'>Sum less than</option><option value='contains'>Contains digit</option><option value='notContains'>Does not contain digit</option>
                    <option value='lastEquals'>Last digit equals</option><option value='lastGreater'>Last digit greater than</option><option value='lastLess'>Last digit less than</option></select>
                {!['allEven','allOdd'].includes(rule.check) && <Num label='Value' value={rule.value} set={(v: string) => setRule({ ...rule, value: v })} step='1' />}
                <label>THEN Buy</label><select style={inp} value={rule.contract} onChange={e => setRule({ ...rule, contract: e.target.value })}>{contractOptions}</select>
                {needBarrier(rule.contract) && <><label>Prediction</label><select style={inp} value={rule.barrier} onChange={e => setRule({ ...rule, barrier: e.target.value })}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select></>}</>}
        </div>);
    const saveConfig = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ symbol,type,barrier,stake,tp,sl,martingale,maxStake,maxRuns,ticks,initRule1,initRule2,recRule1,recRule2 }, null, 2)], { type: 'application/json' })); a.download = 'sk-quick-bot.json'; a.click(); };
    const loadConfig = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t);
        setSymbol(d.symbol||'R_100'); setType(d.type||'DIGITOVER'); setBarrier(d.barrier||'5'); setStake(d.stake||'0.35'); setTp(d.tp||'5'); setSl(d.sl||'10');
        setMartingale(d.martingale||'2'); setMaxStake(d.maxStake||'10'); setMaxRuns(d.maxRuns||'0'); setTicks(d.ticks||'5');
        if (d.initRule1) setInitRule1(d.initRule1); if (d.initRule2) setInitRule2(d.initRule2); if (d.recRule1) setRecRule1(d.recRule1); if (d.recRule2) setRecRule2(d.recRule2);
        setStatus('✅ Config loaded'); } catch { setStatus('❌ Invalid config file'); } }); };
    return (<div style={box}><h2>⚡ Quick Bot</h2>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}><button style={{ ...btn, position: 'static' }} onClick={saveConfig}>💾 Save</button>
            <label style={{ ...btn, position: 'static', textAlign: 'center' }}>📂 Load<input type='file' accept='.json' hidden onChange={loadConfig} /></label></div>
        <h3>Trade Parameters</h3><MarketSelect value={symbol} set={setSymbol} />
        <ContractSelect type={type} setType={setType} barrier={barrier} setBarrier={setBarrier} />
        <h3>Bot Parameters</h3>
        <Num label='Stake (USD)' value={stake} set={setStake} /><Num label='Take Profit (USD)' value={tp} set={setTp} />
        <Num label='Stop Loss (USD)' value={sl} set={setSl} /><Num label='Martingale Multiplier' value={martingale} set={setMartingale} step='0.1' />
        <Num label='Max Stake (USD)' value={maxStake} set={setMaxStake} /><Num label='Max Runs (0 = unlimited)' value={maxRuns} set={setMaxRuns} step='1' />
        <Num label='Duration (ticks)' value={ticks} set={setTicks} step='1' />
        <h3>Initial Purchase Rules</h3>
        <RuleEditor title='IF Rule 1' rule={initRule1} setRule={setInitRule1} /><RuleEditor title='ELSE IF Rule 2' rule={initRule2} setRule={setInitRule2} />
        <Analysis title='Initial Analysis (used if rules OFF)' mode={initMode} setMode={setInitMode} pattern={initPattern} setPattern={setInitPattern} digit={initDigit} setDigit={setInitDigit} op={initOp} setOp={setInitOp} pct={initPct} setPct={setInitPct} count={initTicks} setCount={setInitTicks} />
        <h3>Recovery Purchase Rules</h3>
        <RuleEditor title='IF Recovery Rule 1' rule={recRule1} setRule={setRecRule1} /><RuleEditor title='ELSE IF Recovery Rule 2' rule={recRule2} setRule={setRecRule2} />
        <Analysis title='Recovery Analysis (used if rules OFF)' mode={recMode} setMode={setRecMode} pattern={recPattern} setPattern={setRecPattern} digit={recDigit} setDigit={setRecDigit} op={recOp} setOp={setRecOp} pct={recPct} setPct={setRecPct} count={recTicks} setCount={setRecTicks} />
        <label>Recovery Contract</label><select style={inp} value={recType} onChange={e => setRecType(e.target.value)}><option value='same'>Same as Initial</option>{contractOptions}</select>
        {recType !== 'same' && needBarrier(recType) && <><label>Recovery Prediction</label><select style={inp} value={recBarrier} onChange={e => setRecBarrier(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n => <option key={n}>{n}</option>)}</select></>}
        {!!digits.length && <p>Last digits: {digits.join(' ')}</p>}
        <p>Runs: {runs} | Session Profit: <b style={{ color: profit >= 0 ? '#00e676' : '#ff5252' }}>${profit.toFixed(2)}</b></p><p>{status}</p>
        {!running ? <button style={btn} onClick={run}>▶ RUN BOT</button>
            : <button style={{ ...btn, background: '#ff1744', color: '#fff' }} onClick={() => { stopRef.current = true; setStatus('Stopping...'); }}>■ STOP BOT</button>}
    </div>);
};

const SpeedBot = () => {
    const [symbol, setSymbol] = useState('R_100'); const [type, setType] = useState('DIGITOVER'); const [barrier, setBarrier] = useState('5');
    const [stake, setStake] = useState('0.35'); const [tp, setTp] = useState('5'); const [sl, setSl] = useState('10');
    const [martingale, setMartingale] = useState('1'); const [ticks, setTicks] = useState('5'); const [delay, setDelay] = useState('0');
    const [maxRuns, setMaxRuns] = useState('0'); const [running, setRunning] = useState(false);
    const [status, setStatus] = useState('Stopped'); const [profit, setProfit] = useState(0); const [runs, setRuns] = useState(0); const [wins, setWins] = useState(0);
    const stopRef = React.useRef(false);
    const run = async () => {
        stopRef.current = false; setRunning(true); setProfit(0); setRuns(0); setWins(0);
        let total = 0, currentStake = Number(stake), count = 0, winCount = 0;
        try { while (!stopRef.current) {
            if (total >= Number(tp)) { setStatus(`🎯 TP hit $${total.toFixed(2)}`); break; }
            if (total <= -Math.abs(Number(sl))) { setStatus(`🛑 SL hit $${total.toFixed(2)}`); break; }
            if (Number(maxRuns) > 0 && count >= Number(maxRuns)) { setStatus(`🏁 Max runs ${count}`); break; }
            setStatus(`⚡ Buying ${type} $${currentStake.toFixed(2)}...`);
            const b = await buyContract(symbol, type, Number(currentStake.toFixed(2)), Number(ticks), needBarrier(type) ? barrier : undefined);
            count++; setRuns(count);
            const p = await waitProfit(b.contract_id, stopRef); total += p; setProfit(total);
            if (p > 0) { winCount++; setWins(winCount); currentStake = Number(stake); setStatus(`✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`); }
            else { currentStake *= Number(martingale || 1); setStatus(`❌ Loss $${p.toFixed(2)} | Next $${currentStake.toFixed(2)}`); }
            if (Number(delay) > 0) await sleep(Number(delay));
        } } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
        setRunning(false);
    };
    return (<div style={box}><h2>🚀 Speedbot</h2><p>Fast repeat buys, no analysis wait.</p>
        <MarketSelect value={symbol} set={setSymbol} /><ContractSelect type={type} setType={setType} barrier={barrier} setBarrier={setBarrier} />
        <Num label='Stake' value={stake} set={setStake} /><Num label='Take Profit' value={tp} set={setTp} /><Num label='Stop Loss' value={sl} set={setSl} />
        <Num label='Martingale (1 = flat)' value={martingale} set={setMartingale} step='0.1' /><Num label='Duration ticks' value={ticks} set={setTicks} step='1' />
        <Num label='Delay between trades ms' value={delay} set={setDelay} step='1' /><Num label='Max Runs (0 unlimited)' value={maxRuns} set={setMaxRuns} step='1' />
        <p>Runs: {runs} | Wins: {wins} | Profit: <b style={{ color: profit >= 0 ? '#00e676' : '#ff5252' }}>${profit.toFixed(2)}</b></p><p>{status}</p>
        {!running ? <button style={btn} onClick={run}>▶ RUN SPEEDBOT</button>
            : <button style={{ ...btn, background: '#ff1744', color: '#fff' }} onClick={() => { stopRef.current = true; setStatus('Stopping...'); }}>■ STOP</button>}
    </div>);
};

const BulkTrader = () => {
    const [symbol, setSymbol] = useState('R_100'); const [type, setType] = useState('DIGITOVER'); const [barrier, setBarrier] = useState('5');
    const [stake, setStake] = useState('0.35'); const [count, setCount] = useState('5'); const [ticks, setTicks] = useState('5');
    const [status, setStatus] = useState(''); const [results, setResults] = useState<string[]>([]); const [profit, setProfit] = useState(0); const [busy, setBusy] = useState(false);
    const run = async () => {
        setBusy(true); setResults([]); setProfit(0); setStatus(`Buying ${count} contracts...`);
        try {
            const buys = await Promise.allSettled(Array.from({ length: Number(count) }, () => buyContract(symbol, type, Number(stake), Number(ticks), needBarrier(type) ? barrier : undefined)));
            const ids = buys.filter((b): b is PromiseFulfilledResult<any> => b.status === 'fulfilled').map(b => b.value.contract_id);
            setStatus(`⏳ ${ids.length} bought${buys.length-ids.length ? `, ${buys.length-ids.length} failed` : ''}. Waiting results...`);
            let total = 0; const lines: string[] = [];
            for (const id of ids) { const p = await waitProfit(id); total += p; lines.push(`${p > 0 ? '✅' : '❌'} ${id}: $${p.toFixed(2)}`); setResults([...lines]); setProfit(total); }
            setStatus(`🏁 Done. Total $${total.toFixed(2)}`);
        } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
        setBusy(false);
    };
    return (<div style={box}><h2>📦 Bulk Trader</h2><p>Buy many contracts at once, same settings.</p>
        <MarketSelect value={symbol} set={setSymbol} /><ContractSelect type={type} setType={setType} barrier={barrier} setBarrier={setBarrier} />
        <Num label='Stake each' value={stake} set={setStake} /><Num label='Number of trades' value={count} set={setCount} step='1' /><Num label='Duration ticks' value={ticks} set={setTicks} step='1' />
        <p>Total stake: ${(Number(stake||0)*Number(count||0)).toFixed(2)}</p>
        <p>Profit: <b style={{ color: profit >= 0 ? '#00e676' : '#ff5252' }}>${profit.toFixed(2)}</b></p>
        {status && <p>{status}</p>}{results.map((r,i) => <p key={i}>{r}</p>)}
        <button style={btn} disabled={busy} onClick={run}>{busy ? '⏳ RUNNING...' : '▶ EXECUTE BULK'}</button></div>);
};

const DigitAnalysis = () => {
    const dcircleMarkets = [
        ['1HZ100V','Volatility 100 (1s) Index'],['1HZ10V','Volatility 10 (1s) Index'],
        ['1HZ15V','Volatility 15 (1s) Index'],['1HZ25V','Volatility 25 (1s) Index'],
        ['1HZ30V','Volatility 30 (1s) Index'],['1HZ50V','Volatility 50 (1s) Index'],
        ['1HZ75V','Volatility 75 (1s) Index'],['1HZ90V','Volatility 90 (1s) Index'],
    ];
    const [view, setView] = useState<'dcircles'|'normal'>('normal');
    const [symbol, setSymbol] = useState('R_10');
    const [tradeType, setTradeType] = useState('evenodd');
    const [count, setCount] = useState('120');
    const [status, setStatus] = useState('🟡 Connecting...');
    const [data, setData] = useState<Record<string, { price: number; prices: number[]; digits: number[] }>>({});

    useEffect(() => {
        const symbols = view === 'dcircles' ? dcircleMarkets.map(m => m[0]) : [symbol];
        let ws: WebSocket; let closed = false; let retry: ReturnType<typeof setTimeout>;
        const connect = () => {
            ws = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=1089');
            ws.onopen = () => {
                setStatus('🔴 LIVE');
                symbols.forEach(s => ws.send(JSON.stringify({
                    ticks_history: s, count: Number(count) || 120, end: 'latest', style: 'ticks', subscribe: 1,
                })));
            };
            ws.onmessage = e => {
                const d = JSON.parse(e.data);
                if (d.error) return setStatus(`❌ ${d.error.message}`);
                if (d.msg_type === 'history' && d.history?.prices) {
                    const s = d.echo_req.ticks_history; const pip = d.pip_size ?? 2;
                    const prices = d.history.prices as number[];
                    setData(prev => ({ ...prev, [s]: { price: prices[prices.length-1], prices,
                        digits: prices.map(p => Number(p.toFixed(pip).slice(-1))) } }));
                }
                if (d.msg_type === 'tick' && d.tick) {
                    const { symbol: s, quote, pip_size } = d.tick;
                    const digit = Number(Number(quote).toFixed(pip_size ?? 2).slice(-1));
                    setData(prev => { const old = prev[s] || { price: quote, prices: [], digits: [] };
                        return { ...prev, [s]: { price: quote,
                            prices: [...old.prices, quote].slice(-(Number(count)||120)),
                            digits: [...old.digits, digit].slice(-(Number(count)||120)) } }; });
                    setStatus(`🔴 LIVE ${new Date().toLocaleTimeString()}`);
                }
            };
            ws.onclose = () => { if (!closed) retry = setTimeout(connect, 2000); };
            ws.onerror = () => ws.close();
        };
        connect();
        return () => { closed = true; clearTimeout(retry); ws?.close(); };
    }, [view, symbol, count]);

    const inp2: React.CSSProperties = { width: '100%', padding: 10, borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', boxSizing: 'border-box' };
    const stats = (digits: number[], prices: number[]) => {
        const pct = (fn: (d: number) => boolean) => digits.length ? digits.filter(fn).length / digits.length * 100 : 0;
        const digitPct = [0,1,2,3,4,5,6,7,8,9].map(d => pct(x => x === d));
        const rises = prices.filter((p,i) => i > 0 && p > prices[i-1]).length;
        const falls = prices.filter((p,i) => i > 0 && p < prices[i-1]).length;
        return { pct, digitPct, hot: digitPct.indexOf(Math.max(...digitPct)), cold: digitPct.indexOf(Math.min(...digitPct)),
            last: digits[digits.length-1], risePct: rises+falls ? rises/(rises+falls)*100 : 50 };
    };
    const Bar = ({ left, right, lv }: any) => (
        <div style={{ display: 'flex', height: 22, borderRadius: 999, overflow: 'hidden', marginTop: 6, fontSize: 11, fontWeight: 800, color: '#fff' }}>
            <div style={{ width: `${lv}%`, background: '#10b981', padding: '3px 8px', whiteSpace: 'nowrap', transition: 'width .3s' }}>{left} {lv.toFixed(1)}%</div>
            <div style={{ flex: 1, background: '#ef4444', padding: '3px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>{right} {(100-lv).toFixed(1)}%</div>
        </div>
    );
    const Circles = ({ digits, prices, cols }: any) => {
        const { digitPct, hot, cold, last } = stats(digits, prices);
        return (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '10px 6px', textAlign: 'center' }}>
                {digitPct.map((p,d) => (
                    <div key={d}>
                        <div style={{ width: 52, height: 52, maxWidth: '100%', margin: '0 auto', borderRadius: '50%',
                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
                            background: cols === 5 && (d===hot || d===cold) ? (d===hot ? '#10b981' : '#ef4444') : '#fff',
                            color: cols === 5 && (d===hot || d===cold) ? '#fff' : '#0f172a',
                            border: `2px solid ${d===hot ? '#10b981' : d===cold ? '#ef4444' : p>=10.5 ? '#2563eb' : p<=9 ? '#f59e0b' : '#cbd5e1'}`,
                            boxShadow: last===d ? '0 0 0 3px #bfdbfe' : 'none' }}>
                            <b>{d}</b><span style={{ fontSize: 10 }}>{p.toFixed(cols===5?1:2)}%</span>
                        </div>
                        <div style={{ height: 12, color: '#dc2626', fontSize: 11, lineHeight: '12px' }}>{last===d ? '▲' : ''}</div>
                    </div>
                ))}
            </div>
        );
    };

    const single = data[symbol] || { price: 0, prices: [], digits: [] };
    const sStats = stats(single.digits, single.prices);
    const bars: [string, number, string][] =
        tradeType === 'evenodd' ? [['Even', sStats.pct(d => d%2===0), '#10b981'], ['Odd', sStats.pct(d => d%2===1), '#ef4444']]
        : tradeType === 'risefall' ? [['Rise', sStats.risePct, '#10b981'], ['Fall', 100-sStats.risePct, '#ef4444']]
        : tradeType === 'overunder' ? [['Over 4', sStats.pct(d => d>4), '#10b981'], ['Under 5', sStats.pct(d => d<5), '#ef4444']]
        : [[`Matches ${sStats.hot}`, sStats.digitPct[sStats.hot], '#10b981'], [`Differs ${sStats.cold}`, 100-sStats.digitPct[sStats.cold], '#ef4444']];
    const seq = single.digits.slice(-20).map(d =>
        tradeType === 'evenodd' ? (d%2===0 ? 'E' : 'O')
        : tradeType === 'overunder' ? (d>4 ? 'O' : 'U')
        : tradeType === 'matchdiffer' ? (d===sStats.hot ? 'M' : 'D') : String(d));

    return (
        <div style={{ width: 'min(1500px, calc(100vw - 24px))', margin: '12px auto', color: '#0f172a', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                {(['dcircles','normal'] as const).map(v => (
                    <button key={v} onClick={() => setView(v)}
                        style={{ flex: 1, textAlign: 'center', padding: 10, border: '1px solid #e2e8f0', cursor: 'pointer', fontWeight: 700,
                            background: view===v ? '#0a1f44' : '#fff', color: view===v ? '#fff' : '#0f172a' }}>
                        {v==='dcircles' ? 'Dcircles' : 'Normal tool'}
                    </button>
                ))}
            </div>

            {view === 'dcircles' ? (<>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', borderRadius: 10, padding: '10px 14px', marginBottom: 10 }}>
                    <b>Dcircles (Last {count} Ticks) &nbsp; {status}</b>
                    <label>Ticks: <input type='number' value={count} onChange={e => setCount(e.target.value)}
                        style={{ width: 70, padding: 6, borderRadius: 8, border: '1px solid #cbd5e1' }} /></label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 10 }}>
                    {dcircleMarkets.map(([s, name]) => {
                        const m = data[s] || { price: 0, prices: [], digits: [] };
                        const st = stats(m.digits, m.prices);
                        return (
                            <div key={s} style={{ background: '#fff', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div><b>{name}</b><div style={{ color: '#059669', fontWeight: 800 }}>{m.price || '...'}</div></div>
                                    <span style={{ background: '#eff6ff', color: '#2563eb', borderRadius: 999, padding: '3px 10px', height: 'fit-content', fontSize: 12, fontWeight: 800 }}>Last {count}</span>
                                </div>
                                <div style={{ margin: '16px 0 8px' }}><Circles digits={m.digits} prices={m.prices} cols={5} /></div>
                                <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                                    {m.digits.slice(-10).map((d,i,arr) => (
                                        <span key={i} style={{ flex: 1, textAlign: 'center', padding: '3px 0', borderRadius: 6, fontWeight: 800, fontSize: 12,
                                            background: d%2===0 ? '#dcfce7' : '#fee2e2', color: d%2===0 ? '#166534' : '#991b1b',
                                            border: i===arr.length-1 ? '2px solid #1d4ed8' : '1px solid #e2e8f0' }}>{d}</span>
                                    ))}
                                </div>
                                <Bar left='Even:' right='Odd:' lv={st.pct(d => d%2===0)} />
                                <Bar left='Rise:' right='Fall:' lv={st.risePct} />
                                <Bar left='Over 4:' right='Under 5:' lv={st.pct(d => d>4)} />
                            </div>
                        );
                    })}
                </div>
            </>) : (<>
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 240 }}>
                            <label style={{ fontSize: 12 }}>Synthetic Market</label>
                            <select style={inp2} value={symbol} onChange={e => setSymbol(e.target.value)}>
                                {MARKETS.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}
                            </select>
                        </div>
                        <div style={{ flex: 1, minWidth: 240 }}>
                            <label style={{ fontSize: 12 }}>Trade Type</label>
                            <select style={inp2} value={tradeType} onChange={e => setTradeType(e.target.value)}>
                                <option value='evenodd'>Even/Odd</option><option value='risefall'>Rise/Fall</option>
                                <option value='overunder'>Over/Under</option><option value='matchdiffer'>Matches/Differs</option>
                            </select>
                        </div>
                    </div>
                    <div style={{ maxWidth: 640, marginTop: 10 }}>
                        <label style={{ fontSize: 12 }}>Number of Ticks to Analyze</label>
                        <input style={inp2} type='number' value={count} onChange={e => setCount(e.target.value)} />
                    </div>
                    <div style={{ fontSize: 12, marginTop: 6 }}>{status}</div>
                </div>
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px 16px', marginTop: 8 }}>
                    <div style={{ textAlign: 'center', fontSize: 34, fontWeight: 900, color: '#2563eb' }}>{single.price || '...'}</div>
                    <div style={{ marginTop: 8 }}><Circles digits={single.digits} prices={single.prices} cols={10} /></div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 10, marginTop: 6 }}>
                        {seq.map((s,i) => (
                            <span key={i} style={{ width: 30, height: 30, borderRadius: '50%', color: '#fff', fontWeight: 800, fontSize: 12,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: (tradeType==='evenodd' && s==='O') || (tradeType==='overunder' && s==='U') || (tradeType==='matchdiffer' && s==='D') ? '#ef4444' : '#2563eb',
                                border: i===seq.length-1 ? '2px solid #0a1f44' : '2px solid transparent' }}>{s}</span>
                        ))}
                    </div>
                </div>
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, marginTop: 8 }}>
                    {bars.map(([label, value, bg]) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                            <span style={{ width: 90, fontSize: 13 }}>{label}</span>
                            <div style={{ flex: 1, background: '#f1f5f9', borderRadius: 4 }}>
                                <div style={{ width: `${value}%`, minWidth: 70, background: bg, color: '#0f172a', textAlign: 'center',
                                    padding: '18px 0', fontSize: 12, fontWeight: 700, borderRadius: 4, transition: 'width .3s' }}>{value.toFixed(1)}%</div>
                            </div>
                        </div>
                    ))}
                </div>
            </>)}
        </div>
    );
};

async function scanMarkets() {
    const rows: { market: string; signal: string; pct: number }[] = [];
    for (const [symbol, name] of MARKETS) {
        try {
            const ds = await getDigits(symbol, 500);
            const pct = (fn: (d: number) => boolean) => (ds.filter(fn).length / ds.length) * 100;
            const digitPct = [0,1,2,3,4,5,6,7,8,9].map(d => pct(x => x === d));
            const least = digitPct.indexOf(Math.min(...digitPct));
            rows.push({ market: name, signal: 'Over 2', pct: pct(d => d>2) }, { market: name, signal: 'Under 7', pct: pct(d => d<7) },
                { market: name, signal: 'Even', pct: pct(d => d%2===0) }, { market: name, signal: 'Odd', pct: pct(d => d%2===1) },
                { market: name, signal: `Differs ${least}`, pct: 100 - digitPct[least] });
        } catch {}
    }
    return rows.sort((x,y) => y.pct - x.pct);
}
const ScannerTool = ({ title = '🤖 AI Scanner' }: { title?: string }) => {
    const [rows, setRows] = useState<{ market: string; signal: string; pct: number }[]>([]);
    const [status, setStatus] = useState('Tap scan'); const [busy, setBusy] = useState(false);
    const [auto, setAuto] = useState(false); const [stake, setStake] = useState('0.35'); const [ticks, setTicks] = useState('5');
    const scan = useCallback(async () => { setBusy(true); setStatus('Scanning all markets...');
        try { setRows(await scanMarkets()); setStatus(`Updated ${new Date().toLocaleTimeString()}`); }
        catch (e: any) { setStatus(`❌ ${e?.message || 'Failed'}`); } setBusy(false); }, []);
    useEffect(() => { scan(); }, [scan]);
    useEffect(() => { if (!auto) return; const t = setInterval(scan, 15000); return () => clearInterval(t); }, [auto, scan]);
    const trade = async (r: { market: string; signal: string; pct: number }) => {
        const symbol = MARKETS.find(m => m[1] === r.market)?.[0] || 'R_100';
        const map: Record<string, [string, string | undefined]> = { 'Over 2': ['DIGITOVER','2'], 'Under 7': ['DIGITUNDER','7'], 'Even': ['DIGITEVEN',undefined], 'Odd': ['DIGITODD',undefined] };
        const t = r.signal.startsWith('Differs') ? ['DIGITDIFF', r.signal.split(' ')[1]] as [string,string] : map[r.signal];
        if (!t) return;
        setStatus(`Buying ${r.market} ${r.signal}...`);
        try { const b = await buyContract(symbol, t[0], Number(stake), Number(ticks), t[1]); setStatus(`✅ Bought ${r.signal} #${b.contract_id}`); }
        catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
    };
    return (<div style={box}><h2>{title}</h2><p>{status}</p>
        <Num label='Stake' value={stake} set={setStake} /><Num label='Duration ticks' value={ticks} set={setTicks} step='1' />
        <label><input type='checkbox' checked={auto} onChange={e => setAuto(e.target.checked)} /> Auto scan 15s</label>
        <div style={{ marginTop: 14 }}>{rows.slice(0,20).map((r,i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 12px', marginBottom: 8, borderRadius: 10, background: i < 3 ? '#052e16' : '#020617', border: '1px solid #334155' }}>
                <span>{i+1}. {r.market}</span><b>{r.signal}</b><span style={{ color: '#00e676' }}>{r.pct.toFixed(1)}%</span>
                <button onClick={() => trade(r)} style={{ background: '#00c853', border: 0, borderRadius: 999, padding: '6px 12px', fontWeight: 900, cursor: 'pointer' }}>Trade</button>
            </div>))}</div>
        <button style={btn} disabled={busy} onClick={scan}>{busy ? '⏳ SCANNING...' : '🔄 SCAN AGAIN'}</button></div>);
};

const EntryScanner = () => {
    const pairs = [['Over1 / Under8','1','8'],['Over2 / Under7','2','7'],['Over3 / Under6','3','6']];
    const [pair, setPair] = useState(0); const [depth, setDepth] = useState('3000'); const [ticks, setTicks] = useState('3000');
    const [best, setBest] = useState<any>(null); const [status, setStatus] = useState('Not scanned yet'); const [busy, setBusy] = useState(false);
    const [stake, setStake] = useState('0.35');
    const scan = async () => {
        setBusy(true); setStatus('Scanning markets...');
        try {
            const [, over, under] = pairs[pair]; let top: any = null;
            for (const [symbol, name] of MARKETS) {
                const ds = await getDigits(symbol, Math.min(Number(depth)||1000, 5000));
                const overPct = (ds.filter(d => d > Number(over)).length / ds.length) * 100;
                const underPct = (ds.filter(d => d < Number(under)).length / ds.length) * 100;
                const cand = overPct >= underPct
                    ? { symbol, name, trade: `Over ${over}`, type: 'DIGITOVER', barrier: over, pct: overPct }
                    : { symbol, name, trade: `Under ${under}`, type: 'DIGITUNDER', barrier: under, pct: underPct };
                if (!top || cand.pct > top.pct) top = cand;
            }
            setBest(top); setStatus(top ? `✅ Best: ${top.name} ${top.trade} ${top.pct.toFixed(1)}%` : 'No market found');
        } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed'}`); }
        setBusy(false);
    };
    const loadBot = async () => {
        if (!best) return setStatus('Scan first');
        setStatus(`Buying ${best.name} ${best.trade}...`);
        try { const b = await buyContract(best.symbol, best.type, Number(stake), 5, best.barrier); setStatus(`✅ Scanner Bot bought #${b.contract_id}`); }
        catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
    };
    const lightInp = { ...inp, background: '#fff', color: '#0f172a' };
    return (<div style={{ ...box, background: '#f8fafc', color: '#0f172a' }}>
        <h2>Entry Scanner</h2>
        <div style={{ background: 'linear-gradient(135deg,#082f49,#0e7490)', color: '#fff', borderRadius: 16, padding: 20, marginBottom: 14 }}>
            <small>✦ RECOVERY ENGINE</small><h3>Over {pairs[pair][1]} / Under {pairs[pair][2]} Scanner</h3>
            <p>Scans Over {pairs[pair][1]} and Under {pairs[pair][2]} with recovery confirmation.</p></div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>{pairs.map((p,i) => (
            <button key={p[0]} onClick={() => setPair(i)} style={{ flex: 1, padding: 12, borderRadius: 999, border: '1px solid #cbd5e1', cursor: 'pointer', fontWeight: 800,
                background: pair === i ? 'linear-gradient(90deg,#2563eb,#38bdf8)' : '#fff', color: pair === i ? '#fff' : '#0f172a' }}>{p[0]}</button>))}</div>
        <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}><label>SCAN DEPTH</label><input style={lightInp} type='number' value={depth} onChange={e => setDepth(e.target.value)} /></div>
            <div style={{ flex: 1 }}><label>MODE</label><input style={lightInp} value={`O${pairs[pair][1]} / U${pairs[pair][2]}`} readOnly /></div>
            <div style={{ flex: 1 }}><label>TICKS</label><input style={lightInp} type='number' value={ticks} onChange={e => setTicks(e.target.value)} /></div></div>
        <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}><label>SELECTED MARKET</label><div style={{ padding: 14, border: '1px solid #cbd5e1', borderRadius: 12, margin: '6px 0 14px' }}>{best ? `${best.name} ${best.pct.toFixed(1)}%` : 'Scan to find the best market'}</div></div>
            <div style={{ flex: 1 }}><label>TRADE TYPE</label><div style={{ padding: 14, border: '1px solid #cbd5e1', borderRadius: 12, margin: '6px 0 14px' }}>{best ? best.trade : 'Waiting for scan'}</div></div></div>
        <label>Stake</label><input style={lightInp} type='number' step='0.01' value={stake} onChange={e => setStake(e.target.value)} />
        <p>🤖 {status}</p>
        <div style={{ display: 'flex', gap: 10 }}>
            <button style={{ ...btn, background: 'linear-gradient(90deg,#2563eb,#38bdf8)', color: '#fff' }} disabled={busy} onClick={scan}>{busy ? '⏳ Scanning...' : '⌕ Scan Markets'}</button>
            <button style={{ ...btn, background: '#fff', border: '1px solid #cbd5e1' }} onClick={loadBot}>🤖 Load Scanner Bot</button></div>
    </div>);
};

const AutoTrader = () => {
    const [stake, setStake] = useState('0.5'); const [tp, setTp] = useState('5'); const [sl, setSl] = useState('10'); const [martingale, setMartingale] = useState('2');
    const [running, setRunning] = useState(false); const [status, setStatus] = useState('Over 2 / Under 8');
    const [profit, setProfit] = useState(0); const [runs, setRuns] = useState(0); const stopRef = React.useRef(false);
    const run = async () => {
        stopRef.current = false; setRunning(true); setProfit(0); setRuns(0);
        let total = 0, currentStake = Number(stake), count = 0;
        try { while (!stopRef.current) {
            if (total >= Number(tp)) { setStatus(`🎯 TP hit $${total.toFixed(2)}`); break; }
            if (total <= -Math.abs(Number(sl))) { setStatus(`🛑 SL hit $${total.toFixed(2)}`); break; }
            setStatus('🤖 Scanning Volatility & Jump...');
            let best: any = null;
            for (const [symbol, name] of MARKETS.filter(m => m[1].startsWith('Volatility') || m[1].startsWith('Jump'))) {
                const ds = await getDigits(symbol, 500);
                const over2 = (ds.filter(d => d > 2).length / ds.length) * 100;
                const under8 = (ds.filter(d => d < 8).length / ds.length) * 100;
                const cand = over2 >= under8
                    ? { symbol, name, signal: 'Over 2', type: 'DIGITOVER', barrier: '2', pct: over2 }
                    : { symbol, name, signal: 'Under 8', type: 'DIGITUNDER', barrier: '8', pct: under8 };
                if (!best || cand.pct > best.pct) best = cand;
            }
            if (!best) { await sleep(3000); continue; }
            setStatus(`⚡ ${best.name} ${best.signal} ${best.pct.toFixed(1)}% | $${currentStake.toFixed(2)}`);
            const b = await buyContract(best.symbol, best.type, Number(currentStake.toFixed(2)), 5, best.barrier);
            count++; setRuns(count);
            const p = await waitProfit(b.contract_id, stopRef); total += p; setProfit(total);
            if (p > 0) { currentStake = Number(stake); setStatus(`✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`); }
            else { currentStake *= Number(martingale || 1); setStatus(`❌ Loss $${p.toFixed(2)} | Recovery $${currentStake.toFixed(2)}`); }
            await sleep(1000);
        } } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); }
        setRunning(false);
    };
    const field = (label: string, value: string, set: (v: string) => void) => (
        <div style={{ flex: 1 }}><label style={{ fontSize: 11, letterSpacing: 1 }}>{label}</label>
        <input style={inp} type='number' step='0.01' value={value} onChange={e => set(e.target.value)} /></div>);
    return (<div style={{ ...box, background: '#020617', border: '1px solid #164e63' }}>
        <h2>🧠 Pro <span style={{ color: '#22d3ee' }}>AI</span></h2>
        <p style={{ color: '#22d3ee', letterSpacing: 2, fontSize: 12 }}>SESSION SETTINGS</p>
        <div style={{ display: 'flex', gap: 12 }}>{field('STAKE (USD)', stake, setStake)}{field('MARTINGALE', martingale, setMartingale)}</div>
        <div style={{ display: 'flex', gap: 12 }}>{field('TAKE PROFIT (USD)', tp, setTp)}{field('STOP LOSS (USD)', sl, setSl)}</div>
        <div style={{ width: 170, height: 170, margin: '20px auto', borderRadius: '50%', border: '2px solid #22d3ee',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', boxShadow: '0 0 40px #0891b2' }}>
            <b style={{ fontSize: 22 }}>PRO AI</b><span style={{ fontSize: 12 }}>Volatility & Jump indices</span></div>
        <p style={{ textAlign: 'center' }}><b>{status}</b></p>
        <p style={{ textAlign: 'center' }}>Runs: {runs} | Profit: <b style={{ color: profit >= 0 ? '#00e676' : '#ff5252' }}>${profit.toFixed(2)}</b></p>
        {!running ? <button style={{ ...btn, background: 'linear-gradient(90deg,#22d3ee,#5eead4)' }} onClick={run}>Scan & start</button>
            : <button style={{ ...btn, background: '#ff1744', color: '#fff' }} onClick={() => { stopRef.current = true; setStatus('Stopping...'); }}>■ STOP</button>}
    </div>);
};

const JournalTool = () => {
    const [items, setItems] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('sk_journal') || '[]'); } catch { return []; } });
    return (<div style={box}><h2>📓 Journal</h2>
        {items.length ? items.map((x,i) => <p key={i}>{x}</p>) : <p>No trades yet. Quick/Speed/Bulk/Hedge trades appear here.</p>}
        <button style={btn} onClick={() => { localStorage.removeItem('sk_journal'); setItems([]); }}>🗑 CLEAR</button></div>);
};
const HedgingTool = () => {
    const [symbol, setSymbol] = useState('R_100'); const [pair, setPair] = useState('5,4');
    const [stake, setStake] = useState('1'); const [ticks, setTicks] = useState('5'); const [status, setStatus] = useState('');
    const [over, under] = pair.split(',');
    const run = async () => { setStatus('Executing both legs...'); try {
        const [a,b] = await Promise.all([buyContract(symbol,'DIGITOVER',Number(stake),Number(ticks),over), buyContract(symbol,'DIGITUNDER',Number(stake),Number(ticks),under)]);
        setStatus(`✅ Over ${over}: ${a.contract_id} | Under ${under}: ${b.contract_id}`);
    } catch (e: any) { setStatus(`❌ ${e?.message || 'Failed. Login first.'}`); } };
    return (<div style={box}><h2>🛡️ Hedging Tool</h2><p>Buy both sides at the same time.</p>
        <MarketSelect value={symbol} set={setSymbol} />
        <label>Strategy</label><select style={inp} value={pair} onChange={e => setPair(e.target.value)}>
            <option value='5,4'>Over 5 / Under 4</option><option value='4,5'>Over 4 / Under 5</option><option value='6,3'>Over 6 / Under 3</option>
            <option value='3,6'>Over 3 / Under 6</option><option value='7,2'>Over 7 / Under 2</option><option value='2,7'>Over 2 / Under 7</option></select>
        <Num label='Stake per leg (USD)' value={stake} set={setStake} /><Num label='Duration (ticks)' value={ticks} set={setTicks} step='1' />
        <p>Total stake: ${(Number(stake||0)*2).toFixed(2)}</p>{status && <p>{status}</p>}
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
    const { clear } = summary_card; const { DASHBOARD } = DBOT_TABS; const BOT_BUILDER_TAB = 2;
    const init_render = React.useRef(true);
    const hash = ['dashboard','free_bots','bot_builder','quick_bot','speedbot','analysis_tool','scanner','auto_trading','bulk_trading','hedging_tool','trading_hub','manual_trader','signals','chart','copy_trading','journal','tutorials'];
    const { isDesktop } = useDevice(); const location = useLocation(); const navigate = useNavigate();
    const [left_tab_shadow, setLeftTabShadow] = useState(false); const [right_tab_shadow, setRightTabShadow] = useState(false);
    const [botGroups, setBotGroups] = useState<TBotGroup[]>([]); const [premiumBotGroups, setPremiumBotGroups] = useState<TBotGroup[]>([]);
    const [bot_type, setBotType] = useState<'free'|'premium'>('free'); const [isWelcomeVisible, setIsWelcomeVisible] = useState(true);
    const [showSocials, setShowSocials] = useState(false); const [showAI, setShowAI] = useState(false);
    const [myBots, setMyBots] = useState<TBot[]>([]); const [uploadStatus, setUploadStatus] = useState('');
    const [adminToken, setAdminToken] = useState(localStorage.getItem('sk_admin') || '');
    const [adminEmail, setAdminEmail] = useState(''); const [adminPass, setAdminPass] = useState('');
    type TCopyEntry = { id: number; token: string; label: string; minStake: string; maxStake: string; active: boolean; status: { type: 'success'|'error'|'info'; message: string } | null };
    const [copyEntries, setCopyEntries] = useState<TCopyEntry[]>([{ id: 1, token: '', label: '', minStake: '', maxStake: '', active: false, status: null }]);
    const nextIdRef = React.useRef(2); const [tradeTypeModalState, setTradeTypeModalState] = useState(getModalState());

    const loadSharedBots = useCallback(async () => {
        if (SUPABASE_URL.includes('YOURPROJECT')) return;
        try {
            const r = await fetch(`${SUPABASE_URL}/storage/v1/object/list/bots`, {
                method: 'POST',
                headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ prefix: '', limit: 100, sortBy: { column: 'name', order: 'asc' } }),
            });
            const files = await r.json();
            if (!Array.isArray(files)) return;
            const bots = await Promise.all(files.filter((f: any) => f.name?.toLowerCase().endsWith('.xml')).map(async (f: any) => ({
                title: f.name.replace(/\.xml$/i,'').replace(/_/g,' '), image: '', filePath: f.name,
                xmlContent: await (await fetch(`${SUPABASE_URL}/storage/v1/object/public/bots/${encodeURIComponent(f.name)}`)).text(),
            })));
            setMyBots(bots);
        } catch {}
    }, []);
    useEffect(() => { loadSharedBots(); }, [loadSharedBots]);

    const adminLogin = async () => {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: adminEmail.trim(), password: adminPass }),
        });
        const d = await r.json();
        if (!d.access_token) return alert(d.error_description || d.msg || d.message || 'Login failed');
        localStorage.setItem('sk_admin', d.access_token);
        setAdminToken(d.access_token); setAdminPass('');
        setUploadStatus('✅ Admin logged in');
    };
    const adminLogout = () => { localStorage.removeItem('sk_admin'); setAdminToken(''); setUploadStatus('Logged out'); };

    const uploadBot = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!adminToken) return alert('Admin login first');
        setUploadStatus('Uploading...');
        for (const f of Array.from(e.target.files || [])) {
            const name = f.name.replace(/\s+/g,'_');
            const r = await fetch(`${SUPABASE_URL}/storage/v1/object/bots/${encodeURIComponent(name)}`, {
                method: 'POST',
                headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${adminToken}`, 'Content-Type': 'text/xml', 'x-upsert': 'true' },
                body: await f.text(),
            });
            if (!r.ok) alert(`Upload failed: ${f.name} ${(await r.text()).slice(0,150)}`);
        }
        e.target.value = '';
        setUploadStatus('✅ Uploaded for all users');
        loadSharedBots();
    };

    const deleteBot = async (bot: TBot) => {
        if (!adminToken) return alert('Admin login first');
        if (!confirm(`Delete ${bot.title}?`)) return;
        const r = await fetch(`${SUPABASE_URL}/storage/v1/object/bots`, {
            method: 'DELETE',
            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ prefixes: [bot.filePath] }),
        });
        if (!r.ok) return alert(`Delete failed: ${(await r.text()).slice(0,150)}`);
        setMyBots(p => p.filter(b => b.filePath !== bot.filePath));
        setUploadStatus('🗑 Deleted');
    };

    const getTradeTypeModalProps = () => { const { tradeTypeData } = tradeTypeModalState; return {
        is_visible: tradeTypeModalState.isVisible, trade_type_display_name: tradeTypeData?.displayName || '',
        current_trade_type: tradeTypeData?.currentTradeType ? `${tradeTypeData.currentTradeType.tradeTypeCategory}/${tradeTypeData.currentTradeType.tradeType}` : 'N/A',
        current_trade_type_display_name: tradeTypeData?.currentTradeTypeDisplayName || 'N/A',
        onConfirm: handleTradeTypeConfirm, onCancel: handleTradeTypeCancel }; };
    const tab_value = location.hash?.split('#')[1];
    const active_hash_tab = tab_value ? hash.indexOf(String(tab_value)) : active_tab;
    React.useEffect(() => { setModalStateChangeCallback(s => setTradeTypeModalState(s)); }, [is_loading]);
    React.useEffect(() => { resetUrlParamProcessing(); }, [location.search]);
    React.useEffect(() => { const a = document.getElementById('id-dbot-dashboard'); const b = document.getElementById('id-tutorials');
        if (!a || !b) return;
        const o1 = new window.IntersectionObserver(([e]) => setLeftTabShadow(!e.isIntersecting), { threshold: 0.5 });
        const o2 = new window.IntersectionObserver(([e]) => setRightTabShadow(!e.isIntersecting), { threshold: 0.5 });
        o1.observe(a); o2.observe(b); return () => { o1.disconnect(); o2.disconnect(); }; }, [isWelcomeVisible]);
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
        if (active_tab === 16 && !isDesktop) { document.body.style.overflow = 'hidden'; mainElement?.classList.add('no-scroll'); }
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
                return { title: fileName.replace(/\.xml$/i,'').replace(/_/g,' '), image: '', filePath: `${BOT_ASSET_PATH}${fileName}`, xmlContent: await r.text() } as TBot;
            } catch { return null; } }))).filter((b): b is TBot => b !== null);
            return { label: group.label, bots }; }));
        return results.filter(g => g.bots.length > 0); };
        loadGroups(FREE_BOT_GROUPS).then(setBotGroups); loadGroups(PREMIUM_BOT_GROUPS).then(setPremiumBotGroups); }, []);
    const handleBotClick = useCallback(async (bot: TBot) => { try {
        const workspace = window.Blockly?.derivWorkspace; if (!workspace) return alert('Workspace not ready. Please try again.');
        await load({ block_string: bot.xmlContent, file_name: bot.title, workspace, from: save_types.GOOGLE_DRIVE, show_snackbar: true, drop_event: null, strategy_id: null, showIncompatibleStrategyDialog: () => Promise.resolve(false) });
        setActiveTab(BOT_BUILDER_TAB); onEntered?.(); } catch { alert('Failed to load bot. Please try again.'); } }, [setActiveTab, onEntered]);
    const updateEntry = (id: number, patch: Partial<TCopyEntry>) => setCopyEntries(p => p.map(e => e.id === id ? { ...e, ...patch } : e));
    const handleAddToken = () => setCopyEntries(p => [...p, { id: nextIdRef.current++, token: '', label: '', minStake: '', maxStake: '', active: false, status: null }]);
    const handleRemoveEntry = async (entry: TCopyEntry) => { if (entry.active) { try { await api_base.api?.send({ copy_stop: entry.token.trim() }); } catch {} } setCopyEntries(p => p.filter(e => e.id !== entry.id)); };
    const handleToggleCopy = useCallback(async (entry: TCopyEntry) => {
        if (!entry.active) { if (!entry.token.trim()) return updateEntry(entry.id, { status: { type: 'error', message: 'Enter a Read-Only token first.' } });
            updateEntry(entry.id, { status: { type: 'info', message: 'Connecting…' } });
            try { const req: any = { copy_start: entry.token.trim() };
                if (entry.minStake) req.min_trade_stake = Number(entry.minStake);
                if (entry.maxStake) req.max_trade_stake = Number(entry.maxStake);
                const res = await api_base.api?.send(req);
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
        <button onClick={() => setShowAI(true)} style={{ position: 'fixed', bottom: 18, left: '50%', transform: 'translateX(-50%)', zIndex: 10001, width: 64, height: 64, borderRadius: '50%', border: 0, background: 'linear-gradient(135deg,#a855f7,#6366f1)', color: '#fff', fontSize: 22, fontWeight: 900, cursor: 'pointer', boxShadow: '0 0 24px #a855f7' }}>AI</button>
        {showAI && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 10002, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                <div style={{ width: 'min(560px,100%)', background: '#020617', color: '#fff', border: '1px solid #164e63', borderRadius: 16, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>🧠 AI Scanner</h2>
                    <button onClick={() => setShowAI(false)} style={{ background: 'none', border: 0, color: '#fff', fontSize: 22, cursor: 'pointer' }}>✕</button></div>
                    <div onClick={() => { setShowAI(false); handleTabChange(6); }} style={{ border: '1px solid #334155', borderRadius: 12, padding: 16, marginBottom: 12, cursor: 'pointer' }}>
                        <small>01 · ENTRY</small><h3>Entry Scanner</h3><p>Find the market. Load the settings into your bot.</p></div>
                    <div onClick={() => { setShowAI(false); handleTabChange(7); }} style={{ border: '1px solid #b45309', borderRadius: 12, padding: 16, cursor: 'pointer' }}>
                        <small>02 · PRO</small><h3>Pro AI</h3><p>Auto trading with smart recovery selection.</p></div>
                </div>
            </div>)}
        <div className='main'><div className={classNames('main__container', { 'main__container--active': active_tour && active_tab === DASHBOARD && !isDesktop })}><div>
        {!isDesktop && left_tab_shadow && <span className='tabs-shadow tabs-shadow--left' />}
        <Tabs active_index={active_tab} className='main__tabs' onTabItemClick={handleTabChange} top>
            <div label={<><DashboardIcon /><Localize i18n_default_text='Dashboard' /></>} id='id-dbot-dashboard'><Dashboard handleTabChange={handleTabChange} /></div>
            <div label={<><FreeBotsIcon /><Localize i18n_default_text='Free Bots' /></>} id='id-free-bots'><div className='free-bots'><h2 className='free-bots__heading'><Localize i18n_default_text='Bots' /></h2>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', margin: '16px 0 24px', flexWrap: 'wrap' }}>
                    <button onClick={() => setBotType('free')} style={{ padding: '12px 28px', borderRadius: '999px', border: '1px solid #00c853', cursor: 'pointer', fontWeight: 900, background: bot_type === 'free' ? '#00c853' : 'transparent', color: bot_type === 'free' ? '#04150a' : '#00e676' }}>Free Bots</button>
                    <button onClick={() => setBotType('premium')} style={{ padding: '12px 28px', borderRadius: '999px', border: '1px solid #f5c518', cursor: 'pointer', fontWeight: 900, background: bot_type === 'premium' ? '#f5c518' : 'transparent', color: bot_type === 'premium' ? '#1a1400' : '#f5c518' }}>Premium Bots</button></div>
                {!adminToken ? (
                    <div style={{ maxWidth: 360, margin: '16px auto', textAlign: 'center' }}>
                        <input style={inp} placeholder='Admin email' value={adminEmail} onChange={e => setAdminEmail(e.target.value)} />
                        <input style={inp} type='password' placeholder='Admin password' value={adminPass} onChange={e => setAdminPass(e.target.value)} />
                        <button style={{ ...btn, position: 'static' }} onClick={adminLogin}>🔐 Admin Login</button>
                    </div>
                ) : (
                    <div style={{ textAlign: 'center' }}>
                        <label style={{ display: 'inline-block', margin: '16px 6px', padding: '12px 24px', borderRadius: 999, background: '#00c853', color: '#04150a', fontWeight: 900, cursor: 'pointer' }}>
                            ⬆ Upload Bot XML for All Users
                            <input type='file' accept='.xml' multiple hidden onChange={uploadBot} />
                        </label>
                        <button onClick={adminLogout} style={{ padding: '12px 20px', borderRadius: 999, border: 0, background: '#ff1744', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>Logout</button>
                    </div>
                )}
                {uploadStatus && <p style={{ textAlign: 'center' }}>{uploadStatus}</p>}
                <div className='free-bots__content-wrapper'>
                {!!myBots.length && (
                    <div className='free-bots__group'><h3 className='free-bots__group-label'>Shared Bots</h3>
                    <ul className='free-bots__content'>{myBots.map(bot => (
                        <li className='free-bot' key={bot.filePath} onClick={() => handleBotClick(bot)}>
                            <div className='free-bot__details'><h3 className='free-bot__title'>{bot.title}</h3>
                            <div className='free-bot__description'>Uploaded bot</div>
                            {adminToken && (
                                <button onClick={e => { e.stopPropagation(); deleteBot(bot); }}
                                    style={{ marginTop: 8, padding: '6px 14px', borderRadius: 999, border: 0, background: '#ff1744', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>
                                    🗑 Delete
                                </button>
                            )}
                            </div>
                        </li>))}</ul></div>)}
                {shownGroups.length ? shownGroups.map(group => (
                    <div className='free-bots__group' key={group.label}><h3 className='free-bots__group-label'>{group.label}</h3>
                    <ul className='free-bots__content'>{group.bots.map(bot => (<li className='free-bot' key={bot.filePath} onClick={() => handleBotClick(bot)}><div className='free-bot__details'><h3 className='free-bot__title'>{bot.title}</h3><div className='free-bot__description'><Localize i18n_default_text='Quick-load XML' /></div></div></li>))}</ul></div>
                )) : <div className='free-bots__empty'>Loading bots…</div>}</div></div></div>
            <div label={<><BotBuilderIcon /><Localize i18n_default_text='Bot Builder' /></>} id='id-bot-builder' />
            <div label={<><QuickBotIcon /><Localize i18n_default_text='Quick Bot' /></>} id='id-quick-bot'><QuickBot /></div>
            <div label={<><QuickBotIcon /><Localize i18n_default_text='Speedbot' /></>} id='id-speedbot'><SpeedBot /></div>
            <div label={<><AnalysisToolIcon /><Localize i18n_default_text='Analysis Tool' /></>} id='id-analysis-tool'><DigitAnalysis /></div>
            <div label={<><AnalysisToolIcon /><Localize i18n_default_text='AI Scanner' /></>} id='id-scanner'><EntryScanner /></div>
            <div label={<><QuickBotIcon /><Localize i18n_default_text='Pro AI' /></>} id='id-auto-trading'><AutoTrader /></div>
            <div label={<><BulkTradingIcon /><Localize i18n_default_text='Bulk Trading' /></>} id='id-bulk-trading'><BulkTrader /></div>
            <div label={<><HedgingIcon /><Localize i18n_default_text='Hedging Tool' /></>} id='id-hedging-tool'><HedgingTool /></div>
            <div label={<><TradingHubIcon /><Localize i18n_default_text='Trading Hub' /></>} id='id-trading-hub'><div className='dashboard__chart-wrapper'><iframe src='https://mekop.netlify.app' width='100%' height={600} title='Trading Hub' frameBorder={0} style={{ border: 'none' }} /></div></div>
            <div label={<><DTraderIcon /><Localize i18n_default_text='Manual Trader' /></>} id='id-dtrader'><div style={{ width: '100%', height: 'calc(100vh - 56px)', overflow: 'hidden', position: 'relative' }}>
                <iframe src='https://ddtrader.netlify.app/' width='100%' style={{ border: 'none', display: 'block', position: 'absolute', top: '-60px', left: 0, width: '100%', height: 'calc(100% + 60px)' }} title='Manual Trader' frameBorder={0} allow='clipboard-read; clipboard-write' /></div></div>
            <div label={<><SignalsIcon /><Localize i18n_default_text='Signals' /></>} id='id-signals'><ScannerTool title='📡 Signals' /></div>
            <div label={<><ChartsIcon /><Localize i18n_default_text='Charts' /></>} id={is_chart_modal_visible || is_trading_view_modal_visible ? 'id-charts--disabled' : 'id-charts'}><Suspense fallback={<ChunkLoader message={localize('Please wait, loading chart...')} />}><ChartWrapper show_digits_stats={false} /></Suspense></div>
            <div label={<><CopyTradingIcon /><Localize i18n_default_text='Copy Trading' /></>} id='id-copy-trading'><div className='copy-trading'>
                <div className='copy-trading__header'><div><h2 className='copy-trading__heading'>Copy Trading</h2><p className='copy-trading__description'>Login Real to copy Demo trader to Real. Set min/max stake to control size.</p></div>
                <button className='copy-trading__add-btn' onClick={handleAddToken}>+ Add Trader</button></div>
                <div className='copy-trading__entries'>{copyEntries.map((entry, idx) => (
                    <div key={entry.id} className={`copy-trading__entry ${entry.active ? 'copy-trading__entry--active' : ''}`}>
                        <div className='copy-trading__entry-header'><span className='copy-trading__entry-num'>Trader {idx + 1}</span>{entry.active && <span className='copy-trading__live-dot' />}
                        {copyEntries.length > 1 && <button className='copy-trading__remove-btn' onClick={() => handleRemoveEntry(entry)}>✕</button>}</div>
                        <input className='copy-trading__token-input' type='text' placeholder='Read-Only API token' value={entry.token} onChange={e => updateEntry(entry.id, { token: e.target.value })} disabled={entry.active} />
                        <input className='copy-trading__label-input' type='text' placeholder='Label (optional)' value={entry.label} onChange={e => updateEntry(entry.id, { label: e.target.value })} disabled={entry.active} />
                        <input className='copy-trading__label-input' type='number' step='0.01' placeholder='Min stake (optional)' value={entry.minStake} onChange={e => updateEntry(entry.id, { minStake: e.target.value })} disabled={entry.active} />
                        <input className='copy-trading__label-input' type='number' step='0.01' placeholder='Max stake (optional)' value={entry.maxStake} onChange={e => updateEntry(entry.id, { maxStake: e.target.value })} disabled={entry.active} />
                        <div className='copy-trading__entry-footer'>{entry.status && <span className={`copy-trading__status copy-trading__status--${entry.status.type}`}>{entry.status.message}</span>}
                        <button className={`copy-trading__action-btn ${entry.active ? 'copy-trading__action-btn--stop' : 'copy-trading__action-btn--start'}`} onClick={() => handleToggleCopy(entry)} disabled={!entry.token.trim() && !entry.active}>{entry.active ? 'Stop' : 'Start Copying'}</button></div>
                    </div>))}</div></div></div>
            <div label={<><SignalsIcon /><Localize i18n_default_text='Journal' /></>} id='id-journal'><JournalTool /></div>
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
