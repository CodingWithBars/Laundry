import mysql, {
  type Pool,
  type PoolOptions,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";

const globalForMysql = globalThis as typeof globalThis & {
  __freshfoldPool?: Pool;
};

function buildPoolConfig(): PoolOptions {
  const connectionLimit = Number(
    process.env.MYSQL_CONNECTION_LIMIT ?? (process.env.VERCEL ? 4 : 8),
  );
  const maxIdle = Number(process.env.MYSQL_MAX_IDLE ?? 4);
  const sslEnabled = process.env.MYSQL_SSL === "true";
  const ssl = sslEnabled
    ? {
        rejectUnauthorized:
          process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== "false",
      }
    : undefined;

  const base: PoolOptions = {
    waitForConnections: true,
    connectionLimit,
    maxIdle,
    idleTimeout: 30000,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    dateStrings: true,
    decimalNumbers: true,
    ...(ssl ? { ssl } : {}),
  };

  const mysqlUrl = process.env.MYSQL_URL?.trim();
  if (mysqlUrl) {
    const parsed = new URL(mysqlUrl);
    return {
      ...base,
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, "") || "laundry_shop",
    };
  }

  return {
    ...base,
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? "root",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE ?? "laundry_shop",
  };
}

export function getPool() {
  if (!globalForMysql.__freshfoldPool) {
    globalForMysql.__freshfoldPool = mysql.createPool(buildPoolConfig());
  }
  return globalForMysql.__freshfoldPool;
}

export async function queryRows<T extends RowDataPacket>(
  sql: string,
  params: unknown[] = [],
) {
  const [rows] = await getPool().query<T[]>(sql, params);
  return rows;
}

export async function executeSql(
  sql: string,
  params: Array<string | number | null> = [],
) {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params);
  return result;
}

export async function checkDbHealth(): Promise<{ ok: true; database: string }> {
  const rows = await queryRows<RowDataPacket>("SELECT DATABASE() AS db");
  return {
    ok: true,
    database: String(rows[0]?.db ?? ""),
  };
}
