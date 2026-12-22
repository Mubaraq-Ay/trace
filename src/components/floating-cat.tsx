"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CatIcon } from "@hugeicons/core-free-icons";

type Point = { x: number; y: number };
type Drag = { pointer: number; start: Point; origin: Point; moved: boolean };

const storageKey = "trace-octocat";
const size = 64;
const margin = 12;
const arrows: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

function keepInView(point: Point) {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  return {
    x: Math.max(Math.min(margin, (width - size) / 2), Math.min(point.x, width - size - margin), 0),
    y: Math.max(Math.min(margin, (height - size) / 2), Math.min(point.y, height - size - margin), 0),
  };
}

function save(hidden: boolean, point: Point | undefined) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ hidden, point }));
  } catch {
    // The controls continue to work when browser storage is unavailable.
  }
}

export function FloatingCat() {
  const [hidden, setHidden] = useState(false);
  const [point, setPoint] = useState<Point>();
  const [dragging, setDragging] = useState(false);
  const [waving, setWaving] = useState(false);
  const location = useRef<Point>(undefined);
  const drag = useRef<Drag>(undefined);
  const suppressClick = useRef(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
      if (saved?.hidden === true) setHidden(true);
      if (Number.isFinite(saved?.point?.x) && Number.isFinite(saved?.point?.y)) {
        location.current = keepInView(saved.point);
        setPoint(location.current);
      }
    } catch {
      // Use the default placement if the stored preference cannot be read.
    }

    function onResize() {
      if (location.current) {
        location.current = keepInView(location.current);
        setPoint(location.current);
      }
    }

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!waving) return;
    const timer = window.setTimeout(() => setWaving(false), 950);
    return () => window.clearTimeout(timer);
  }, [waving]);

  function move(point: Point) {
    location.current = keepInView(point);
    setPoint(location.current);
  }

  function begin(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = {
      pointer: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: { x: rect.left, y: rect.top },
      moved: false,
    };
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function track(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    const x = event.clientX - active.start.x;
    const y = event.clientY - active.start.y;
    if (!active.moved && Math.hypot(x, y) < 5) return;
    if (!active.moved) {
      setDragging(true);
      active.moved = true;
    }
    move({ x: active.origin.x + x, y: active.origin.y + y });
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    drag.current = undefined;
    suppressClick.current = active.moved;
    setDragging(false);
    if (active.moved) save(false, location.current);
  }

  function changeVisibility(value: boolean) {
    setHidden(value);
    if (value) setWaving(false);
    save(value, location.current);
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      changeVisibility(true);
      toggle.current?.focus();
      return;
    }
    const direction = Object.hasOwn(arrows, event.key) ? arrows[event.key] : undefined;
    if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const distance = event.shiftKey ? 48 : 16;
    event.preventDefault();
    move({ x: rect.left + direction.x * distance, y: rect.top + direction.y * distance });
    save(false, location.current);
  }

  return (
    <>
      <button type="button" ref={toggle} className="theme-toggle" aria-label={hidden ? "Show cat" : "Hide cat"} aria-controls={hidden ? undefined : "floating-cat"}
        title={hidden ? "Show cat" : "Hide cat"} onClick={() => changeVisibility(!hidden)}>
        <HugeiconsIcon icon={CatIcon} size={17} aria-hidden="true" />
      </button>
      {!hidden && (
        <button type="button" id="floating-cat" aria-label="Wave to the Trace cat"
          aria-describedby="cat-controls" title="Drag to move or tap to wave"
          draggable={false} onDragStart={(event) => event.preventDefault()}
          onPointerDown={begin} onPointerMove={track} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
          onKeyDown={handleKeys} onClick={(event) => {
            if (event.detail === 0 || !suppressClick.current) setWaving(true);
          }}
          data-dragging={dragging} data-waving={waving}
          style={point ? { left: point.x, top: point.y } : undefined}
          className={"floating-cat fixed z-20 grid size-[64px] touch-none select-none place-items-center rounded-full border border-highlight-line bg-panel shadow-md outline-offset-2 " +
            (dragging ? "cursor-grabbing " : "cursor-grab ") + (point ? "" : "right-3 bottom-3")}>
          <span className="cat-art" aria-hidden="true">
            <span className="cat-body" />
            <span className="cat-paw cat-paw-left" />
            <span className="cat-paw cat-paw-right" />
            <span className="cat-ear cat-ear-left" />
            <span className="cat-ear cat-ear-right" />
            <span className="cat-face"><span className="cat-snout" /></span>
          </span>
          <span id="cat-controls" className="sr-only">Drag or use arrow keys to move. Hold Shift to move farther. Press Escape to hide, or press Enter or Space to wave.</span>
        </button>
      )}
    </>
  );
}
