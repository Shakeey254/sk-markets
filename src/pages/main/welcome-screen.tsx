import React from 'react';
import { Localize } from '@deriv-com/translations';
import './welcome-screen.scss';

type TWelcomeScreenProps = {
    onContinue: () => void;
};

const WelcomeScreen: React.FC<TWelcomeScreenProps> = ({ onContinue }) => (
    <main className='welcome-screen'>
        <div className='welcome-screen__content'>
            <img
                src='/logo.png'
                alt='SK Markets'
                style={{ width: '280px', maxWidth: '80%', height: 'auto', objectFit: 'contain', marginBottom: '16px' }}
            />
            <span className='welcome-screen__eyebrow'>SK MARKETS</span>
            <h1><Localize i18n_default_text='Welcome to SK Markets.' /></h1>
            <p>
                <Localize i18n_default_text='Your all-in-one workspace for automated trading, smart bots, and real-time market insights.' />
            </p>
            <div className='welcome-screen__features'>
                <div>
                    <strong>24/7</strong>
                    <span><Localize i18n_default_text='Synthetic markets' /></span>
                </div>
                <div>
                    <strong>NO-CODE</strong>
                    <span><Localize i18n_default_text='Bot building' /></span>
                </div>
                <div>
                    <strong>LIVE</strong>
                    <span><Localize i18n_default_text='Tick analysis' /></span>
                </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px' }}>
                <button
                    type='button'
                    onClick={onContinue}
                    style={{ background: '#00aaff', color: '#fff', border: 'none', padding: '14px 28px', borderRadius: '10px', fontSize: '16px', fontWeight: 700, cursor: 'pointer' }}
                >
                    Log In and Trade &gt;
                </button>
                <a
                    href='https://t.deriv.link?t=SKUWPJA83Q4S'
                    target='_blank'
                    rel='noopener noreferrer'
                    style={{ background: '#fff', color: '#0a1628', padding: '14px 28px', borderRadius: '10px', fontSize: '16px', fontWeight: 700, textDecoration: 'none', display: 'inline-block' }}
                >
                    Create Free Account
                </a>
            </div>
        </div>
    </main>
);

export default WelcomeScreen;
