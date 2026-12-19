/**
 * Minimal chat clients for the three AI providers used as simulated
 * testers and judges. Each call takes a system prompt and a conversation
 * (with optional images) and returns plain text.
 *
 * Model ids change often, so each provider tries a list in order and keeps
 * the first one that the API accepts. Override with the env vars below.
 */

export type ProviderId = "openai" | "gemini" | "claude";

export interface Img {
  mime: string;
  b64: string;
}
export interface Msg {
  role: "user" | "assistant";
  text: string;
  images?: Img[];
}

const MODEL_CHAINS: Record<ProviderId, string[]> = {
  openai: [process.env.OPENAI_PERSONA_MODEL, "gpt-6.1-terra", "gpt-6.1-sol", "gpt-4o"].filter(Boolean) as string[],
  gemini: [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-flash-latest", "gemini-2.5-flash"].filter(Boolean) as string[],
  claude: [process.env.CLAUDE_MODEL, "claude-sonnet-5-5", "claude-opus-5-5"].filter(Boolean) as string[],
};

const KEY_ENV: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY",
  claude: "ANTHROPIC_API_KEY",
};

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  openai: "GPT",
  gemini: "Gemini",
  claude: "Claude",
};

export function availableProviders(): ProviderId[] {
  return (Object.keys(KEY_ENV) as ProviderId[]).filter((p) => !!process.env[KEY_ENV[p]]);
}

/** The model each provider ended up using, for the report. */
export const usedModel: Partial<Record<ProviderId, string>> = {};

class HttpError extends Error {
  constructor(public status: number, public body: string) {
    super(`HTTP ${status}: ${body.slice(0, 300)}`);
  }
}

function isModelProblem(e: unknown): boolean {
  if (!(e instanceof HttpError)) return false;
  if (e.status === 404) return true;
  return e.status === 400 && /model/i.test(e.body) && /(not found|not exist|invalid|unsupported|unknown|does not)/i.test(e.body);
}

function isRetryable(e: unknown): boolean {
  if (e instanceof HttpError) return e.status === 429 || e.status >= 500;
  return true; // network errors
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new HttpError(r.status, text);
  return JSON.parse(text);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callOnce(p: ProviderId, model: string, system: string, msgs: Msg[], maxTokens: number): Promise<string> {
  if (p === "openai") {
    const data = await postJson(
      `${process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"}/chat/completions`,
      { authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      {
        model,
        max_completion_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          ...msgs.map((m) =>
            m.images?.length && m.role === "user"
              ? {
                  role: m.role,
                  content: [
                    ...m.images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.b64}` } })),
                    { type: "text", text: m.text },
                  ],
                }
              : { role: m.role, content: m.text }
          ),
        ],
      }
    );
    return data.choices?.[0]?.message?.content ?? "";
  }
  if (p === "gemini") {
    const data = await postJson(
      `${process.env.PERSONA_GEMINI_URL ?? "https://generativelanguage.googleapis.com"}/v1beta/models/${model}:generateContent`,
      { "x-goog-api-key": process.env.GEMINI_API_KEY! },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: msgs.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [
            ...(m.images ?? []).map((i) => ({ inlineData: { mimeType: i.mime, data: i.b64 } })),
            { text: m.text },
          ],
        })),
        // Thinking models spend part of this budget on reasoning.
        generationConfig: { maxOutputTokens: Math.max(maxTokens * 4, 8192) },
      }
    );
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts.filter((x: any) => typeof x.text === "string" && !x.thought).map((x: any) => x.text).join("");
  }
  const data = await postJson(
    `${process.env.PERSONA_CLAUDE_URL ?? "https://api.anthropic.com"}/v1/messages`,
    { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
    {
      model,
      max_tokens: maxTokens,
      system,
      messages: msgs.map((m) => ({
        role: m.role,
        content: [
          ...(m.role === "user" ? m.images ?? [] : []).map((i) => ({
            type: "image",
            source: { type: "base64", media_type: i.mime, data: i.b64 },
          })),
          { type: "text", text: m.text },
        ],
      })),
    }
  );
  return (data.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
}

export async function chat(p: ProviderId, system: string, msgs: Msg[], maxTokens = 2000): Promise<string> {
  const chain = usedModel[p] ? [usedModel[p]!] : MODEL_CHAINS[p];
  let lastErr: unknown;
  for (const model of chain) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const out = await callOnce(p, model, system, msgs, maxTokens);
        if (!out.trim()) throw new Error("empty response");
        usedModel[p] = model;
        return out;
      } catch (e) {
        lastErr = e;
        if (isModelProblem(e)) break; // try the next model id
        if (!isRetryable(e)) throw e;
        await sleep(2000 * 2 ** attempt);
      }
    }
  }
  throw lastErr;
}

/** Pull the first JSON object out of a model reply (they sometimes add prose or code fences). */
export function extractJson<T = any>(text: string): T | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Chat and parse JSON, asking once more if the reply isn't valid JSON. */
export async function chatJson<T = any>(p: ProviderId, system: string, msgs: Msg[], maxTokens = 2000): Promise<T | null> {
  for (let i = 0; i < 2; i++) {
    const out = await chat(p, system, msgs, maxTokens);
    const parsed = extractJson<T>(out);
    if (parsed) return parsed;
  }
  return null;
}
