import React from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import { useDevice } from '@deriv-com/ui';
import Announcements from './announcements';
import Cards from './cards';

type TMobileIconGuide = {
    handleTabChange: (active_number: number) => void;
};

const DashboardComponent = observer(({ handleTabChange }: TMobileIconGuide) => {
    const { dashboard, client } = useStore();
    const { isDesktop, isTablet } = useDevice();
    const loginid = (client as any)?.loginid || 'Trader';
    void dashboard;

    return (
        <div className='tab__dashboard' style={{ background: 'radial-gradient(circle at 80% 10%, rgba(0,200,83,.25), transparent 35%), #050b14', minHeight: '100%', color: '#fff', padding: '24px 16px' }}>
            <div className='tab__dashboard__content' style={{ maxWidth: '1100px', margin: '0 auto' }}>
                {client.is_logged_in && (
                    <Announcements is_mobile={!isDesktop} is_tablet={isTablet} handleTabChange={handleTabChange} />
                )}
                <p style={{ color: '#00e676', fontWeight: 800, letterSpacing: '2px', margin: '24px 0 8px' }}>SK MARKETS</p>
                <h2 style={{ fontSize: 'clamp(28px,5vw,48px)', fontWeight: 900, margin: '0 0 10px', color: '#fff' }}>
                    Hello, <span style={{ color: '#00c853' }}>{loginid}</span>
                </h2>
                <p style={{ color: '#cbd5e1', fontSize: '17px', margin: '0 0 28px' }}>
                    “Discipline first. Profit follows.”
                </p>
                <Cards has_dashboard_strategies={false} is_mobile={!isDesktop} />
            </div>
        </div>
    );
});

export default DashboardComponent;
