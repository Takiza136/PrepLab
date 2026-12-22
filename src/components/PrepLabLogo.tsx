interface PrepLabLogoProps {
  size?: number;
  className?: string;
}

export function PrepLabLogo({ size = 28, className = '' }: PrepLabLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="7"
        className="fill-[#18181B] dark:fill-[#F3F3EF]"
      />
      <rect
        x="6.5"
        y="7"
        width="19"
        height="18"
        rx="2.5"
        strokeWidth="1.6"
        className="stroke-[#F7F7F5] dark:stroke-[#141517]"
      />
      <line
        x1="6.5"
        y1="12.5"
        x2="25.5"
        y2="12.5"
        strokeWidth="1.4"
        className="stroke-[#F7F7F5] dark:stroke-[#141517]"
      />
      <line
        x1="13"
        y1="12.5"
        x2="13"
        y2="25"
        strokeWidth="1.4"
        className="stroke-[#F7F7F5] dark:stroke-[#141517]"
      />
      <line
        x1="19.5"
        y1="12.5"
        x2="19.5"
        y2="25"
        strokeWidth="1.4"
        className="stroke-[#F7F7F5] dark:stroke-[#141517]"
      />
      <line
        x1="6.5"
        y1="18.75"
        x2="25.5"
        y2="18.75"
        strokeWidth="1.2"
        strokeOpacity="0.5"
        className="stroke-[#F7F7F5] dark:stroke-[#141517]"
      />
      <rect x="14.2" y="14" width="4.1" height="3.5" rx="0.8" fill="#10B981" />
      <rect x="20.7" y="20.1" width="3.6" height="3.5" rx="0.8" fill="#F43F5E" />
    </svg>
  );
}
