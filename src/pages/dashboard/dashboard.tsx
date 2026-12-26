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
    const { client } = useStore();
    const { isDesktop, isTablet } = useDevice();
    const loginid = (client as any)?.loginid || 'Trader';

    const hour = new Date().getHours();
    const greeting =
        hour >= 5 && hour < 12
            ? 'Good morning'
            : hour >= 12 && hour < 17
              ? 'Good afternoon'
              : hour >= 17 && hour < 21
                ? 'Good evening'
                : 'Good night';

    const quotes = [
        'Discipline first. Profit follows.',
        'Trade the plan. Trust the process.',
        'Small stake, smart entries, steady growth.',
        'Patience pays more than prediction.',
        'Risk managed is profit protected.',
        'Consistency beats luck every time.',
        'Stay calm. Let the market come to you.',
    ];
    const quote = quotes[new Date().getDay()];

    return (
        <div style={{ display: 'block', width: '100%', boxSizing: 'border-box', background: 'radial-gradient(circle at 80% 10%, rgba(0,200,83,.25), transparent 35%), #050b14', minHeight: '100%', color: '#fff', padding: '24px 16px' }}>
            <div style={{ display: 'block', width: '100%', maxWidth: '1100px', margin: '0 auto', textAlign: 'left' }}>
                {client.is_logged_in && (
                    <Announcements is_mobile={!isDesktop} is_tablet={isTablet} handleTabChange={handleTabChange} />
                )}
                <p style={{ display: 'block', color: '#00e676', fontWeight: 800, letterSpacing: '2px', margin: '24px 0 8px' }}>SK MARKETS</p>
                <h2 style={{ display: 'block', fontSize: 'clamp(28px,5vw,48px)', fontWeight: 900, margin: '0 0 10px', color: '#fff', lineHeight: 1.1 }}>
                    {greeting}, <span style={{ color: '#00c853' }}>{loginid}</span>
                </h2>
                <p style={{ display: 'block', color: '#cbd5e1', fontSize: '17px', margin: '0 0 28px' }}>
                    “{quote}”
                </p>
                <Cards has_dashboard_strategies={false} is_mobile={!isDesktop} />
            </div>
        </div>
    );
});

export default DashboardComponent;
