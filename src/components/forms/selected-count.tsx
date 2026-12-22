"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "3 selected" beside a group of checkboxes (Figma S3). It counts the checked
 * boxes named `name` in its own fieldset and follows changes; before hydration
 * it shows the server's count.
 */
export function SelectedCount({ name, initial }: { name: string; initial: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(initial);

  useEffect(() => {
    const fieldset = ref.current?.closest("fieldset");
    if (!fieldset) return;
    const update = () =>
      setCount(fieldset.querySelectorAll(`input[name="${CSS.escape(name)}"]:checked`).length);
    update();
    fieldset.addEventListener("change", update);
    return () => fieldset.removeEventListener("change", update);
  }, [name]);

  return (
    <span ref={ref} aria-live="polite" className="ml-auto shrink-0 text-sm whitespace-nowrap font-normal text-muted-foreground">
      {count > 0 ? `${count} selected` : ""}
    </span>
  );
}
