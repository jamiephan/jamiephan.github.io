import { useEffect, useId, useRef, type ReactNode } from "react";

interface ExploreDialogProps {
  open: boolean;
  onClose: () => void;
}

const controls: [action: string, how: ReactNode][] = [
  ["Rotate", "Drag with mouse or one finger"],
  ["Zoom", "Mouse wheel, pinch, or hold − / +"],
  ["Pan", "Right-click drag, or drag with two fingers"],
  [
    "Roll",
    <>
      Hold <kbd>Q</kbd> / <kbd>E</kbd> or the roll buttons
    </>,
  ],
  ["Fly to a planet", "Click or tap it, or pick from the list"],
  [
    "Reset the view",
    <>
      <kbd>R</kbd> or Reset
    </>,
  ],
  [
    "Flight mode",
    <>
      <kbd>F</kbd> or Flight mode
    </>,
  ],
  [
    "Back to the page",
    <>
      <kbd>Esc</kbd> or Back to page
    </>,
  ],
];

export function ExploreDialog({ open, onClose }: ExploreDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="explore-dialog" aria-labelledby={titleId} onClose={onClose}>
      <form method="dialog" className="explore-dialog__dismiss">
        <button type="submit" className="button button--icon" aria-label="Close">
          <svg className="button-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </form>
      <h2 id={titleId}>Hehe, you found me!</h2>
      <p>You can now fully control the universe.</p>
      <dl className="explore-dialog__controls">
        {controls.map(([action, how]) => (
          <div key={action}>
            <dt>{action}</dt>
            <dd>{how}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog" className="explore-dialog__actions">
        <button type="submit" className="button button--primary" autoFocus>
          Start exploring
        </button>
      </form>
    </dialog>
  );
}
