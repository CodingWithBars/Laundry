/**
 * Local-only admin password reset for FreshFold.
 *
 * phpMyAdmin cannot set a working password because the app stores a scrypt hash.
 * Run this on the shop PC when the admin login is locked out.
 *
 *   npm run reset-admin -- fresh@fold NewPassword1
 */

const { randomBytes, scrypt } = require("crypto");
const { readFileSync, existsSync } = require("fs");
const { resolve } = require("path");
const { promisify } = require("util");
const mysql = require("mysql2/promise");

const scryptAsync = promisify(scrypt);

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

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, 64)).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function usage() {
  console.log("Reset a FreshFold admin password on this computer.");
  console.log("");
  console.log("  npm run reset-admin -- <admin-username> <new-password>");
  console.log("");
  console.log("Example:");
  console.log("  npm run reset-admin -- fresh@fold NewPassword1");
}

async function main() {
  loadEnvFile(resolve(__dirname, "..", ".env.local"));

  const username = (process.argv[2] ?? "").trim();
  const password = process.argv[3] ?? "";

  if (!username || !password) {
    usage();
    process.exitCode = 1;
    return;
  }

  if (password.trim().length < 6) {
    console.error("Password must be at least 6 characters.");
    process.exitCode = 1;
    return;
  }

  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? "root",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE ?? "laundry_shop",
  });

  try {
    const [rows] = await connection.query(
      `SELECT ua.user_id, ua.username, ua.is_active, r.role_name
       FROM user_account ua
       JOIN role r ON r.role_id = ua.role_id
       WHERE ua.username = ?`,
      [username],
    );
    const account = rows[0];

    if (!account) {
      const [admins] = await connection.query(
        `SELECT ua.username
         FROM user_account ua
         JOIN role r ON r.role_id = ua.role_id
         WHERE r.role_name = 'admin'
         ORDER BY ua.username`,
      );
      console.error(`No login named "${username}" was found.`);
      if (admins.length > 0) {
        console.error(
          `Admin usernames: ${admins.map((row) => row.username).join(", ")}`,
        );
      }
      process.exitCode = 1;
      return;
    }

    if (account.role_name !== "admin") {
      console.error(
        `"${username}" is a ${account.role_name} login. This script resets admin accounts only.`,
      );
      console.error("Ask an admin to reset other passwords from the Users page.");
      process.exitCode = 1;
      return;
    }

    const passwordHash = await hashPassword(password);
    await connection.query(
      "UPDATE user_account SET password_hash = ?, is_active = 1 WHERE user_id = ?",
      [passwordHash, account.user_id],
    );

    console.log(`Admin password updated for ${account.username}.`);
    console.log("Sign in with the new password. Other staff can still be reset from Users.");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(message)) {
    console.error("MySQL is not running. Start MySQL in XAMPP, then try again.");
  } else {
    console.error("Could not reset the admin password.");
    console.error(message);
  }
  process.exitCode = 1;
});
