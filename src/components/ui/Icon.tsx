import type { SVGProps } from "react";

export type IconName =
  | "book"
  | "calendar"
  | "wallet"
  | "compass"
  | "sliders"
  | "person"
  | "moon"
  | "close"
  | "edit"
  | "chevronUp"
  | "chevronDown"
  | "clover"
  | "cloudSun"
  | "sprout"
  | "zap"
  | "check"
  | "image"
  | "moodRough"
  | "moodOkay"
  | "moodGood"
  | "moodGreat"
  | "moodAmazing";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

const PATHS: Record<IconName, React.ReactNode> = {
  book: (
    <>
      <path d="M4 5.5C4 4.67 4.67 4 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
      <path d="M20 5.5c0-.83-.67-1.5-1.5-1.5H12v16h6.5a1.5 1.5 0 0 0 1.5-1.5z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h11A2.5 2.5 0 0 1 19 7.5V9H5.5A2.5 2.5 0 0 1 3 6.5" />
      <rect x="3" y="9" width="18" height="10.5" rx="2.2" />
      <circle cx="16" cy="14.25" r="1.4" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5 13.6 13.6 8.5 15.5l1.9-5.1z" />
    </>
  ),
  sliders: (
    <>
      <path d="M5 21V10M5 6V3M12 21v-7M12 10V3M19 21v-3M19 14V3" />
      <circle cx="5" cy="12.5" r="2" />
      <circle cx="12" cy="8" r="2" />
      <circle cx="19" cy="15.5" r="2" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1.5A5.5 5.5 0 0 1 9.5 14h5a5.5 5.5 0 0 1 5.5 5.5V21" />
    </>
  ),
  moon: <path d="M20.5 14.7A8.5 8.5 0 1 1 9.3 3.5a7 7 0 0 0 11.2 11.2z" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4.2 1.2L4 16z" />
    </>
  ),
  chevronUp: <polyline points="18 15 12 9 6 15" />,
  chevronDown: <polyline points="6 9 12 15 18 9" />,
  clover: (
    <>
      <circle cx="9.5" cy="9.5" r="3.4" />
      <circle cx="14.5" cy="9.5" r="3.4" />
      <circle cx="9.5" cy="14.5" r="3.4" />
      <circle cx="14.5" cy="14.5" r="3.4" />
      <path d="M12 15v6" />
    </>
  ),
  cloudSun: (
    <>
      <circle cx="8" cy="7" r="2.6" />
      <path d="M8 2.5v1.2M4.2 7H3M8 11.2V10M3.9 3.9l.85.85M12.1 3.9l-.85.85" />
      <path d="M8.5 20h8.7a3.8 3.8 0 0 0 .5-7.57 5 5 0 0 0-9.6-1.9A4 4 0 0 0 8.5 20z" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z" />
      <path d="M12 16c0-3.5-2.5-5.5-6-5.5C6 14 8.5 16 12 16z" />
    </>
  ),
  zap: <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />,
  check: <polyline points="20 6 9 17 4 12" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m4 17 5-5 4 4 3-3 4 4" />
    </>
  ),
  moodRough: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 15.5c1-1.5 5.5-1.5 7 0" />
      <path d="M8.5 9.5 10 10.7M15.5 9.5 14 10.7" />
    </>
  ),
  moodOkay: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5h7" />
      <circle cx="9" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  moodGood: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 13.5c1 1.3 5.5 1.3 7 0" />
      <circle cx="9" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  moodGreat: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.8 13c1.4 2.3 7 2.3 8.4 0" />
      <path d="M8.5 9.3c.5-.6 1.5-.6 2 0M13.5 9.3c.5-.6 1.5-.6 2 0" />
    </>
  ),
  moodAmazing: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.5 12.8c1.6 2.6 7.4 2.6 9 0" />
      <path d="M8 9.5 8.9 10.4M9.7 8.8 9.9 10M16 9.5 15.1 10.4M14.3 8.8 14.1 10" />
    </>
  ),
};

/** Consistent hand-drawn-feel line icon set — replaces emoji glyphs app-wide. */
export function Icon({ name, size = 20, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
