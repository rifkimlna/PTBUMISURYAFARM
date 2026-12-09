import { del, get, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";

export type UploadResult = {
  url: string;
  key?: string;
  provider: string;
};

export type UploadOptions = {
  folder?: string;
  maxSizeMB?: number;
  allowedTypes?: string[];
};

const ALLOWED_MIME_DEFAULT = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const MAX_SIZE_DEFAULT_MB = 5;

const STORAGE_ROOT = process.env.STORAGE_ROOT?.trim() || path.join(process.cwd(), "storage");
const UPLOAD_ROOT = path.join(STORAGE_ROOT, "uploads");
const PRIVATE_ROOT = path.join(STORAGE_ROOT, "private");
const LEGACY_UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

// Vercel Blob: public store untuk foto, private store untuk dokumen sensitif.
// Di ArenHost/dev, kalau token tidak diisi, otomatis fallback ke disk lokal.
// Token bisa eksplisit per store, atau memakai default env Vercel (OIDC/store_id).
const BLOB_PUBLIC_TOKEN =
  process.env.BLOB_PUBLIC_READ_WRITE_TOKEN?.trim() ||
  process.env.BLOB_READ_WRITE_TOKEN?.trim();
const BLOB_PRIVATE_TOKEN =
  process.env.BLOB_PRIVATE_READ_WRITE_TOKEN?.trim() ||
  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN?.trim();

const IS_VERCEL = Boolean(process.env.VERCEL);
// Di Vercel, panggilan Blob tanpa token memakai OIDC + BLOB_STORE_ID.
const USE_PUBLIC_BLOB = Boolean(BLOB_PUBLIC_TOKEN) || IS_VERCEL;
const USE_PRIVATE_BLOB = Boolean(BLOB_PRIVATE_TOKEN) || IS_VERCEL;

function blobToken(access: "public" | "private"): { token?: string } {
  const token = access === "public" ? BLOB_PUBLIC_TOKEN : BLOB_PRIVATE_TOKEN;
  return token ? { token } : {};
}

const PUBLIC_BLOB_URL_RE = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//i;
const PRIVATE_BLOB_URL_RE = /^https:\/\/[^/]+\.private\.blob\.vercel-storage\.com\//i;

function isPublicBlobUrl(url: string): boolean {
  return PUBLIC_BLOB_URL_RE.test(url);
}

function isPrivateBlobUrl(url: string): boolean {
  return PRIVATE_BLOB_URL_RE.test(url);
}

function pathnameFromBlobUrl(url: string): string | null {
  try {
    return new URL(url).pathname.replace(/^\//, "");
  } catch {
    return null;
  }
}

function isBlobNotFound(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "BlobNotFoundError" || /not found|404/i.test(error.message))
  );
}

export function validateFile(file: File, opts: UploadOptions = {}) {
  const max = opts.maxSizeMB ?? MAX_SIZE_DEFAULT_MB;
  const allowed = opts.allowedTypes ?? ALLOWED_MIME_DEFAULT;

  if (!allowed.includes(file.type)) {
    throw new Error(`Tipe file tidak diizinkan: ${file.type}. Allowed: ${allowed.join(", ")}`);
  }
  if (file.size > max * 1024 * 1024) {
    throw new Error(`Ukuran file terlalu besar: ${(file.size / 1024 / 1024).toFixed(2)}MB > ${max}MB`);
  }
}

function safeJoin(root: string, ...segments: string[]): string | null {
  const target = path.resolve(root, ...segments);
  const base = path.resolve(root);
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return target;
}

function sanitizeFolder(folder: string): string {
  return folder
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .slice(0, 3)
    .join("/");
}

