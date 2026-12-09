import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const logger = new Logger('Llm');

export function llmConfigured(config: ConfigService): boolean {
  return Boolean(config.get<string>('XAI_API_KEY', '').trim() || config.get<string>('GEMINI_API_KEY', '').trim());
}

/**
 * One-shot prompt: Grok when XAI_API_KEY is set, otherwise Gemini.
 * Returns '' (and logs) when no key is configured or the provider fails, so callers decide the fallback.
 */
export async function generateText(
  config: ConfigService,
  system: string,
  prompt: string,
  opts: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {},
): Promise<{ text: string; model: string }> {
  const temperature = opts.temperature ?? 0.3;
  const maxTokens = opts.maxTokens ?? 800;
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 30_000);
  const xai = config.get<string>('XAI_API_KEY', '').trim();
  if (xai) {
    const model = config.get<string>('XAI_MODEL', 'grok-3-mini');
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${xai}` },
      body: JSON.stringify({
        model, temperature, max_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      }),
      signal,
    });
    if (!response.ok) {
      logger.warn(`Grok ${response.status}: ${(await response.text()).slice(0, 200)}`);
      return { text: '', model };
    }
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return { text: (data.choices?.[0]?.message?.content ?? '').trim(), model };
  }
  const key = config.get<string>('GEMINI_API_KEY', '').trim();
  const model = config.get<string>('GEMINI_MODEL', 'gemini-3.5-flash-lite');
  if (!key) return { text: '', model };
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature, maxOutputTokens: maxTokens },
    }),
    signal,
  });
  if (!response.ok) {
    logger.warn(`Gemini ${response.status}: ${(await response.text()).slice(0, 200)}`);
    return { text: '', model };
  }
  const data = (await response.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  return { text: (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim(), model };
}
