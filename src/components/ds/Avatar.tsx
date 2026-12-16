import { cx } from "../primitives";

export interface AvatarProps {
  name: string;
  src?: string;
  size?: "xs" | "sm" | "md" | "lg";
  navy?: boolean;
}

const portraitUrls = import.meta.glob("../../assets/avatars/portrait-*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const portrait = (n: number) => portraitUrls[`../../assets/avatars/portrait-${n}.jpg`]!;

/** People on the account page get a chosen photo; everyone else is spread across the set. */
const CAST: Record<string, number> = {
  "Stacy Jones": 1, "Hannah Wilks": 16, "Yesenia Bayle": 11, "Brittany Thompson": 12, "Maya Castillo": 15,
  "Alex Kiaya": 2, "Jordan Ellis": 3, "Daniel Ruiz": 9, "Taylor Lee": 5, "Dana Copper": 6,
  "Arika Zimm": 14, "Taz Priya": 8, "Jordan Park": 17,
};

/** Photo for a person in the sample data. */
export function portraitFor(name: string) {
  const chosen = CAST[name];
  if (chosen) return portrait(chosen);
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return portrait((h % 17) + 1);
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

/** Photo or initials. The name is the accessible label (set title for hover). */
export function Avatar({ name, src, size = "md", navy }: AvatarProps) {
  src = src ?? portraitFor(name);
  return (
    <span className={cx("otto-avatar", size !== "md" && `otto-avatar--${size}`, navy && "otto-avatar--navy")} role="img" aria-label={name} title={name}>
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

/** Overlapping team stack with a "+N" overflow. */
export function AvatarStack({ people, max = 6, size = "md" }: { people: string[]; max?: number; size?: AvatarProps["size"] }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="otto-avatar-stack" aria-label={`${people.length} people`}>
      {shown.map((p) => <Avatar key={p} name={p} size={size} navy />)}
      {extra > 0 && <span className={cx("otto-avatar", size !== "md" && `otto-avatar--${size}`)} style={{ background: "var(--otto-surface-800)", fontWeight: 400 }}>+{extra}</span>}
    </span>
  );
}
