import React from 'react';
import { observer } from 'mobx-react-lite';
import GoogleDrive from '@/components/load-modal/google-drive';
import Dialog from '@/components/shared_ui/dialog';
import MobileFullPageModal from '@/components/shared_ui/mobile-full-page-modal';
import { DBOT_TABS } from '@/constants/bot-contents';
import { useStore } from '@/hooks/useStore';
import { localize } from '@deriv-com/translations';
import { useDevice } from '@deriv-com/ui';
import DashboardBotList from './bot-list/dashboard-bot-list';

type TCardProps = {
    has_dashboard_strategies: boolean;
    is_mobile: boolean;
};

const Cards = observer(({ is_mobile }: TCardProps) => {
    const { dashboard, load_modal, quick_strategy } = useStore();
    const { toggleLoadModal, setActiveTabIndex } = load_modal;
    const { isDesktop } = useDevice();
    const { onCloseDialog, dialog_options, is_dialog_open, setActiveTab, setPreviewOnPopup } = dashboard;
    const { setFormVisibility } = quick_strategy;

    const cards = [
        {
            num: '01',
            title: 'Load Bot',
            desc: 'Import XML bot from your device and start trading.',
            btn: 'Open Loader →',
            callback: () => {
                toggleLoadModal();
                setActiveTabIndex(is_mobile ? 0 : 1);
                setActiveTab(DBOT_TABS.BOT_BUILDER);
            },
        },
        {
            num: '02',
            title: 'Premium Bots',
            desc: 'Ready-made quick strategies. Set stake and run.',
            btn: 'Open Strategies →',
            callback: () => {
                setActiveTab(DBOT_TABS.BOT_BUILDER);
                setFormVisibility(true);
            },
        },
        {
            num: '03',
            title: 'Speed Bot',
            desc: 'Build your own bot fast in Bot Builder.',
            btn: 'Open Builder →',
            callback: () => setActiveTab(DBOT_TABS.BOT_BUILDER),
        },
        {
            num: '04',
            title: 'Google Drive',
            desc: 'Load your saved bots from Google Drive.',
            btn: 'Open Drive →',
            callback: () => {
                toggleLoadModal();
                setActiveTabIndex(isDesktop ? 2 : 1);
                setActiveTab(DBOT_TABS.BOT_BUILDER);
            },
        },
    ];

    return (
        <div style={{ display: 'block', width: '100%' }}>
            <style>{`.sk-card{transition:.25s}.sk-card:hover{transform:translateY(-6px);border-color:#00c853!important;box-shadow:0 18px 40px rgba(0,200,83,.25)}`}</style>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '16px', width: '100%' }}>
                {cards.map(card => (
                    <div
                        key={card.num}
                        className='sk-card'
                        onClick={card.callback}
                        style={{ background: 'linear-gradient(160deg,#0a1a2f,#07111e)', border: '1px solid rgba(255,255,255,.12)', borderRadius: '18px', padding: '24px', cursor: 'pointer', color: '#fff', textAlign: 'left', boxSizing: 'border-box' }}
                    >
                        <div style={{ color: '#00e676', fontWeight: 900, fontSize: '14px', letterSpacing: '2px' }}>{card.num}</div>
                        <h3 style={{ fontSize: '24px', fontWeight: 900, margin: '14px 0 10px', color: '#fff' }}>{card.title}</h3>
                        <p style={{ color: '#cbd5e1', lineHeight: 1.5, minHeight: '48px', margin: 0 }}>{card.desc}</p>
                        <span style={{ color: '#00e676', fontWeight: 800, display: 'block', marginTop: '16px' }}>{card.btn}</span>
                    </div>
                ))}
            </div>

            {!isDesktop ? (
                <Dialog title={dialog_options.title} is_visible={is_dialog_open} onCancel={onCloseDialog} is_mobile_full_width className='dc-dialog__wrapper--google-drive' has_close_icon>
                    <GoogleDrive />
                </Dialog>
            ) : (
                <MobileFullPageModal
                    is_modal_open={is_dialog_open}
                    className='load-strategy__wrapper'
                    header={localize('Load strategy')}
                    onClickClose={() => {
                        setPreviewOnPopup(false);
                        onCloseDialog();
                    }}
                    height_offset='80px'
                >
                    <div label='Google Drive' className='google-drive-label'>
                        <GoogleDrive />
                    </div>
                </MobileFullPageModal>
            )}
            <DashboardBotList />
        </div>
    );
});

export default Cards;
