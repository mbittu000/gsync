import { App, Modal } from "obsidian";
import { ConflictChoice, ConflictContext } from "../types";

export class ConflictModal extends Modal {
  private ctx: ConflictContext;
  private resolvePromise: (choice: ConflictChoice) => void;
  private resolved = false;

  constructor(
    app: App,
    ctx: ConflictContext,
    resolvePromise: (choice: ConflictChoice) => void
  ) {
    super(app);
    this.ctx = ctx;
    this.resolvePromise = resolvePromise;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl("h2", { text: "Sync Conflict Detected" });
    contentEl.createEl("p", {
      text: `Both this device and GitHub modified "${this.ctx.path}". Choose how to resolve it:`,
    });

    const meta = contentEl.createDiv({ cls: "gvs-conflict-meta" });
    meta.createDiv({
      text: `Local: ${formatBytes(this.ctx.localSize)} (${new Date(this.ctx.localMtime).toLocaleString()})`,
    });
    meta.createDiv({
      text: `Remote: ${formatBytes(this.ctx.remoteSize)}`,
    });

    if (this.ctx.isText) {
      const previewText =
        this.ctx.markerText ??
        `--- LOCAL ---\n${this.ctx.localText ?? ""}\n\n--- REMOTE ---\n${this.ctx.remoteText ?? ""}`;
      const preview = contentEl.createEl("pre", { cls: "gvs-diff-preview" });
      preview.setText(previewText.slice(0, 6000));
    } else {
      contentEl.createEl("p", {
        text: "Binary file conflict — preview is unavailable.",
      });
    }

    const btnRow = contentEl.createDiv({ cls: "gvs-button-row" });

    const keepBothBtn = btnRow.createEl("button", {
      text: "Keep Both (Conflict Copy)",
      cls: "mod-cta",
    });
    keepBothBtn.addEventListener("click", () => this.finish("both"));

    if (this.ctx.isText && this.ctx.markerText) {
      const markersBtn = btnRow.createEl("button", {
        text: "Insert Conflict Markers",
      });
      markersBtn.addEventListener("click", () => this.finish("markers"));
    }

    const keepLocalBtn = btnRow.createEl("button", { text: "Keep Local" });
    keepLocalBtn.addEventListener("click", () => this.finish("local"));

    const keepRemoteBtn = btnRow.createEl("button", { text: "Keep Remote" });
    keepRemoteBtn.addEventListener("click", () => this.finish("remote"));
  }

  private finish(choice: ConflictChoice): void {
    if (!this.resolved) {
      this.resolved = true;
      this.resolvePromise(choice);
    }
    this.close();
  }

  onClose(): void {
    if (!this.resolved) {
      this.resolved = true;
      // Safe default: never lose data if user dismisses the modal
      this.resolvePromise("both");
    }
    this.contentEl.empty();
  }
}

export function promptConflictResolution(
  app: App,
  ctx: ConflictContext
): Promise<ConflictChoice> {
  return new Promise((resolve) => {
    const modal = new ConflictModal(app, ctx, resolve);
    modal.open();
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
