"use client";

import {
  Children,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Inbox, Loader2, Search, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn, initials } from "@/lib/utils";

/* ---------------------------------- Button --------------------------------- */

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "success" | "soft";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white shadow-[0_8px_18px_-10px_rgba(15,118,110,0.9)] hover:bg-teal-800 active:bg-teal-900",
  secondary: "bg-secondary text-secondary-foreground hover:bg-teal-100",
  outline: "border border-slate-200 bg-white text-slate-700 hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
  success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700",
  soft: "bg-teal-50 text-teal-700 hover:bg-teal-100",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-xs",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
  lg: "h-11 gap-2 rounded-xl px-5 text-sm",
  icon: "h-10 w-10 rounded-xl",
  "icon-sm": "h-8 w-8 rounded-lg",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center font-medium transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    buttonVariants[variant],
    buttonSizes[size],
    className
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" /> : null}
      {children}
    </button>
  );
});

/* ---------------------------------- Inputs --------------------------------- */

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
});

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractSelectOptions(children: ReactNode): SelectOption[] {
  const result: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === "option") {
      const props = child.props as { value?: string | number; disabled?: boolean; children?: ReactNode };
      const label =
        typeof props.children === "string" || typeof props.children === "number"
          ? String(props.children)
          : Children.toArray(props.children).join("");
      const value = props.value !== undefined ? String(props.value) : label;
      result.push({ value, label, disabled: props.disabled });
    } else if (child.props && typeof child.props === "object" && "children" in child.props) {
      result.push(...extractSelectOptions((child.props as { children?: ReactNode }).children));
    }
  });
  return result;
}

