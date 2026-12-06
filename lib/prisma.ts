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
    code === "ER_LOCK_WAIT_TIMEOUT"
  ) {
    return true;
  }
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return /can't connect|connect econnrefused|connection\s*(terminated|refused|timed out|timeout)|connect_timeout|acquire timeout|pool.*(closed|timeout)|access denied for user|unknown database|too many connections|server closed the connection/i.test(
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
    ssl: parsed.searchParams.get("ssl") === "true" ? {} : undefined,
  };
}

function createClient() {
  // Pool kecil: shared hosting punya batas max_user_connections.
  const parsedMax = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10);
  const max = Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : 3;

  const base = {
    connectionLimit: max,
    connectTimeout: 15000,
    acquireTimeout: 15000,
    idleTimeout: 60000,
    timezone: "Z",
  };

  const adapter = connectionString
    ? new PrismaMariaDb({ ...parseConnectionString(connectionString), ...base })
    : new PrismaMariaDb({ host: "127.0.0.1", port: 3306, user: "root", database: "", ...base });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
