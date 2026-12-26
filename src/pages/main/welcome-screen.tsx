import React, { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import { Localize } from '@deriv-com/translations';
import './welcome-screen.scss';

type TWelcomeScreenProps = {
    onContinue: () => void;
};

const WelcomeScreen: React.FC<TWelcomeScreenProps> = observer(({ onContinue }) => {
    const { client } = useStore();

    useEffect(() => {
        if (client.is_logged_in) {
            onContinue();
        }
    }, [client.is_logged_in, onContinue]);

    if (client.is_logged_in) return null;

    return (
        <main className='welcome-screen'>
            <div className='welcome-screen__content'>
                <h1 style={{ color: '#ffffff', fontWeight: 900, letterSpacing: '-1px' }}>
                    Welcome to <span style={{ color: '#00c853' }}>SK Markets</span>
                </h1>
                <p>
                    <Localize i18n_default_text='XML Bots, Pro AI, Bulk Trader, Dual Edge, Copy Trading. Stake in KSh.' />
                </p>
                <div className='welcome-screen__features'>
                    <div><strong>24/7</strong><span>Synthetic markets</span></div>
                    <div><strong>NO-CODE</strong><span>Bot building</span></div>
                    <div><strong>LIVE</strong><span>Tick analysis</span></div>
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px' }}>
                    <button
                        type='button'
                        onClick={onContinue}
                        style={{ background: '#00b140', color: '#fff', border: 'none', padding: '14px 28px', borderRadius: '10px', fontSize: '16px', fontWeight: 800, cursor: 'pointer' }}
                    >
                        Log In and Trade &gt;
                    </button>
                    <a
                        href='https://t.deriv.link?t=SKUWPJA83Q4S'
                        target='_blank'
                        rel='noopener noreferrer'
                        style={{ background: '#ffffff', color: '#050b14', padding: '14px 28px', borderRadius: '10px', fontSize: '16px', fontWeight: 800, textDecoration: 'none', display: 'inline-block' }}
                    >
                        Create Free Account
                    </a>
                </div>
            </div>
        </main>
    );
});

export default WelcomeScreen;
