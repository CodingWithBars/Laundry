/**
 * Verify MySQL / MariaDB connectivity using .env.local or process env vars.
 *
 *   npm run db:check
 */

const { existsSync, readFileSync } = require("fs");
const { resolve } = require("path");
const mysql = require("mysql2/promise");

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const text = readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null) process.env[key] = value;
  }
}

function buildConfig() {
  const sslEnabled = process.env.MYSQL_SSL === "true";
  const ssl = sslEnabled
    ? {
        rejectUnauthorized:
          process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== "false",
      }
    : undefined;

  const base = {
    connectTimeout: 10000,
    ...(ssl ? { ssl } : {}),
  };

  const mysqlUrl = (process.env.MYSQL_URL || "").trim();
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
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "laundry_shop",
  };
}

async function main() {
  loadEnvFile(resolve(__dirname, "..", ".env.local"));
  const config = buildConfig();
  const connection = await mysql.createConnection(config);

  try {
    const [[dbRow]] = await connection.query("SELECT DATABASE() AS db");
    const [[tableRow]] = await connection.query(
      "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = DATABASE()",
    );
    const [[shopRow]] = await connection.query(
      "SELECT COUNT(*) AS total FROM shop",
    );
    const [[serviceRow]] = await connection.query(
      "SELECT COUNT(*) AS total FROM service WHERE is_active = 1",
    );
    const [[userRow]] = await connection.query(
      "SELECT COUNT(*) AS total FROM user_account",
    );

    console.log("Database connection OK");
    console.log(`  Host:            ${config.host}:${config.port}`);
    console.log(`  Database:        ${dbRow.db}`);
    console.log(`  Tables:          ${tableRow.total}`);
    console.log(`  Shops:           ${shopRow.total}`);
    console.log(`  Active services: ${serviceRow.total}`);
    console.log(`  User accounts:   ${userRow.total}`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(message)) {
    console.error("Could not reach MySQL. Start MySQL in XAMPP Control Panel, then run npm run db:check again.");
  } else {
    console.error("Database check failed:");
    console.error(message);
  }
  process.exitCode = 1;
});
