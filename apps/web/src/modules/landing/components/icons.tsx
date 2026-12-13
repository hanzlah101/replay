import type { SVGProps } from "react";

// The handful of line icons the page uses, drawn on a 24px grid.
const Icon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    aria-hidden
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.75}
    viewBox="0 0 24 24"
    {...props}
  />
);

export const CopyIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <rect height="12" rx="2.5" width="12" x="8" y="8" />
    <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
  </Icon>
);

export const CheckIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const PlayIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.4-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z" />
  </svg>
);

export const PauseIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <rect height="14" rx="1.5" width="4" x="6.5" y="5" />
    <rect height="14" rx="1.5" width="4" x="13.5" y="5" />
  </svg>
);

export const GitHubIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
  </svg>
);

export const ArrowDownIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M12 5v14m0 0 6-6m-6 6-6-6" />
  </Icon>
);

export const ArrowRightIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M5 12h14m0 0-6-6m6 6-6 6" />
  </Icon>
);

export const SunIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Icon>
);

export const PlusIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

// Platform marks for the install tabs: simple filled shapes, drawn here.
export const AppleIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path d="M12 7.5c1-.9 2.3-1.4 3.6-1.3 1.6.1 2.9 1.1 3.6 2.7a2.9 2.9 0 0 0 .2 5.6C18.6 18 16.9 21 15 21c-.9 0-1.6-.6-3-.6s-2.1.6-3 .6c-2.2 0-5-4.9-5-9.2 0-3.2 1.9-5.4 4.4-5.6 1.3-.1 2.6.4 3.6 1.3Z" />
    <path d="M12.3 6.1c0-1.9 1.4-3.5 3.3-3.9 0 1.9-1.4 3.5-3.3 3.9Z" />
  </svg>
);

export const WindowsIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path d="M3.5 3.5h8v8h-8zM12.5 3.5h8v8h-8zM3.5 12.5h8v8h-8zM12.5 12.5h8v8h-8z" />
  </svg>
);

// A penguin in profile, Linux's usual stand-in, drawn for this page.
export const LinuxIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path
      clipRule="evenodd"
      d="M8.4 20.5c-1.6 0-2.7-1.1-2.4-2.6L7.5 11C8 7 9.7 3 13.4 3 15.7 3 17 4.6 17 6.6c0 .4 0 .8-.1 1.2l2.6 1.1-2.7.9c.4 2.4 1.3 4.6 1.3 7.1 0 2.3-1.7 3.6-4.4 3.6H8.4Zm5.8-15.3a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm1.7 6.3c.6 1.8 1 3.4 1 5 0 1.8-1.1 2.9-2.8 2.9-1 0-1.8-.4-2.3-1.2 2.2-.9 3.7-3.5 4.1-6.7Z"
      fillRule="evenodd"
    />
    <path d="M7.5 20.2h7.2c.7 0 1.1.4 1.1.9s-.4.9-1.1.9H7.5c-.7 0-1.1-.4-1.1-.9s.4-.9 1.1-.9Z" />
  </svg>
);
