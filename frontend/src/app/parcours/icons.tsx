import type { ReactNode } from "react";

type IconProps = { className?: string };

function BaseIcon({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function CompassIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9l-2 6-4-2 2-6z" />
    </BaseIcon>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </BaseIcon>
  );
}

export function BarIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M5 19V10M12 19V5M19 19v-6" />
    </BaseIcon>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9 4H6a1 1 0 00-1 1v14a1 1 0 001 1h3M14 16l4-4-4-4M18 12H9" />
    </BaseIcon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </BaseIcon>
  );
}

export function ProgressIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </BaseIcon>
  );
}

export function CircleIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" strokeDasharray="2 3.4" />
    </BaseIcon>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9 6l6 6-6 6" />
    </BaseIcon>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M14 6l-6 6 6 6M8 12h10" />
    </BaseIcon>
  );
}

export function ArticleIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M7 3.5h7L18 7v13.5H7z" />
      <path d="M14 3.5V7h4M9.5 12h5M9.5 15.5h5" />
    </BaseIcon>
  );
}

export function VideoIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l6 3.5-6 3.5z" />
    </BaseIcon>
  );
}

export function LinkTypeIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M10 14l4-4M9 7H6a3 3 0 000 6h1M15 17h3a3 3 0 000-6h-1" />
    </BaseIcon>
  );
}

export function ChecklistIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M6 4.5h12v15H6z" />
      <path d="M8.5 9l1.3 1.3L12.5 7.5M8.5 14.5l1.3 1.3 2.7-2.8M14.5 9h3M14.5 14.5h3" />
    </BaseIcon>
  );
}

// --- Icones de l'administration (symbols ic-settings, ic-plus, ic-edit, ic-eye, ic-eye-off, ic-close) ---

export function SettingsIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M4.9 6.5l1.9 1.1M17.2 16.4l1.9 1.1M3 12h2.2M18.8 12H21M4.9 17.5l1.9-1.1M17.2 7.6l1.9-1.1" />
    </BaseIcon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M12 5v14M5 12h14" />
    </BaseIcon>
  );
}

export function EditIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M16 4l4 4-10 10H6v-4z" />
    </BaseIcon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </BaseIcon>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3.5 3.5l17 17M9.9 9.9a3 3 0 004.2 4.2M6.2 6.4C3.7 8.1 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.7 0 3.2-.5 4.4-1.2M11 5.6c.3 0 .7-.1 1-.1 6 0 9.5 6.5 9.5 6.5s-.6 1.1-1.7 2.4" />
    </BaseIcon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </BaseIcon>
  );
}

/** Meme trace que l'icone "quiz" de resource-icon.tsx (point d'interrogation cercle). */
export function QuizIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 015 0c0 1.7-2.5 2-2.5 3.8M12 17h.01" />
    </BaseIcon>
  );
}
