export const LEVELS = ["read", "moderate", "destructive"] as const;
export type PermissionLevel = (typeof LEVELS)[number];

export interface HarnessConfig {
  level: PermissionLevel;
  allowedGuilds: ReadonlySet<string>;
  allowedChannels: ReadonlySet<string>;
  auditLogPath: string | null;
  rateLimitPerMin: number;
}

const list = (v: string | undefined) =>
  new Set((v ?? "").split(",").map((s) => s.trim()).filter(Boolean));

export function loadConfig(env: NodeJS.ProcessEnv = process.env): HarnessConfig {
  const level = (env.KURU_PERMISSION_LEVEL ?? "read") as PermissionLevel;
  if (!LEVELS.includes(level)) {
    throw new Error(`KURU_PERMISSION_LEVEL inválido: "${level}". Use: ${LEVELS.join(" | ")}`);
  }
  return {
    level,
    allowedGuilds: list(env.KURU_ALLOWED_GUILDS),
    allowedChannels: list(env.KURU_ALLOWED_CHANNELS),
    auditLogPath: env.KURU_AUDIT_LOG ?? null,
    rateLimitPerMin: Number(env.KURU_RATE_LIMIT_PER_MIN ?? 10),
  };
}
