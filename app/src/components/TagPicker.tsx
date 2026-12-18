import { useEffect, useRef, useState, type FormEvent } from "react";

interface TagPickerProps {
  label: string;
  hint?: string;
  options: string[];
  selected: string[];
  /** Visually mark the language (or tag) currently being edited. */
  focused?: string | null;
  onToggle: (value: string) => void;
  onAdd?: (value: string) => void;
  placeholder?: string;
  /** Render without outer section chrome (for nested panels). */
  embedded?: boolean;
  hideAdd?: boolean;
}

export function TagPicker({
  label,
  hint,
  options,
  selected,
  focused = null,
  onToggle,
  onAdd,
  placeholder = "Add custom…",
  embedded = false,
  hideAdd = false,
}: TagPickerProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!adding) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [adding]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !onAdd) return;
    onAdd(draft);
    setDraft("");
    setAdding(false);
  };
  const allowAdd = Boolean(onAdd) && !hideAdd;

  const addForm = adding ? (
    <form className="tag-add-form" onSubmit={submit}>
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <button type="submit" className="tag-add-confirm">
        Add
      </button>
      <button
        type="button"
        className="tag-add-cancel"
        onClick={() => {
          setAdding(false);
          setDraft("");
        }}
      >
        Cancel
      </button>
    </form>
  ) : null;

  const cloud = (
    <div className="tag-cloud" role="group" aria-label={label}>
      {addForm}
      {options.map((option) => {
        const active = selected.includes(option);
        const isFocused = focused === option;
        return (
          <button
            key={option}
            type="button"
            className={`tag ${active ? "tag--active" : ""} ${isFocused ? "tag--focused" : ""}`}
            aria-pressed={active}
            aria-current={isFocused ? "true" : undefined}
            onClick={() => onToggle(option)}
          >
            {option}
          </button>
        );
      })}
      {!allowAdd || adding ? null : (
        <button
          type="button"
          className="tag-plus"
          aria-label={`Add custom ${label.toLowerCase()}`}
          onClick={() => setAdding(true)}
        >
          +
        </button>
      )}
    </div>
  );

  if (embedded) return cloud;

  return (
    <section className="tag-section">
      <div className="tag-section__head">
        <h2>{label}</h2>
        {hint ? <p>{hint}</p> : null}
      </div>
      {cloud}
    </section>
  );
}
