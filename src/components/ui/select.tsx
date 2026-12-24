import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, ChevronDown } from "lucide-react";

interface SelectContextValue {
  open: boolean;
  setOpen: (next: boolean) => void;
  value: string;
  onValueChange: (val: string) => void;
  labels: Record<string, ReactNode>;
  registerLabel: (val: string, label: ReactNode) => void;
}

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelectContext() {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error("Select components must be used inside <Select>");
  return ctx;
}

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  children: ReactNode;
}

export function Select({ value, onValueChange, className = "", children }: SelectProps) {
  const [open, setOpen] = useState(false);
  const [labels, setLabels] = useState<Record<string, ReactNode>>({});
  const rootRef = useRef<HTMLDivElement | null>(null);

  const registerLabel = (val: string, label: ReactNode) => {
    setLabels((prev) => (prev[val] === label ? prev : { ...prev, [val]: label }));
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <SelectContext.Provider
      value={{ open, setOpen, value, onValueChange, labels, registerLabel }}
    >
      <div ref={rootRef} className={`coss-select-root ${className}`.trim()}>
        {children}
      </div>
    </SelectContext.Provider>
  );
}

export function SelectTrigger({
  className = "",
  ariaLabel,
  children,
}: {
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const { open, setOpen } = useSelectContext();

  return (
    <button
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-label={ariaLabel}
      className={`coss-select-trigger ${open ? "is-open" : ""} ${className}`.trim()}
      onClick={() => setOpen(!open)}
    >
      <span className="coss-select-trigger-content">{children}</span>
      <ChevronDown
        size={14}
        className={open ? "coss-select-chevron is-open" : "coss-select-chevron"}
      />
    </button>
  );
}

export function SelectValue({
  placeholder = "Select...",
  children,
}: {
  placeholder?: string;
  children?: ReactNode;
}) {
  const { value, labels } = useSelectContext();
  if (children !== undefined) return <>{children}</>;
  return <>{labels[value] ?? value ?? placeholder}</>;
}

export function SelectPopup({
  align = "right",
  className = "",
  children,
}: {
  align?: "left" | "right";
  className?: string;
  children: ReactNode;
}) {
  const { open } = useSelectContext();
  if (!open) return null;

  return (
    <div
      role="listbox"
      className={`coss-select-popup align-${align} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export function SelectLabel({ children }: { children: ReactNode }) {
  return <div className="coss-select-label">{children}</div>;
}

export function SelectItem({
  value,
  children,
}: {
  value: string;
  children: ReactNode;
}) {
  const ctx = useSelectContext();
  const isSelected = ctx.value === value;

  useEffect(() => {
    ctx.registerLabel(value, children);
  }, [value, children]);

  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      className={isSelected ? "coss-select-item is-selected" : "coss-select-item"}
      onClick={() => {
        ctx.onValueChange(value);
        ctx.setOpen(false);
      }}
    >
      <span className="coss-select-item-label">{children}</span>
      {isSelected && <Check size={13} className="coss-select-check" />}
    </button>
  );
}
