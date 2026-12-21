"use client";

import { Plus } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

interface PopoverMenuProps {
  label: ReactNode;
  align?: "center" | "end";
  opensOnHover?: boolean;
  children: (closeMenu: () => void) => ReactNode;
}

const ALIGN_CLASSES = {
  center: "left-1/2 -translate-x-1/2",
  end: "right-0",
};

export function PopoverMenu({
  label,
  align = "center",
  opensOnHover = false,
  children,
}: PopoverMenuProps) {
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const isHoveredRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  function closeMenu() {
    setIsOpen(false);
  }

  function handleHover(event: ReactPointerEvent, isHovered: boolean) {
    if (!opensOnHover || event.pointerType !== "mouse") {
      return;
    }

    isHoveredRef.current = isHovered;
    setIsOpen(isHovered);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      closeMenu();
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onPointerEnter={(event) => handleHover(event, true)}
      onPointerLeave={(event) => handleHover(event, false)}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          closeMenu();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        // Hover already opened the menu for a mouse, so a click must not close it again.
        onClick={() => setIsOpen((wasOpen) => isHoveredRef.current || !wasOpen)}
        className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap py-2 font-heading text-caption font-medium"
      >
        {label}

        <Plus
          aria-hidden="true"
          className={`h-3.5 w-3.5 transition-transform duration-300 ${
            isOpen ? "rotate-45" : ""
          }`}
        />
      </button>

      <div
        id={panelId}
        inert={!isOpen}
        data-open={isOpen}
        className={`nav-menu-panel absolute top-full z-30 w-80 pt-3 ${ALIGN_CLASSES[align]}`}
      >
        <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-border-default bg-surface p-2 text-ink-primary">
          {children(closeMenu)}
        </div>
      </div>
    </div>
  );
}
