import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DropZoneProps {
  /** Main invitation, e.g. "Ajoutez la photo principale". */
  title: string;
  /** Format hint, e.g. "Glissez … ou JPG, PNG ou WebP · réduite automatiquement". */
  hint: string;
  /** Accessible name of the hidden file input. */
  inputLabel: string;
  /** Value of the input's accept attribute. */
  accept: string;
  multiple?: boolean;
  busy?: boolean;
  busyLabel?: string;
  /** Label of the browse button. */
  actionLabel: string;
  onFiles: (files: File[]) => void;
  /** Optional preview shown above the invitation (e.g. the current cover). */
  preview?: ReactNode;
}

/** Drag-and-drop area backed by a regular file picker for keyboard and mobile. */
export default function DropZone({
  title,
  hint,
  inputLabel,
  accept,
  multiple = false,
  busy = false,
  busyLabel = "Envoi…",
  actionLabel,
  onFiles,
  preview,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const submit = (list: FileList | File[] | null | undefined) => {
    if (!list) return;
    const files = Array.from(list);
    if (files.length > 0) onFiles(files);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    submit(event.dataTransfer?.files);
  };

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        if (!busy) setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
      className={cn(
        "border border-dashed p-5 transition-colors",
        dragging ? "border-accent bg-accent/5" : "border-line",
      )}
    >
      {preview ? <div className="mb-5 flex justify-center">{preview}</div> : null}
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-paper">{busy ? busyLabel : title}</p>
        <p className="max-w-lg text-[11px] leading-relaxed text-stone">{hint}</p>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="mt-2 cursor-pointer border border-line px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:border-paper disabled:cursor-not-allowed disabled:opacity-40"
        >
          {actionLabel}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          aria-label={inputLabel}
          className="hidden"
          onChange={(event) => {
            // Copy the files BEFORE clearing the input: its FileList is live,
            // so resetting the value empties it and nothing would be uploaded.
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            submit(files);
          }}
        />
      </div>
    </div>
  );
}
