// UI primitives. Feature code builds on these; styling lives in styles/ui.css.

import type { ComponentChildren, JSX } from 'preact';
import { Icon, type IconName } from './Icon';

type BtnVariant = 'primary' | 'outlined' | 'quiet' | 'ghost' | 'live';

export function Button({
  variant = 'quiet',
  size,
  icon,
  iconAfter,
  children,
  class: cls,
  ...rest
}: {
  variant?: BtnVariant;
  size?: 'lg';
  icon?: IconName;
  iconAfter?: IconName;
  children?: ComponentChildren;
} & Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'size'>) {
  return (
    <button
      type="button"
      class={['btn', `btn--${variant}`, size === 'lg' && 'btn--lg', cls].filter(Boolean).join(' ')}
      {...rest}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
      {iconAfter && <Icon name={iconAfter} size={16} />}
    </button>
  );
}

export function Pill({
  kind,
  children,
}: {
  kind?: 'critical' | 'plain' | 'tag';
  children: ComponentChildren;
}) {
  return <span class={['pill', kind && `pill--${kind}`].filter(Boolean).join(' ')}>{children}</span>;
}

export interface SegItem {
  id: string;
  label: string;
  count?: number;
  icon?: IconName;
}

export function Segmented({
  items,
  value,
  onChange,
  label,
  role = 'tablist',
}: {
  items: SegItem[];
  value: string | null;
  onChange: (id: string) => void;
  label: string;
  role?: 'tablist' | 'group';
}) {
  return (
    <div class="seg" role={role} aria-label={label}>
      {items.map((it) => (
        <button
          type="button"
          key={it.id}
          role={role === 'tablist' ? 'tab' : undefined}
          aria-selected={role === 'tablist' ? (value === it.id ? 'true' : 'false') : undefined}
          aria-pressed={role === 'group' ? (value === it.id ? 'true' : 'false') : undefined}
          class="seg__btn"
          onClick={() => onChange(it.id)}
        >
          {it.icon && <Icon name={it.icon} size={14} />}
          {it.label}
          {!!it.count && (
            <span class="seg__count" aria-label={`${it.count} selected`}>
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function ProductTile({
  name,
  sub,
  pressed,
  onToggle,
  count,
}: {
  name: string;
  sub: string;
  pressed: boolean;
  onToggle: () => void;
  /** undefined while the catalog is loading, 0 when the product has no use cases yet. */
  count: number | undefined;
}) {
  const empty = count === 0;
  const countLabel = count === undefined ? 'Counting…' : empty ? 'No use cases yet' : `${count} use cases`;
  return (
    <button
      type="button"
      class={['tile', empty && 'tile--empty'].filter(Boolean).join(' ')}
      aria-pressed={pressed ? 'true' : 'false'}
      onClick={onToggle}
    >
      <span class="tile__box">{pressed && <Icon name="check" size={12} strokeWidth={3.5} />}</span>
      <span class="tile__text">
        <span class="tile__name">{name}</span>
        <span class="tile__sub">{sub}</span>
      </span>
      <span
        class={['tile__count', empty && 'tile__count--empty', count === undefined && 'tile__count--pending']
          .filter(Boolean)
          .join(' ')}
      >
        {countLabel}
      </span>
    </button>
  );
}

export function OptionCard({
  icon,
  name,
  sub,
  pressed,
  onSelect,
}: {
  icon: IconName;
  name: string;
  sub: string;
  pressed: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" class="option" aria-pressed={pressed ? 'true' : 'false'} onClick={onSelect}>
      <span class="option__icon">
        <Icon name={icon} size={18} strokeWidth={1.8} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <span class="option__name">{name}</span>
        <span class="option__sub">{sub}</span>
      </span>
    </button>
  );
}

export function Banner({
  tone = 'warning',
  children,
  action,
}: {
  tone?: 'warning' | 'error' | 'info';
  children: ComponentChildren;
  action?: ComponentChildren;
}) {
  return (
    <div
      class={['banner', tone !== 'warning' && `banner--${tone}`].filter(Boolean).join(' ')}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <span>{children}</span>
      {action}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 14 }: { width?: string; height?: number }) {
  return (
    <span class="skeleton" style={{ display: 'block', width, height: `${height}px` }} aria-hidden="true" />
  );
}