function randomName(ext: string): string {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  const prefix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${Date.now()}.${ext}`;
}

function inferMimeFromExt(ext: string): string {
  switch (ext) {
    case "pdf":
      return "application/pdf";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    default:
      return "application/octet-stream";
  }
}

function extFromName(name: string): string {
  const raw = name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  return raw === "jpeg" ? "jpg" : raw;
}

async function writeFileAt(root: string, relative: string, data: Buffer): Promise<boolean> {
  const target = safeJoin(root, relative);
  if (!target) return false;
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
  return true;
}

async function readFileAt(
  root: string,
  relative: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const target = safeJoin(root, relative);
  if (!target) return null;
  try {
    const data = await fs.readFile(/* turbopackIgnore: true */ target);
    return {
      data: new Uint8Array(data),
      contentType: inferMimeFromExt(extFromName(target)),
    };
  } catch {
    return null;
  }
}

async function deleteFileAt(root: string, relative: string): Promise<void> {
  const target = safeJoin(root, relative);
  if (!target) return;
  try {
    await fs.unlink(target);
  } catch {
    // best-effort
  }
}

export function resolvePrivateStorageKey(fileUrl: string, folder: string): string | null {
  const prefix = `/api/files/${folder}/`;
  if (!fileUrl.startsWith(prefix)) return null;
  const name = fileUrl.slice(prefix.length);
  if (!name || name.includes("/") || name.includes("..") || name.includes("\\")) return null;
  return `${folder}/${name}`;
}

export async function downloadPrivateFile(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const normalized = key.replace(/\\/g, "/");
  if (!normalized || normalized.includes("..") || normalized.startsWith("/")) return null;

  // Blob private: file baru hasil upload di Vercel/ArenHost.
  if (USE_PRIVATE_BLOB) {
    try {
      const result = await get(normalized, {
        access: "private",
        ...blobToken("private"),
      });
      if (result?.statusCode === 200) {
        const buffer = await new Response(result.stream).arrayBuffer();
        return {
          data: new Uint8Array(buffer),
          contentType:
            result.blob.contentType || inferMimeFromExt(extFromName(normalized)),
        };
      }
    } catch (e) {
      if (!isBlobNotFound(e)) {
        console.error("[Storage] Gagal baca Blob private:", e);
      }
      // Lanjut fallback ke file lokal lama (kalau ada).
    }
  }

  const fromPrivate = await readFileAt(PRIVATE_ROOT, normalized);
  if (fromPrivate) return fromPrivate;

  return readFileAt(LEGACY_UPLOAD_ROOT, normalized);
}

export async function readPublicFile(
  segments: string[]
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const relative = segments.join("/");
  if (!relative || relative.includes("..") || relative.includes("\\")) return null;

  const fromStorage = await readFileAt(UPLOAD_ROOT, relative);
  if (fromStorage) return fromStorage;

  return readFileAt(LEGACY_UPLOAD_ROOT, relative);
}

export async function uploadFotoLapangan(file: File, opts: UploadOptions = {}): Promise<UploadResult> {
  validateFile(file, opts);
  const folder = sanitizeFolder(opts.folder || "riwayat-kesehatan") || "umum";
  const ext = extFromName(file.name);
  const name = randomName(ext);
  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = file.type || inferMimeFromExt(ext);

  if (USE_PUBLIC_BLOB) {
    try {
      const blob = await put(`uploads/${folder}/${name}`, buffer, {
        access: "public",
        ...blobToken("public"),
        contentType,
        addRandomSuffix: false,
      });
      return { url: blob.url, key: blob.pathname, provider: "vercel-blob-public" };
    } catch (e) {
      if (process.env.VERCEL) throw e;
      console.error("[Storage] Upload Blob publik gagal, fallback ke lokal:", e);
    }
  } else if (process.env.VERCEL) {
    throw new Error(
      "Storage Vercel Blob publik belum dikonfigurasi (BLOB_PUBLIC_READ_WRITE_TOKEN)."
    );
  }

  const relative = `${folder}/${name}`;
  const ok = await writeFileAt(UPLOAD_ROOT, relative, buffer);
  if (!ok) throw new Error("Folder upload tidak valid");

  return { url: `/uploads/${relative}`, key: relative, provider: "local" };
}

export async function deleteFotoLapangan(keyOrUrl: string): Promise<void> {
  if (isPublicBlobUrl(keyOrUrl)) {
    if (!USE_PUBLIC_BLOB) return;
    try {
      await del(keyOrUrl.split("?")[0], blobToken("public"));
    } catch (e) {
      if (!isBlobNotFound(e)) {
        console.error("[Storage] Gagal hapus Blob publik:", e);
      }
    }
    return;
  }

  // Dukung key pathname Blob (mis. "uploads/pohon-geotag/xxx.jpg").
  if (USE_PUBLIC_BLOB && keyOrUrl.startsWith("uploads/")) {
    try {
      await del(keyOrUrl, blobToken("public"));
    } catch (e) {
      if (!isBlobNotFound(e)) {
        console.error("[Storage] Gagal hapus Blob publik:", e);
      }
    }
    return;
  }

  if (!keyOrUrl.startsWith("/uploads/")) return;
  const relative = keyOrUrl.slice("/uploads/".length);
  if (!relative || relative.includes("..")) return;

  await deleteFileAt(UPLOAD_ROOT, relative);
  await deleteFileAt(LEGACY_UPLOAD_ROOT, relative);
}

export async function parseFotoFromFormData(formData: FormData, field = "foto"): Promise<File | null> {
  const file = formData.get(field);
  if (!file || !(file instanceof File) || file.size === 0) return null;
  return file;
}

export type BuktiFileResult = {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
};

const BUKTI_FOLDER = "bukti-transaksi";
const BUKTI_MAX_SIZE_MB = 10;
const BUKTI_ALLOWED_MIME = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
const BUKTI_ALLOWED_EXT = ["pdf", "jpg", "jpeg", "png", "webp"];

export function validateBuktiFile(file: File): void {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  const allowedByMime = BUKTI_ALLOWED_MIME.includes(file.type);
  const allowedByExt = BUKTI_ALLOWED_EXT.includes(ext);
  if (!allowedByMime && !allowedByExt) {
    const safeExt = allowedByExt ? ext : file.type;
    throw new Error(`Tipe file tidak didukung: ${safeExt}. Gunakan PDF, JPG, PNG, atau WEBP.`);
  }
  if (file.size > BUKTI_MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(
      `Ukuran "${file.name}" melebihi ${BUKTI_MAX_SIZE_MB}MB (${(file.size / 1024 / 1024).toFixed(2)}MB)`
    );
  }
}

async function saveBuktiFile(file: File): Promise<BuktiFileResult> {
  validateBuktiFile(file);

  const ext = extFromName(file.name);
  const storedName = randomName(ext);
  const relative = `${BUKTI_FOLDER}/${storedName}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = file.type || inferMimeFromExt(ext);

  if (USE_PRIVATE_BLOB) {
    try {
      await put(relative, buffer, {
        access: "private",
        ...blobToken("private"),
        contentType,
        addRandomSuffix: false,
      });
      return {
        fileName: file.name,
        fileUrl: `/api/files/${relative}`,
        fileType: contentType,
        fileSize: file.size,
      };
    } catch (e) {
      if (process.env.VERCEL) throw e;
      console.error("[Storage] Upload Blob private gagal, fallback ke lokal:", e);
    }
  } else if (process.env.VERCEL) {
    throw new Error(
      "Storage Vercel Blob private belum dikonfigurasi (BLOB_PRIVATE_READ_WRITE_TOKEN)."
    );
  }

  const ok = await writeFileAt(PRIVATE_ROOT, relative, buffer);
  if (!ok) throw new Error("Folder penyimpanan bukti tidak valid");

  return {
    fileName: file.name,
    fileUrl: `/api/files/${relative}`,
    fileType: contentType,
    fileSize: file.size,
  };
}

