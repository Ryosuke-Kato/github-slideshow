import { useState, type FormEvent } from "react";

interface TagPickerProps {
  label: string;
  hint?: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  onAdd: (value: string) => void;
  placeholder?: string;
}

export function TagPicker({
  label,
  hint,
  options,
  selected,
  onToggle,
  onAdd,
  placeholder = "Add custom…",
}: TagPickerProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAdd(draft);
    setDraft("");
    setAdding(false);
  };

  return (
    <section className="tag-section">
      <div className="tag-section__head">
        <h2>{label}</h2>
        {hint ? <p>{hint}</p> : null}
      </div>
      <div className="tag-cloud" role="group" aria-label={label}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              className={`tag ${active ? "tag--active" : ""}`}
              aria-pressed={active}
              onClick={() => onToggle(option)}
            >
              {option}
            </button>
          );
        })}
        {adding ? (
          <form className="tag-add-form" onSubmit={submit}>
            <input
              autoFocus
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
        ) : (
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
    </section>
  );
}
