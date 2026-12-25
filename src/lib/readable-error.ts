export function readableError(error: unknown, fallback: string) {
  const raw = error instanceof Error ? error.message.trim() : "";
  if (!raw) return fallback;

  if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND|getaddrinfo|connect E/i.test(raw)) {
    return "The shop database is not running. Start MySQL, then try again.";
  }

  if (
    /ER_|SQLSTATE|sqlMessage|Duplicate entry|You have an error in your SQL|chk_|bind parameters|Unknown column/i.test(
      raw,
    )
  ) {
    return fallback;
  }

  if (raw.length > 180 || raw.includes("\n") || raw.includes(" at ")) {
    return fallback;
  }

  return raw;
}
