import AnalysisTool from '../analysis-tool/analysis-tool';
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
const SUPABASE_URL='https://YOURPROJECT.supabase.co';
const SUPABASE_KEY='YOUR_ANON_KEY';
const SOCIAL_LINKS=[{label:'WhatsApp',href:'https://wa.me/254740460062'},{label:'Telegram',href:'https://t.me/shakeeyfx_EAs'},{label:'YouTube',href:'https://www.youtube.com/channel/UCQj8d9GpyKMRqQV6CzZq45w'},{label:'TikTok',href:'https://www.tiktok.com/@shakeeykimanzi'}];
const BOT_ASSET_PATH='/bots/';
type TBot={title:string;image:string;filePath:string;xmlContent:string};
type TBotGroup={label:string;bots:TBot[]};
const FREE_BOT_GROUPS=[
{label:'Over / Under',files:['UNDER_9_5_OVER_3.xml','UNDER_WITH_ENTRY.xml','OVER_2_WITH_ENTRY.xml','OVER_UNDER_WITH_ENTRYPOINT_.xml','MAXXIEY_UNDER_BOT.xml','MAXXIEY_UNDER_PRO_BOT.xml']},
{label:'Differs',files:['diff_v3.xml','DIFF_SMART_BOT__1_.xml','DIFFERS_GPT.xml','DIFFERS_2_TICKS_10S_DELAY.xml','DIFFERS_DIGIT_SWITCH_PRO__SMALLL_SCALE_TRADER_.xml','exitspot__DIFFER_MASTER.xml']},
{label:'General',files:['GREEN_AND_RED_BAR.xml','maxxiey.xml','maxxiey__NEW_GPT_CONDITIONS_.xml','MAXXIEY_EVEN_ODD_SWITCH_BOT.xml','Nick_Wealth_Gen.xml','ant.xml','percentage_Even_Odd_Bot.xml','EMA_SMA__Sniper_Trend__v5__1_.xml']}];
const PREMIUM_BOT_GROUPS=[
{label:'Premium Over / Under',files:['UNDER_9_5_OVER_3.xml','OVER_UNDER_WITH_ENTRYPOINT_.xml','MAXXIEY_UNDER_PRO_BOT.xml']},
{label:'Premium Differs',files:['DIFF_SMART_BOT__1_.xml','DIFFERS_GPT.xml','exitspot__DIFFER_MASTER.xml']},
{label:'Premium General',files:['maxxiey__NEW_GPT_CONDITIONS_.xml','MAXXIEY_EVEN_ODD_SWITCH_BOT.xml','EMA_SMA__Sniper_Trend__v5__1_.xml']}];
const MARKETS=[['R_10','Volatility 10'],['R_25','Volatility 25'],['R_50','Volatility 50'],['R_75','Volatility 75'],['R_100','Volatility 100'],['1HZ10V','Volatility 10 (1s)'],['1HZ25V','Volatility 25 (1s)'],['1HZ50V','Volatility 50 (1s)'],['1HZ75V','Volatility 75 (1s)'],['1HZ100V','Volatility 100 (1s)'],['JD10','Jump 10'],['JD25','Jump 25'],['JD50','Jump 50'],['JD75','Jump 75'],['JD100','Jump 100'],['CRASH500','Crash 500'],['CRASH1000','Crash 1000'],['BOOM500','Boom 500'],['BOOM1000','Boom 1000'],['stpRNG','Step Index']];
const Icon=({d}:{d:string})=>(<svg width='18' height='18' viewBox='0 0 24 24' fill='none'><path d={d} stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'/></svg>);
const DashboardIcon=()=><Icon d='M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z'/>;
const FreeBotsIcon=()=><Icon d='M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'/>;
const BotBuilderIcon=()=><Icon d='M4 4h6v6H4zM14 4h6v6h-6zM9 14h6v6H9z'/>;
const QuickBotIcon=()=><Icon d='M13 2L4 14h6l-1 8 9-12h-6z'/>;
const DTraderIcon=()=><Icon d='M4 19V5M4 19h16M6 15l4-4 3 3 5-6'/>;
const ChartsIcon=()=><Icon d='M4 19h16M4 19V5M6 15l3-3 3 2 5-6'/>;
const TutorialsIcon=()=><Icon d='M10 8l6 4-6 4z'/>;
const AnalysisToolIcon=()=><Icon d='M6 5v14M12 5v14M18 5v14'/>;
const BulkTradingIcon=()=><Icon d='M4 6h16l-2 12H6z'/>;
const HedgingIcon=()=><Icon d='M12 3v18M5 7l7-4 7 4M5 7v6a7 7 0 0014 0V7'/>;
const CopyTradingIcon=()=><Icon d='M8 8h12v12H8zM4 16V4h12'/>;
const SignalsIcon=()=><Icon d='M4 7h16M4 12h16M4 17h16'/>;
const TradingHubIcon=()=><Icon d='M12 12h.01M5 7h.01M19 7h.01M5 17h.01M19 17h.01'/>;
const ChartWrapper=lazy(()=>import('../chart/chart-wrapper'));
const Tutorial=lazy(()=>import('../tutorials'));
const box:React.CSSProperties={width:'min(760px,calc(100vw - 32px))',margin:'16px auto',padding:20,borderRadius:16,background:'#0f172a',color:'#fff',maxHeight:'calc(100vh - 180px)',overflowY:'auto',boxSizing:'border-box'};
const inp:React.CSSProperties={width:'100%',padding:12,margin:'6px 0 14px',borderRadius:10,border:'1px solid #334155',background:'#020617',color:'#fff',boxSizing:'border-box'};
const btn:React.CSSProperties={width:'100%',padding:14,border:0,borderRadius:12,background:'#00c853',color:'#04150a',fontWeight:900,cursor:'pointer',position:'sticky',bottom:0,zIndex:999};
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const needBarrier=(t:string)=>['DIGITOVER','DIGITUNDER','DIGITMATCH','DIGITDIFF'].includes(t);
function logJournal(text:string){try{const old=JSON.parse(localStorage.getItem('sk_journal')||'[]');localStorage.setItem('sk_journal',JSON.stringify([`${new Date().toLocaleTimeString()} ${text}`,...old].slice(0,100)));}catch{}}
async function buyContract(symbol:string,contract_type:string,stake:number,ticks:number,barrier?:string){
const req:any={proposal:1,amount:stake,basis:'stake',contract_type,currency:'USD',duration:ticks,duration_unit:'t',symbol};
if(barrier!==undefined)req.barrier=barrier;
const p=await api_base.api?.send(req);if(p?.error)throw new Error(p.error.message);
if(!p?.proposal?.id)throw new Error('No proposal. Login / reconnect first.');
const b=await api_base.api?.send({buy:p.proposal.id,price:p.proposal.ask_price});
if(b?.error)throw new Error(b.error.message);
logJournal(`${symbol} ${contract_type}${barrier?' '+barrier:''} $${stake} #${b.buy.contract_id}`);return b.buy;}
async function waitProfit(contract_id:number,stopRef?:React.MutableRefObject<boolean>){
while(!stopRef?.current){const r=await api_base.api?.send({proposal_open_contract:1,contract_id});
if(r?.proposal_open_contract?.is_sold)return Number(r.proposal_open_contract.profit||0);await sleep(700);}return 0;}
async function getDigits(symbol:string,count:number){
const a=await api_base.api?.send({active_symbols:'brief'});
const sym=a?.active_symbols?.find((s:any)=>s.symbol===symbol);
const pip=sym?.pip?Math.max(0,Math.round(-Math.log10(sym.pip))):2;
const h=await api_base.api?.send({ticks_history:symbol,count,end:'latest',style:'ticks'});
if(h?.error)throw new Error(h.error.message);
return (h.history.prices as number[]).map(p=>Number(p.toFixed(pip).slice(-1)));}
const contractOptions=(<><option value='DIGITOVER'>Over</option><option value='DIGITUNDER'>Under</option><option value='DIGITEVEN'>Even</option><option value='DIGITODD'>Odd</option><option value='DIGITMATCH'>Matches</option><option value='DIGITDIFF'>Differs</option><option value='CALL'>Rise</option><option value='PUT'>Fall</option></>);
const MarketSelect=({value,set}:any)=>(<><label>Market</label><select style={inp} value={value} onChange={e=>set(e.target.value)}>{MARKETS.map(m=><option key={m[0]} value={m[0]}>{m[1]}</option>)}</select></>);
const ContractSelect=({type,setType,barrier,setBarrier}:any)=>(<><label>Contract Type</label><select style={inp} value={type} onChange={e=>setType(e.target.value)}>{contractOptions}</select>{needBarrier(type)&&<><label>Prediction</label><select style={inp} value={barrier} onChange={e=>setBarrier(e.target.value)}>{[0,1,2,3,4,5,6,7,8,9].map(n=><option key={n}>{n}</option>)}</select></>}</>);
const Num=({label,value,set,step='0.01'}:any)=>(<><label>{label}</label><input style={inp} type='number' step={step} value={value} onChange={e=>set(e.target.value)}/></>);
type TRule={enabled:boolean;check:string;count:string;value:string;contract:string;barrier:string};
const emptyRule=(contract='DIGITOVER',barrier='5'):TRule=>({enabled:false,check:'allGreater',count:'3',value:'5',contract,barrier});
const QuickBot = ({
    onLoadToBuilder
}: {
    onLoadToBuilder?: (config: any) => Promise<void>;
}) => {
    const [symbol, setSymbol] = useState('R_100');
    const [type, setType] = useState('CALL');
    const [barrier, setBarrier] = useState('5');
    const [stake, setStake] = useState('1');
    const [tp, setTp] = useState('10');
    const [sl, setSl] = useState('30');
    const [martingale, setMartingale] = useState('2');
    const [martOn, setMartOn] = useState(true);
    const [recoveryMode, setRecoveryMode] = useState(false);
    const [hedging, setHedging] = useState(false);
    const [enableAnalysis, setEnableAnalysis] = useState(false);
    const [maxStake, setMaxStake] = useState('100');
    const [maxRuns, setMaxRuns] = useState('0');
    const [ticks, setTicks] = useState('1');
    const [price, setPrice] = useState('');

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

    const [initRule1, setInitRule1] = useState<TRule>(emptyRule('DIGITUNDER', '5'));
    const [initRule2, setInitRule2] = useState<TRule>(emptyRule('DIGITOVER', '4'));
    const [recRule1, setRecRule1] = useState<TRule>(emptyRule('DIGITUNDER', '5'));
    const [recRule2, setRecRule2] = useState<TRule>(emptyRule('DIGITOVER', '4'));

    const [running, setRunning] = useState(false);
    const [isRecovery, setIsRecovery] = useState(false);
    const [status, setStatus] = useState('Bot is ready');
    const [profit, setProfit] = useState(0);
    const [digits, setDigits] = useState<number[]>([]);
    const [runs, setRuns] = useState(0);

    const stopRef = React.useRef(false);
    const fileRef = React.useRef<HTMLInputElement>(null);

    // SK MARKETS COLOURS
    const C = {
        background: '#0A0F1E',
        panel: '#111827',
        panel2: '#151D2E',
        border: '#273449',
        text: '#F8FAFC',
        muted: '#94A3B8',
        accent: '#FF444F',
        green: '#00E676',
        red: '#FF3B30',
        input: '#0A0F1E'
    };

    // LIVE MARKET PRICE
    useEffect(() => {
        let alive = true;

        const loadPrice = async () => {
            try {
                const h = await api_base.api?.send({
                    ticks_history: symbol,
                    count: 1,
                    end: 'latest',
                    style: 'ticks'
                });

                if (alive && h?.history?.prices?.length) {
                    setPrice(String(h.history.prices[0]));
                }
            } catch {}
        };

        loadPrice();
        const timer = setInterval(loadPrice, 1000);

        return () => {
            alive = false;
            clearInterval(timer);
        };
    }, [symbol]);

    // ANALYSIS CONDITIONS
    const conditionMet = (
        ds: number[],
        mode: string,
        pattern: string,
        digit: string,
        op: string,
        pct: string
    ) => {
        if (mode === 'none') return true;
        if (!ds.length) return false;

        if (mode === 'pattern') {
            const pat = pattern
                .split(/[,\s]+/)
                .filter(Boolean)
                .map(Number);

            if (
                !pat.length ||
                pat.some(d => !Number.isInteger(d) || d < 0 || d > 9) ||
                ds.length < pat.length
            ) return false;

            return pat.every(
                (d, i) => ds[ds.length - pat.length + i] === d
            );
        }

        const percentage =
            (ds.filter(x => x === Number(digit)).length / ds.length) * 100;

        if (op === '<') return percentage < Number(pct);
        if (op === '>') return percentage > Number(pct);

        return Math.abs(percentage - Number(pct)) < 0.01;
    };

    // CUSTOM RULE ENGINE
    const ruleMet = (ds: number[], rule: TRule) => {
        const n = Math.max(1, Math.floor(Number(rule.count) || 1));
        const last = ds.slice(-n);
        const value = Number(rule.value);

        if (last.length < n) return false;

        switch (rule.check) {
            case 'allGreater':
                return last.every(d => d > value);
            case 'allLess':
                return last.every(d => d < value);
            case 'allEven':
                return last.every(d => d % 2 === 0);
            case 'allOdd':
                return last.every(d => d % 2 === 1);
            case 'sumGreater':
                return last.reduce((a, b) => a + b, 0) > value;
            case 'sumLess':
                return last.reduce((a, b) => a + b, 0) < value;
            case 'contains':
                return last.includes(value);
            case 'notContains':
                return !last.includes(value);
            case 'lastEquals':
                return last[last.length - 1] === value;
            case 'lastGreater':
                return last[last.length - 1] > value;
            case 'lastLess':
                return last[last.length - 1] < value;
            default:
                return false;
        }
    };

    // OPPOSITE CONTRACT FOR HEDGING
    const opposite = (t: string) =>
        ({
            CALL: 'PUT',
            PUT: 'CALL',
            DIGITEVEN: 'DIGITODD',
            DIGITODD: 'DIGITEVEN',
            DIGITOVER: 'DIGITUNDER',
            DIGITUNDER: 'DIGITOVER',
            DIGITMATCH: 'DIGITDIFF',
            DIGITDIFF: 'DIGITMATCH'
        } as any)[t] || t;

    // VALIDATION
    const validateSettings = () => {
        const s = Number(stake);
        const target = Number(tp);
        const loss = Number(sl);
        const multiplier = Number(martingale);
        const max = Number(maxStake);
        const duration = Number(ticks);
        const trades = Number(maxRuns);

        if (!Number.isFinite(s) || s <= 0)
            return 'Stake must be greater than zero.';
        if (!Number.isFinite(target) || target <= 0)
            return 'Take profit must be greater than zero.';
        if (!Number.isFinite(loss) || loss <= 0)
            return 'Stop loss must be greater than zero.';
        if (!Number.isFinite(max) || max < s)
            return 'Maximum stake must be at least the initial stake.';
        if (!Number.isFinite(multiplier) || multiplier < 1)
            return 'Martingale multiplier must be at least 1.';
        if (!Number.isInteger(duration) || duration < 1)
            return 'Duration must be a positive whole number of ticks.';
        if (!Number.isInteger(trades) || trades < 0)
            return 'Maximum trades must be zero or a positive whole number.';
        if (Number(initTicks) < 1 || Number(recTicks) < 1)
            return 'Analysis tick count must be greater than zero.';

        if (
            enableAnalysis &&
            initMode === 'percentage' &&
            (Number(initPct) < 0 || Number(initPct) > 100)
        ) return 'Initial analysis percentage must be between 0 and 100.';

        if (
            enableAnalysis &&
            recoveryMode &&
            recMode === 'percentage' &&
            (Number(recPct) < 0 || Number(recPct) > 100)
        ) return 'Recovery analysis percentage must be between 0 and 100.';

        return '';
    };

    // START BOT
    const run = async () => {
        if (running) return;

        const error = validateSettings();

        if (error) {
            setStatus(`⚠️ ${error}`);
            return;
        }

        stopRef.current = false;
        setRunning(true);
        setProfit(0);
        setRuns(0);
        setDigits([]);
        setIsRecovery(false);

        let total = 0;
        let currentStake = Number(stake);
        let recovering = false;
        let runCount = 0;

        try {
            while (!stopRef.current) {
                if (total >= Number(tp)) {
                    setStatus(`🎯 Take Profit reached: $${total.toFixed(2)}`);
                    break;
                }

                if (total <= -Math.abs(Number(sl))) {
                    setStatus(`🛑 Stop Loss reached: $${total.toFixed(2)}`);
                    break;
                }

                if (Number(maxRuns) > 0 && runCount >= Number(maxRuns)) {
                    setStatus(`🏁 Maximum trades reached: ${runCount}`);
                    break;
                }

                if (currentStake > Number(maxStake)) {
                    setStatus('🛑 Maximum stake reached. Trading stopped.');
                    break;
                }

                if (!recoveryMode) recovering = false;

                setIsRecovery(recovering);

                const usingRecovery = recovering && recoveryMode;
                const count = Math.max(
                    20,
                    Number(usingRecovery ? recTicks : initTicks) || 100
                );

                setStatus(
                    usingRecovery
                        ? '🔎 Waiting for recovery signal...'
                        : '🔎 Scanning for initial signal...'
                );

                const ds = await getDigits(symbol, count);

                if (!ds || !ds.length) {
                    setStatus('⚠️ No market data. Retrying...');
                    await sleep(1500);
                    continue;
                }

                setDigits(ds.slice(-20));

                if (stopRef.current) break;

                const r1 = usingRecovery ? recRule1 : initRule1;
                const r2 = usingRecovery ? recRule2 : initRule2;

                const hasRules = enableAnalysis && (r1.enabled || r2.enabled);

                let selectedRule: TRule | null = null;

                if (hasRules) {
                    if (r1.enabled && ruleMet(ds, r1)) {
                        selectedRule = r1;
                    } else if (r2.enabled && ruleMet(ds, r2)) {
                        selectedRule = r2;
                    }

                    if (!selectedRule) {
                        await sleep(1000);
                        continue;
                    }
                } else if (enableAnalysis) {
                    const ok = usingRecovery
                        ? conditionMet(ds.slice(-count), recMode, recPattern, recDigit, recOp, recPct)
                        : conditionMet(ds.slice(-count), initMode, initPattern, initDigit, initOp, initPct);

                    if (!ok) {
                        await sleep(1000);
                        continue;
                    }
                }

                if (stopRef.current) break;

                const useType = selectedRule
                    ? selectedRule.contract
                    : usingRecovery && recType !== 'same'
                        ? recType
                        : type;

                const useBarrier = selectedRule
                    ? selectedRule.barrier
                    : usingRecovery && recType !== 'same'
                        ? recBarrier
                        : barrier;

                setStatus(
                    `🛒 Purchasing ${useType} with $${currentStake.toFixed(2)}...`
                );

                const contract = await buyContract(
                    symbol,
                    useType,
                    Number(currentStake.toFixed(2)),
                    Number(ticks),
                    needBarrier(useType) ? useBarrier : undefined
                );

                if (!contract?.contract_id) {
                    throw new Error('Purchase failed. No contract ID received.');
                }

                runCount++;
                setRuns(runCount);

                setStatus(`⏳ Contract ${contract.contract_id} running...`);

                let hedgeId: number | null = null;

                if (hedging) {
                    try {
                        const hedgeType = opposite(useType);

                        const hedge = await buyContract(
                            symbol,
                            hedgeType,
                            Number(currentStake.toFixed(2)),
                            Number(ticks),
                            needBarrier(hedgeType) ? useBarrier : undefined
                        );

                        if (hedge?.contract_id) hedgeId = hedge.contract_id;
                    } catch {
                        setStatus('⚠️ Hedge purchase failed. Waiting for primary trade.');
                    }
                }

                let result = await waitProfit(contract.contract_id);

                if (hedgeId) {
                    result += await waitProfit(hedgeId);
                }

                total += result;
                setProfit(total);

                if (result > 0) {
                    recovering = false;
                    currentStake = Number(stake);
                    setIsRecovery(false);

                    setStatus(
                        `✅ WIN +$${result.toFixed(2)} | Total $${total.toFixed(2)}`
                    );
                } else {
                    recovering = recoveryMode;

                    currentStake = martOn
                        ? currentStake * Number(martingale)
                        : Number(stake);

                    setIsRecovery(recovering);

                    setStatus(
                        `❌ LOSS $${result.toFixed(2)} | Next stake $${currentStake.toFixed(2)}`
                    );
                }

                if (stopRef.current) break;
                await sleep(500);
            }

            if (stopRef.current) setStatus('⏹ Bot stopped.');

        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Trading failed. Check your connection.'}`);
        } finally {
            setRunning(false);
            setIsRecovery(false);
        }
    };

    // STOP BOT
    const stop = () => {
        stopRef.current = true;
        setStatus('⏳ Stopping after the current contract settles...');
    };

    // EXPORT CONFIGURATION
    const getConfig = () => ({
        symbol,
        type,
        barrier,
        stake,
        tp,
        sl,
        martingale,
        martOn,
        recoveryMode,
        hedging,
        enableAnalysis,
        maxStake,
        maxRuns,
        ticks,
        initMode,
        initPattern,
        initDigit,
        initOp,
        initPct,
        initTicks,
        recMode,
        recPattern,
        recDigit,
        recOp,
        recPct,
        recTicks,
        recType,
        recBarrier,
        initRule1,
        initRule2,
        recRule1,
        recRule2
    });

    const saveConfig = () => {
        const url = URL.createObjectURL(
            new Blob([JSON.stringify(getConfig(), null, 2)], {
                type: 'application/json'
            })
        );

        const a = document.createElement('a');
        a.href = url;
        a.download = 'sk-quick-bot.json';
        a.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    // IMPORT CONFIGURATION AND SEND TO BOT BUILDER
    const loadConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (running) {
            setStatus('⚠️ Stop the bot before loading a configuration.');
            e.target.value = '';
            return;
        }

        file.text().then(async text => {
            try {
                const d = JSON.parse(text);

                if (!d || typeof d !== 'object' || Array.isArray(d)) {
                    throw new Error('Invalid configuration.');
                }

                if (d.symbol) setSymbol(d.symbol);
                if (d.type) setType(d.type);
                if (d.barrier !== undefined) setBarrier(String(d.barrier));
                if (d.stake !== undefined) setStake(String(d.stake));
                if (d.tp !== undefined) setTp(String(d.tp));
                if (d.sl !== undefined) setSl(String(d.sl));
                if (d.martingale !== undefined) setMartingale(String(d.martingale));
                if (d.martOn !== undefined) setMartOn(Boolean(d.martOn));
                if (d.recoveryMode !== undefined) setRecoveryMode(Boolean(d.recoveryMode));
                if (d.hedging !== undefined) setHedging(Boolean(d.hedging));
                if (d.enableAnalysis !== undefined) setEnableAnalysis(Boolean(d.enableAnalysis));
                if (d.maxStake !== undefined) setMaxStake(String(d.maxStake));
                if (d.maxRuns !== undefined) setMaxRuns(String(d.maxRuns));
                if (d.ticks !== undefined) setTicks(String(d.ticks));

                if (d.initMode) setInitMode(d.initMode);
                if (d.initPattern) setInitPattern(d.initPattern);
                if (d.initDigit !== undefined) setInitDigit(String(d.initDigit));
                if (d.initOp) setInitOp(d.initOp);
                if (d.initPct !== undefined) setInitPct(String(d.initPct));
                if (d.initTicks !== undefined) setInitTicks(String(d.initTicks));

                if (d.recMode) setRecMode(d.recMode);
                if (d.recPattern) setRecPattern(d.recPattern);
                if (d.recDigit !== undefined) setRecDigit(String(d.recDigit));
                if (d.recOp) setRecOp(d.recOp);
                if (d.recPct !== undefined) setRecPct(String(d.recPct));
                if (d.recTicks !== undefined) setRecTicks(String(d.recTicks));
                if (d.recType) setRecType(d.recType);
                if (d.recBarrier !== undefined) setRecBarrier(String(d.recBarrier));

                if (d.initRule1) setInitRule1(d.initRule1);
                if (d.initRule2) setInitRule2(d.initRule2);
                if (d.recRule1) setRecRule1(d.recRule1);
                if (d.recRule2) setRecRule2(d.recRule2);

                if (onLoadToBuilder) {
                    await onLoadToBuilder(d);
                    setStatus('✅ Configuration loaded into Bot Builder.');
                } else {
                    setStatus('✅ Configuration loaded into QuickBot.');
                }

            } catch (error: any) {
                setStatus(`❌ ${error?.message || 'Invalid configuration file.'}`);
            }
        });

        e.target.value = '';
    };

    // RESET
    const resetBot = () => {
        if (running) {
            setStatus('⚠️ Stop the bot before resetting.');
            return;
        }

        setSymbol('R_100');
        setType('CALL');
        setBarrier('5');
        setStake('1');
        setTp('10');
        setSl('30');
        setMartingale('2');
        setMartOn(true);
        setRecoveryMode(false);
        setHedging(false);
        setEnableAnalysis(false);
        setMaxStake('100');
        setMaxRuns('0');
        setTicks('1');

        setInitMode('percentage');
        setInitPattern('0,1,2');
        setInitDigit('5');
        setInitOp('<');
        setInitPct('10');
        setInitTicks('100');

        setRecMode('percentage');
        setRecPattern('9,8,7');
        setRecDigit('5');
        setRecOp('>');
        setRecPct('10');
        setRecTicks('100');

        setRecType('same');
        setRecBarrier('5');

        setInitRule1(emptyRule('DIGITUNDER', '5'));
        setInitRule2(emptyRule('DIGITOVER', '4'));
        setRecRule1(emptyRule('DIGITUNDER', '5'));
        setRecRule2(emptyRule('DIGITOVER', '4'));

        setProfit(0);
        setRuns(0);
        setDigits([]);
        setIsRecovery(false);
        setStatus('Bot settings reset.');
    };

    // STYLES
    const sel: React.CSSProperties = {
        padding: '9px 11px',
        borderRadius: 8,
        border: `1px solid ${C.border}`,
        background: C.input,
        color: C.text,
        fontWeight: 700,
        fontSize: 13,
        maxWidth: '100%',
        outline: 'none'
    };

    const num: React.CSSProperties = {
        ...sel,
        width: 75,
        textAlign: 'center'
    };

    const row: React.CSSProperties = {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        marginBottom: 12,
        fontSize: 13,
        fontWeight: 700,
        color: '#E2E8F0'
    };

    const card: React.CSSProperties = {
        background: C.panel,
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 8px 25px rgba(0,0,0,.25)',
        border: `1px solid ${C.border}`,
        minWidth: 0
    };

    const head: React.CSSProperties = {
        background: C.panel2,
        color: C.text,
        padding: '13px 16px',
        fontWeight: 900,
        fontSize: 13,
        letterSpacing: 1,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        borderBottom: `1px solid ${C.border}`
    };

    const body: React.CSSProperties = {
        padding: '16px 18px 6px'
    };

    const topBtn: React.CSSProperties = {
        padding: '9px 16px',
        borderRadius: 9,
        border: `1px solid ${C.accent}`,
        background: C.panel2,
        color: C.text,
        fontWeight: 800,
        fontSize: 13,
        cursor: 'pointer'
    };

    const Toggle = (on: boolean, set: (v: boolean) => void) => (
        <button
            type="button"
            onClick={() => set(!on)}
            style={{
                width: 44,
                height: 24,
                borderRadius: 999,
                border: 0,
                cursor: 'pointer',
                background: on ? C.green : '#475569',
                position: 'relative',
                flexShrink: 0
            }}
        >
            <span style={{
                position: 'absolute',
                top: 3,
                left: on ? 23 : 3,
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#fff',
                transition: 'left .2s'
            }} />
        </button>
    );

    // ANALYSIS EDITOR
    const analysis = (
        title: string,
        mode: string,
        setMode: (v: string) => void,
        pattern: string,
        setPattern: (v: string) => void,
        digit: string,
        setDigit: (v: string) => void,
        op: string,
        setOp: (v: string) => void,
        pct: string,
        setPct: (v: string) => void,
        count: string,
        setCount: (v: string) => void
    ) => (
        <div style={{
            border: `1px solid ${C.border}`,
            borderRadius: 10,
            padding: 14,
            marginBottom: 12,
            background: C.panel2
        }}>
            <div style={{ ...row, marginBottom: 8 }}>{title}</div>

            <div style={row}>
                <select style={sel} value={mode} onChange={e => setMode(e.target.value)}>
                    <option value="none">No Analysis</option>
                    <option value="pattern">Pattern</option>
                    <option value="percentage">Percentage</option>
                </select>
            </div>

            {mode === 'pattern' && (
                <div style={row}>
                    Pattern
                    <input
                        style={{ ...sel, width: 140 }}
                        value={pattern}
                        onChange={e => setPattern(e.target.value)}
                        placeholder="0,1,2"
                    />
                </div>
            )}

            {mode === 'percentage' && (
                <div style={row}>
                    Digit
                    <select style={sel} value={digit} onChange={e => setDigit(e.target.value)}>
                        {[0,1,2,3,4,5,6,7,8,9].map(n => (
                            <option key={n} value={n}>{n}</option>
                        ))}
                    </select>

                    <select style={sel} value={op} onChange={e => setOp(e.target.value)}>
                        <option value="<">&lt;</option>
                        <option value=">">&gt;</option>
                        <option value="=">=</option>
                    </select>

                    <input
                        style={num}
                        type="number"
                        min="0"
                        max="100"
                        value={pct}
                        onChange={e => setPct(e.target.value)}
                    />
                    %
                    <span>Last</span>
                    <input
                        style={num}
                        type="number"
                        min="1"
                        value={count}
                        onChange={e => setCount(e.target.value)}
                    />
                    ticks
                </div>
            )}
        </div>
    );

    // RULE EDITOR
    const ruleEditor = (
        title: string,
        rule: TRule,
        setRule: (r: TRule) => void
    ) => (
        <div style={{
            border: `1px solid ${C.border}`,
            borderRadius: 10,
            padding: 14,
            marginBottom: 12,
            background: C.panel2
        }}>
            <div style={row}>
                {Toggle(rule.enabled, v => setRule({ ...rule, enabled: v }))}
                {title}
            </div>

            {rule.enabled && (
                <>
                    <div style={row}>
                        IF last
                        <input
                            style={num}
                            type="number"
                            min="1"
                            max="100"
                            value={rule.count}
                            onChange={e => setRule({ ...rule, count: e.target.value })}
                        />

                        <select
                            style={sel}
                            value={rule.check}
                            onChange={e => setRule({ ...rule, check: e.target.value })}
                        >
                            <option value="allGreater">All greater than</option>
                            <option value="allLess">All less than</option>
                            <option value="allEven">All Even</option>
                            <option value="allOdd">All Odd</option>
                            <option value="sumGreater">Sum greater than</option>
                            <option value="sumLess">Sum less than</option>
                            <option value="contains">Contains</option>
                            <option value="notContains">Not contains</option>
                            <option value="lastEquals">Last equals</option>
                            <option value="lastGreater">Last greater</option>
                            <option value="lastLess">Last less</option>
                        </select>

                        {!['allEven', 'allOdd'].includes(rule.check) && (
                            <input
                                style={num}
                                type="number"
                                min="0"
                                max="9"
                                value={rule.value}
                                onChange={e => setRule({ ...rule, value: e.target.value })}
                            />
                        )}
                    </div>

                    <div style={row}>
                        THEN Buy
                        <select
                            style={sel}
                            value={rule.contract}
                            onChange={e => setRule({ ...rule, contract: e.target.value })}
                        >
                            {contractOptions}
                        </select>

                        {needBarrier(rule.contract) && (
                            <select
                                style={sel}
                                value={rule.barrier}
                                onChange={e => setRule({ ...rule, barrier: e.target.value })}
                            >
                                {[0,1,2,3,4,5,6,7,8,9].map(n => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        )}
                    </div>
                </>
            )}
        </div>
    );

    const marketName =
        MARKETS.find(m => m[0] === symbol)?.[1] || symbol;

    const lightPanel: React.CSSProperties = {
        background: C.panel2,
        border: `1px solid ${C.border}`,
        borderRadius: 10,
        padding: 12
    };

    return (
        <div style={{
            width: 'min(1280px,calc(100vw - 24px))',
            margin: '12px auto',
            padding: 16,
            borderRadius: 14,
            boxSizing: 'border-box',
            background: C.background,
            border: `1px solid ${C.border}`,
            color: C.text
        }}>

            {/* TOP TOOLBAR */}
            <div style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                alignItems: 'center',
                marginBottom: 18
            }}>
                <button style={topBtn} onClick={saveConfig}>
                    ▣ Download bot
                </button>

                <label style={{ ...topBtn, display: 'inline-block' }}>
                    ▤ Load bot
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".json,application/json"
                        hidden
                        onChange={loadConfig}
                    />
                </label>

                <button style={topBtn} onClick={resetBot}>
                    ↻ Reset bot
                </button>

                <div style={{
                    ...lightPanel,
                    marginLeft: 'auto',
                    minWidth: 150,
                    textAlign: 'right'
                }}>
                    <div style={{ fontSize: 12, color: C.muted }}>
                        {marketName} Index
                    </div>
                    <div style={{
                        fontWeight: 900,
                        color: C.green,
                        fontSize: 19
                    }}>
                        {price || 'Waiting...'}
                    </div>
                </div>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,330px),1fr))',
                gap: 22,
                alignItems: 'start'
            }}>

                {/* TRADE PARAMETERS */}
                <div style={card}>
                    <div style={head}>
                        <span>▤ TRADE PARAMETERS</span>
                    </div>

                    <div style={body}>
                        <div style={row}>
                            Market:
                            <select
                                style={{ ...sel, flex: 1 }}
                                value={symbol}
                                onChange={e => setSymbol(e.target.value)}
                            >
                                {MARKETS.map(m => (
                                    <option key={m[0]} value={m[0]}>
                                        {m[1]} Index
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={row}>
                            Trade type:
                            <select
                                style={sel}
                                value={['CALL', 'PUT'].includes(type) ? 'updown' : 'digits'}
                                onChange={e => setType(e.target.value === 'updown' ? 'CALL' : 'DIGITOVER')}
                            >
                                <option value="updown">Up / Down</option>
                                <option value="digits">Digits</option>
                            </select>

                            <select style={sel} value={type} onChange={e => setType(e.target.value)}>
                                {contractOptions}
                            </select>

                            {needBarrier(type) && (
                                <select style={sel} value={barrier} onChange={e => setBarrier(e.target.value)}>
                                    {[0,1,2,3,4,5,6,7,8,9].map(n => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div style={row}>
                            Recovery Mode:
                            {Toggle(recoveryMode, setRecoveryMode)}
                        </div>

                        <div style={row}>
                            Hedging:
                            {Toggle(hedging, setHedging)}
                        </div>

                        <div style={{
                            ...lightPanel,
                            color: C.muted,
                            fontSize: 12,
                            lineHeight: 1.6
                        }}>
                            Recovery Mode controls whether the bot uses
                            recovery rules and recovery purchase settings
                            after a losing trade.
                        </div>
                    </div>
                </div>

                {/* BOT PARAMETERS */}
                <div style={card}>
                    <div style={head}>
                        <span>☰ BOT PARAMETERS</span>
                    </div>

                    <div style={body}>
                        {[
                            ['Stake:', stake, setStake, '0.01'],
                            ['Take profit:', tp, setTp, '0.01'],
                            ['Stop loss:', sl, setSl, '0.01']
                        ].map(([label, value, setter, min]: any) => (
                            <div style={row} key={label}>
                                {label}
                                <input
                                    style={num}
                                    type="number"
                                    min={min}
                                    step="0.01"
                                    value={value}
                                    disabled={running}
                                    onChange={e => setter(e.target.value)}
                                />
                                <span style={{ color: C.green, fontSize: 11 }}>USD</span>
                            </div>
                        ))}

                        <div style={row}>
                            Martingale:
                            {Toggle(martOn, setMartOn)}
                            ×
                            <input
                                style={num}
                                type="number"
                                min="1"
                                step="0.1"
                                value={martingale}
                                disabled={running}
                                onChange={e => setMartingale(e.target.value)}
                            />
                        </div>

                        <div style={row}>
                            Duration:
                            <select style={sel} value="ticks" disabled>
                                <option value="ticks">Ticks</option>
                            </select>
                            <input
                                style={num}
                                type="number"
                                min="1"
                                step="1"
                                value={ticks}
                                disabled={running}
                                onChange={e => setTicks(e.target.value)}
                            />
                        </div>

                        <div style={row}>
                            Max stake:
                            <input
                                style={num}
                                type="number"
                                min="0.01"
                                value={maxStake}
                                disabled={running}
                                onChange={e => setMaxStake(e.target.value)}
                            />
                        </div>

                        <div style={row}>
                            Max trades:
                            <input
                                style={num}
                                type="number"
                                min="0"
                                value={maxRuns}
                                disabled={running}
                                onChange={e => setMaxRuns(e.target.value)}
                            />
                            <span style={{ fontSize: 11, color: C.muted }}>
                                0 = unlimited
                            </span>
                        </div>
                    </div>
                </div>

                {/* PURCHASE AND ANALYSIS */}
                <div style={card}>
                    <div style={head}>
                        <span>🛒 PURCHASE & ANALYSIS</span>
                        <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12,
                            letterSpacing: 0
                        }}>
                            Analysis
                            {Toggle(enableAnalysis, setEnableAnalysis)}
                        </span>
                    </div>

                    <div style={body}>
                        <div style={row}>
                            Initial purchase:
                            <select
                                style={sel}
                                value={type}
                                disabled={running}
                                onChange={e => setType(e.target.value)}
                            >
                                {contractOptions}
                            </select>

                            {needBarrier(type) && (
                                <select
                                    style={sel}
                                    value={barrier}
                                    disabled={running}
                                    onChange={e => setBarrier(e.target.value)}
                                >
                                    {[0,1,2,3,4,5,6,7,8,9].map(n => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {recoveryMode && (
                            <div style={row}>
                                Recovery purchase:
                                <select
                                    style={sel}
                                    value={recType}
                                    disabled={running}
                                    onChange={e => setRecType(e.target.value)}
                                >
                                    <option value="same">Same as initial</option>
                                    {contractOptions}
                                </select>

                                {recType !== 'same' && needBarrier(recType) && (
                                    <select
                                        style={sel}
                                        value={recBarrier}
                                        disabled={running}
                                        onChange={e => setRecBarrier(e.target.value)}
                                    >
                                        {[0,1,2,3,4,5,6,7,8,9].map(n => (
                                            <option key={n} value={n}>{n}</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}

                        {enableAnalysis && (
                            <>
                                {ruleEditor('IF — Initial Rule 1', initRule1, setInitRule1)}
                                {ruleEditor('ELSE IF — Initial Rule 2', initRule2, setInitRule2)}

                                {analysis('Initial Analysis', initMode, setInitMode, initPattern, setInitPattern, initDigit, setInitDigit, initOp, setInitOp, initPct, setInitPct, initTicks, setInitTicks)}

                                {recoveryMode && (
                                    <>
                                        {ruleEditor('IF — Recovery Rule 1', recRule1, setRecRule1)}
                                        {ruleEditor('ELSE IF — Recovery Rule 2', recRule2, setRecRule2)}
                                        {analysis('Recovery Analysis', recMode, setRecMode, recPattern, setRecPattern, recDigit, setRecDigit, recOp, setRecOp, recPct, setRecPct, recTicks, setRecTicks)}
                                    </>
                                )}
                            </>
                        )}

                        {!enableAnalysis && (
                            <div style={{
                                ...lightPanel,
                                fontSize: 12,
                                color: C.muted,
                                lineHeight: 1.6
                            }}>
                                Analysis is disabled. The bot will purchase
                                using the selected contract settings without
                                waiting for custom analysis rules.
                            </div>
                        )}
                    </div>
                </div>

                {/* BOT CONTROL */}
                <div style={card}>
                    <div style={head}>
                        <span>▶ BOT CONTROL</span>
                        <span style={{
                            color: running ? C.green : C.muted,
                            fontSize: 12
                        }}>
                            {running ? '● RUNNING' : '● STOPPED'}
                        </span>
                    </div>

                    <div style={body}>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
                            gap: 10,
                            marginBottom: 16
                        }}>
                            <div style={lightPanel}>
                                <div style={{ fontSize: 11, color: C.muted }}>
                                    TOTAL TRADES
                                </div>
                                <div style={{
                                    fontSize: 23,
                                    fontWeight: 900,
                                    color: C.green
                                }}>
                                    {runs}
                                </div>
                            </div>

                            <div style={lightPanel}>
                                <div style={{ fontSize: 11, color: C.muted }}>
                                    SESSION PROFIT
                                </div>
                                <div style={{
                                    fontSize: 23,
                                    fontWeight: 900,
                                    color: profit >= 0 ? C.green : C.red
                                }}>
                                    ${profit.toFixed(2)}
                                </div>
                            </div>
                        </div>

                        <div style={{
                            background: C.panel2,
                            padding: 12,
                            borderRadius: 10,
                            marginBottom: 14,
                            border: `1px solid ${isRecovery ? '#C2410C' : C.border}`
                        }}>
                            <div style={{
                                fontSize: 11,
                                color: C.muted,
                                marginBottom: 4
                            }}>
                                CURRENT STRATEGY
                            </div>
                            <strong style={{
                                color: isRecovery ? '#FB923C' : C.green
                            }}>
                                {isRecovery ? 'RECOVERY MODE' : 'INITIAL MODE'}
                            </strong>
                        </div>

                        {!!digits.length && (
                            <div style={{ marginBottom: 14 }}>
                                <div style={{
                                    fontSize: 11,
                                    color: C.muted,
                                    marginBottom: 8
                                }}>
                                    RECENT MARKET DIGITS
                                </div>

                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: 5
                                }}>
                                    {digits.map((d, i) => (
                                        <span key={i} style={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: 7,
                                            background: C.panel2,
                                            border: `1px solid ${C.border}`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontWeight: 800,
                                            color: C.green
                                        }}>
                                            {d}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{
                            background: C.panel2,
                            border: `1px solid ${C.border}`,
                            borderRadius: 9,
                            padding: 12,
                            color: C.text,
                            fontSize: 12,
                            lineHeight: 1.6,
                            minHeight: 45,
                            marginBottom: 16
                        }}>
                            {status}
                        </div>

                        {!running ? (
                            <button
                                onClick={run}
                                style={{
                                    width: '100%',
                                    padding: 15,
                                    border: 0,
                                    borderRadius: 10,
                                    background: C.green,
                                    color: '#04150A',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                    fontSize: 15
                                }}
                            >
                                ▶ START QUICK BOT
                            </button>
                        ) : (
                            <button
                                onClick={stop}
                                style={{
                                    width: '100%',
                                    padding: 15,
                                    border: 0,
                                    borderRadius: 10,
                                    background: C.red,
                                    color: '#fff',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                    fontSize: 15
                                }}
                            >
                                ■ STOP QUICK BOT
                            </button>
                        )}

                        <div style={{
                            fontSize: 11,
                            color: C.muted,
                            marginTop: 12,
                            lineHeight: 1.5
                        }}>
                            Stop prevents the next trade. An already-open
                            contract is allowed to settle before the bot exits.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
const SpeedBot=()=>{
const [symbol,setSymbol]=useState('R_100');const [type,setType]=useState('DIGITOVER');const [barrier,setBarrier]=useState('5');
const [stake,setStake]=useState('0.35');const [tp,setTp]=useState('5');const [sl,setSl]=useState('10');
const [martingale,setMartingale]=useState('1');const [ticks,setTicks]=useState('5');const [delay,setDelay]=useState('0');
const [maxRuns,setMaxRuns]=useState('0');const [running,setRunning]=useState(false);
const [status,setStatus]=useState('Stopped');const [profit,setProfit]=useState(0);const [runs,setRuns]=useState(0);const [wins,setWins]=useState(0);
const stopRef=React.useRef(false);
const run=async()=>{
stopRef.current=false;setRunning(true);setProfit(0);setRuns(0);setWins(0);
let total=0,currentStake=Number(stake),count=0,winCount=0;
try{while(!stopRef.current){
if(total>=Number(tp)){setStatus(`🎯 TP hit $${total.toFixed(2)}`);break;}
if(total<=-Math.abs(Number(sl))){setStatus(`🛑 SL hit $${total.toFixed(2)}`);break;}
if(Number(maxRuns)>0&&count>=Number(maxRuns)){setStatus(`🏁 Max runs ${count}`);break;}
setStatus(`⚡ Buying ${type} $${currentStake.toFixed(2)}...`);
const b=await buyContract(symbol,type,Number(currentStake.toFixed(2)),Number(ticks),needBarrier(type)?barrier:undefined);
count++;setRuns(count);
const p=await waitProfit(b.contract_id,stopRef);total+=p;setProfit(total);
if(p>0){winCount++;setWins(winCount);currentStake=Number(stake);setStatus(`✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`);}
else{currentStake*=Number(martingale||1);setStatus(`❌ Loss $${p.toFixed(2)} | Next $${currentStake.toFixed(2)}`);}
if(Number(delay)>0)await sleep(Number(delay));
}}catch(e:any){setStatus(`❌ ${e?.message||'Failed. Login first.'}`);}
setRunning(false);};
return(<div style={box}><h2>🚀 Speedbot</h2><p>Fast repeat buys, no analysis wait.</p>
<MarketSelect value={symbol} set={setSymbol}/><ContractSelect type={type} setType={setType} barrier={barrier} setBarrier={setBarrier}/>
<Num label='Stake' value={stake} set={setStake}/><Num label='Take Profit' value={tp} set={setTp}/><Num label='Stop Loss' value={sl} set={setSl}/>
<Num label='Martingale (1 = flat)' value={martingale} set={setMartingale} step='0.1'/><Num label='Duration ticks' value={ticks} set={setTicks} step='1'/>
<Num label='Delay between trades ms' value={delay} set={setDelay} step='1'/><Num label='Max Runs (0 unlimited)' value={maxRuns} set={setMaxRuns} step='1'/>
<p>Runs: {runs} | Wins: {wins} | Profit: <b style={{color:profit>=0?'#00e676':'#ff5252'}}>${profit.toFixed(2)}</b></p><p>{status}</p>
{!running?<button style={btn} onClick={run}>▶ RUN SPEEDBOT</button>
:<button style={{...btn,background:'#ff1744',color:'#fff'}} onClick={()=>{stopRef.current=true;setStatus('Stopping...');}}>■ STOP</button>}
</div>);};
const BulkTrader=()=>{
const [symbol,setSymbol]=useState('R_100');const [type,setType]=useState('DIGITOVER');const [barrier,setBarrier]=useState('5');
const [stake,setStake]=useState('0.35');const [count,setCount]=useState('5');const [ticks,setTicks]=useState('5');
const [status,setStatus]=useState('');const [results,setResults]=useState<string[]>([]);const [profit,setProfit]=useState(0);const [busy,setBusy]=useState(false);
const run=async()=>{
setBusy(true);setResults([]);setProfit(0);setStatus(`Buying ${count} contracts...`);
try{
const buys=await Promise.allSettled(Array.from({length:Number(count)},()=>buyContract(symbol,type,Number(stake),Number(ticks),needBarrier(type)?barrier:undefined)));
const ids=buys.filter((b):b is PromiseFulfilledResult<any>=>b.status==='fulfilled').map(b=>b.value.contract_id);
setStatus(`⏳ ${ids.length} bought${buys.length-ids.length?`, ${buys.length-ids.length} failed`:''}. Waiting results...`);
let total=0;const lines:string[]=[];
for(const id of ids){const p=await waitProfit(id);total+=p;lines.push(`${p>0?'✅':'❌'} ${id}: $${p.toFixed(2)}`);setResults([...lines]);setProfit(total);}
setStatus(`🏁 Done. Total $${total.toFixed(2)}`);
}catch(e:any){setStatus(`❌ ${e?.message||'Failed. Login first.'}`);}
setBusy(false);};
return(<div style={box}><h2>📦 Bulk Trader</h2><p>Buy many contracts at once, same settings.</p>
<MarketSelect value={symbol} set={setSymbol}/><ContractSelect type={type} setType={setType} barrier={barrier} setBarrier={setBarrier}/>
<Num label='Stake each' value={stake} set={setStake}/><Num label='Number of trades' value={count} set={setCount} step='1'/><Num label='Duration ticks' value={ticks} set={setTicks} step='1'/>
<p>Total stake: ${(Number(stake||0)*Number(count||0)).toFixed(2)}</p>
<p>Profit: <b style={{color:profit>=0?'#00e676':'#ff5252'}}>${profit.toFixed(2)}</b></p>
{status&&<p>{status}</p>}{results.map((r,i)=><p key={i}>{r}</p>)}
<button style={btn} disabled={busy} onClick={run}>{busy?'⏳ RUNNING...':'▶ EXECUTE BULK'}</button></div>);};
const DigitAnalysis=()=>{
const [dcircleMarkets,setDcircleMarkets]=useState<[string,string][]>([]);
const [view,setView]=useState<'dcircles'|'normal'>('normal');
const [symbol,setSymbol]=useState('R_10');const [tradeType,setTradeType]=useState('evenodd');
const [count,setCount]=useState('120');const [status,setStatus]=useState('🟡 Connecting...');
const [tickCount,setTickCount]=useState(0);
const [data,setData]=useState<Record<string,{price:number;prices:number[];digits:number[]}>>({});
useEffect(()=>{
let ws:WebSocket|undefined;
let closed=false;
let retry:ReturnType<typeof setTimeout>;
let ping:ReturnType<typeof setInterval>;
let marketRefresh:ReturnType<typeof setInterval>;

const subscribed=new Set<string>();
const subscriptionIds:Record<string,string>={};
let activeMarkets=new Set<string>();

const discoverMarkets=async()=>{
const api=api_base.api;
if(!api)throw new Error('Connect to Deriv first.');

const response:any=await api.send({
active_symbols:'brief'
});

if(response?.error)throw new Error(response.error.message);

const list=
response?.active_symbols||
response?.data?.active_symbols||
response?.result?.active_symbols||
[];

let discovered:[string,string][]=(Array.isArray(list)?list:[])
.map((m:any)=>{
const code=m.symbol||m.underlying_symbol;
const name=m.display_name||m.underlying_symbol_name||'';
return [code,name] as [string,string];
})
.filter(([code,name])=>code&&/volatility/i.test(name));

if(!discovered.length){
throw new Error('Could not refresh the Deriv market directory.');
}

return discovered;
};

const subscribeMarket=(market:string)=>{
if(!ws||ws.readyState!==WebSocket.OPEN)return;
if(subscribed.has(market))return;

subscribed.add(market);

ws.send(JSON.stringify({
ticks_history:market,
count:Number(count)||120,
end:'latest',
style:'ticks',
subscribe:1
}));
};

const syncMarkets=async(initial=false)=>{
try{
const discovered=await discoverMarkets();
if(closed)return;

const newMarkets=new Set(discovered.map(m=>m[0]));

setDcircleMarkets(discovered);

// Remove unavailable markets from the displayed data.
setData(prev=>{
const next={...prev};

Object.keys(next).forEach(m=>{
if(!newMarkets.has(m))delete next[m];
});

return next;
});

// Unsubscribe from markets no longer listed.
activeMarkets.forEach(market=>{
if(!newMarkets.has(market)){
const id=subscriptionIds[market];

if(id&&ws?.readyState===WebSocket.OPEN){
ws.send(JSON.stringify({
forget:id
}));
}

delete subscriptionIds[market];
subscribed.delete(market);
}
});

// Subscribe to new markets.
if(ws?.readyState===WebSocket.OPEN){
newMarkets.forEach(market=>{
if(!activeMarkets.has(market)){
subscribeMarket(market);
}
});
}

activeMarkets=newMarkets;

setStatus(
`🟢 ${newMarkets.size} Volatility markets synchronized`
);

}catch(error:any){
console.error('Market refresh error:',error);

if(initial){
const fallback:[string,string][] = MARKETS
.filter(m=>/volatility/i.test(m[1]))
.map(m=>[m[0],m[1]]);

if(fallback.length){
setDcircleMarkets(fallback);
fallback.forEach(m=>activeMarkets.add(m[0]));
}
}

if(!closed){
setStatus('🟡 Market refresh delayed; retrying...');
}
}
};

const connect=()=>{
if(closed)return;

setStatus('🟡 Connecting to Deriv...');

ws=new WebSocket(
'wss://api.derivws.com/trading/v1/options/ws/public'
);

ws.onopen=async()=>{
if(closed)return;

setData({});
setTickCount(0);
subscribed.clear();

setStatus('🟡 Synchronizing markets...');

if(view==='dcircles'){
await syncMarkets(true);

marketRefresh=setInterval(()=>{
syncMarkets(false);
},300000);

}else{
subscribeMarket(symbol);
}

ping=setInterval(()=>{
if(ws?.readyState===WebSocket.OPEN){
ws.send(JSON.stringify({ping:1}));
}
},15000);
};

ws.onmessage=e=>{
try{
const d=JSON.parse(e.data);

if(d.error){
console.error('Deriv error:',d.error);
setStatus('❌ '+d.error.message);
return;
}

if(d.msg_type==='history'&&d.history?.prices){
const market=d.echo_req?.ticks_history;
if(!market)return;

if(d.subscription?.id){
subscriptionIds[market]=d.subscription.id;
}

const prices=d.history.prices.map(Number);
const pip=Number(d.pip_size)||0.01;
const decimals=Math.max(0,Math.round(-Math.log10(pip)));

setData(prev=>({
...prev,
[market]:{
price:prices[prices.length-1],
prices,
digits:prices.map((p:number)=>
Number(p.toFixed(decimals).replace(/\D/g,'').slice(-1))
)
}
}));

return;
}

if(d.msg_type==='tick'&&d.tick){
const market=d.tick.symbol;
const quote=Number(d.tick.quote);
const pip=Number(d.tick.pip_size)||0.01;
const decimals=Math.max(0,Math.round(-Math.log10(pip)));

if(d.subscription?.id){
subscriptionIds[market]=d.subscription.id;
}

const digit=Number(
quote.toFixed(decimals).replace(/\D/g,'').slice(-1)
);

setData(prev=>{
const old=prev[market]||{
price:quote,
prices:[],
digits:[]
};

return{
...prev,
[market]:{
price:quote,
prices:[...old.prices,quote].slice(-(Number(count)||120)),
digits:[...old.digits,digit].slice(-(Number(count)||120))
}
};
});

setTickCount(c=>c+1);
setStatus('🔴 LIVE '+new Date().toLocaleTimeString());
}

}catch(error){
console.error('D-Circles processing error:',error);
}
};

ws.onclose=()=>{
clearInterval(ping);
clearInterval(marketRefresh);

if(!closed){
setStatus('🟡 Reconnecting...');
retry=setTimeout(connect,3000);
}
};

ws.onerror=()=>{
setStatus('❌ WebSocket connection error');
ws?.close();
};
};

connect();

return()=>{
closed=true;
clearTimeout(retry);
clearInterval(ping);
clearInterval(marketRefresh);

if(ws?.readyState===WebSocket.OPEN){
ws.close();
}
};

},[view,symbol,count]);
const inp2:React.CSSProperties={width:'100%',padding:10,borderRadius:6,border:'1px solid #cbd5e1',background:'#fff',color:'#0f172a',boxSizing:'border-box'};
const stats=(digits:number[],prices:number[])=>{
const pct=(fn:(d:number)=>boolean)=>digits.length?digits.filter(fn).length/digits.length*100:0;
const digitPct=[0,1,2,3,4,5,6,7,8,9].map(d=>pct(x=>x===d));
const rises=prices.filter((p,i)=>i>0&&p>prices[i-1]).length;
const falls=prices.filter((p,i)=>i>0&&p<prices[i-1]).length;
return{pct,digitPct,hot:digitPct.indexOf(Math.max(...digitPct)),cold:digitPct.indexOf(Math.min(...digitPct)),last:digits[digits.length-1],risePct:rises+falls?rises/(rises+falls)*100:50};};
const Bar=({left,right,lv}:any)=>(
<div style={{display:'flex',height:22,borderRadius:999,overflow:'hidden',marginTop:6,fontSize:11,fontWeight:800,color:'#fff'}}>
<div style={{width:`${lv}%`,background:'#10b981',padding:'3px 8px',whiteSpace:'nowrap',transition:'width .3s'}}>{left} {lv.toFixed(1)}%</div>
<div style={{flex:1,background:'#ef4444',padding:'3px 8px',textAlign:'right',whiteSpace:'nowrap'}}>{right} {(100-lv).toFixed(1)}%</div></div>);
const Circles=({digits,prices,cols}:any)=>{
const {digitPct,hot,cold,last}=stats(digits,prices);
return(<div style={{display:'grid',gridTemplateColumns:`repeat(${cols},1fr)`,gap:'10px 6px',textAlign:'center'}}>
{digitPct.map((p,d)=>(
<div key={d}>
<div style={{width:52,height:52,maxWidth:'100%',margin:'0 auto',borderRadius:'50%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',boxSizing:'border-box',
background:cols===5&&(d===hot||d===cold)?(d===hot?'#10b981':'#ef4444'):'#fff',
color:cols===5&&(d===hot||d===cold)?'#fff':'#0f172a',
border:`2px solid ${d===hot?'#10b981':d===cold?'#ef4444':p>=10.5?'#2563eb':p<=9?'#f59e0b':'#cbd5e1'}`,
boxShadow:last===d?'0 0 0 3px #bfdbfe':'none'}}>
<b>{d}</b><span style={{fontSize:10}}>{p.toFixed(cols===5?1:2)}%</span></div>
<div key={last===d?tickCount:d} style={{height:12,color:'#dc2626',fontSize:11,lineHeight:'12px',transform:last===d&&tickCount%2?'translateY(2px)':'none',transition:'transform .15s'}}>{last===d?'▲':''}</div>
</div>))}
</div>);};
const single=data[symbol]||{price:0,prices:[],digits:[]};
const sStats=stats(single.digits,single.prices);
const bars:[string,number,string][]=
tradeType==='evenodd'?[['Even',sStats.pct(d=>d%2===0),'#10b981'],['Odd',sStats.pct(d=>d%2===1),'#ef4444']]
:tradeType==='risefall'?[['Rise',sStats.risePct,'#10b981'],['Fall',100-sStats.risePct,'#ef4444']]
:tradeType==='overunder'?[['Over 4',sStats.pct(d=>d>4),'#10b981'],['Under 5',sStats.pct(d=>d<5),'#ef4444']]
:[[`Matches ${sStats.hot}`,sStats.digitPct[sStats.hot],'#10b981'],[`Differs ${sStats.cold}`,100-sStats.digitPct[sStats.cold],'#ef4444']];

const seq=single.digits.slice(-20).map(d=>tradeType==='evenodd'?(d%2===0?'E':'O'):tradeType==='overunder'?(d>4?'O':'U'):tradeType==='matchdiffer'?(d===sStats.hot?'M':'D'):String(d));
return (
<div
    className="digit-analysis-scroll"
    style={{
        maxWidth: 1500,
        minWidth: 0,
        width: '100%',
        height: 'calc(100dvh - 150px)',
        minHeight: 300,
        margin: '12px auto',
        paddingBottom: 30,
        color: '#0f172a',
        boxSizing: 'border-box',
        overflowY: 'auto',
        overflowX: 'hidden',
        overscrollBehaviorY: 'contain',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y'
    }}
>
<div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
{(['dcircles','normal'] as const).map(v=>(
<button key={v} onClick={()=>setView(v)} style={{flex:1,textAlign:'center',padding:10,border:'1px solid #e2e8f0',cursor:'pointer',fontWeight:700,background:view===v?'#0a1f44':'#fff',color:view===v?'#fff':'#0f172a'}}>
{v==='dcircles'?'Dcircles':'Normal tool'}</button>))}
</div>
{view==='dcircles'?(<>
<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',background:'#fff',borderRadius:10,padding:'10px 14px',marginBottom:10}}>
<b>Dcircles (Last {count} Ticks) &nbsp; {status}</b>
<label>Ticks: <input type='number' value={count} onChange={e=>setCount(e.target.value)} style={{width:70,padding:6,borderRadius:8,border:'1px solid #cbd5e1'}}/></label></div>
<div style={{
  display:'grid',
  width:'100%',
  minWidth:0,
  gridTemplateColumns:'repeat(auto-fit,minmax(min(320px,100%),1fr))',
  gap:10,
  padding:'6px 6px 24px',
  boxSizing:'border-box',
  overflow:'visible'
}}>
{dcircleMarkets.map(([s,name])=>{
const m=data[s]||{price:0,prices:[],digits:[]};const st=stats(m.digits,m.prices);
return(
<div key={s} style={{background:'#fff',borderRadius:12,padding:14,border:'1px solid #e2e8f0'}}>
<div style={{display:'flex',justifyContent:'space-between'}}>
<div><b>{name}</b><div style={{color:'#059669',fontWeight:800}}>{m.price||'...'}</div></div>
<span style={{background:'#eff6ff',color:'#2563eb',borderRadius:999,padding:'3px 10px',height:'fit-content',fontSize:12,fontWeight:800}}> {m.digits.length}/{count} ticks </span></div>
<div style={{margin:'16px 0 8px'}}><Circles digits={m.digits} prices={m.prices} cols={5}/></div>
<div style={{display:'flex',gap:4,marginBottom:8}}>
{m.digits.slice(-10).map((d,i,arr)=>(
<span key={i} style={{flex:1,textAlign:'center',padding:'3px 0',borderRadius:6,fontWeight:800,fontSize:12,background:d%2===0?'#dcfce7':'#fee2e2',color:d%2===0?'#166534':'#991b1b',border:i===arr.length-1?'2px solid #1d4ed8':'1px solid #e2e8f0'}}>{d}</span>))}
</div>
<Bar left='Even:' right='Odd:' lv={st.pct(d=>d%2===0)}/>
<Bar left='Rise:' right='Fall:' lv={st.risePct}/>
<Bar left='Over 4:' right='Under 5:' lv={st.pct(d=>d>4)}/>
</div>);})}
</div>
</>):(<>
<div style={{background:'#fff',border:'1px solid #e2e8f0',borderRadius:8,padding:14}}>
<div style={{display:'flex',gap:14,flexWrap:'wrap'}}>
<div style={{flex:1,minWidth:240}}><label style={{fontSize:12}}>Synthetic Market</label>
<select style={inp2} value={symbol} onChange={e=>setSymbol(e.target.value)}>{MARKETS.map(m=><option key={m[0]} value={m[0]}>{m[1]}</option>)}</select></div>
<div style={{flex:1,minWidth:240}}><label style={{fontSize:12}}>Trade Type</label>
<select style={inp2} value={tradeType} onChange={e=>setTradeType(e.target.value)}>
<option value='evenodd'>Even/Odd</option><option value='risefall'>Rise/Fall</option><option value='overunder'>Over/Under</option><option value='matchdiffer'>Matches/Differs</option></select></div>
</div>
<div style={{maxWidth:640,marginTop:10}}><label style={{fontSize:12}}>Number of Ticks to Analyze</label>
<input style={inp2} type='number' value={count} onChange={e=>setCount(e.target.value)}/></div>
<div style={{fontSize:12,marginTop:6}}>{status}</div></div>
<div style={{background:'#fff',border:'1px solid #e2e8f0',borderRadius:8,padding:'10px 14px 16px',marginTop:8}}>
<div style={{textAlign:'center',fontSize:34,fontWeight:900,color:'#2563eb'}}>{single.price||'...'}</div>
<div style={{marginTop:8}}><Circles digits={single.digits} prices={single.prices} cols={10}/></div>
<div style={{display:'flex',justifyContent:'center',gap:6,flexWrap:'wrap',background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:8,padding:10,marginTop:6}}>
{seq.map((s,i)=>(
<span key={i} style={{width:30,height:30,borderRadius:'50%',color:'#fff',fontWeight:800,fontSize:12,display:'flex',alignItems:'center',justifyContent:'center',
background:(tradeType==='evenodd'&&s==='O')||(tradeType==='overunder'&&s==='U')||(tradeType==='matchdiffer'&&s==='D')?'#ef4444':'#2563eb',
border:i===seq.length-1?'2px solid #0a1f44':'2px solid transparent'}}>{s}</span>))}
</div></div>
<div style={{background:'#fff',border:'1px solid #e2e8f0',borderRadius:8,padding:16,marginTop:8}}>
{bars.map(([label,value,bg])=>(
<div key={label} style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}>
<span style={{width:90,fontSize:13}}>{label}</span>
<div style={{flex:1,background:'#f1f5f9',borderRadius:4}}>
<div style={{width:`${value}%`,minWidth:70,background:bg,color:'#0f172a',textAlign:'center',padding:'18px 0',fontSize:12,fontWeight:700,borderRadius:4,transition:'width .3s'}}>{value.toFixed(1)}%</div>
</div></div>))}
</div>
</>)}
</div>);};
async function scanMarkets() {
    const rows: {
        market: string;
        signal: string;
        pct: number;
    }[] = [];

    for (const [symbol, name] of MARKETS) {
        try {
            const ds = await getDigits(symbol, 500);

            // Skip markets with no usable data
            if (!Array.isArray(ds) || ds.length === 0) {
                continue;
            }

            const pct = (fn: (d: number) => boolean) =>
                (ds.filter(fn).length / ds.length) * 100;

            const digitPct = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(
                d => pct(x => x === d)
            );

            const least = digitPct.indexOf(Math.min(...digitPct));

            rows.push(
                {
                    market: name,
                    signal: 'Over 2',
                    pct: pct(d => d > 2),
                },
                {
                    market: name,
                    signal: 'Under 7',
                    pct: pct(d => d < 7),
                },
                {
                    market: name,
                    signal: 'Even',
                    pct: pct(d => d % 2 === 0),
                },
                {
                    market: name,
                    signal: 'Odd',
                    pct: pct(d => d % 2 === 1),
                },
                {
                    market: name,
                    signal: `Differs ${least}`,
                    pct: 100 - digitPct[least],
                }
            );
        } catch (error) {
            console.error(`Scanner failed for ${name}:`, error);
        }
    }

    return rows.sort((a, b) => b.pct - a.pct);
}


const ScannerTool = ({
    title = '🤖 AI Scanner',
}: {
    title?: string;
}) => {
    const [rows, setRows] = useState<{
        market: string;
        signal: string;
        pct: number;
    }[]>([]);

    const [status, setStatus] = useState('Tap scan');
    const [busy, setBusy] = useState(false);
    const [auto, setAuto] = useState(false);

    const [stake, setStake] = useState('0.35');
    const [ticks, setTicks] = useState('5');

    const [trading, setTrading] = useState<string | null>(null);

    const scan = useCallback(async () => {
        if (busy) return;

        setBusy(true);
        setStatus('Scanning all markets...');

        try {
            const results = await scanMarkets();

            setRows(results);

            if (results.length === 0) {
                setStatus('⚠️ No market data available. Try scanning again.');
            } else {
                setStatus(
                    `✅ Updated ${new Date().toLocaleTimeString()} — ${results.length} signals found`
                );
            }
        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Scanning failed'}`);
        } finally {
            setBusy(false);
        }
    }, [busy]);

    useEffect(() => {
        void scan();
        // Initial scan only
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!auto) return;

        const timer = setInterval(() => {
            void scan();
        }, 15000);

        return () => clearInterval(timer);
    }, [auto, scan]);

    const trade = async (r: {
        market: string;
        signal: string;
        pct: number;
    }) => {
        if (trading) return;

        const stakeValue = Number(stake);
        const tickValue = Number(ticks);

        if (!Number.isFinite(stakeValue) || stakeValue <= 0) {
            setStatus('❌ Enter a valid stake greater than zero.');
            return;
        }

        if (
            !Number.isInteger(tickValue) ||
            tickValue < 1
        ) {
            setStatus('❌ Duration must be a whole number of ticks.');
            return;
        }

        const symbol =
            MARKETS.find(m => m[1] === r.market)?.[0] || 'R_100';

        const signalMap: Record<
            string,
            [string, string | undefined]
        > = {
            'Over 2': ['DIGITOVER', '2'],
            'Under 7': ['DIGITUNDER', '7'],
            Even: ['DIGITEVEN', undefined],
            Odd: ['DIGITODD', undefined],
        };

        const contract = r.signal.startsWith('Differs ')
            ? [
                'DIGITDIFF',
                r.signal.replace('Differs ', ''),
            ] as [string, string]
            : signalMap[r.signal];

        if (!contract) {
            setStatus('❌ Unsupported signal type.');
            return;
        }

        const tradeKey = `${r.market}-${r.signal}`;

        setTrading(tradeKey);
        setStatus(`Buying ${r.market} ${r.signal}...`);

        try {
            const result = await buyContract(
                symbol,
                contract[0],
                stakeValue,
                tickValue,
                contract[1]
            );

            setStatus(
                `✅ Bought ${r.signal} on ${r.market} — Contract #${result.contract_id}`
            );
        } catch (e: any) {
            setStatus(
                `❌ ${e?.message || 'Trade failed. Check your login and account connection.'}`
            );
        } finally {
            setTrading(null);
        }
    };

    return (
        <div style={box}>
            <h2>{title}</h2>

            <p>{status}</p>

            <Num
                label="Stake"
                value={stake}
                set={setStake}
            />

            <Num
                label="Duration ticks"
                value={ticks}
                set={setTicks}
                step="1"
            />

            <label style={{ display: 'block', marginTop: 12 }}>
                <input
                    type="checkbox"
                    checked={auto}
                    onChange={e => setAuto(e.target.checked)}
                />{' '}
                Auto scan every 15 seconds
            </label>

            <div style={{ marginTop: 14 }}>
                {rows.slice(0, 20).map((r, i) => {
                    const tradeKey = `${r.market}-${r.signal}`;
                    const isTrading = trading === tradeKey;

                    return (
                        <div
                            key={`${r.market}-${r.signal}`}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                                padding: '10px 12px',
                                marginBottom: 8,
                                borderRadius: 10,
                                background:
                                    i < 3 ? '#052e16' : '#020617',
                                border: '1px solid #334155',
                                flexWrap: 'wrap',
                            }}
                        >
                            <span>
                                {i + 1}. {r.market}
                            </span>

                            <b>{r.signal}</b>

                            <span style={{ color: '#00e676' }}>
                                {r.pct.toFixed(1)}%
                            </span>

                            <button
                                disabled={trading !== null}
                                onClick={() => void trade(r)}
                                style={{
                                    background:
                                        trading !== null
                                            ? '#475569'
                                            : '#00c853',
                                    color: '#04150a',
                                    border: 0,
                                    borderRadius: 999,
                                    padding: '6px 12px',
                                    fontWeight: 900,
                                    cursor:
                                        trading !== null
                                            ? 'not-allowed'
                                            : 'pointer',
                                }}
                            >
                                {isTrading ? '⏳ Buying...' : 'Trade'}
                            </button>
                        </div>
                    );
                })}
            </div>

            <button
                style={btn}
                disabled={busy}
                onClick={() => void scan()}
            >
                {busy ? '⏳ SCANNING...' : '🔄 SCAN AGAIN'}
            </button>
        </div>
    );
};
const EntryScanner = () => {
    const pairs = [
        ['Over1 / Under8', '1', '8'],
        ['Over2 / Under7', '2', '7'],
        ['Over3 / Under6', '3', '6'],
    ];

    const [pair, setPair] = useState(0);
    const [depth, setDepth] = useState('3000');
    const [ticks, setTicks] = useState('5');
    const [best, setBest] = useState<any>(null);
    const [status, setStatus] = useState('Not scanned yet');
    const [busy, setBusy] = useState(false);
    const [buying, setBuying] = useState(false);
    const [stake, setStake] = useState('0.35');

    const scan = async () => {
        const scanDepth = Number(depth);

        if (!Number.isInteger(scanDepth) || scanDepth < 100 || scanDepth > 5000) {
            setStatus('❌ Scan depth must be between 100 and 5000.');
            return;
        }

        if (busy || buying) return;

        setBusy(true);
        setBest(null);
        setStatus('Scanning markets...');

        try {
            const [, over, under] = pairs[pair];
            let top: any = null;
            let scanned = 0;

            for (const [symbol, name] of MARKETS) {
                try {
                    const ds = await getDigits(symbol, scanDepth);

                    if (!ds || ds.length === 0) continue;

                    const overPct =
                        (ds.filter(d => d > Number(over)).length / ds.length) * 100;

                    const underPct =
                        (ds.filter(d => d < Number(under)).length / ds.length) * 100;

                    const candidate =
                        overPct >= underPct
                            ? {
                                  symbol,
                                  name,
                                  trade: `Over ${over}`,
                                  type: 'DIGITOVER',
                                  barrier: over,
                                  pct: overPct,
                              }
                            : {
                                  symbol,
                                  name,
                                  trade: `Under ${under}`,
                                  type: 'DIGITUNDER',
                                  barrier: under,
                                  pct: underPct,
                              };

                    scanned++;

                    if (!top || candidate.pct > top.pct) {
                        top = candidate;
                    }
                } catch (error) {
                    console.warn(`Entry Scanner: ${name} failed`, error);
                }
            }

            setBest(top);

            setStatus(
                top
                    ? `✅ Best: ${top.name} ${top.trade} ${top.pct.toFixed(1)}% | ${scanned} markets scanned`
                    : '❌ No market returned usable tick data.'
            );
        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Scanning failed.'}`);
        } finally {
            setBusy(false);
        }
    };

    const loadBot = async () => {
        if (!best) {
            setStatus('❌ Scan first to select a market.');
            return;
        }

        const amount = Number(stake);
        const duration = Number(ticks);

        if (!Number.isFinite(amount) || amount <= 0) {
            setStatus('❌ Enter a valid stake.');
            return;
        }

        if (!Number.isInteger(duration) || duration < 1 || duration > 1000) {
            setStatus('❌ Duration must be between 1 and 1000 ticks.');
            return;
        }

        if (buying || busy) return;

        setBuying(true);
        setStatus(`Buying ${best.name} ${best.trade}...`);

        try {
            const b = await buyContract(
                best.symbol,
                best.type,
                amount,
                duration,
                best.barrier
            );

            setStatus(`✅ Scanner Bot bought #${b.contract_id}`);
        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Failed. Login first.'}`);
        } finally {
            setBuying(false);
        }
    };

    const lightInp = {
        ...inp,
        background: '#fff',
        color: '#0f172a',
    };

    return (
        <div style={{ ...box, background: '#f8fafc', color: '#0f172a' }}>
            <h2>Entry Scanner</h2>

            <div
                style={{
                    background: 'linear-gradient(135deg,#082f49,#0e7490)',
                    color: '#fff',
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 14,
                }}
            >
                <small>✦ RECOVERY ENGINE</small>
                <h3>
                    Over {pairs[pair][1]} / Under {pairs[pair][2]} Scanner
                </h3>
                <p>
                    Scans available markets and compares historical digit
                    frequencies.
                </p>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                {pairs.map((p, i) => (
                    <button
                        key={p[0]}
                        disabled={busy || buying}
                        onClick={() => {
                            setPair(i);
                            setBest(null);
                            setStatus('Ready to scan.');
                        }}
                        style={{
                            flex: 1,
                            padding: 12,
                            borderRadius: 999,
                            border: '1px solid #cbd5e1',
                            cursor: 'pointer',
                            fontWeight: 800,
                            background:
                                pair === i
                                    ? 'linear-gradient(90deg,#2563eb,#38bdf8)'
                                    : '#fff',
                            color: pair === i ? '#fff' : '#0f172a',
                        }}
                    >
                        {p[0]}
                    </button>
                ))}
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                    <label>SCAN DEPTH</label>
                    <input
                        style={lightInp}
                        type="number"
                        min="100"
                        max="5000"
                        value={depth}
                        onChange={e => setDepth(e.target.value)}
                    />
                </div>

                <div style={{ flex: 1 }}>
                    <label>MODE</label>
                    <input
                        style={lightInp}
                        value={`O${pairs[pair][1]} / U${pairs[pair][2]}`}
                        readOnly
                    />
                </div>

                <div style={{ flex: 1 }}>
                    <label>DURATION (TICKS)</label>
                    <input
                        style={lightInp}
                        type="number"
                        min="1"
                        max="1000"
                        value={ticks}
                        onChange={e => setTicks(e.target.value)}
                    />
                </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                    <label>SELECTED MARKET</label>
                    <div
                        style={{
                            padding: 14,
                            border: '1px solid #cbd5e1',
                            borderRadius: 12,
                            margin: '6px 0 14px',
                        }}
                    >
                        {best
                            ? `${best.name} ${best.pct.toFixed(1)}%`
                            : 'Scan to find the best market'}
                    </div>
                </div>

                <div style={{ flex: 1 }}>
                    <label>TRADE TYPE</label>
                    <div
                        style={{
                            padding: 14,
                            border: '1px solid #cbd5e1',
                            borderRadius: 12,
                            margin: '6px 0 14px',
                        }}
                    >
                        {best ? best.trade : 'Waiting for scan'}
                    </div>
                </div>
            </div>

            <label>Stake (USD)</label>
            <input
                style={lightInp}
                type="number"
                min="0.01"
                step="0.01"
                value={stake}
                onChange={e => setStake(e.target.value)}
            />

            <p>🤖 {status}</p>

            <div style={{ display: 'flex', gap: 10 }}>
                <button
                    style={{
                        ...btn,
                        background: 'linear-gradient(90deg,#2563eb,#38bdf8)',
                        color: '#fff',
                    }}
                    disabled={busy || buying}
                    onClick={() => void scan()}
                >
                    {busy ? '⏳ Scanning...' : '⌕ Scan Markets'}
                </button>

                <button
                    style={{
                        ...btn,
                        background: '#fff',
                        border: '1px solid #cbd5e1',
                    }}
                    disabled={busy || buying || !best}
                    onClick={() => void loadBot()}
                >
                    {buying ? '⏳ Buying...' : '🤖 Load Scanner Bot'}
                </button>
            </div>
        </div>
    );
};
const AutoTrader = () => {
    const [stake, setStake] = useState('0.5');
    const [tp, setTp] = useState('5');
    const [sl, setSl] = useState('10');
    const [martingale, setMartingale] = useState('2');
    const [maxStake, setMaxStake] = useState('10');
    const [maxRuns, setMaxRuns] = useState('20');

    const [running, setRunning] = useState(false);
    const [status, setStatus] = useState('Ready to start');
    const [profit, setProfit] = useState(0);
    const [runs, setRuns] = useState(0);

    const stopRef = React.useRef(false);

    const run = async () => {
        const initialStake = Number(stake);
        const takeProfit = Number(tp);
        const stopLoss = Number(sl);
        const multiplier = Number(martingale);
        const stakeLimit = Number(maxStake);
        const tradeLimit = Number(maxRuns);

        if (
            !Number.isFinite(initialStake) ||
            initialStake <= 0 ||
            !Number.isFinite(takeProfit) ||
            takeProfit <= 0 ||
            !Number.isFinite(stopLoss) ||
            stopLoss <= 0 ||
            !Number.isFinite(multiplier) ||
            multiplier < 1 ||
            !Number.isFinite(stakeLimit) ||
            stakeLimit < initialStake ||
            !Number.isInteger(tradeLimit) ||
            tradeLimit < 1 ||
            tradeLimit > 1000
        ) {
            setStatus('❌ Check your trading settings.');
            return;
        }

        if (running) return;

        stopRef.current = false;
        setRunning(true);
        setProfit(0);
        setRuns(0);

        let total = 0;
        let currentStake = initialStake;
        let count = 0;

        try {
            while (!stopRef.current) {
                if (total >= takeProfit) {
                    setStatus(`🎯 Take Profit reached: $${total.toFixed(2)}`);
                    break;
                }

                if (total <= -stopLoss) {
                    setStatus(`🛑 Stop Loss reached: $${total.toFixed(2)}`);
                    break;
                }

                if (count >= tradeLimit) {
                    setStatus(`🏁 Maximum trades reached: ${count}`);
                    break;
                }

                if (currentStake > stakeLimit) {
                    setStatus(
                        `🛑 Maximum stake reached. Next stake would be $${currentStake.toFixed(2)}.`
                    );
                    break;
                }

                setStatus('🤖 Scanning Volatility and Jump markets...');

                let best: any = null;

                const markets = MARKETS.filter(
                    m =>
                        m[1].startsWith('Volatility') ||
                        m[1].startsWith('Jump')
                );

                for (const [symbol, name] of markets) {
                    if (stopRef.current) break;

                    try {
                        const ds = await getDigits(symbol, 500);

                        if (!ds || ds.length === 0) continue;

                        const over2 =
                            (ds.filter(d => d > 2).length / ds.length) * 100;

                        const under8 =
                            (ds.filter(d => d < 8).length / ds.length) * 100;

                        const candidate =
                            over2 >= under8
                                ? {
                                      symbol,
                                      name,
                                      signal: 'Over 2',
                                      type: 'DIGITOVER',
                                      barrier: '2',
                                      pct: over2,
                                  }
                                : {
                                      symbol,
                                      name,
                                      signal: 'Under 8',
                                      type: 'DIGITUNDER',
                                      barrier: '8',
                                      pct: under8,
                                  };

                        if (!best || candidate.pct > best.pct) {
                            best = candidate;
                        }
                    } catch (error) {
                        console.warn(`Pro AI: ${name} scan failed`, error);
                    }
                }

                if (stopRef.current) break;

                if (!best) {
                    setStatus('⚠️ No usable market data. Retrying...');
                    await sleep(3000);
                    continue;
                }

                setStatus(
                    `⚡ ${best.name} ${best.signal} ${best.pct.toFixed(1)}% | $${currentStake.toFixed(2)}`
                );

                const b = await buyContract(
                    best.symbol,
                    best.type,
                    Number(currentStake.toFixed(2)),
                    5,
                    best.barrier
                );

                count++;
                setRuns(count);

                setStatus(`⏳ Waiting for trade #${count} to settle...`);

                // Always wait for an open contract to settle.
                // Stopping must not turn an open trade into a false loss.
                const p = await waitProfit(b.contract_id);

                total += p;
                setProfit(total);

                if (p > 0) {
                    currentStake = initialStake;

                    setStatus(
                        `✅ Win +$${p.toFixed(2)} | Total $${total.toFixed(2)}`
                    );
                } else {
                    currentStake *= multiplier;

                    setStatus(
                        `❌ Result $${p.toFixed(2)} | Recovery stake $${currentStake.toFixed(2)}`
                    );
                }

                if (stopRef.current) {
                    setStatus(
                        `■ Stopped after open trade settled. Total: $${total.toFixed(2)}`
                    );
                    break;
                }

                if (total >= takeProfit) {
                    setStatus(`🎯 Take Profit reached: $${total.toFixed(2)}`);
                    break;
                }

                if (total <= -stopLoss) {
                    setStatus(`🛑 Stop Loss reached: $${total.toFixed(2)}`);
                    break;
                }

                if (count >= tradeLimit) {
                    setStatus(`🏁 Maximum trades reached: ${count}`);
                    break;
                }

                await sleep(1000);
            }

            if (stopRef.current && count === 0) {
                setStatus('■ Stopped. No trade was purchased.');
            }
        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Trading failed. Check your connection.'}`);
        } finally {
            setRunning(false);
        }
    };

    const field = (
        label: string,
        value: string,
        set: (v: string) => void
    ) => (
        <div style={{ flex: 1, minWidth: 120 }}>
            <label style={{ fontSize: 11, letterSpacing: 1 }}>
                {label}
            </label>
            <input
                style={inp}
                type="number"
                step="0.01"
                value={value}
                onChange={e => set(e.target.value)}
                disabled={running}
            />
        </div>
    );

    return (
        <div
            style={{
                ...box,
                background: '#020617',
                border: '1px solid #164e63',
            }}
        >
            <h2>
                🧠 Pro <span style={{ color: '#22d3ee' }}>AI</span>
            </h2>

            <p
                style={{
                    color: '#22d3ee',
                    letterSpacing: 2,
                    fontSize: 12,
                }}
            >
                SESSION SETTINGS
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {field('STAKE (USD)', stake, setStake)}
                {field('MARTINGALE', martingale, setMartingale)}
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {field('TAKE PROFIT (USD)', tp, setTp)}
                {field('STOP LOSS (USD)', sl, setSl)}
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {field('MAXIMUM STAKE (USD)', maxStake, setMaxStake)}
                {field('MAXIMUM TRADES', maxRuns, setMaxRuns)}
            </div>

            <div
                style={{
                    width: 170,
                    height: 170,
                    margin: '20px auto',
                    borderRadius: '50%',
                    border: '2px solid #22d3ee',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    boxShadow: '0 0 40px #0891b2',
                }}
            >
                <b style={{ fontSize: 22 }}>PRO AI</b>
                <span style={{ fontSize: 12 }}>
                    Volatility & Jump indices
                </span>
            </div>

            <p style={{ textAlign: 'center' }}>
                <b>{status}</b>
            </p>

            <p style={{ textAlign: 'center' }}>
                Runs: {runs} | Profit:{' '}
                <b
                    style={{
                        color: profit >= 0 ? '#00e676' : '#ff5252',
                    }}
                >
                    ${profit.toFixed(2)}
                </b>
            </p>

            {!running ? (
                <button
                    style={{
                        ...btn,
                        background: 'linear-gradient(90deg,#22d3ee,#5eead4)',
                    }}
                    onClick={() => void run()}
                >
                    Scan & Start
                </button>
            ) : (
                <button
                    style={{
                        ...btn,
                        background: '#ff1744',
                        color: '#fff',
                    }}
                    onClick={() => {
                        stopRef.current = true;
                        setStatus('Stopping after current trade...');
                    }}
                >
                    ■ STOP
                </button>
            )}
        </div>
    );
};
const JournalTool = () => {
    const [items, setItems] = useState<string[]>(() => {
        try {
            const saved = JSON.parse(
                localStorage.getItem('sk_journal') || '[]'
            );

            return Array.isArray(saved)
                ? saved.filter((item): item is string => typeof item === 'string')
                : [];
        } catch {
            return [];
        }
    });

    const clearJournal = () => {
        if (!confirm('Clear all journal records?')) return;

        localStorage.removeItem('sk_journal');
        setItems([]);
    };

    return (
        <div style={box}>
            <h2>📓 Trading Journal</h2>

            <p>
                Recorded trades: <b>{items.length}</b>
            </p>

            {items.length > 0 ? (
                <div
                    style={{
                        maxHeight: 500,
                        overflowY: 'auto',
                    }}
                >
                    {items.map((item, index) => (
                        <div
                            key={`${index}-${item}`}
                            style={{
                                padding: 12,
                                marginBottom: 8,
                                borderRadius: 8,
                                background: '#111827',
                                color: '#fff',
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {item}
                        </div>
                    ))}
                </div>
            ) : (
                <p>No trades recorded yet.</p>
            )}

            <button
                style={{
                    ...btn,
                    background: '#dc2626',
                    color: '#fff',
                }}
                disabled={items.length === 0}
                onClick={clearJournal}
            >
                🗑 CLEAR JOURNAL
            </button>
        </div>
    );
};
const HedgingTool = () => {
    const [symbol, setSymbol] = useState('R_100');
    const [pair, setPair] = useState('5,4');
    const [stake, setStake] = useState('1');
    const [ticks, setTicks] = useState('5');
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);

    const [over, under] = pair.split(',');

    const run = async () => {
        const amount = Number(stake);
        const duration = Number(ticks);

        if (!Number.isFinite(amount) || amount <= 0) {
            setStatus('❌ Enter a valid stake.');
            return;
        }

        if (!Number.isInteger(duration) || duration < 1 || duration > 1000) {
            setStatus('❌ Duration must be between 1 and 1000 ticks.');
            return;
        }

        if (busy) return;

        setBusy(true);
        setStatus('Executing both hedge legs...');

        let overId: number | undefined;
        let underId: number | undefined;

        try {
            const results = await Promise.allSettled([
                buyContract(
                    symbol,
                    'DIGITOVER',
                    amount,
                    duration,
                    over
                ),
                buyContract(
                    symbol,
                    'DIGITUNDER',
                    amount,
                    duration,
                    under
                ),
            ]);

            if (results[0].status === 'fulfilled') {
                overId = results[0].value.contract_id;
            }

            if (results[1].status === 'fulfilled') {
                underId = results[1].value.contract_id;
            }

            if (overId && underId) {
                setStatus(
                    `✅ Both legs purchased. Over ${over}: #${overId} | Under ${under}: #${underId}`
                );
            } else if (overId || underId) {
                setStatus(
                    `⚠️ Partial hedge. ${
                        overId ? `Over ${over}: #${overId}` : 'Over failed'
                    } | ${
                        underId ? `Under ${under}: #${underId}` : 'Under failed'
                    }. Check the open contract before retrying.`
                );
            } else {
                const errors = results
                    .filter(
                        (r): r is PromiseRejectedResult =>
                            r.status === 'rejected'
                    )
                    .map(r => r.reason?.message || 'Purchase failed');

                setStatus(`❌ Both purchases failed: ${errors.join('; ')}`);
            }
        } catch (e: any) {
            setStatus(`❌ ${e?.message || 'Hedge execution failed.'}`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div style={box}>
            <h2>🛡️ Hedging Tool</h2>

            <p>Execute two opposite digit contracts on the selected market.</p>

            <MarketSelect value={symbol} set={setSymbol} />

            <label>Strategy</label>

            <select
                style={inp}
                value={pair}
                onChange={e => setPair(e.target.value)}
                disabled={busy}
            >
                <option value="5,4">Over 5 / Under 4</option>
                <option value="4,5">Over 4 / Under 5</option>
                <option value="6,3">Over 6 / Under 3</option>
                <option value="3,6">Over 3 / Under 6</option>
                <option value="7,2">Over 7 / Under 2</option>
                <option value="2,7">Over 2 / Under 7</option>
            </select>

            <Num
                label="Stake per leg (USD)"
                value={stake}
                set={setStake}
            />

            <Num
                label="Duration (ticks)"
                value={ticks}
                set={setTicks}
                step="1"
            />

            <p>
                Stake per leg: ${Number(stake || 0).toFixed(2)}
                <br />
                Total stake: ${(Number(stake || 0) * 2).toFixed(2)}
            </p>

            {status && <p>{status}</p>}

            <button
                style={btn}
                disabled={busy}
                onClick={() => void run()}
            >
                {busy ? '⏳ EXECUTING...' : 'EXECUTE HEDGE'}
            </button>
        </div>
    );
};
const AppWrapper = observer(() => {
    const { connectionStatus } = useApiBase();

    const {
        dashboard,
        load_modal,
        run_panel,
        quick_strategy,
        summary_card,
        blockly_store,
    } = useStore();

    const { is_loading } = blockly_store;

    const {
        active_tab,
        active_tour,
        is_chart_modal_visible,
        is_trading_view_modal_visible,
        setActiveTab,
        setWebSocketState,
        setActiveTour,
        setTourDialogVisibility,
    } = dashboard;

    const { dashboard_strategies, onEntered } = load_modal;

    const {
        is_dialog_open,
        is_drawer_open,
        dialog_options,
        onCancelButtonClick,
        onCloseDialog,
        onOkButtonClick,
        stopBot,
    } = run_panel;

    const { is_open } = quick_strategy;

    const {
        cancel_button_text,
        ok_button_text,
        title,
        message,
        dismissable,
        is_closed_on_cancel,
    } = dialog_options as { [key: string]: string };

    const { clear } = summary_card;

    const { DASHBOARD } = DBOT_TABS;

    const BOT_BUILDER_TAB = 2;

    const init_render = React.useRef(true);

    const hash = [
        'dashboard',
        'free_bots',
        'bot_builder',
        'quick_bot',
        'speedbot',
        'analysis_tool',
        'scanner',
        'auto_trading',
        'bulk_trading',
        'hedging_tool',
        'trading_hub',
        'manual_trader',
        'signals',
        'chart',
        'copy_trading',
        'journal',
        'tutorials',
    ];

    const { isDesktop } = useDevice();

    const location = useLocation();

    const navigate = useNavigate();

    const [left_tab_shadow, setLeftTabShadow] = useState(false);

    const [right_tab_shadow, setRightTabShadow] = useState(false);

    const [botGroups, setBotGroups] = useState<TBotGroup[]>([]);

    const [premiumBotGroups, setPremiumBotGroups] = useState<TBotGroup[]>([]);

    const [bot_type, setBotType] = useState<'free' | 'premium'>('free');

    const [isWelcomeVisible, setIsWelcomeVisible] = useState(true);

    const [showSocials, setShowSocials] = useState(false);

    const [showAI, setShowAI] = useState(false);

    const [myBots, setMyBots] = useState<TBot[]>([]);

    const [uploadStatus, setUploadStatus] = useState('');

    const [adminToken, setAdminToken] = useState(
        localStorage.getItem('sk_admin') || ''
    );

    const [adminEmail, setAdminEmail] = useState('');

    const [adminPass, setAdminPass] = useState('');

    type TCopyEntry = {
        id: number;
        token: string;
        label: string;
        minStake: string;
        maxStake: string;
        active: boolean;
        status: {
            type: 'success' | 'error' | 'info';
            message: string;
        } | null;
    };

    const [copyEntries, setCopyEntries] = useState<TCopyEntry[]>([
        {
            id: 1,
            token: '',
            label: '',
            minStake: '',
            maxStake: '',
            active: false,
            status: null,
        },
    ]);

    const nextIdRef = React.useRef(2);

    const [tradeTypeModalState, setTradeTypeModalState] =
        useState(getModalState());

    // LOAD SHARED BOTS
    const loadSharedBots = useCallback(async () => {
        if (SUPABASE_URL.includes('YOURPROJECT')) return;

        try {
            const r = await fetch(
                `${SUPABASE_URL}/storage/v1/object/list/bots`,
                {
                    method: 'POST',
                    headers: {
                        apikey: SUPABASE_KEY,
                        Authorization: `Bearer ${SUPABASE_KEY}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        prefix: '',
                        limit: 100,
                        sortBy: {
                            column: 'name',
                            order: 'asc',
                        },
                    }),
                }
            );

            const files = await r.json();

            if (!Array.isArray(files)) return;

            const bots = await Promise.all(
                files
                    .filter((f: any) =>
                        f.name?.toLowerCase().endsWith('.xml')
                    )
                    .map(async (f: any) => ({
                        title: f.name
                            .replace(/\.xml$/i, '')
                            .replace(/_/g, ' '),
                        image: '',
                        filePath: f.name,
                        xmlContent: await (
                            await fetch(
                                `${SUPABASE_URL}/storage/v1/object/public/bots/${encodeURIComponent(
                                    f.name
                                )}`
                            )
                        ).text(),
                    }))
            );

            setMyBots(bots);
        } catch {
            // Keep the application running if shared bot storage is unavailable.
        }
    }, []);

    useEffect(() => {
        loadSharedBots();
    }, [loadSharedBots]);

    // ADMIN LOGIN
    const adminLogin = async () => {
        const r = await fetch(
            `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
            {
                method: 'POST',
                headers: {
                    apikey: SUPABASE_KEY,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: adminEmail.trim(),
                    password: adminPass,
                }),
            }
        );

        const d = await r.json();

        if (!d.access_token) {
            return alert(
                d.error_description ||
                    d.msg ||
                    d.message ||
                    'Login failed'
            );
        }

        localStorage.setItem('sk_admin', d.access_token);

        setAdminToken(d.access_token);

        setAdminPass('');

        setUploadStatus('✅ Admin logged in');
    };

    // ADMIN LOGOUT
    const adminLogout = () => {
        localStorage.removeItem('sk_admin');

        setAdminToken('');

        setUploadStatus('Logged out');
    };

    // UPLOAD BOT
    const uploadBot = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!adminToken) return alert('Admin login first');

        setUploadStatus('Uploading...');

        for (const f of Array.from(e.target.files || [])) {
            const name = f.name.replace(/\s+/g, '_');

            const r = await fetch(
                `${SUPABASE_URL}/storage/v1/object/bots/${encodeURIComponent(
                    name
                )}`,
                {
                    method: 'POST',
                    headers: {
                        apikey: SUPABASE_KEY,
                        Authorization: `Bearer ${adminToken}`,
                        'Content-Type': 'text/xml',
                        'x-upsert': 'true',
                    },
                    body: await f.text(),
                }
            );

            if (!r.ok) {
                alert(
                    `Upload failed: ${f.name} ${(await r.text()).slice(
                        0,
                        150
                    )}`
                );
            }
        }

        e.target.value = '';

        setUploadStatus('✅ Uploaded for all users');

        loadSharedBots();
    };

    // DELETE BOT
    const deleteBot = async (bot: TBot) => {
        if (!adminToken) return alert('Admin login first');

        if (!confirm(`Delete ${bot.title}?`)) return;

        const r = await fetch(
            `${SUPABASE_URL}/storage/v1/object/bots`,
            {
                method: 'DELETE',
                headers: {
                    apikey: SUPABASE_KEY,
                    Authorization: `Bearer ${adminToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    prefixes: [bot.filePath],
                }),
            }
        );

        if (!r.ok) {
            return alert(
                `Delete failed: ${(await r.text()).slice(0, 150)}`
            );
        }

        setMyBots(p =>
            p.filter(b => b.filePath !== bot.filePath)
        );

        setUploadStatus('🗑 Deleted');
    };

    // TRADE TYPE MODAL
    const getTradeTypeModalProps = () => {
        const { tradeTypeData } = tradeTypeModalState;

        return {
            is_visible: tradeTypeModalState.isVisible,
            trade_type_display_name:
                tradeTypeData?.displayName || '',
            current_trade_type: tradeTypeData?.currentTradeType
                ? `${tradeTypeData.currentTradeType.tradeTypeCategory}/${tradeTypeData.currentTradeType.tradeType}`
                : 'N/A',
            current_trade_type_display_name:
                tradeTypeData?.currentTradeTypeDisplayName || 'N/A',
            onConfirm: handleTradeTypeConfirm,
            onCancel: handleTradeTypeCancel,
        };
    };

    const tab_value = location.hash?.split('#')[1];

    const active_hash_tab = tab_value
        ? hash.indexOf(String(tab_value))
        : active_tab;

    // MODAL EFFECTS
    React.useEffect(() => {
        setModalStateChangeCallback(s =>
            setTradeTypeModalState(s)
        );
    }, [is_loading]);

    React.useEffect(() => {
        resetUrlParamProcessing();
    }, [location.search]);

    // TAB SHADOW EFFECTS
    React.useEffect(() => {
        const a = document.getElementById('id-dbot-dashboard');

        const b = document.getElementById('id-tutorials');

        if (!a || !b) return;

        const o1 = new window.IntersectionObserver(
            ([e]) => setLeftTabShadow(!e.isIntersecting),
            { threshold: 0.5 }
        );

        const o2 = new window.IntersectionObserver(
            ([e]) => setRightTabShadow(!e.isIntersecting),
            { threshold: 0.5 }
        );

        o1.observe(a);

        o2.observe(b);

        return () => {
            o1.disconnect();
            o2.disconnect();
        };
    }, [isWelcomeVisible]);

    // CONNECTION EFFECT
    React.useEffect(() => {
        if (
            connectionStatus !== CONNECTION_STATUS.OPENED &&
            document.getElementById('db-animation__stop-button')
        ) {
            clear();

            stopBot();

            api_base.setIsRunning(false);

            setWebSocketState(false);
        }
    }, [
        clear,
        connectionStatus,
        setWebSocketState,
        stopBot,
    ]);

    // BOT BUILDER EFFECT
    React.useEffect(() => {
        let poll: ReturnType<typeof setTimeout> | null = null;

        if (active_tab === BOT_BUILDER_TAB) {
            requestAnimationFrame(() => {
                disableUrlParameterApplication();

                setupTradeTypeChangeListener();

                const run = () =>
                    checkAndShowTradeTypeModal(
                        () => enableUrlParameterApplication(),
                        () => {}
                    );

                if (!blockly_store.is_loading) {
                    setTimeout(run, 500);
                } else {
                    let n = 0;

                    const check = () => {
                        if (!blockly_store.is_loading) {
                            run();
                        } else if (n++ < 10) {
                            poll = setTimeout(check, 500);
                        }
                    };

                    check();
                }
            });
        }

        return () => {
            if (poll) clearTimeout(poll);
        };
    }, [active_tab, is_loading]);

    // TAB NAVIGATION
    React.useEffect(() => {
        if (is_open) setTourDialogVisibility(false);

        if (init_render.current) {
            const t =
                active_hash_tab >= 0
                    ? Number(active_hash_tab)
                    : 0;

            setActiveTab(t);

            if (!isDesktop) handleTabChange(t);

            init_render.current = false;
        } else {
            navigate(
                `${window.location.search}#${hash[active_tab] || hash[0]}`
            );
        }

        if (active_tour !== '') setActiveTour('');

        const mainElement = document.querySelector('.main__container');

        if (active_tab === 16 && !isDesktop) {
            document.body.style.overflow = 'hidden';

            mainElement?.classList.add('no-scroll');
        } else {
            document.body.style.overflow = '';

            mainElement?.classList.remove('no-scroll');
        }
    }, [active_tab]);

    // BLOCKLY TRASHCAN POSITION
    React.useEffect(() => {
        const t = setTimeout(() => {
            if (
                active_tab === BOT_BUILDER_TAB &&
                Blockly?.derivWorkspace?.trashcan
            ) {
                const y = window.innerHeight - 250;

                const x = is_drawer_open
                    ? isDbotRTL()
                        ? 380
                        : window.innerWidth - 460
                    : isDbotRTL()
                      ? 20
                      : window.innerWidth - 100;

                Blockly.derivWorkspace.trashcan.setTrashcanPosition(
                    x,
                    y
                );
            }
        }, 100);

        return () => clearTimeout(t);
    }, [active_tab, is_drawer_open]);

    // WORKSPACE NAME
    useEffect(() => {
        if (dashboard_strategies.length > 0) {
            const t = setTimeout(() => updateWorkspaceName());

            return () => clearTimeout(t);
        }
    }, [dashboard_strategies, active_tab]);

    // LOAD FREE AND PREMIUM BOT GROUPS
    React.useEffect(() => {
        const loadGroups = async (
            groups: typeof FREE_BOT_GROUPS
        ): Promise<TBotGroup[]> => {
            const results = await Promise.all(
                groups.map(async group => {
                    const bots = (
                        await Promise.all(
                            group.files.map(async fileName => {
                                try {
                                    const r = await fetch(
                                        `${BOT_ASSET_PATH}${fileName}`
                                    );

                                    if (!r.ok) return null;

                                    return {
                                        title: fileName
                                            .replace(/\.xml$/i, '')
                                            .replace(/_/g, ' '),
                                        image: '',
                                        filePath: `${BOT_ASSET_PATH}${fileName}`,
                                        xmlContent: await r.text(),
                                    } as TBot;
                                } catch {
                                    return null;
                                }
                            })
                        )
                    ).filter(
                        (b): b is TBot => b !== null
                    );

                    return {
                        label: group.label,
                        bots,
                    };
                })
            );

            return results.filter(g => g.bots.length > 0);
        };

        loadGroups(FREE_BOT_GROUPS).then(setBotGroups);

        loadGroups(PREMIUM_BOT_GROUPS).then(
            setPremiumBotGroups
        );
    }, []);

    // LOAD SELECTED BOT INTO BOT BUILDER
    const handleBotClick = useCallback(
        async (bot: TBot) => {
            try {
                const workspace = window.Blockly?.derivWorkspace;

                if (!workspace) {
                    return alert(
                        'Workspace not ready. Please try again.'
                    );
                }

                await load({
                    block_string: bot.xmlContent,
                    file_name: bot.title,
                    workspace,
                    from: save_types.GOOGLE_DRIVE,
                    show_snackbar: true,
                    drop_event: null,
                    strategy_id: null,
                    showIncompatibleStrategyDialog: () =>
                        Promise.resolve(false),
                });

                setActiveTab(BOT_BUILDER_TAB);

                onEntered?.();
            } catch {
                alert('Failed to load bot. Please try again.');
            }
        },
        [setActiveTab, onEntered]
    );

    // QUICKBOT: LOAD CONFIGURATION INTO BOT BUILDER
    const handleQuickBotLoad = useCallback(
        async (config: any) => {
            try {
                const workspace = window.Blockly?.derivWorkspace;

                if (!workspace) {
                    throw new Error(
                        'Bot Builder workspace is not ready. Open Bot Builder and try again.'
                    );
                }

                const escapeXml = (value: any) =>
                    String(value ?? '').replace(
                        /[<>&'"]/g,
                        char =>
                            ({
                                '<': '&lt;',
                                '>': '&gt;',
                                '&': '&amp;',
                                "'": '&apos;',
                                '"': '&quot;',
                            })[char] || char
                    );

                const symbol = escapeXml(
                    config.symbol || 'R_100'
                );

                const duration = Math.max(
                    1,
                    Math.floor(Number(config.ticks) || 1)
                );

                const xml = `<?xml version="1.0" encoding="UTF-8"?>
<xml xmlns="https://developers.google.com/blockly/xml">
    <block type="trade_definition" x="100" y="100">
        <field name="MARKET_LIST">volidx</field>
        <field name="SUBMARKET_LIST">random</field>
        <field name="SYMBOL_LIST">${symbol}</field>
        <statement name="TRADE_OPTIONS">
            <block type="trade_definition_tradeoptions">
                <field name="DURATION_TYPE_LIST">ticks</field>
                <field name="DURATION_VALUE">${duration}</field>
                <field name="PREDICTION_VALUE">1</field>
            </block>
        </statement>
    </block>
</xml>`;

                await load({
                    block_string: xml,
                    file_name: 'SK MARKETS QuickBot',
                    workspace,
                    from: save_types.GOOGLE_DRIVE,
                    show_snackbar: true,
                    drop_event: null,
                    strategy_id: null,
                    showIncompatibleStrategyDialog: () =>
                        Promise.resolve(false),
                });

                setActiveTab(BOT_BUILDER_TAB);

                onEntered?.();
            } catch (error: any) {
                alert(
                    error?.message ||
                        'Failed to load QuickBot into Bot Builder.'
                );
            }
        },
        [setActiveTab, onEntered]
    );

    // COPY TRADING
    const updateEntry = (
        id: number,
        patch: Partial<TCopyEntry>
    ) =>
        setCopyEntries(p =>
            p.map(e =>
                e.id === id
                    ? { ...e, ...patch }
                    : e
            )
        );

    const handleAddToken = () =>
        setCopyEntries(p => [
            ...p,
            {
                id: nextIdRef.current++,
                token: '',
                label: '',
                minStake: '',
                maxStake: '',
                active: false,
                status: null,
            },
        ]);

    const handleRemoveEntry = async (
        entry: TCopyEntry
    ) => {
        if (entry.active) {
            try {
                await api_base.api?.send({
                    copy_stop: entry.token.trim(),
                });
            } catch {}
        }

        setCopyEntries(p =>
            p.filter(e => e.id !== entry.id)
        );
    };

    const handleToggleCopy = useCallback(
        async (entry: TCopyEntry) => {
            if (!entry.active) {
                if (!entry.token.trim()) {
                    return updateEntry(entry.id, {
                        status: {
                            type: 'error',
                            message: 'Enter a Read-Only token first.',
                        },
                    });
                }

                updateEntry(entry.id, {
                    status: {
                        type: 'info',
                        message: 'Connecting…',
                    },
                });

                try {
                    const req: any = {
                        copy_start: entry.token.trim(),
                    };

                    if (entry.minStake) {
                        req.min_trade_stake = Number(
                            entry.minStake
                        );
                    }

                    if (entry.maxStake) {
                        req.max_trade_stake = Number(
                            entry.maxStake
                        );
                    }

                    const res = await api_base.api?.send(req);

                    updateEntry(
                        entry.id,
                        res?.error
                            ? {
                                  status: {
                                      type: 'error',
                                      message: res.error.message,
                                  },
                              }
                            : {
                                  active: true,
                                  status: {
                                      type: 'success',
                                      message: '✅ Copying active',
                                  },
                              }
                    );
                } catch (err: any) {
                    updateEntry(entry.id, {
                        status: {
                            type: 'error',
                            message: err?.message || 'Error',
                        },
                    });
                }
            } else {
                updateEntry(entry.id, {
                    status: {
                        type: 'info',
                        message: 'Stopping…',
                    },
                });

                try {
                    const res = await api_base.api?.send({
                        copy_stop: entry.token.trim(),
                    });

                    updateEntry(
                        entry.id,
                        res?.error
                            ? {
                                  status: {
                                      type: 'error',
                                      message: res.error.message,
                                  },
                              }
                            : {
                                  active: false,
                                  status: {
                                      type: 'info',
                                      message: 'Stopped.',
                                  },
                              }
                    );
                } catch (err: any) {
                    updateEntry(entry.id, {
                        status: {
                            type: 'error',
                            message: err?.message || 'Error',
                        },
                    });
                }
            }
        },
        []
    );

    // TAB CHANGE
    const handleTabChange = React.useCallback(
        (tab_index: number) => {
            setActiveTab(tab_index);

            const el =
                TAB_IDS[tab_index] &&
                document.getElementById(
                    TAB_IDS[tab_index]
                );

            if (el) {
                setTimeout(() => {
                    el.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                        inline: 'center',
                    });
                }, 10);
            }
        },
        []
    );

    // DERIV LOGIN
    const handleLoginGeneration = async () => {
        const url = await generateOAuthURL();

        if (url) window.location.replace(url);
    };

    if (isWelcomeVisible) {
        return (
            <WelcomeScreen
                onContinue={() =>
                    setIsWelcomeVisible(false)
                }
            />
        );
    }

    const shownGroups =
        bot_type === 'free'
            ? botGroups
            : premiumBotGroups;

    return (
        <React.Fragment>
            {/* SOCIAL LINKS */}
            <div
                style={{
                    display: 'flex',
                    gap: 8,
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'fixed',
                    top: 6,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 10000,
                }}
            >
                <button
                    onClick={() =>
                        setShowSocials(!showSocials)
                    }
                    style={{
                        padding: '6px 14px',
                        borderRadius: 999,
                        background: '#00c853',
                        color: '#04150a',
                        border: 0,
                        fontWeight: 900,
                        cursor: 'pointer',
                    }}
                >
                    Socials ▾
                </button>

                {showSocials &&
                    SOCIAL_LINKS.map(s => (
                        <a
                            key={s.label}
                            href={s.href}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                                padding: '6px 12px',
                                borderRadius: 999,
                                background: '#111827',
                                color: '#fff',
                                textDecoration: 'none',
                                fontSize: 13,
                                fontWeight: 700,
                            }}
                        >
                            {s.label}
                        </a>
                    ))}
            </div>

            {/* AI BUTTON */}
            <button
                onClick={() => setShowAI(true)}
                style={{
                    position: 'fixed',
                    bottom: 18,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 10001,
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    border: 0,
                    background:
                        'linear-gradient(135deg,#a855f7,#6366f1)',
                    color: '#fff',
                    fontSize: 22,
                    fontWeight: 900,
                    cursor: 'pointer',
                    boxShadow: '0 0 24px #a855f7',
                }}
            >
                AI
            </button>

            {/* AI SCANNER MODAL */}
            {showAI && (
                <div
                    onClick={() => setShowAI(false)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 10002,
                        background: 'rgba(0,0,0,0.85)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 16,
                    }}
                >
                    <div
                        onClick={event =>
                            event.stopPropagation()
                        }
                        style={{
                            width: 'min(560px,100%)',
                            background: '#020617',
                            color: '#fff',
                            border: '1px solid #164e63',
                            borderRadius: 16,
                            padding: 20,
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}
                        >
                            <h2>🧠 AI Scanner</h2>

                            <button
                                onClick={() =>
                                    setShowAI(false)
                                }
                                style={{
                                    background: 'none',
                                    border: 0,
                                    color: '#fff',
                                    fontSize: 22,
                                    cursor: 'pointer',
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        <div
                            onClick={() => {
                                setShowAI(false);
                                handleTabChange(6);
                            }}
                            style={{
                                border: '1px solid #334155',
                                borderRadius: 12,
                                padding: 16,
                                marginBottom: 12,
                                cursor: 'pointer',
                            }}
                        >
                            <small>01 · ENTRY</small>
                            <h3>Entry Scanner</h3>
                            <p>
                                Find the market. Load the settings
                                into your bot.
                            </p>
                        </div>

                        <div
                            onClick={() => {
                                setShowAI(false);
                                handleTabChange(7);
                            }}
                            style={{
                                border: '1px solid #b45309',
                                borderRadius: 12,
                                padding: 16,
                                cursor: 'pointer',
                            }}
                        >
                            <small>02 · PRO</small>
                            <h3>Pro AI</h3>
                            <p>
                                Auto trading with smart recovery
                                selection.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* MAIN APPLICATION */}
            <div className="main">
                <div
                    className={classNames(
                        'main__container',
                        {
                            'main__container--active':
                                active_tour &&
                                active_tab === DASHBOARD &&
                                !isDesktop,
                        }
                    )}
                >
                    <div>
                        {!isDesktop && left_tab_shadow && (
                            <span className="tabs-shadow tabs-shadow--left" />
                        )}

                        <Tabs
                            active_index={active_tab}
                            className="main__tabs"
                            onTabItemClick={handleTabChange}
                            top
                        >
                            {/* DASHBOARD */}
                            <div
                                label={
                                    <>
                                        <DashboardIcon />
                                        <Localize i18n_default_text="Dashboard" />
                                    </>
                                }
                                id="id-dbot-dashboard"
                            >
                                <Dashboard
                                    handleTabChange={handleTabChange}
                                />
                            </div>

                            {/* FREE AND PREMIUM BOTS */}
                            <div
                                label={
                                    <>
                                        <FreeBotsIcon />
                                        <Localize i18n_default_text="Free Bots" />
                                    </>
                                }
                                id="id-free-bots"
                            >
                                <div className="free-bots">
                                    <h2 className="free-bots__heading">
                                        <Localize i18n_default_text="Bots" />
                                    </h2>

                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: 10,
                                            justifyContent: 'center',
                                            margin: '16px 0 24px',
                                            flexWrap: 'wrap',
                                        }}
                                    >
                                        <button
                                            onClick={() =>
                                                setBotType('free')
                                            }
                                            style={{
                                                padding: '12px 28px',
                                                borderRadius: 999,
                                                border: '1px solid #00c853',
                                                cursor: 'pointer',
                                                fontWeight: 900,
                                                background:
                                                    bot_type === 'free'
                                                        ? '#00c853'
                                                        : 'transparent',
                                                color:
                                                    bot_type === 'free'
                                                        ? '#04150a'
                                                        : '#00e676',
                                            }}
                                        >
                                            Free Bots
                                        </button>

                                        <button
                                            onClick={() =>
                                                setBotType('premium')
                                            }
                                            style={{
                                                padding: '12px 28px',
                                                borderRadius: 999,
                                                border: '1px solid #f5c518',
                                                cursor: 'pointer',
                                                fontWeight: 900,
                                                background:
                                                    bot_type === 'premium'
                                                        ? '#f5c518'
                                                        : 'transparent',
                                                color:
                                                    bot_type === 'premium'
                                                        ? '#1a1400'
                                                        : '#f5c518',
                                            }}
                                        >
                                            Premium Bots
                                        </button>
                                    </div>

                                    <div className="free-bots__content-wrapper">
                                        {!!myBots.length && (
                                            <div className="free-bots__group">
                                                <h3 className="free-bots__group-label">
                                                    Shared Bots
                                                </h3>

                                                <ul className="free-bots__content">
                                                    {myBots.map(bot => (
                                                        <li
                                                            className="free-bot"
                                                            key={bot.filePath}
                                                            onClick={() =>
                                                                handleBotClick(
                                                                    bot
                                                                )
                                                            }
                                                        >
                                                            <div className="free-bot__details">
                                                                <h3 className="free-bot__title">
                                                                    {bot.title}
                                                                </h3>

                                                                <div className="free-bot__description">
                                                                    Uploaded bot
                                                                </div>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {shownGroups.length ? (
                                            shownGroups.map(group => (
                                                <div
                                                    className="free-bots__group"
                                                    key={group.label}
                                                >
                                                    <h3 className="free-bots__group-label">
                                                        {group.label}
                                                    </h3>

                                                    <ul className="free-bots__content">
                                                        {group.bots.map(bot => (
                                                            <li
                                                                className="free-bot"
                                                                key={bot.filePath}
                                                                onClick={() =>
                                                                    handleBotClick(
                                                                        bot
                                                                    )
                                                                }
                                                            >
                                                                <div className="free-bot__details">
                                                                    <h3 className="free-bot__title">
                                                                        {bot.title}
                                                                    </h3>

                                                                    <div className="free-bot__description">
                                                                        <Localize i18n_default_text="Quick-load XML" />
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="free-bots__empty">
                                                Loading bots…
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* BOT BUILDER */}
                            <div
                                label={
                                    <>
                                        <BotBuilderIcon />
                                        <Localize i18n_default_text="Bot Builder" />
                                    </>
                                }
                                id="id-bot-builder"
                            />

                            {/* QUICK BOT */}
                            <div
                                label={
                                    <>
                                        <QuickBotIcon />
                                        <Localize i18n_default_text="Quick Bot" />
                                    </>
                                }
                                id="id-quick-bot"
                            >
                                <QuickBot
                                    onLoadToBuilder={handleQuickBotLoad}
                                />
                            </div>

                            {/* SPEEDBOT */}
                            <div
                                label={
                                    <>
                                        <QuickBotIcon />
                                        <Localize i18n_default_text="Speedbot" />
                                    </>
                                }
                                id="id-speedbot"
                            >
                                <SpeedBot />
                            </div>

                            {/* ANALYSIS TOOL */}
                            <div
                                label={
                                    <>
                                        <AnalysisToolIcon />
                                        <Localize i18n_default_text="Analysis Tool" />
                                    </>
                                }
                                id="id-analysis-tool"
                            >
                                <DigitAnalysis />
                            </div>

                            {/* AI SCANNER */}
                            <div
                                label={
                                    <>
                                        <AnalysisToolIcon />
                                        <Localize i18n_default_text="AI Scanner" />
                                    </>
                                }
                                id="id-scanner"
                            >
                                <EntryScanner />
                            </div>

                            {/* PRO AI */}
                            <div
                                label={
                                    <>
                                        <QuickBotIcon />
                                        <Localize i18n_default_text="Pro AI" />
                                    </>
                                }
                                id="id-auto-trading"
                            >
                                <AutoTrader />
                            </div>

                            {/* BULK TRADING */}
                            <div
                                label={
                                    <>
                                        <BulkTradingIcon />
                                        <Localize i18n_default_text="Bulk Trading" />
                                    </>
                                }
                                id="id-bulk-trading"
                            >
                                <BulkTrader />
                            </div>

                            {/* HEDGING TOOL */}
                            <div
                                label={
                                    <>
                                        <HedgingIcon />
                                        <Localize i18n_default_text="Hedging Tool" />
                                    </>
                                }
                                id="id-hedging-tool"
                            >
                                <HedgingTool />
                            </div>

                            {/* TRADING HUB */}
                            <div
                                label={
                                    <>
                                        <TradingHubIcon />
                                        <Localize i18n_default_text="Trading Hub" />
                                    </>
                                }
                                id="id-trading-hub"
                            >
                                <div className="dashboard__chart-wrapper">
                                    <iframe
                                        src="https://mekop.netlify.app"
                                        width="100%"
                                        height={600}
                                        title="Trading Hub"
                                        frameBorder={0}
                                        style={{ border: 'none' }}
                                    />
                                </div>
                            </div>

                            {/* MANUAL TRADER */}
                            <div
                                label={
                                    <>
                                        <DTraderIcon />
                                        <Localize i18n_default_text="Manual Trader" />
                                    </>
                                }
                                id="id-dtrader"
                            >
                                <div
                                    style={{
                                        width: '100%',
                                        height: 'calc(100vh - 56px)',
                                        overflow: 'hidden',
                                        position: 'relative',
                                    }}
                                >
                                    <iframe
                                        src="https://ddtrader.netlify.app/"
                                        width="100%"
                                        style={{
                                            border: 'none',
                                            display: 'block',
                                            position: 'absolute',
                                            top: '-60px',
                                            left: 0,
                                            height: 'calc(100% + 60px)',
                                        }}
                                        title="Manual Trader"
                                        frameBorder={0}
                                        allow="clipboard-read; clipboard-write"
                                    />
                                </div>
                            </div>

                            {/* SIGNALS */}
                            <div
                                label={
                                    <>
                                        <SignalsIcon />
                                        <Localize i18n_default_text="Signals" />
                                    </>
                                }
                                id="id-signals"
                            >
                                <ScannerTool title="📡 Signals" />
                            </div>

                            {/* CHARTS */}
                            <div
                                label={
                                    <>
                                        <ChartsIcon />
                                        <Localize i18n_default_text="Charts" />
                                    </>
                                }
                                id={
                                    is_chart_modal_visible ||
                                    is_trading_view_modal_visible
                                        ? 'id-charts--disabled'
                                        : 'id-charts'
                                }
                            >
                                <Suspense
                                    fallback={
                                        <ChunkLoader
                                            message={localize(
                                                'Please wait, loading chart...'
                                            )}
                                        />
                                    }
                                >
                                    <ChartWrapper
                                        show_digits_stats={false}
                                    />
                                </Suspense>
                            </div>

                            {/* COPY TRADING */}
                            <div
                                label={
                                    <>
                                        <CopyTradingIcon />
                                        <Localize i18n_default_text="Copy Trading" />
                                    </>
                                }
                                id="id-copy-trading"
                            >
                                <div className="copy-trading">
                                    <div className="copy-trading__header">
                                        <div>
                                            <h2 className="copy-trading__heading">
                                                Copy Trading
                                            </h2>

                                            <p className="copy-trading__description">
                                                Login Real to copy Demo trader
                                                to Real. Set min/max stake to
                                                control size.
                                            </p>
                                        </div>

                                        <button
                                            className="copy-trading__add-btn"
                                            onClick={handleAddToken}
                                        >
                                            + Add Trader
                                        </button>
                                    </div>

                                    <div className="copy-trading__entries">
                                        {copyEntries.map(
                                            (entry, idx) => (
                                                <div
                                                    key={entry.id}
                                                    className={`copy-trading__entry ${
                                                        entry.active
                                                            ? 'copy-trading__entry--active'
                                                            : ''
                                                    }`}
                                                >
                                                    <div className="copy-trading__entry-header">
                                                        <span className="copy-trading__entry-num">
                                                            Trader {idx + 1}
                                                        </span>

                                                        {entry.active && (
                                                            <span className="copy-trading__live-dot" />
                                                        )}

                                                        {copyEntries.length >
                                                            1 && (
                                                            <button
                                                                className="copy-trading__remove-btn"
                                                                onClick={() =>
                                                                    handleRemoveEntry(
                                                                        entry
                                                                    )
                                                                }
                                                            >
                                                                ✕
                                                            </button>
                                                        )}
                                                    </div>

                                                    <input
                                                        className="copy-trading__token-input"
                                                        type="password"
                                                        placeholder="Read-Only API token"
                                                        value={entry.token}
                                                        onChange={e =>
                                                            updateEntry(
                                                                entry.id,
                                                                {
                                                                    token: e
                                                                        .target
                                                                        .value,
                                                                }
                                                            )
                                                        }
                                                        disabled={
                                                            entry.active
                                                        }
                                                        autoComplete="off"
                                                    />

                                                    <input
                                                        className="copy-trading__label-input"
                                                        type="text"
                                                        placeholder="Label (optional)"
                                                        value={entry.label}
                                                        onChange={e =>
                                                            updateEntry(
                                                                entry.id,
                                                                {
                                                                    label: e
                                                                        .target
                                                                        .value,
                                                                }
                                                            )
                                                        }
                                                        disabled={
                                                            entry.active
                                                        }
                                                    />

                                                    <input
                                                        className="copy-trading__label-input"
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        placeholder="Min stake (optional)"
                                                        value={entry.minStake}
                                                        onChange={e =>
                                                            updateEntry(
                                                                entry.id,
                                                                {
                                                                    minStake:
                                                                        e.target
                                                                            .value,
                                                                }
                                                            )
                                                        }
                                                        disabled={
                                                            entry.active
                                                        }
                                                    />

                                                    <input
                                                        className="copy-trading__label-input"
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        placeholder="Max stake (optional)"
                                                        value={entry.maxStake}
                                                        onChange={e =>
                                                            updateEntry(
                                                                entry.id,
                                                                {
                                                                    maxStake:
                                                                        e.target
                                                                            .value,
                                                                }
                                                            )
                                                        }
                                                        disabled={
                                                            entry.active
                                                        }
                                                    />

                                                    <div className="copy-trading__entry-footer">
                                                        {entry.status && (
                                                            <span
                                                                className={`copy-trading__status copy-trading__status--${entry.status.type}`}
                                                            >
                                                                {
                                                                    entry.status
                                                                        .message
                                                                }
                                                            </span>
                                                        )}

                                                        <button
                                                            className={`copy-trading__action-btn ${
                                                                entry.active
                                                                    ? 'copy-trading__action-btn--stop'
                                                                    : 'copy-trading__action-btn--start'
                                                            }`}
                                                            onClick={() =>
                                                                handleToggleCopy(
                                                                    entry
                                                                )
                                                            }
                                                            disabled={
                                                                !entry.token.trim() &&
                                                                !entry.active
                                                            }
                                                        >
                                                            {entry.active
                                                                ? 'Stop'
                                                                : 'Start Copying'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* JOURNAL */}
                            <div
                                label={
                                    <>
                                        <SignalsIcon />
                                        <Localize i18n_default_text="Journal" />
                                    </>
                                }
                                id="id-journal"
                            >
                                <JournalTool />
                            </div>

                            {/* TUTORIALS */}
                            <div
                                label={
                                    <>
                                        <TutorialsIcon />
                                        <Localize i18n_default_text="Tutorials" />
                                    </>
                                }
                                id="id-tutorials"
                            >
                                <div className="tutorials-wrapper">
                                    <Suspense
                                        fallback={
                                            <ChunkLoader
                                                message={localize(
                                                    'Please wait, loading tutorials...'
                                                )}
                                            />
                                        }
                                    >
                                        <Tutorial
                                            handleTabChange={
                                                handleTabChange
                                            }
                                        />
                                    </Suspense>
                                </div>
                            </div>
                        </Tabs>

                        {!isDesktop && right_tab_shadow && (
                            <span className="tabs-shadow tabs-shadow--right" />
                        )}
                    </div>
                </div>
            </div>

            {/* DESKTOP CONTROLS */}
            <DesktopWrapper>
                <div
                    className="main__run-strategy-wrapper"
                    style={{ top: '110px' }}
                >
                    <RunStrategy />
                    <RunPanel />
                </div>

                <ChartModal />

                <TradingViewModal />
            </DesktopWrapper>

            {/* MOBILE CONTROLS */}
            <MobileWrapper>
                {!is_open && <RunPanel />}
            </MobileWrapper>

            {/* GENERAL DIALOG */}
            <Dialog
                cancel_button_text={
                    cancel_button_text || localize('Cancel')
                }
                className="dc-dialog__wrapper--fixed"
                confirm_button_text={
                    ok_button_text || localize('Ok')
                }
                has_close_icon
                is_mobile_full_width={false}
                is_visible={is_dialog_open}
                onCancel={onCancelButtonClick}
                onClose={onCloseDialog}
                onConfirm={
                    onOkButtonClick || onCloseDialog
                }
                portal_element_id="modal_root"
                title={title}
                login={handleLoginGeneration}
                dismissable={dismissable}
                is_closed_on_cancel={is_closed_on_cancel}
            >
                {message}
            </Dialog>

            {/* TRADE TYPE CONFIRMATION */}
            {(() => {
                const p = getTradeTypeModalProps();

                return (
                    <TradeTypeConfirmationModal
                        is_visible={p.is_visible}
                        trade_type_display_name={
                            p.trade_type_display_name
                        }
                        current_trade_type={
                            p.current_trade_type
                        }
                        current_trade_type_display_name={
                            p.current_trade_type_display_name
                        }
                        onConfirm={p.onConfirm}
                        onCancel={p.onCancel}
                    />
                );
            })()}
        </React.Fragment>
    );
});

export default AppWrapper;
