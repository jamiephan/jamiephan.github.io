/**
 * A keycap hint inside a button, shown only where there's a keyboard (see `.button__key`).
 * Hidden from assistive tech: the button's `aria-keyshortcuts` carries the same information.
 */
export function ShortcutKey({ children }: { children: string }) {
  return (
    <kbd className="button__key" aria-hidden="true">
      {children}
    </kbd>
  );
}
