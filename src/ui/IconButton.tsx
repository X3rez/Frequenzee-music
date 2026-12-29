import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  size?: number;
}

export const IconButton = ({ icon: Icon, label, onClick, pressed, disabled, size = 18 }: Props) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    aria-pressed={pressed}
    disabled={disabled}
    className="grid size-11 place-items-center text-dim transition-colors duration-200 hover:text-paper disabled:pointer-events-none disabled:opacity-40 aria-pressed:text-signal"
  >
    <Icon size={size} strokeWidth={1.5} absoluteStrokeWidth />
  </button>
);
