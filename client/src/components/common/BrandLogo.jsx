const BrandLogo = ({ className = 'h-9 w-auto', alt = 'Shankar Kashyap SK logo' }) => (
  <img
    src="/sk-logo.png"
    alt={alt}
    className={`select-none object-contain ${className}`}
    draggable={false}
    decoding="async"
  />
);

export default BrandLogo;
