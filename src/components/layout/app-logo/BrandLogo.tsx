type TBrandLogoProps = {
    width?: number;
    height?: number;
    fill?: string;
    className?: string;
};

export const BrandLogo = ({ className = '' }: TBrandLogoProps) => {
    return (
        <span
            aria-label='SK Markets'
            className={className}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '20px',
                fontWeight: 900,
                letterSpacing: '0.5px',
                lineHeight: 1,
                whiteSpace: 'nowrap',
                fontFamily: 'Arial, Helvetica, sans-serif',
            }}
        >
            <span
                style={{
                    background: '#00c853',
                    color: '#ffffff',
                    padding: '5px 7px',
                    borderRadius: '6px',
                }}
            >
                SK
            </span>
            <span style={{ color: '#00c853' }}>MARKETS</span>
        </span>
    );
};
