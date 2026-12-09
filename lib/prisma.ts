import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

// Deteksi error koneksi DB agar API bisa balas 503 ramah, bukan bocorkan stack.
export function isDbConnectionError(e: unknown): boolean {
  const code = (e as { code?: unknown } | null | undefined)?.code;
  if (
    code === "ECONNREFUSED" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ENOTFOUND" ||
    code === "ER_ACCESS_DENIED_ERROR" ||
    code === "ER_BAD_DB_ERROR" ||
    code === "ER_CON_COUNT_ERROR" ||
    code === "PROTOCOL_CONNECTION_LOST" ||
    code === "ER_LOCK_WAIT_TIMEOUT" ||
    // Kode Prisma yang muncul saat pool/koneksi tidak bisa didapat.
    code === "P1001" ||
    code === "P1002" ||
    code === "P2024" ||
    code === "P2039"
  ) {
    return true;
  }
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return /can't connect|connect econnrefused|connection\s*(terminated|refused|timed out|timeout)|connect_timeout|acquire timeout|pool.*(closed|timeout|failed to retrieve)|access denied for user|unknown database|too many connections|server closed the connection/i.test(
    msg
  );
}

export function dbUnreachableMessage(): string {
  if (!process.env.DATABASE_URL) {
    return "Database tidak terhubung (DATABASE_URL belum diisi). Isi di environment hosting lalu restart aplikasi.";
  }
  return "Database tidak terhubung. Cek DATABASE_URL (host, nama database, user, password) dan pastikan database MySQL aktif.";
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("[prisma] DATABASE_URL belum diisi. Isi environment MySQL lalu restart aplikasi.");
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function parseConnectionString(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port ? Number.parseInt(parsed.port, 10) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    ssl:
      parsed.searchParams.get("ssl") === "true" ||
      parsed.searchParams.get("ssl") === "require" ||
      parsed.searchParams.get("ssl") === "required"
        ? {}
        : undefined,
  };
}

function createClient() {
  // Pool kecil: shared hosting punya batas max_user_connections.
  const parsedMax = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10);
  const max = Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : 3;

  const base = {
    connectionLimit: max,
    // Fail-fast: lebih baik balas 503 dalam 5 detik daripada menggantung 15 detik.
    connectTimeout: 5000,
    acquireTimeout: 5000,
    idleTimeout: 30000,
    timezone: "Z",
  };

  const adapter = connectionString
    ? new PrismaMariaDb({ ...parseConnectionString(connectionString), ...base })
    : new PrismaMariaDb({ host: "127.0.0.1", port: 3306, user: "root", database: "", ...base });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

// Simpan juga di production supaya satu instance serverless memakai pool yang sama.
globalForPrisma.prisma = prisma;
