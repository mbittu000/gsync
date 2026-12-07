import { LocalFileEntry, SyncManifest } from "../types";
import { computeGitBlobSha } from "../utils/hash";
import { IgnoreMatcher, normalizePath } from "../utils/ignore";

export interface VaultFileAdapter {
  exists(normalizedPath: string): Promise<boolean>;
  list(normalizedPath: string): Promise<{ files: string[]; folders: string[] }>;
  stat(
    normalizedPath: string
  ): Promise<{ type: "file" | "folder"; ctime: number; mtime: number; size: number } | null>;
  readBinary(normalizedPath: string): Promise<ArrayBuffer>;
  writeBinary(normalizedPath: string, data: ArrayBuffer): Promise<void>;
  remove(normalizedPath: string): Promise<void>;
  mkdir(normalizedPath: string): Promise<void>;
}

const MAX_SYNC_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export async function readSyncIgnore(
  adapter: VaultFileAdapter
): Promise<string | null> {
  try {
    if (await adapter.exists(".syncignore")) {
      const buf = await adapter.readBinary(".syncignore");
      return new TextDecoder("utf-8").decode(buf);
    }
  } catch {
    // Ignore read errors for optional .syncignore
  }
  return null;
}

export async function scanVaultFiles(
  adapter: VaultFileAdapter,
  ignore: IgnoreMatcher,
  previousManifest?: SyncManifest
): Promise<{ files: Map<string, LocalFileEntry>; skippedLargeFiles: string[] }> {
  const files = new Map<string, LocalFileEntry>();
  const skippedLargeFiles: string[] = [];
  const queue: string[] = [""];

  while (queue.length > 0) {
    const folder = queue.shift()!;
    let listed: { files: string[]; folders: string[] };
    try {
      listed = await adapter.list(folder);
    } catch {
      continue;
    }

    for (const subFolder of listed.folders) {
      const normFolder = normalizePath(subFolder);
      if (!normFolder || ignore.isIgnored(normFolder)) {
        continue;
      }
      queue.push(normFolder);
    }

    for (const filePath of listed.files) {
      const normPath = normalizePath(filePath);
      if (!normPath || ignore.isIgnored(normPath)) {
        continue;
      }

      const st = await adapter.stat(normPath);
      if (!st || st.type !== "file") continue;

      if (st.size > MAX_SYNC_FILE_BYTES) {
        skippedLargeFiles.push(normPath);
        continue;
      }

      const cached = previousManifest?.files[normPath];
      if (cached && cached.mtime === st.mtime && cached.size === st.size) {
        files.set(normPath, {
          path: normPath,
          gitSha: cached.gitSha,
          mtime: st.mtime,
          size: st.size,
        });
        continue;
      }

      const buf = await adapter.readBinary(normPath);
      const bytes = new Uint8Array(buf);
      const gitSha = await computeGitBlobSha(bytes);
      files.set(normPath, {
        path: normPath,
        gitSha,
        mtime: st.mtime,
        size: st.size,
      });
    }
  }

  return { files, skippedLargeFiles };
}

export async function ensureParentDirs(
  adapter: VaultFileAdapter,
  filePath: string
): Promise<void> {
  const parts = normalizePath(filePath).split("/");
  if (parts.length <= 1) return;

  let current = "";
  for (let i = 0; i < parts.length - 1; i++) {
    current = current ? `${current}/${parts[i]}` : parts[i];
    if (!(await adapter.exists(current))) {
      await adapter.mkdir(current);
    }
  }
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}
