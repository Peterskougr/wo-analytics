import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Storage abstraction. The MVP ships a local-disk provider; an S3-compatible
// provider can be added later by implementing the same interface and switching
// on STORAGE_DRIVER. Nothing outside this module knows where bytes physically
// live — callers only deal with opaque storage keys.

export interface StorageProvider {
  put(key: string, data: Uint8Array | Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

class LocalStorageProvider implements StorageProvider {
  constructor(private readonly baseDir: string) {}

  private resolve(key: string): string {
    // Guard against path traversal in keys.
    const safe = key.replace(/\.\.(\/|\\|$)/g, "");
    return path.join(this.baseDir, safe);
  }

  async put(key: string, data: Uint8Array | Buffer): Promise<void> {
    const target = this.resolve(key);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, data);
  }

  async get(key: string): Promise<Buffer> {
    return fs.readFile(this.resolve(key));
  }

  async delete(key: string): Promise<void> {
    await fs.rm(this.resolve(key), { force: true });
  }
}

let provider: StorageProvider | null = null;

export function getStorage(): StorageProvider {
  if (provider) return provider;
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "local") {
    const dir = process.env.STORAGE_LOCAL_DIR ?? "./storage";
    provider = new LocalStorageProvider(path.resolve(dir));
    return provider;
  }
  throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`);
}

/** Build a namespaced, collision-resistant storage key for a job's file. */
export function buildStorageKey(
  jobId: string,
  category: string,
  fileName: string,
): string {
  const ext = path.extname(fileName) || "";
  const unique = crypto.randomBytes(8).toString("hex");
  return path.posix.join("jobs", jobId, category, `${unique}${ext}`);
}
