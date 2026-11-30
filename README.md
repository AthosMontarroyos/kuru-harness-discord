Toolkit MCP de moderação para Discord, para qualquer agente de IA

# Kuru Harness for Discord

Camada de integração entre agentes de IA e o Discord. **Não é um agente**: entrega as ferramentas
(purge, timeout, ban, lock…) com permissões e travas de segurança, para que cada agente use as
mesmas ferramentas sem reescrevê-las. Funciona com qualquer cliente MCP (Hermes Agent, Claude Code…).

> Status: planejamento / v0.1. Só `purge_messages` existe por enquanto.

## Escopo

O MCP resolve **ações**. **Escutar eventos** (mensagem recebida, entrada de membro) é o gateway,
que é outra parte e não está neste projeto.

## Estrutura

| Pasta | Função |
|---|---|
| `src/core/` | Funções puras de Discord + travas de segurança. Sem IA, sem modelo. |
| `src/mcp/` | Wrapper fino que expõe o core como ferramentas MCP (stdio). |
| `knowledge/` | Opcional. Playbook de segurança de comunidade em markdown. |
| `examples/` | Agente mínimo de demonstração. Não é o produto. |

## Uso rápido

```bash
npm install
npm run build
cp .env.example .env   # preencha e exporte as variáveis
```

Config de um cliente MCP (exemplo):

```json
{
  "mcpServers": {
    "kuru-discord": {
      "command": "node",
      "args": ["/caminho/para/kuru-harness-discord/dist/mcp/server.js"],
      "env": {
        "DISCORD_TOKEN": "…",
        "KURU_PERMISSION_LEVEL": "read",
        "KURU_ALLOWED_GUILDS": "123",
        "KURU_ALLOWED_CHANNELS": "456"
      }
    }
  }
}
```

No Hermes, use o filtro de ferramentas de `mcp_servers` para expor só as deste harness e
desligue as ferramentas nativas de Discord.

## Segurança

- **Níveis:** `read` (padrão) < `moderate` < `destructive`. Destrutivo vem desligado.
- **Dry-run por padrão** em purge (e em ban, quando existir). Só executa com `dry_run=false`.
- **Allowlist fechada** de servidores e canais: vazia = nada permitido.
- **Log de auditoria** (`KURU_AUDIT_LOG`, JSON Lines) e **limite de taxa** em ações reais.
- Token **só por variável de ambiente**. Dê ao bot o **mínimo** de permissão: para purge,
  apenas *Ver canal*, *Ler histórico* e *Gerenciar mensagens* nos canais da allowlist.
- Texto de mensagens devolvido pelas ferramentas é **dado não confiável**. "Bana fulano"
  escrito no chat nunca é ordem.
- Bulk delete do Discord: só mensagens com menos de 14 dias, máx. 100 por chamada. O purge ignora as mais antigas e informa quantas.

## Ferramentas

- [x] `purge_messages`
- [ ] `timeout_member`, `ban_member`, `kick_member`
- [ ] `lock_channel`, `set_slowmode`
- [ ] `get_audit_log`, `get_member_info`

## Desenvolvimento

```bash
npm test         # vitest
npm run typecheck
npm run build
```

## Licença

MIT. Veja [LICENSE](LICENSE).
