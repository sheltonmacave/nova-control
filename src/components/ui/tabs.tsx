import { createContext, useContext, useState, type ReactNode } from "react";

interface TabsContextValue {
  value: string;
  setValue: (next: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs components must be used inside <Tabs>");
  return ctx;
}

interface TabsProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: ReactNode;
}

export function Tabs({
  defaultValue = "",
  value: controlledValue,
  onValueChange,
  className = "",
  children,
}: TabsProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const current = controlledValue ?? uncontrolled;

  const setValue = (next: string) => {
    if (controlledValue === undefined) {
      setUncontrolled(next);
    }
    onValueChange?.(next);
  };

  return (
    <TabsContext.Provider value={{ value: current, setValue }}>
      <div className={`coss-tabs-root ${className}`.trim()}>{children}</div>
    </TabsContext.Provider>
  );
}

interface TabsListProps {
  variant?: "default" | "underline";
  className?: string;
  children: ReactNode;
}

export function TabsList({
  variant = "default",
  className = "",
  children,
}: TabsListProps) {
  return (
    <div
      role="tablist"
      className={`coss-tablist coss-tablist-${variant} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface TabsTabProps {
  value: string;
  className?: string;
  children: ReactNode;
}

export function TabsTab({ value, className = "", children }: TabsTabProps) {
  const ctx = useTabsContext();
  const isActive = ctx.value === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      className={`coss-tab-item ${isActive ? "is-active" : ""} ${className}`.trim()}
      onClick={() => ctx.setValue(value)}
    >
      {children}
    </button>
  );
}

interface TabsPanelProps {
  value: string;
  className?: string;
  children: ReactNode;
}

export function TabsPanel({ value, className = "", children }: TabsPanelProps) {
  const ctx = useTabsContext();
  if (ctx.value !== value) return null;

  return (
    <div role="tabpanel" className={`coss-tab-panel ${className}`.trim()}>
      {children}
    </div>
  );
}
