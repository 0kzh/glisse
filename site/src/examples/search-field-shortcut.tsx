import { SearchField } from "glisse";
import { useEffect, useRef, useState } from "react";

export default function Example() {
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      field.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    <SearchField
      ref={field}
      aria-label="Search"
      aria-keyshortcuts="Meta+K"
      value={value}
      onValueChange={setValue}
      trailing={value ? null : <kbd>⌘K</kbd>}
      style={{ width: 260 }}
    />
  );
}
