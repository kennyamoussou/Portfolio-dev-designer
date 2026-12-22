import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DropZone from "@/components/admin/dropzone";

describe("DropZone", () => {
  it("hands the picked files over even though the input is reset right after", () => {
    const onFiles = vi.fn();
    render(
      <DropZone
        title="Ajoutez une photo"
        hint="JPG, PNG ou WebP"
        inputLabel="Choisir une photo"
        accept="image/jpeg"
        actionLabel="Choisir"
        onFiles={onFiles}
      />,
    );

    const input = screen.getByLabelText("Choisir une photo") as HTMLInputElement;
    // Browsers hand out a live FileList: clearing input.value empties it.
    const liveFiles = [new File(["x"], "photo.jpg", { type: "image/jpeg" })];
    Object.defineProperty(input, "files", {
      configurable: true,
      get: () => liveFiles,
    });
    const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => valueDescriptor?.get?.call(input) ?? "",
      set: (next: string) => {
        liveFiles.length = 0;
        valueDescriptor?.set?.call(input, next);
      },
    });

    fireEvent.change(input);

    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0]).toHaveLength(1);
    expect(onFiles.mock.calls[0][0][0].name).toBe("photo.jpg");
    expect(input.value).toBe("");
  });

  it("accepts dropped files and ignores drops while busy", () => {
    const onFiles = vi.fn();
    const { rerender } = render(
      <DropZone
        title="Ajoutez une vidéo"
        hint="MP4 ou WebM"
        inputLabel="Choisir une vidéo"
        accept="video/mp4"
        actionLabel="Choisir"
        onFiles={onFiles}
      />,
    );

    const zone = screen.getByText("Ajoutez une vidéo").closest(".border-dashed") as HTMLElement;
    const file = new File(["x"], "clip.mp4", { type: "video/mp4" });
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0][0].name).toBe("clip.mp4");

    rerender(
      <DropZone
        title="Ajoutez une vidéo"
        hint="MP4 ou WebM"
        inputLabel="Choisir une vidéo"
        accept="video/mp4"
        actionLabel="Choisir"
        busy
        onFiles={onFiles}
      />,
    );
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(onFiles).toHaveBeenCalledTimes(1);
  });
});
