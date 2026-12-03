import type { ReactNode, SVGProps } from "react";

function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const PhoneIcon = () => (
  <Icon>
    <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
  </Icon>
);
export const FolderIcon = () => (
  <Icon>
    <path d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5A1.5 1.5 0 0 0 19.5 8H11L9 5.5H4.5A1.5 1.5 0 0 0 3 7" />
  </Icon>
);
export const BookIcon = () => (
  <Icon>
    <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
    <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
    <path d="M9 8h6" />
  </Icon>
);
export const ListIcon = () => (
  <Icon>
    <path d="m4 6 1.5 1.5L8 5" />
    <path d="m4 13 1.5 1.5L8 12" />
    <path d="M11 6.5h9M11 13.5h9M4 19h4M11 19h9" />
  </Icon>
);
export const MenuIcon = () => (
  <Icon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icon>
);
export const BackIcon = () => (
  <Icon>
    <path d="M15 5 8 12l7 7" />
  </Icon>
);
export const ClipIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="m19 11-7.5 7.5a4.5 4.5 0 0 1-6.4-6.4L13.5 3.7a3 3 0 0 1 4.2 4.2l-8.4 8.4a1.5 1.5 0 0 1-2.1-2.1L14 7" />
  </Icon>
);
export const ExternalIcon = () => (
  <Icon width="16" height="16">
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);
export const CheckIcon = () => (
  <Icon width="18" height="18" strokeWidth="3">
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Icon>
);
