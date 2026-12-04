import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "../primitives/Icon";
import { Portal, cx, useEscape, useFocusTrap, useId } from "../primitives";
import { IconButton } from "./Button";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Buttons for the footer. Order: secondary (Cancel) then primary (Submit/Save). */
  footer?: ReactNode;
}

/** Modal dialog for short confirmations and focused tasks. Focus is trapped while open. */
export function Dialog({ open, onClose, title, children, footer }: OverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId("dlg");
  useEscape(onClose, open);
  useFocusTrap(ref, open);
  if (!open) return null;
  return (
    <Portal>
      <div className="otto-scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
        <div ref={ref} className="otto-dialog" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
          <div className="otto-dialog__header">
            <h2 id={id}>{title}</h2>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          <div className="otto-dialog__body">{children}</div>
          {footer && <div className="otto-dialog__footer">{footer}</div>}
        </div>
      </div>
    </Portal>
  );
}

/** Side sheet: a panel from the trailing edge for details or secondary forms without leaving the page. */
export type SheetSize = "regular" | "large";
const SHEET_WIDTH: Record<SheetSize, number> = { regular: 480, large: 960 };
/** The page content keeps at least this much width beside a coplanar sheet. */
const MIN_CONTENT = 600;

const SHEET_EXIT_MS = 500;

const SheetSlotContext = createContext<HTMLElement | null>(null);

/**
 * The app shell renders this as the last child of the app grid. Coplanar side sheets mount here, beside the page.
 * Children are the rest of the shell.
 */
export function SheetSlotProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <SheetSlotContext.Provider value={slot}>
      {children}
      <div ref={setSlot} className="otto-sheet-slot" />
    </SheetSlotContext.Provider>
  );
}

/** True when the page can fit a coplanar sheet of this size beside its content. */
export function useSheetRoom(size: SheetSize = "regular"): boolean {
  const slot = useContext(SheetSlotContext);
  const [room, setRoom] = useState(false);
  useEffect(() => {
    if (!slot) { setRoom(false); return; }
    const nav = document.getElementById("otto-sidenav");
    const measure = () => {
      const navW = nav && nav.offsetWidth < window.innerWidth / 2 ? nav.offsetWidth : 0;
      setRoom(window.innerWidth - navW - SHEET_WIDTH[size] >= MIN_CONTENT);
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = nav ? new ResizeObserver(measure) : null;
    if (nav) ro?.observe(nav);
    return () => { window.removeEventListener("resize", measure); ro?.disconnect(); };
  }, [slot, size]);
  return room;
}

/**
 * Panel from the trailing edge. Regular is 480px; large is 960px, for content that needs room.
 * `auto` (default) sits beside the page (coplanar, no scrim, page stays usable) when there is room, and floats over it (elevated, modal) otherwise.
 */
export function SideSheet({ open, onClose, title, children, footer, size = "regular", mode = "auto", bare, motion, backdrop }: OverlayProps & { size?: SheetSize; mode?: "auto" | "coplanar" | "elevated"; bare?: boolean; /** Slides in and out with a slight overshoot, moving the page aside with it. */ motion?: boolean; /** Decoration behind the content, clipped to the sheet. */ backdrop?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId("sheet");
  const slot = useContext(SheetSlotContext);
  const room = useSheetRoom(size);
  const coplanar = !!slot && (mode === "coplanar" || (mode === "auto" && room));
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => { setClosing(false); onClose(); }, SHEET_EXIT_MS);
    return () => clearTimeout(t);
  }, [closing]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = motion ? () => setClosing(true) : onClose;
  useEscape(close, open && !coplanar);
  useFocusTrap(ref, open && !coplanar);
  if (!open) return null;
  const cls = cx("otto-sidesheet", size === "large" && "otto-sidesheet--large", coplanar && "otto-sidesheet--coplanar", bare && "otto-sidesheet--bare", motion && "otto-sidesheet--motion", closing && "is-closing");
  const header = (
    <div className="otto-sidesheet__header">
      <h2 id={id}>{title}</h2>
      <IconButton icon="close" label="Close" onClick={close} />
    </div>
  );
  /* A bare sheet's header scrolls away with the content instead of staying fixed. */
  const inner = (
    <>
      {backdrop && <div className="otto-sidesheet__backdrop">{backdrop}</div>}
      {!bare && header}
      <div className="otto-sidesheet__body">{bare && header}{children}</div>
      {footer && <div className="otto-sidesheet__footer">{footer}</div>}
    </>
  );
  if (coplanar) {
    return createPortal(
      <aside ref={ref} className={cls} aria-labelledby={id} onKeyDown={(e) => e.key === "Escape" && close()}>{inner}</aside>,
      slot,
    );
  }
  return (
    <Portal>
      <div className="otto-scrim otto-scrim--sheet" onPointerDown={(e) => e.target === e.currentTarget && close()}>
        <div ref={ref} className={cls} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>{inner}</div>
      </div>
    </Portal>
  );
}

export type BannerTone = "info" | "success" | "warning" | "error";
const bannerIcons: Record<BannerTone, IconName> = { info: "info", success: "checkCircle", warning: "warning", error: "error" };

/** Inline, persistent message tied to a page or section. Use Toast for transient feedback. */
export function Banner({ tone = "info", title, children, action }: { tone?: BannerTone; title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className={cx("otto-banner", `otto-banner--${tone}`)} role={tone === "error" ? "alert" : "status"}>
      <Icon name={bannerIcons[tone]} />
      <div style={{ flex: 1 }}>
        {title && <strong className="otto-banner__title">{title}</strong>}
        <span>{children}</span>
      </div>
      {action}
    </div>
  );
}
