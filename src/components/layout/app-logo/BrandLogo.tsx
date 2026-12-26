type TBrandLogoProps = {
    width?: number;
    height?: number;
    fill?: string;
    className?: string;
};

export const BrandLogo = ({ width = 160, height = 40, className = '' }: TBrandLogoProps) => {
    return (
        <img
            src='/logo.png'
            alt='SK Markets'
            aria-label='SK Markets'
            width={width}
            height={height}
            className={className}
            style={{ objectFit: 'contain', display: 'block' }}
        />
    );
};
