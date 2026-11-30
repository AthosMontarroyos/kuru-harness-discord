import { describe, expect, it, vi } from "vitest";
import type { APIMessage } from "discord-api-types/v10";
import { purgeMessages, RateLimiter, type HarnessConfig, type DiscordPort } from "../src/core/index.js";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 30);
const idAt = (ms: number) => String((BigInt(ms - 1420070400000) << 22n));
const msg = (ageDays: number, author = "u1", content = "oi"): APIMessage =>
  ({ id: idAt(NOW - ageDays * DAY), author: { id: author }, content }) as unknown as APIMessage;

const cfg = (level: HarnessConfig["level"]): HarnessConfig => ({
  level,
  allowedGuilds: new Set(["g"]),
  allowedChannels: new Set(["c"]),
  auditLogPath: null,
  rateLimitPerMin: 10,
});
const mkPort = (msgs: APIMessage[]): DiscordPort => ({
  fetchMessages: vi.fn(async () => msgs),
  bulkDelete: vi.fn(async () => {}),
});
const base = { guildId: "g", channelId: "c", limit: 50 };
const run = (c: HarnessConfig, port: DiscordPort, p: object = {}) =>
  purgeMessages(c, port, new RateLimiter(10), { ...base, ...p }, () => NOW);

describe("purge_messages", () => {
  it("é dry-run por padrão e não apaga nada", async () => {
    const port = mkPort([msg(1), msg(2)]);
    const r = await run(cfg("read"), port);
    expect(r).toMatchObject({ dryRun: true, matched: 2, deleted: 0 });
    expect(port.bulkDelete).not.toHaveBeenCalled();
  });

  it("exige nível destructive para executar", async () => {
    await expect(run(cfg("moderate"), mkPort([msg(1)]), { dryRun: false })).rejects.toThrow(/destructive/);
  });

  it("ignora mensagens com 14+ dias", async () => {
    const port = mkPort([msg(1), msg(15)]);
    const r = await run(cfg("destructive"), port, { dryRun: false });
    expect(r).toMatchObject({ deleted: 1, skippedTooOld: 1 });
    expect(port.bulkDelete).toHaveBeenCalledOnce();
  });

  it("filtra por autor", async () => {
    const port = mkPort([msg(1, "a"), msg(1, "b")]);
    const r = await run(cfg("read"), port, { authorId: "a" });
    expect(r.matched).toBe(1);
  });

  it("bloqueia canal/servidor fora da allowlist", async () => {
    await expect(run(cfg("read"), mkPort([]), { channelId: "x" })).rejects.toThrow(/allowlist/);
    await expect(run(cfg("read"), mkPort([]), { guildId: "x" })).rejects.toThrow(/allowlist/);
  });

  it("aplica limite de taxa só em ações reais", async () => {
    const lim = new RateLimiter(1);
    const c = cfg("destructive");
    await purgeMessages(c, mkPort([msg(1)]), lim, { ...base, dryRun: false }, () => NOW);
    await expect(
      purgeMessages(c, mkPort([msg(1)]), lim, { ...base, dryRun: false }, () => NOW),
    ).rejects.toThrow(/taxa/);
    await expect(purgeMessages(c, mkPort([msg(1)]), lim, base, () => NOW)).resolves.toBeTruthy();
  });
});
