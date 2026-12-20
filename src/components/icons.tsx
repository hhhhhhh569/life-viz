interface IconProps {
  size?: number;
  className?: string;
}

interface BrandMarkProps extends IconProps {
  /** 只用 CSS 类控制颜色，避免在 SVG 里硬编码第二套色值。 */
  decorative?: boolean;
}

/** 九宫格周历标记：暖色实心、描边和空心分别对应走过、本周和未来。 */
export function BrandMark({ size = 30, className, decorative = true }: BrandMarkProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : '人生周历'}
    >
      <rect className="brand-mark__clay" x="2" y="2" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__amber-soft" x="12" y="2" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__amber" x="22" y="2" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__amber-soft" x="2" y="12" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__current" x="12" y="12" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__future" x="22" y="12" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__amber" x="2" y="22" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__current" x="12" y="22" width="8" height="8" rx="2.4" />
      <rect className="brand-mark__future" x="22" y="22" width="8" height="8" rx="2.4" />
    </svg>
  );
}

export function SettingsIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="7.2" />
      <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6" />
    </svg>
  );
}

export function CloseIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

export function DownloadIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v11M6.5 10.5 12 16l5.5-5.5M4.5 19.5h15" />
    </svg>
  );
}

export function LockIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="10" rx="3" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <circle cx="12" cy="15.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CalendarIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" />
    </svg>
  );
}

export function PencilIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20l1-4.5L16.3 4.2a2.1 2.1 0 0 1 3 3L8 18.5 4 20z" />
      <path d="M14.5 6l3.5 3.5M5 15.5l3.5 3.5" />
    </svg>
  );
}

export function ChartIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 19.5V4.5M4 19.5h16" />
      <path d="M7 15.5l3.5-4 3 2.5 4.5-6" />
      <circle cx="7" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="13.5" cy="14" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18" cy="8" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LocateIcon({ size = 16, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="6.2" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </svg>
  );
}
