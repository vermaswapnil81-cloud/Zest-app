import type { ReactNode } from 'react';
export interface NavItem { label: string; href: string; icon?: ReactNode }
/** Destination list is supplied by the caller; later IA reconciliation stays out of Phase 1. */
export function Navigation({ items, activeHref }: { items: NavItem[]; activeHref: string }) {
  return <nav className="z-nav" aria-label="Main navigation">{items.map(item => <a key={item.href} href={item.href} aria-current={item.href === activeHref ? 'page' : undefined}>{item.icon}<span>{item.label}</span></a>)}</nav>;
}
