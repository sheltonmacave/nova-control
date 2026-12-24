import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  active?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "secondary",
  size = "md",
  active = false,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const classes = [
    "coss-btn",
    `coss-btn-${variant}`,
    `coss-btn-${size}`,
    active ? "is-active" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}

interface CardProps {
  className?: string;
  children: ReactNode;
}

export function Card({ className = "", children }: CardProps) {
  return <section className={`coss-card ${className}`.trim()}>{children}</section>;
}

export function CardHeader({
  title,
  icon,
  description,
  action,
}: {
  title: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="coss-card-header">
      <div className="coss-card-title-group">
        <h2 className="coss-card-title">
          {icon && <span className="coss-icon">{icon}</span>}
          {title}
        </h2>
        {description && <p className="coss-card-desc">{description}</p>}
      </div>
      {action && <div className="coss-card-action">{action}</div>}
    </div>
  );
}

interface BadgeProps {
  variant?: "neutral" | "accent" | "success" | "warning" | "danger";
  children: ReactNode;
}

export function Badge({ variant = "neutral", children }: BadgeProps) {
  return <span className={`coss-badge coss-badge-${variant}`}>{children}</span>;
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export function Switch({ checked, onChange, disabled = false, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`coss-switch ${checked ? "is-checked" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="coss-switch-thumb" />
    </button>
  );
}

export function Separator() {
  return <hr className="coss-separator" />;
}