function splitSelectClassNames(className?: string) {
  if (!className) return { wrapperClasses: "", triggerClasses: "" };
  const wrapper: string[] = [];
  const trigger: string[] = [];
  const layoutPattern = /^(?:(?:sm|md|lg|xl|2xl):)?(?:w-|min-w-|max-w-|flex-|shrink|grow|basis-)/;
  for (const token of className.split(/\s+/).filter(Boolean)) {
    if (layoutPattern.test(token)) {
      wrapper.push(token);
    } else {
      trigger.push(token);
    }
  }
  return { wrapperClasses: wrapper.join(" "), triggerClasses: trigger.join(" ") };
}

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, value, defaultValue, onChange, onBlur, disabled, id, name, "aria-label": ariaLabel, ...props },
  ref
) {
  const { wrapperClasses, triggerClasses } = splitSelectClassNames(className);
  const listboxId = useId();
  const options = extractSelectOptions(children);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ""
  );
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);

  const selectRef = useRef<HTMLSelectElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedValue = isControlled ? String(value) : internalValue;
  const selectedOption = options.find((opt) => opt.value === selectedValue) || options[0];

  const attachSelectRef = useCallback(
    (node: HTMLSelectElement | null) => {
      selectRef.current = node;
      if (node && !isControlled) {
        const protoDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
        if (protoDesc && !Object.getOwnPropertyDescriptor(node, "__dtHooked")) {
          Object.defineProperty(node, "__dtHooked", { value: true });
          Object.defineProperty(node, "value", {
            configurable: true,
            get() {
              return protoDesc.get?.call(this) ?? "";
            },
            set(nextVal: string) {
              protoDesc.set?.call(this, nextVal);
              queueMicrotask(() => setInternalValue(String(nextVal ?? "")));
            },
          });
        }
        if (node.value !== undefined) {
          queueMicrotask(() => setInternalValue(node.value));
        }
      }
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [isControlled, ref]
  );

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return null;
    const rect = trigger.getBoundingClientRect();
    const width = Math.max(rect.width, 160);
    const maxWidth = window.innerWidth - 16;
    const clampedWidth = Math.min(width, maxWidth);
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - clampedWidth - 8));
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(120, Math.min(260, openUp ? spaceAbove : spaceBelow));
    const estimatedHeight = Math.min(availableHeight, options.length * 36 + 12);
    const top = openUp ? Math.max(8, rect.top - estimatedHeight - 6) : rect.bottom + 6;
    return { top, left, width: clampedWidth, maxHeight: availableHeight };
  }, [options.length]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handleReposition() {
      const pos = computePosition();
      if (pos) setMenuPos(pos);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey, true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, computePosition]);

  function toggleOpen() {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const pos = computePosition();
    if (pos) setMenuPos(pos);
    setOpen(true);
  }

  function handleSelect(optionValue: string) {
    const el = selectRef.current;
    if (el) {
      const protoDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
      protoDesc?.set?.call(el, optionValue);
      if (!isControlled) setInternalValue(optionValue);
      if (onChange) {
        onChange({ target: el, currentTarget: el } as ChangeEvent<HTMLSelectElement>);
      }
      if (onBlur) {
        onBlur({ target: el, currentTarget: el } as FocusEvent<HTMLSelectElement>);
      }
    } else if (!isControlled) {
      setInternalValue(optionValue);
    }
    setOpen(false);
  }

  return (
    <div className={cn("relative w-full", wrapperClasses)}>
      <select
        ref={attachSelectRef}
        id={id ? `${id}-native` : undefined}
        name={name}
        value={isControlled ? selectedValue : undefined}
        defaultValue={!isControlled ? internalValue : undefined}
        onChange={onChange}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        {...props}
      >
        {children}
      </select>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleOpen}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-sm text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
          triggerClasses
        )}
      >
        <span className="min-w-0 flex-1 truncate">{selectedOption?.label ?? "Select..."}</span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150", open && "rotate-180 text-teal-600")}
          aria-hidden="true"
        />
      </button>

      {mounted && open && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              style={{
                position: "fixed",
                top: menuPos.top,
                left: menuPos.left,
                width: menuPos.width,
                maxHeight: menuPos.maxHeight,
              }}
              className="z-[100] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)] ring-1 ring-slate-900/5"
            >
              {options.map((opt) => {
                const active = opt.value === selectedValue;
                return (
                  <button
                    key={`${opt.value}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition",
                      active
                        ? "bg-teal-50 font-semibold text-teal-800"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900",
                      opt.disabled && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {active ? <Check className="h-3.5 w-3.5 shrink-0 text-teal-600" /> : null}
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </div>
  );
});

export function Label({
  className,
  children,
  required,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("mb-1.5 block text-xs font-semibold text-slate-700", className)} {...props}>
      {children}
      {required ? <span className="ml-0.5 text-red-500">*</span> : null}
    </label>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card-surface min-w-0 max-w-full overflow-hidden", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-wrap items-start justify-between gap-3 p-5 pb-0", className)}>{children}</div>;
}

export function CardTitle({ className, children }: { className?: string; children: ReactNode }) {
  return <h3 className={cn("text-base font-semibold tracking-tight text-slate-900", className)}>{children}</h3>;
}

export function CardDescription({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn("mt-1 text-sm text-slate-500", className)}>{children}</p>;
}

export function CardContent({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5", className)}>{children}</div>;
}

/* ---------------------------------- Badge ---------------------------------- */

export type BadgeTone = "green" | "teal" | "amber" | "red" | "slate" | "blue" | "purple" | "lime";

const badgeTones: Record<BadgeTone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  teal: "bg-teal-50 text-teal-700 ring-teal-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/15",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/15",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/15",
  purple: "bg-violet-50 text-violet-700 ring-violet-600/15",
  lime: "bg-lime-50 text-lime-700 ring-lime-600/15",
};

export function Badge({
  tone = "slate",
  className,
  children,
  dot,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap",
        badgeTones[tone],
        className
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

/* ---------------------------------- Avatar --------------------------------- */

const avatarPalette = [
  "from-teal-500 to-emerald-500",
  "from-sky-500 to-indigo-500",
  "from-amber-400 to-orange-500",
  "from-violet-500 to-fuchsia-500",
  "from-rose-400 to-pink-500",
  "from-lime-500 to-green-600",
];

export function Avatar({
  src,
  name,
  size = 40,
  className,
  ring,
}: {
  src?: string;
  name?: string;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);
  const paletteIndex = (name || "doctor tracker").split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % avatarPalette.length;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br text-white",
        avatarPalette[paletteIndex],
        ring && "ring-2 ring-white shadow-sm",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.33) }}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name || "Avatar"}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="font-semibold tracking-tight">{initials(name)}</span>
      )}
    </span>
  );
}

/* --------------------------------- Skeleton -------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-200/70", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-teal-600", className)} />;
}

export function FullPageLoader({ label = "Loading your workspace..." }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 text-slate-500">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 rounded-2xl bg-teal-100 animate-pulse-soft" />
        <Spinner className="relative h-5 w-5" />
      </div>
      <p className="text-sm">{label}</p>
    </div>
  );
}

/* -------------------------------- EmptyState ------------------------------- */

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------- Modal ---------------------------------- */

const emptySubscribe = () => () => {};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10 animate-fade-up sm:max-h-[calc(100dvh-2rem)]",
          sizes[size]
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer ? <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-5 sm:py-3.5">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tone === "danger" ? "bg-red-50 text-red-600" : "bg-teal-50 text-teal-600")}>
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{description || "This action cannot be undone."}</p>
      </div>
    </Modal>
  );
}

/* ----------------------------------- Tabs ---------------------------------- */

export function Tabs({
  items,
  value,
  onChange,
  className,
}: {
  items: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("hide-scrollbar flex w-full max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 sm:w-auto", className)}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition",
              active ? "bg-white text-teal-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-teal-50 text-teal-700" : "bg-slate-200/70 text-slate-600")}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------- Pagination ------------------------------- */

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const pages: number[] = [];
  const start = Math.max(1, Math.min(page - 1, totalPages - 2));
  for (let i = start; i <= Math.min(totalPages, start + 2); i += 1) pages.push(i);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:px-5">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-700">{from}</span>–
        <span className="font-semibold text-slate-700">{to}</span> of{" "}
        <span className="font-semibold text-slate-700">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              "h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition",
              p === page ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"
            )}
          >
            {p}
          </button>
        ))}
        <Button variant="outline" size="icon-sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* --------------------------------- PageHeader ------------------------------ */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow ? <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-700">{eyebrow}</p> : null}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* --------------------------------- StatCard -------------------------------- */

const statTones = {
  teal: { chip: "text-teal-700" },
  green: { chip: "text-emerald-700" },
  amber: { chip: "text-amber-700" },
  rose: { chip: "text-rose-700" },
  blue: { chip: "text-sky-700" },
  violet: { chip: "text-violet-700" },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "teal",
  hint,
  trend,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: keyof typeof statTones;
  hint?: string;
  trend?: { value: string; positive?: boolean };
}) {
  const palette = statTones[tone];
  return (
    <div className="card-surface p-4 transition hover:shadow-md hover:shadow-slate-900/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
        </div>
        <Icon className={cn("h-4 w-4 shrink-0 opacity-75", palette.chip)} />
      </div>
      {trend ? (
        <p className={cn("mt-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", trend.positive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
          {trend.value}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------- SearchInput ------------------------------- */

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}

/* ---------------------------------- Table ---------------------------------- */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-full max-w-full overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-slate-50/80">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TR({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <tr onClick={onClick} className={cn("transition hover:bg-teal-50/30", onClick && "cursor-pointer", className)}>
      {children}
    </tr>
  );
}

export function TH({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th className={cn("px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500", className)}>
      {children}
    </th>
  );
}

export function TD({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3.5 align-middle text-sm text-slate-600", className)}>{children}</td>;
}

export function ProgressBar({ value, tone = "teal" }: { value: number; tone?: "teal" | "amber" | "rose" | "green" }) {
  const tones = {
    teal: "bg-teal-500",
    amber: "bg-amber-500",
    rose: "bg-rose-500",
    green: "bg-emerald-500",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={cn("h-full rounded-full transition-all", tones[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function InlineLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-1 text-sm font-semibold text-teal-700 transition hover:text-teal-900", className)}>
      {children}
    </Link>
  );
}