export async function saveBuktiFiles(files: File[]): Promise<{
  items: BuktiFileResult[];
  errors: { fileName: string; message: string }[];
}> {
  const items: BuktiFileResult[] = [];
  const errors: { fileName: string; message: string }[] = [];

  for (const file of files) {
    try {
      const item = await saveBuktiFile(file);
      items.push(item);
    } catch (e) {
      errors.push({
        fileName: file.name,
        message: e instanceof Error ? e.message : "Gagal menyimpan file",
      });
    }
  }

  return { items, errors };
}

export async function deleteBuktiFile(fileUrl: string): Promise<void> {
  if (!fileUrl) return;

  const privateKey = resolvePrivateStorageKey(fileUrl, BUKTI_FOLDER);
  if (privateKey) {
    if (USE_PRIVATE_BLOB) {
      try {
        await del(privateKey, blobToken("private"));
      } catch (e) {
        if (!isBlobNotFound(e)) {
          console.error("[Storage] Gagal hapus Blob private:", e);
        }
      }
    }
    await deleteFileAt(PRIVATE_ROOT, privateKey);
    return;
  }

  if (isPrivateBlobUrl(fileUrl) && USE_PRIVATE_BLOB) {
    const pathname = pathnameFromBlobUrl(fileUrl);
    if (pathname) {
      try {
        await del(pathname, blobToken("private"));
      } catch (e) {
        if (!isBlobNotFound(e)) {
          console.error("[Storage] Gagal hapus Blob private:", e);
        }
      }
    }
    return;
  }

  if (!fileUrl.startsWith(`/uploads/${BUKTI_FOLDER}/`)) return;
  await deleteFileAt(LEGACY_UPLOAD_ROOT, fileUrl.slice("/uploads/".length));
}

