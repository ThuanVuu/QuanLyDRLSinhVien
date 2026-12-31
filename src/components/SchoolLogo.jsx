export default function SchoolLogo({ size = 42 }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}hce-logo.svg`}
      alt="Logo Trường Cao Đẳng Kinh Tế TP.HCM (HCE)"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        display: 'block',
        flexShrink: 0,
        boxShadow: '0 6px 16px rgba(185, 28, 28, 0.2)',
      }}
    />
  );
}
