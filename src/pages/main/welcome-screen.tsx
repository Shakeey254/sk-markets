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
            <button type='button' className='welcome-screen__continue' onClick={onContinue}>
                <Localize i18n_default_text='Enter SK Markets' />
                <span aria-hidden='true'>-&gt;</span>
            </button>
        </div>
    </main>
);

export default WelcomeScreen;
