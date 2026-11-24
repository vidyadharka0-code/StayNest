type LogLevel = "info" | "warn" | "error" | "debug";

function sanitize(data: unknown): unknown {
  if (typeof data === "string") {
    // Mask potential credentials in connection strings
    return data.replace(/:\/\/([^:@]+):([^@]+)@/g, "://$1:****@");
  }

  if (data && typeof data === "object") {
    if (Array.isArray(data)) {
      return data.map(sanitize);
    }
    const sanitizedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      const lower = key.toLowerCase();
      if (
        lower.includes("password") ||
        lower.includes("secret") ||
        lower.includes("token") ||
        lower.includes("credential")
      ) {
        sanitizedObj[key] = "****";
      } else {
        sanitizedObj[key] = sanitize(value);
      }
    }
    return sanitizedObj;
  }

  return data;
}

function formatLog(level: LogLevel, message: string, meta?: unknown) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [StayNest]`;
  if (meta !== undefined) {
    return `${prefix} ${message} ${JSON.stringify(sanitize(meta))}`;
  }
  return `${prefix} ${message}`;
}

export const logger = {
  info: (message: string, meta?: unknown) => console.log(formatLog("info", message, meta)),
  warn: (message: string, meta?: unknown) => console.warn(formatLog("warn", message, meta)),
  error: (message: string, meta?: unknown) => console.error(formatLog("error", message, meta)),
  debug: (message: string, meta?: unknown) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(formatLog("debug", message, meta));
    }
  },
};