export function resolveBuktiFilePath(fileUrl: string): string | null {
  if (!fileUrl || !fileUrl.startsWith(`/uploads/${BUKTI_FOLDER}/`)) return null;
  return safeJoin(LEGACY_UPLOAD_ROOT, fileUrl.slice("/uploads/".length));
}

export async function readBuktiFile(
  fileUrl: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const privateKey = resolvePrivateStorageKey(fileUrl, BUKTI_FOLDER);
  if (privateKey) return downloadPrivateFile(privateKey);

  if (isPrivateBlobUrl(fileUrl) && USE_PRIVATE_BLOB) {
    const pathname = pathnameFromBlobUrl(fileUrl);
    if (pathname) return downloadPrivateFile(pathname);
  }

  if (!fileUrl.startsWith(`/uploads/${BUKTI_FOLDER}/`)) return null;
  const relative = fileUrl.slice("/uploads/".length);
  const fromStorage = await readFileAt(UPLOAD_ROOT, relative);
  if (fromStorage) return fromStorage;
  return readFileAt(LEGACY_UPLOAD_ROOT, relative);
}

const CV_FOLDER = "cv";
const CV_MAX_SIZE_MB = 5;

export async function saveCvFile(file: File): Promise<UploadResult> {
  validateFile(file, {
    maxSizeMB: CV_MAX_SIZE_MB,
    allowedTypes: ["application/pdf", "application/octet-stream"],
  });
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("CV harus berupa file PDF");
  }

  const storedName = randomName("pdf");
  const relative = `${CV_FOLDER}/${storedName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (USE_PRIVATE_BLOB) {
    try {
      await put(relative, buffer, {
        access: "private",
        ...blobToken("private"),
        contentType: "application/pdf",
        addRandomSuffix: false,
      });
      return { url: `/api/files/${relative}`, key: relative, provider: "vercel-blob-private" };
    } catch (e) {
      if (process.env.VERCEL) throw e;
      console.error("[Storage] Upload CV ke Blob gagal, fallback ke lokal:", e);
    }
  } else if (process.env.VERCEL) {
    throw new Error(
      "Storage Vercel Blob private belum dikonfigurasi (BLOB_PRIVATE_READ_WRITE_TOKEN)."
    );
  }

  const ok = await writeFileAt(PRIVATE_ROOT, relative, buffer);
  if (!ok) throw new Error("Folder penyimpanan CV tidak valid");

  return { url: `/api/files/${relative}`, key: relative, provider: "local-private" };
}

export async function deleteCvFile(cvUrl: string): Promise<void> {
  if (!cvUrl) return;

  const privateKey = resolvePrivateStorageKey(cvUrl, CV_FOLDER);
  if (privateKey) {
    if (USE_PRIVATE_BLOB) {
      try {
        await del(privateKey, blobToken("private"));
      } catch (e) {
        if (!isBlobNotFound(e)) {
          console.error("[Storage] Gagal hapus CV di Blob:", e);
        }
      }
    }
    await deleteFileAt(PRIVATE_ROOT, privateKey);
    return;
  }

  if (isPrivateBlobUrl(cvUrl) && USE_PRIVATE_BLOB) {
    const pathname = pathnameFromBlobUrl(cvUrl);
    if (pathname) {
      try {
        await del(pathname, blobToken("private"));
      } catch (e) {
        if (!isBlobNotFound(e)) {
          console.error("[Storage] Gagal hapus CV di Blob:", e);
        }
      }
    }
    return;
  }

  if (!cvUrl.startsWith(`/uploads/${CV_FOLDER}/`)) return;
  await deleteFileAt(LEGACY_UPLOAD_ROOT, cvUrl.slice("/uploads/".length));
}
