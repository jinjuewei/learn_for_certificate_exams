import React, {
  useState,
  useMemo,
  useEffect,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { getTheme, type GrokTheme } from "./theme";
import { computeDAGLayout } from "./layout";

export { useState, useMemo, useEffect, computeDAGLayout };
export type { GrokTheme };

function subscribeColorScheme(onStoreChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getColorSchemeSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function useGrokTheme(): GrokTheme {
  const dark = useSyncExternalStore(
    subscribeColorScheme,
    getColorSchemeSnapshot,
    () => false,
  );
  return useMemo(() => getTheme(dark), [dark]);
}

type PageProps = {
  title: string;
  summary?: string;
  width?: "column" | string;
  children?: ReactNode;
};

export function Page({ title, summary, width = "column", children }: PageProps) {
  const theme = useGrokTheme();
  const maxWidth = width === "column" ? 780 : undefined;
  return (
    <div
      className="gc-page"
      style={{
        fontFamily: theme.font.family,
        color: theme.text.primary,
        background: theme.bg.page,
        minHeight: "100vh",
        padding: "28px 20px 96px",
      }}
    >
      <article
        style={{
          maxWidth,
          width: "100%",
          margin: "0 auto",
          background: theme.bg.elevated,
          border: `1px solid ${theme.border.subtle}`,
          borderRadius: theme.radius.lg,
          padding: "28px 28px 36px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
          overflow: "hidden",
        }}
      >
        <header style={{ marginBottom: 24 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              lineHeight: 1.25,
              fontWeight: theme.weight.semibold,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </h1>
          {summary ? (
            <p
              style={{
                margin: "10px 0 0",
                color: theme.text.secondary,
                fontSize: theme.font.subtext.fontSize,
                lineHeight: theme.font.subtext.lineHeight,
              }}
            >
              {summary}
            </p>
          ) : null}
        </header>
        <div
          className="gc-page-body"
          style={{ display: "grid", gap: 28, minWidth: 0 }}
        >
          {children}
        </div>
      </article>
    </div>
  );
}

type SectionProps = {
  heading?: string;
  caption?: string;
  id?: string;
  actions?: ReactNode;
  children?: ReactNode;
};

export function Section({
  heading,
  caption,
  id,
  actions,
  children,
}: SectionProps) {
  const theme = useGrokTheme();
  return (
    <section id={id} style={{ scrollMarginTop: 24, minWidth: 0, maxWidth: "100%" }}>
      {(heading || actions) && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: caption || children ? 12 : 0,
            minWidth: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            {heading ? (
              <h2
                style={{
                  margin: 0,
                  fontSize: theme.font.heading3.fontSize + 1,
                  lineHeight: theme.font.heading3.lineHeight,
                  fontWeight: theme.weight.semibold,
                }}
              >
                {heading}
              </h2>
            ) : null}
            {caption ? (
              <p
                style={{
                  margin: "6px 0 0",
                  color: theme.text.tertiary,
                  fontSize: theme.font.caption.fontSize + 1,
                  lineHeight: 1.45,
                }}
              >
                {caption}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>{actions}</div>
          ) : null}
        </div>
      )}
      <div style={{ display: "grid", gap: 12, minWidth: 0 }}>{children}</div>
    </section>
  );
}

export function Text({ children }: { children?: ReactNode }) {
  const theme = useGrokTheme();
  return (
    <p
      style={{
        margin: 0,
        fontSize: 15.5,
        lineHeight: 1.65,
        color: theme.text.primary,
      }}
    >
      {children}
    </p>
  );
}

type CalloutProps = {
  tone?: "info" | "warning" | "success" | "danger";
  lead?: string;
  children?: ReactNode;
};

export function Callout({ tone = "info", lead, children }: CalloutProps) {
  const theme = useGrokTheme();
  const t = theme.tone[tone] ?? theme.tone.info;
  return (
    <div
      style={{
        background: t.bg,
        border: `1px solid ${t.border}`,
        borderLeft: `4px solid ${t.border}`,
        borderRadius: theme.radius.md,
        padding: "12px 14px",
        color: t.text,
        fontSize: 14.5,
        lineHeight: 1.55,
      }}
    >
      {lead ? (
        <div style={{ fontWeight: theme.weight.semibold, marginBottom: 4 }}>
          {lead}
        </div>
      ) : null}
      <div>{children}</div>
    </div>
  );
}

type LinkItem = {
  title: string;
  site?: string;
  href: string;
  detail?: string;
};

export function LinkCards({
  links,
  numbered,
}: {
  links: LinkItem[];
  numbered?: boolean;
}) {
  const theme = useGrokTheme();
  return (
    <ol
      style={{
        listStyle: numbered ? "decimal" : "none",
        margin: 0,
        padding: numbered ? "0 0 0 22px" : 0,
        display: "grid",
        gap: 8,
      }}
    >
      {links.map((link, i) => {
        const external = /^https?:\/\//.test(link.href);
        return (
          <li key={link.href + i} style={{ margin: 0 }}>
            <a
              href={link.href}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              style={{
                display: "block",
                textDecoration: "none",
                color: "inherit",
                background: theme.bg.subtle,
                border: `1px solid ${theme.border.subtle}`,
                borderRadius: theme.radius.md,
                padding: "10px 12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  alignItems: "baseline",
                }}
              >
                <span
                  style={{
                    color: theme.text.accent,
                    fontWeight: theme.weight.semibold,
                    fontSize: 14.5,
                  }}
                >
                  {link.title}
                </span>
                {link.site ? (
                  <span
                    style={{
                      color: theme.text.tertiary,
                      fontSize: theme.font.caption.fontSize,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {link.site}
                  </span>
                ) : null}
              </div>
              {link.detail ? (
                <div
                  style={{
                    marginTop: 4,
                    color: theme.text.secondary,
                    fontSize: 13.5,
                    lineHeight: 1.45,
                  }}
                >
                  {link.detail}
                </div>
              ) : null}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

type Cell = string | { text: string; tone?: string } | ReactNode;

function cellColor(theme: GrokTheme, tone?: string) {
  if (tone === "success") return theme.tone.success.text;
  if (tone === "warning") return theme.tone.warning.text;
  if (tone === "danger") return theme.tone.danger.text;
  if (tone === "info") return theme.tone.info.text;
  return theme.text.primary;
}

export function Table({
  columns,
  rows,
  align,
}: {
  columns: string[];
  rows: Cell[][];
  align?: Array<"start" | "center" | "end" | string>;
}) {
  const theme = useGrokTheme();
  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 14,
          lineHeight: 1.45,
        }}
      >
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th
                key={col + i}
                style={{
                  textAlign: (align?.[i] as CSSProperties["textAlign"]) || "left",
                  borderBottom: `2px solid ${theme.border.default}`,
                  padding: "8px 10px",
                  color: theme.text.secondary,
                  fontWeight: theme.weight.semibold,
                  whiteSpace: "nowrap",
                }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => {
                const isObj =
                  cell !== null &&
                  typeof cell === "object" &&
                  !React.isValidElement(cell) &&
                  "text" in (cell as object);
                const text = isObj ? (cell as { text: string }).text : cell;
                const tone = isObj
                  ? (cell as { tone?: string }).tone
                  : undefined;
                return (
                  <td
                    key={ci}
                    style={{
                      textAlign:
                        (align?.[ci] as CSSProperties["textAlign"]) || "left",
                      borderBottom: `1px solid ${theme.border.subtle}`,
                      padding: "8px 10px",
                      verticalAlign: "top",
                      color: cellColor(theme, tone),
                    }}
                  >
                    {text as ReactNode}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BulletList({ items }: { items: ReactNode[] }) {
  const theme = useGrokTheme();
  return (
    <ul
      style={{
        margin: 0,
        paddingLeft: 22,
        display: "grid",
        gap: 6,
        color: theme.text.primary,
        fontSize: 15,
        lineHeight: 1.55,
      }}
    >
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function NumberedList({ items }: { items: ReactNode[] }) {
  const theme = useGrokTheme();
  return (
    <ol
      style={{
        margin: 0,
        paddingLeft: 22,
        display: "grid",
        gap: 6,
        color: theme.text.primary,
        fontSize: 15,
        lineHeight: 1.55,
      }}
    >
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

export function TableOfContents({
  items,
}: {
  items: Array<{ label: string; id: string }>;
}) {
  const theme = useGrokTheme();
  return (
    <nav
      style={{
        background: theme.bg.subtle,
        border: `1px solid ${theme.border.subtle}`,
        borderRadius: theme.radius.md,
        padding: "12px 14px",
      }}
    >
      <div
        style={{
          fontSize: theme.font.caption.fontSize,
          color: theme.text.tertiary,
          fontWeight: theme.weight.semibold,
          marginBottom: 8,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        On this page
      </div>
      <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              style={{
                color: theme.text.accent,
                textDecoration: "none",
                fontSize: 14,
              }}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

type Metric = {
  value: ReactNode;
  label: string;
  detail?: string;
  tone?: string;
};

export function Metrics({ metrics }: { metrics: Metric[] }) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        gap: 10,
      }}
    >
      {metrics.map((m, i) => (
        <div
          key={i}
          style={{
            background: theme.bg.subtle,
            border: `1px solid ${theme.border.subtle}`,
            borderRadius: theme.radius.md,
            padding: "12px 14px",
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: theme.weight.semibold,
              color: cellColor(theme, m.tone),
              letterSpacing: "-0.02em",
            }}
          >
            {m.value}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 13,
              color: theme.text.secondary,
              fontWeight: theme.weight.medium,
            }}
          >
            {m.label}
          </div>
          {m.detail ? (
            <div
              style={{
                marginTop: 2,
                fontSize: 12,
                color: theme.text.tertiary,
              }}
            >
              {m.detail}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function Steps({
  steps,
}: {
  steps: Array<{ title: string; detail?: ReactNode }>;
}) {
  const theme = useGrokTheme();
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 14 }}>
      {steps.map((step, i) => (
        <li key={i} style={{ display: "flex", gap: 12 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: theme.text.accent,
              color: theme.text.inverse,
              display: "grid",
              placeItems: "center",
              fontSize: 13,
              fontWeight: theme.weight.semibold,
              flexShrink: 0,
            }}
          >
            {i + 1}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: theme.weight.semibold }}>{step.title}</div>
            {step.detail ? (
              <div style={{ marginTop: 6, color: theme.text.secondary }}>
                {step.detail}
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Divider() {
  const theme = useGrokTheme();
  return (
    <hr
      style={{
        border: "none",
        borderTop: `1px solid ${theme.border.subtle}`,
        margin: "8px 0",
      }}
    />
  );
}

type DiagramNode = {
  id: string;
  label: string;
  detail?: string;
  kind?: "box" | "decision" | "terminal" | "person";
  series?: 0 | 1 | 2 | number;
};

type DiagramEdge = {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
};

export function Diagram({
  direction = "vertical",
  nodes,
  edges,
}: {
  direction?: "vertical" | "horizontal";
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}) {
  const theme = useGrokTheme();
  const nodeWidth = 168;
  const nodeHeight = 64;
  const layout = useMemo(
    () =>
      computeDAGLayout({
        nodes: nodes.map((n) => ({ id: n.id })),
        edges: edges.map((e) => ({ from: e.from, to: e.to })),
        direction,
        nodeWidth,
        nodeHeight,
        rankGap: 36,
        nodeGap: 16,
        padding: 8,
      }),
    [nodes, edges, direction],
  );
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width="100%"
        style={{ display: "block", height: "auto" }}
        role="img"
      >
        {layout.edges.map((e, i) => (
          <g key={i}>
            <line
              x1={e.sourceX}
              y1={e.sourceY}
              x2={e.targetX}
              y2={e.targetY}
              stroke={theme.border.strong}
              strokeWidth={1.5}
              strokeDasharray={
                edges.find((x) => x.from === e.from && x.to === e.to)?.dashed
                  ? "5 4"
                  : undefined
              }
            />
            {edges.find((x) => x.from === e.from && x.to === e.to)?.label ? (
              <text
                x={(e.sourceX + e.targetX) / 2 + 4}
                y={(e.sourceY + e.targetY) / 2}
                fill={theme.text.tertiary}
                fontFamily={theme.font.family}
                fontSize={10}
              >
                {edges.find((x) => x.from === e.from && x.to === e.to)?.label}
              </text>
            ) : null}
          </g>
        ))}
        {layout.nodes.map((n) => {
          const meta = byId[n.id];
          const accent =
            theme.dataviz.categorical[meta?.series ?? 0] ??
            theme.dataviz.other;
          const isDecision = meta?.kind === "decision";
          return (
            <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
              <rect
                width={nodeWidth}
                height={nodeHeight}
                rx={isDecision ? 4 : theme.radius.md}
                fill={theme.bg.elevated}
                stroke={theme.border.default}
                strokeWidth={1}
              />
              <rect width={4} height={nodeHeight} rx={2} fill={accent} />
              <text
                x={12}
                y={24}
                fill={theme.text.primary}
                fontFamily={theme.font.family}
                fontSize={12}
                fontWeight={600}
              >
                {meta?.label}
              </text>
              {meta?.detail ? (
                <text
                  x={12}
                  y={42}
                  fill={theme.text.tertiary}
                  fontFamily={theme.font.family}
                  fontSize={10}
                >
                  {meta.detail.length > 28
                    ? meta.detail.slice(0, 26) + "…"
                    : meta.detail}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function Button({
  label,
  onClick,
  variant,
  disabled,
}: {
  label: string;
  onClick?: () => void;
  variant?: "primary" | string;
  disabled?: boolean;
}) {
  const theme = useGrokTheme();
  const primary = variant === "primary";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        appearance: "none",
        border: primary
          ? "none"
          : `1px solid ${theme.border.default}`,
        background: primary
          ? disabled
            ? theme.border.default
            : theme.text.accent
          : theme.bg.elevated,
        color: primary ? theme.text.inverse : theme.text.primary,
        borderRadius: theme.radius.md,
        padding: "8px 14px",
        fontSize: 14,
        fontWeight: theme.weight.semibold,
        fontFamily: theme.font.family,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {label}
    </button>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  disabled?: boolean;
}) {
  const theme = useGrokTheme();
  return (
    <label
      style={{
        display: "grid",
        gap: 6,
        fontSize: 14,
        color: theme.text.secondary,
        minWidth: 0,
        maxWidth: "100%",
      }}
    >
      {label ? <span style={{ fontWeight: theme.weight.medium }}>{label}</span> : null}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        style={{
          fontFamily: theme.font.family,
          fontSize: 14,
          padding: "8px 10px",
          borderRadius: theme.radius.md,
          border: `1px solid ${theme.border.default}`,
          background: theme.bg.elevated,
          color: theme.text.primary,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
        }}
      >
        {placeholder ? (
          <option key="__placeholder" value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((opt) => (
          <option key={`opt-${opt.value}`} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({
  label,
  value,
  onChange,
  disabled,
}: {
  label?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  key?: string;
}) {
  const theme = useGrokTheme();
  return (
    <label
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        fontSize: 14.5,
        lineHeight: 1.45,
        color: theme.text.primary,
      }}
    >
      <input
        type="checkbox"
        checked={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: 3, width: 16, height: 16 }}
      />
      <span>{label}</span>
    </label>
  );
}

export function Status({
  tone,
  children,
}: {
  tone?: "success" | "danger" | "warning" | "info" | string;
  children?: ReactNode;
}) {
  const theme = useGrokTheme();
  const t =
    tone === "success"
      ? theme.tone.success
      : tone === "danger"
        ? theme.tone.danger
        : tone === "warning"
          ? theme.tone.warning
          : theme.tone.info;
  return (
    <span
      style={{
        display: "inline-block",
        background: t.bg,
        color: t.text,
        border: `1px solid ${t.border}`,
        borderRadius: 999,
        padding: "2px 10px",
        fontSize: 12,
        fontWeight: theme.weight.semibold,
      }}
    >
      {children}
    </span>
  );
}

export function Floating({
  edge = "bottom",
  align = "end",
  bar,
  children,
}: {
  edge?: "bottom" | string;
  align?: "end" | "start" | "center" | string;
  bar?: boolean;
  children?: ReactNode;
}) {
  const theme = useGrokTheme();
  const justify =
    align === "start" ? "flex-start" : align === "center" ? "center" : "flex-end";
  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: edge === "bottom" ? 0 : undefined,
        zIndex: 50,
        display: "flex",
        justifyContent: justify,
        padding: "12px 16px",
        pointerEvents: "none",
        background: bar
          ? `linear-gradient(transparent, ${theme.bg.page}ee 35%)`
          : undefined,
      }}
    >
      <div
        style={{
          pointerEvents: "auto",
          display: "flex",
          gap: 8,
          background: theme.bg.elevated,
          border: `1px solid ${theme.border.default}`,
          borderRadius: theme.radius.lg,
          padding: "10px 12px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  const theme = useGrokTheme();
  return (
    <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
      {label ? (
        <span
          style={{ color: theme.text.secondary, fontWeight: theme.weight.medium }}
        >
          {label}
        </span>
      ) : null}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          fontFamily: theme.font.family,
          fontSize: 14,
          padding: "8px 10px",
          borderRadius: theme.radius.md,
          border: `1px solid ${theme.border.default}`,
          background: theme.bg.elevated,
          color: theme.text.primary,
          maxWidth: 220,
        }}
      />
    </label>
  );
}

export function Checklist({
  items,
}: {
  items: Array<{ text: string; done?: boolean; meta?: string }>;
}) {
  const theme = useGrokTheme();
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {items.map((item, i) => (
        <li
          key={i}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            fontSize: 14.5,
            lineHeight: 1.45,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              border: `1.5px solid ${item.done ? theme.tone.success.border : theme.border.default}`,
              background: item.done ? theme.tone.success.bg : theme.bg.elevated,
              color: theme.tone.success.text,
              display: "grid",
              placeItems: "center",
              fontSize: 12,
              flexShrink: 0,
              marginTop: 1,
            }}
          >
            {item.done ? "✓" : ""}
          </span>
          <span>
            <span style={{ color: theme.text.primary }}>{item.text}</span>
            {item.meta ? (
              <span
                style={{
                  display: "block",
                  color: theme.text.tertiary,
                  fontSize: 12.5,
                  marginTop: 2,
                }}
              >
                {item.meta}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Rows({
  rows,
}: {
  rows: Array<{
    lead?: string;
    title: string;
    detail?: string;
    meta?: string;
    status?: { label: string; tone?: string };
  }>;
}) {
  const theme = useGrokTheme();
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {rows.map((row, i) => (
        <div
          key={i}
          style={{
            display: "grid",
            gap: 4,
            padding: "10px 12px",
            border: `1px solid ${theme.border.subtle}`,
            borderRadius: theme.radius.md,
            background: theme.bg.subtle,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              alignItems: "baseline",
            }}
          >
            <div>
              {row.lead ? (
                <div
                  style={{
                    fontSize: 12,
                    color: theme.text.tertiary,
                    marginBottom: 2,
                  }}
                >
                  {row.lead}
                </div>
              ) : null}
              <div style={{ fontWeight: theme.weight.semibold }}>{row.title}</div>
            </div>
            {row.status ? (
              <Status tone={row.status.tone}>{row.status.label}</Status>
            ) : null}
          </div>
          {row.detail ? (
            <div style={{ color: theme.text.secondary, fontSize: 13.5 }}>
              {row.detail}
            </div>
          ) : null}
          {row.meta ? (
            <div style={{ color: theme.text.tertiary, fontSize: 12.5 }}>
              {row.meta}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
