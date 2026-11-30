import { appendFileSync } from "node:fs";
import { LEVELS, type HarnessConfig, type PermissionLevel } from "./config.js";

export class HarnessError extends Error {}

export function requireLevel(cfg: HarnessConfig, needed: PermissionLevel): void {
  if (LEVELS.indexOf(cfg.level) < LEVELS.indexOf(needed)) {
    throw new HarnessError(
      `Permissão insuficiente: ação exige "${needed}", nível atual é "${cfg.level}".`,
    );
  }
}

/** Allowlist fechada: lista vazia = nada permitido. */
export function requireAllowed(cfg: HarnessConfig, guildId: string, channelId?: string): void {
  if (!cfg.allowedGuilds.has(guildId)) {
    throw new HarnessError(`Servidor ${guildId} fora da allowlist (KURU_ALLOWED_GUILDS).`);
  }
  if (channelId && !cfg.allowedChannels.has(channelId)) {
    throw new HarnessError(`Canal ${channelId} fora da allowlist (KURU_ALLOWED_CHANNELS).`);
  }
}

/** Janela deslizante de 60s. Só ações reais (não dry-run) devem consumir. */
export class RateLimiter {
  private hits: number[] = [];
  constructor(private max: number, private now: () => number = Date.now) {}
  consume(): void {
    const t = this.now();
    this.hits = this.hits.filter((h) => t - h < 60_000);
    if (this.hits.length >= this.max) {
      throw new HarnessError(`Limite de taxa atingido (${this.max} ações/min).`);
    }
    this.hits.push(t);
  }
}

export interface AuditEntry {
  tool: string;
  dryRun: boolean;
  ok: boolean;
  params: Record<string, unknown>;
  result?: unknown;
  error?: string;
}

export function audit(cfg: HarnessConfig, entry: AuditEntry): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), ...entry });
  if (cfg.auditLogPath) appendFileSync(cfg.auditLogPath, line + "\n");
  else console.error(`[audit] ${line}`); // stderr: stdout é do protocolo MCP
}
