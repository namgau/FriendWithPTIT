import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BotService } from '../src/chat/bot.service';

test('bot anchors context to triggering human message despite later or future-dated messages', async () => {
  const captured: Record<string, unknown> = {};
  const rows = [
    { id: 'human', senderId: 'human-user', text: 'Xin chào', createdAt: new Date('2026-01-01T01:00:00Z') },
    { id: 'earlier', senderId: 'bot-user', text: 'Chào bạn', createdAt: new Date('2026-01-01T00:00:00Z') },
  ];
  const query: any = {
    where: () => query,
    andWhere: (sql: string, params: unknown) => { captured.sql = sql; captured.params = params; return query; },
    orderBy: () => query,
    addOrderBy: () => query,
    take: () => query,
    getMany: async () => rows,
  };
  const messages: any = {
    createQueryBuilder: () => query,
    create: (value: unknown) => value,
    save: async (value: any) => ({ ...value, createdAt: new Date() }),
  };
  const bot = new BotService({} as any, messages, { update: async () => {} } as any,
    { create: (v: unknown) => v, save: async () => {} } as any, {} as any);
  (bot as any).generate = async (turns: unknown) => { captured.turns = turns; return 'Chào cậu!'; };
  await (bot as any).reply('match', 'human-user', 'bot-user', 'human');
  assert.match(captured.sql as string, /trigger_message\.id = :triggerMessageId/);
  assert.deepEqual(captured.params, { triggerMessageId: 'human' });
  assert.deepEqual(captured.turns, [{ mine: true, text: 'Chào bạn' }, { mine: false, text: 'Xin chào' }]);
});

test('Gemini request begins and ends with a user turn', async () => {
  let payload: any;
  const original = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init: any) => {
    payload = JSON.parse(init.body);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Chào cậu!' }] } }] }) } as Response;
  }) as typeof fetch;
  try {
    const bot = new BotService({} as any, {} as any, {} as any, {} as any,
      { get: (key: string, fallback: string) => key === 'GEMINI_API_KEY' ? 'test-key' : fallback } as any);
    const result = await (bot as any).generate([
      { mine: true, text: 'Chào trước' }, { mine: false, text: 'Chào bạn' },
      { mine: false, text: 'Bạn khỏe không?' },
    ]);
    assert.equal(result, 'Chào cậu!');
    assert.deepEqual(payload.contents, [{ role: 'user', parts: [{ text: 'Chào bạn\nBạn khỏe không?' }] }]);
  } finally {
    globalThis.fetch = original;
  }
});
