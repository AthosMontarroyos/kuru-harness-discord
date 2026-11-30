import { REST } from "@discordjs/rest";
import { Routes, type APIMessage } from "discord-api-types/v10";

/** Porta mínima para o Discord. Permite testar o core sem rede. */
export interface DiscordPort {
  fetchMessages(channelId: string, opts: { limit: number; before?: string }): Promise<APIMessage[]>;
  bulkDelete(channelId: string, messageIds: string[], reason?: string): Promise<void>;
}

/** Só REST: o harness executa ações, não escuta eventos (gateway é outra parte). */
export function createRestPort(token: string): DiscordPort {
  const rest = new REST({ version: "10" }).setToken(token);
  return {
    async fetchMessages(channelId, { limit, before }) {
      const q = new URLSearchParams({ limit: String(limit) });
      if (before) q.set("before", before);
      return (await rest.get(Routes.channelMessages(channelId), { query: q })) as APIMessage[];
    },
    async bulkDelete(channelId, ids, reason) {
      if (ids.length === 1) {
        // A API de bulk delete exige 2..100 ids; uma só vai por delete simples.
        await rest.delete(Routes.channelMessage(channelId, ids[0]!), { reason });
        return;
      }
      await rest.post(Routes.channelBulkDelete(channelId), { body: { messages: ids }, reason });
    },
  };
}
