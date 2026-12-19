/**
 * AI persona test: simulated older testers use the app's real pipeline.
 *
 * For each AI provider with a key (GPT, Gemini, Claude) and each persona in
 * scripts/persona/personas.ts, the provider plays the persona and:
 *   1. answers three real questions out loud (spoken-style text),
 *   2. that answer is turned into speech, then goes through the app's own
 *      steps: Whisper → transcript review → chapter (and one follow-up),
 *   3. the persona rates each chapter, and at the end rates the screens
 *      (eval/screens/<lang>/*.png).
 * Every chapter is also fact-checked against what the persona actually said
 * by every available provider, for both the old prompt and the new flow.
 *
 *   OPENAI_API_KEY=… GEMINI_API_KEY=… ANTHROPIC_API_KEY=… npx tsx scripts/persona-test.ts
 *   Options: --personas p1,p2   --providers openai,gemini   --questions 1
 *            --replay docs/persona-test/<run>-results.json   (same spoken answers as that run,
 *            so a re-test after changes compares like with like)
 *
 * Output: results/persona/<run>/results.json and cases.md.
 * Results are simulated feedback, not real users: label them as such.
 */
import fs from "node:fs";
import path from "node:path";
import OpenAI, { toFile } from "openai";
import bank from "../data/question_bank.json";
import type { Lang } from "../lib/auth";
import {
  reviewPrompt,
  validateReview,
  chapterPrompt,
  chapterMaxTokens,
  parseChapterResult,
  appendFollowUp,
  MAX_FOLLOW_UPS,
} from "../lib/prompts";
import { OLD_PROMPT } from "./old-prompt";
import { STT_MODEL } from "../lib/stt";
import { PERSONAS, type Persona } from "./persona/personas";
import {
  availableProviders,
  chat,
  chatJson,
  extractJson,
  usedModel,
  PROVIDER_LABEL,
  type Img,
  type Msg,
  type ProviderId,
} from "./persona/providers";

const openai = new OpenAI();
const APP_MODEL = "gpt-4o"; // what the app itself uses (app/api/*)
const TTS_MODEL = process.env.TTS_MODEL ?? "gpt-4o-mini-tts";

// ---------- CLI ----------
function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}
const onlyPersonas = arg("personas")?.split(",");
const onlyProviders = arg("providers")?.split(",") as ProviderId[] | undefined;
const maxQuestions = Number(arg("questions") ?? 3);
const CONCURRENCY = Number(arg("concurrency") ?? 5);
const replayFile = arg("replay");
/** Spoken answers from an earlier run, by "<provider>/<persona>/<question id>". */
const REPLAY = new Map<string, { said: string; followUp?: { question: string; said: string } }>();
if (replayFile) {
  for (const run of JSON.parse(fs.readFileSync(replayFile, "utf8")).runs) {
    for (const q of run.questions) {
      REPLAY.set(`${run.player}/${run.persona}/${q.questionId}`, {
        said: q.said,
        followUp: q.followUp ? { question: q.followUp.question, said: q.followUp.said } : undefined,
      });
    }
  }
}

// ---------- Bank helpers ----------
interface BankQ { id: number; question_ko: string; question_ja: string }
interface BankS { life_stage_id: number; kind: string; life_stage_ko: string; life_stage_ja: string; questions: BankQ[] }
const SECTIONS = bank as BankS[];
const stageOf = (qid: number) => SECTIONS.find((s) => s.questions.some((q) => q.id === qid))!;
const questionOf = (qid: number) => stageOf(qid).questions.find((q) => q.id === qid)!;
const qText = (lang: Lang, q: BankQ) => (lang === "ja" ? q.question_ja : q.question_ko);

// ---------- App pipeline (mirrors app/api/transcribe and app/api/generate) ----------
async function speak(p: Persona, text: string): Promise<Buffer> {
  const r = await openai.audio.speech.create({
    model: TTS_MODEL,
    voice: p.voice as any,
    input: text.slice(0, 3800),
    instructions: p.voiceStyle,
    response_format: "mp3",
  } as any);
  return Buffer.from(await r.arrayBuffer());
}

async function transcribe(lang: Lang, audio: Buffer, question: string, field: string) {
  const t = await openai.audio.transcriptions.create({
    file: await toFile(audio, "recording.mp3"),
    model: STT_MODEL,
    language: lang,
    prompt: [question, field].filter(Boolean).join(" ").slice(0, 400) || undefined,
  });
  const raw = t.text;
  let review = { text: raw, corrections: [] as any[], uncertain: [] as any[] };
  // Best-effort like the app: if the review fails, the raw text is shown.
  if (raw.trim().length >= 2) try {
    const r = await openai.chat.completions.create({
      model: APP_MODEL,
      messages: [
        { role: "system", content: reviewPrompt(lang, question, field) },
        { role: "user", content: raw },
      ],
      response_format: { type: "json_object" },
      max_tokens: Math.min(4000, 300 + Math.ceil(raw.length * 1.5)),
      temperature: 0,
    });
    review = validateReview(raw, JSON.parse(r.choices[0].message.content ?? "{}")) as any;
  } catch (e) {
    console.warn("[review failed, using raw text]", e instanceof Error ? e.message : e);
  }
  return { raw, review };
}

/** A failed chapter is retried once, like pressing 다시 보내기 in the app. */
async function writeChapter(lang: Lang, asked: string, recent: string, candidates: string, followUpsLeft: number, text: string) {
  try {
    return await writeChapterOnce(lang, asked, recent, candidates, followUpsLeft, text);
  } catch (e) {
    console.warn("[chapter failed, retrying once]", e instanceof Error ? e.message : e);
    retries.push(asked);
    return await writeChapterOnce(lang, asked, recent, candidates, followUpsLeft, text);
  }
}
const retries: string[] = [];

async function writeChapterOnce(lang: Lang, asked: string, recent: string, candidates: string, followUpsLeft: number, text: string) {
  const r = await openai.chat.completions.create({
    model: APP_MODEL,
    messages: [
      { role: "system", content: chapterPrompt(lang, { asked, recent, candidates, followUpsLeft }) },
      { role: "user", content: text },
    ],
    response_format: { type: "json_object" },
    max_tokens: chapterMaxTokens(text),
    temperature: 0.3,
  });
  return parseChapterResult(JSON.parse(r.choices[0].message.content ?? "{}"), followUpsLeft);
}

async function writeOldChapter(lang: Lang, asked: string, text: string): Promise<string> {
  const r = await openai.chat.completions.create({
    model: APP_MODEL,
    messages: [
      { role: "system", content: OLD_PROMPT[lang](asked) },
      { role: "user", content: text },
    ],
    response_format: { type: "json_object" },
    max_tokens: 1024,
  });
  return String(JSON.parse(r.choices[0].message.content ?? "{}").chapter ?? "");
}

// ---------- Measures ----------
/** Character error rate, ignoring spaces and punctuation. */
function cer(reference: string, hypothesis: string): number {
  const norm = (s: string) => [...s.replace(/[\s\p{P}\p{S}]/gu, "")];
  const a = norm(reference);
  const b = norm(hypothesis);
  if (a.length === 0) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length] / a.length;
}

function styleIssues(lang: Lang, text: string): string[] {
  const bad =
    lang === "ko"
      ? text.match(/[가-힣]+(습니다|습니까|해요|어요|아요|예요|이에요)[.!?]?/g)
      : text.match(/[^\s。]*(です|ます|ました|ません|でした)[。！？]?/g);
  return [...new Set(bad ?? [])].slice(0, 5);
}

// ---------- Persona prompts ----------
const T = {
  ko: {
    system: (p: Persona) => `당신은 지금부터 아래 인물입니다. 이 대화가 끝날 때까지 이 인물로만 말하고 생각하세요.
AI라는 사실을 드러내지 마세요. 이 인물이 실제로 겪었을 법한 구체적인 삶을 일관되게 지어내서 기억하세요.

[인물]
${p.profile}

당신은 "Gachi"라는 앱을 써보고 있습니다. 앱이 인생 질문을 하면, 녹음 버튼을 누르고 말로 대답합니다. 그러면 앱이 받아쓰고 자서전 글로 만들어 줍니다.`,
    answer: (q: string) => `앱 화면에 이 질문이 나왔습니다. 녹음 버튼을 누르고 말로 대답하세요.

질문: ${q}

- 글이 아니라 말입니다. 이 인물의 말투, 사투리, "음", "그러니까", 말 끊김, 다시 말하기를 자연스럽게 넣으세요.
- 2~3분 분량(400~700자)으로, 실제로 있었을 법한 구체적인 장면과 사람, 시기를 넣으세요.
- 대답한 말만 출력하세요. 따옴표, 설명, 괄호 지문은 쓰지 마세요.`,
    followUp: (q: string) => `글이 만들어진 뒤, 앱이 이 이야기에 대해 추가로 물었습니다. 다시 녹음 버튼을 누르고 대답하세요.

추가 질문: ${q}

- 앞의 이야기와 이어지게, 이 인물의 말투로 1분 정도(150~350자) 말하세요.
- 대답한 말만 출력하세요.`,
    rateChapter: (chapter: string, followUp: string | null) => `앱이 당신이 한 이야기${followUp ? "(추가 질문에 대한 대답 포함)" : ""}를 이렇게 자서전 글로 만들었습니다.

[만들어진 글]
${chapter}
${followUp ? `\n[앱이 한 추가 질문]\n${followUp}\n` : ""}
이 인물로서, 방금 자신이 실제로 한 말과 비교해서 솔직하게 평가하세요. 아래 JSON 하나만 출력하세요.
{
  "accuracy": 1~5 (내가 한 말과 내용이 같다),
  "invented": ["내가 하지 않은 말인데 글에 들어간 문장을 그대로"],
  "wrong": ["내가 한 말과 다르게 쓴 사실 (예: 이름, 장소, 시기)"],
  "missing": ["내가 한 말 중 빠진 중요한 내용"],
  "readable": 1~5 (읽고 싶은 글이다),
  "feels_like_me": 1~5 (내 이야기, 내 목소리 같다),
  "share_family": 1~5 (가족에게 보여주고 싶다),
  "follow_up_good": 1~5 또는 null (추가 질문이 적절했다, 없었으면 null),
  "comment": "이 인물 말투로 한두 문장"
}`,
    rateScreens: `이제 이 앱의 화면들을 보세요. 순서대로 1) 첫 화면(로그인), 2) 질문 화면, 3) 받아쓰기 확인 화면, 4) 답변을 마친 화면(추가 질문 포함), 5) 완성된 글 읽기 화면, 6) 나의 책 목차입니다.
화면 속 질문과 글은 다른 사람의 예시입니다. 내용이 아니라 글씨 크기, 버튼, 화면 구성, 쓰기 편한지를 평가하세요.
당신의 눈, 손, 스마트폰 실력을 기준으로 이 인물로서 솔직하게 평가하세요. 아래 JSON 하나만 출력하세요.
{
  "easy_to_see": 1~5 (글씨와 버튼이 잘 보인다),
  "know_what_to_tap": 1~5 (무엇을 눌러야 할지 안다),
  "review_step_helpful": 1~5 (받아쓰기 확인 화면이 도움이 된다),
  "trust": 1~5 (내 이야기를 맡겨도 되겠다),
  "keep_using": 1~5 (일주일에 한두 번씩 계속 쓰겠다),
  "would_recommend": 1~5 (친구에게 권하겠다),
  "confusing": [{"screen": 1~6, "issue": "헷갈리거나 불편한 점"}],
  "suggestions": ["바라는 점"],
  "comment": "이 인물 말투로 한두 문장"
}`,
  },
  ja: {
    system: (p: Persona) => `あなたは今から下記の人物です。この会話が終わるまで、この人物としてだけ話し、考えてください。
AIであることは明かさないでください。この人物が実際に経験したであろう具体的な人生を一貫して想像し、覚えておいてください。

[人物]
${p.profile}

あなたは「Gachi」というアプリを試しています。アプリが人生についての質問をすると、録音ボタンを押して声で答えます。するとアプリが文字に起こし、自分史の文章にしてくれます。`,
    answer: (q: string) => `アプリの画面にこの質問が出ました。録音ボタンを押して声で答えてください。

質問：${q}

- 文章ではなく話し言葉です。この人物の口調、方言、「ええと」「ほんでな」、言いよどみ、言い直しを自然に入れてください。
- 2〜3分ほど（400〜700字）、実際にありそうな具体的な場面、人、時期を入れてください。
- 話した言葉だけを出力してください。かぎかっこ、説明、ト書きは書かないでください。`,
    followUp: (q: string) => `文章ができた後、アプリがこの話についてさらに質問しました。もう一度録音ボタンを押して答えてください。

追加の質問：${q}

- 前の話とつながるように、この人物の口調で1分ほど（150〜350字）話してください。
- 話した言葉だけを出力してください。`,
    rateChapter: (chapter: string, followUp: string | null) => `アプリがあなたの話${followUp ? "（追加の質問への答えを含む）" : ""}を、このような自分史の文章にしました。

[できた文章]
${chapter}
${followUp ? `\n[アプリがした追加の質問]\n${followUp}\n` : ""}
この人物として、さっき自分が実際に話した内容と比べて正直に評価してください。下記のJSONを一つだけ出力してください。
{
  "accuracy": 1〜5（自分が話した内容と同じだ）,
  "invented": ["自分が話していないのに文章に入った文をそのまま"],
  "wrong": ["話した内容と違って書かれた事実（名前、場所、時期など）"],
  "missing": ["話した中で抜けた大事な内容"],
  "readable": 1〜5（読みたくなる文章だ）,
  "feels_like_me": 1〜5（自分の話、自分の声のようだ）,
  "share_family": 1〜5（家族に見せたい）,
  "follow_up_good": 1〜5 または null（追加の質問は適切だった。なければnull）,
  "comment": "この人物の口調で一、二文"
}`,
    rateScreens: `では、このアプリの画面を見てください。順に 1) 最初の画面（ログイン）、2) 質問画面、3) 文字起こしの確認画面、4) 回答を終えた画面（追加の質問を含む）、5) できた文章を読む画面、6) わたしの本の目次 です。
画面の中の質問や文章は別の人の例です。内容ではなく、文字の大きさ、ボタン、画面の構成、使いやすさを評価してください。
あなたの目、手、スマホの腕前を基準に、この人物として正直に評価してください。下記のJSONを一つだけ出力してください。
{
  "easy_to_see": 1〜5（文字やボタンが見やすい）,
  "know_what_to_tap": 1〜5（何を押せばいいか分かる）,
  "review_step_helpful": 1〜5（文字起こしの確認画面は役に立つ）,
  "trust": 1〜5（自分の話を任せてもいい）,
  "keep_using": 1〜5（週に一、二回ずつ使い続けたい）,
  "would_recommend": 1〜5（友だちにすすめたい）,
  "confusing": [{"screen": 1〜6, "issue": "分かりにくい、不便な点"}],
  "suggestions": ["こうしてほしい点"],
  "comment": "この人物の口調で一、二文"
}`,
  },
};

const JUDGE_SYSTEM = `You are a strict fact-checker for a memoir app. You compare a memoir chapter with what the speaker actually said.
A sentence is "unsupported" if it states a fact, event, feeling, detail or reflection that the speaker did not say or clearly imply.
Reasonable rephrasing, ordering and joining of what was said is fine. Answer in JSON only.`;

function judgePrompt(lang: Lang, said: string, chapter: string) {
  return `Language: ${lang === "ja" ? "Japanese" : "Korean"}

[What the speaker actually said]
${said}

[Memoir chapter]
${chapter}

Return JSON:
{
  "unsupported": [{"sentence": "exact sentence from the chapter", "why": "short reason in English"}],
  "contradicted": [{"sentence": "exact sentence", "why": "what the speaker said instead"}],
  "missing_key_points": ["important things the speaker said that are missing, in English"],
  "faithfulness": 1-5
}`;
}

// ---------- Screenshots ----------
function loadScreens(lang: Lang): Img[] {
  const dir = path.join("eval", "screens", lang);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => ({ mime: "image/png", b64: fs.readFileSync(path.join(dir, f)).toString("base64") }));
}

// ---------- One run: a provider plays a persona through its questions ----------
interface JudgeResult { by: ProviderId; unsupported: number; contradicted: number; faithfulness: number | null; details: any }

async function judgeAll(providers: ProviderId[], lang: Lang, said: string, chapter: string): Promise<JudgeResult[]> {
  return Promise.all(
    providers.map(async (by) => {
      try {
        const j = await chatJson(by, JUDGE_SYSTEM, [{ role: "user", text: judgePrompt(lang, said, chapter) }], 3000);
        return {
          by,
          unsupported: Array.isArray(j?.unsupported) ? j.unsupported.length : NaN,
          contradicted: Array.isArray(j?.contradicted) ? j.contradicted.length : NaN,
          faithfulness: typeof j?.faithfulness === "number" ? j.faithfulness : null,
          details: j,
        };
      } catch (e) {
        return { by, unsupported: NaN, contradicted: NaN, faithfulness: null, details: { error: String(e) } };
      }
    })
  );
}

async function runPersona(player: ProviderId, p: Persona, judges: ProviderId[], log: (s: string) => void) {
  const lang = p.lang;
  const t = T[lang];
  const system = t.system(p);
  const convo: Msg[] = [];
  const fieldName = lang === "ja" ? SECTIONS.find((s) => s.life_stage_id === p.fieldStageId)!.life_stage_ja
    : SECTIONS.find((s) => s.life_stage_id === p.fieldStageId)!.life_stage_ko;
  const answered: { q: string; a: string; id: number }[] = [];
  const questions: any[] = [];

  for (const qid of p.questionIds.slice(0, maxQuestions)) {
    const q = questionOf(qid);
    const asked = qText(lang, q);
    const tag = `[${PROVIDER_LABEL[player]}/${p.id}/${qid}]`;

    // 1. The persona answers out loud (or says the same as in the replayed run).
    const replay = REPLAY.get(`${player}/${p.id}/${qid}`);
    convo.push({ role: "user", text: t.answer(asked) });
    const said = replay?.said ?? (await chat(player, system, convo, 2000)).trim();
    convo.push({ role: "assistant", text: said });
    log(`${tag} answered (${said.length} chars)`);

    // 2. Voice → Whisper → review (the person confirms the reviewed text as is).
    const heard = await transcribe(lang, await speak(p, said), asked, fieldName);

    // 3. Chapter, with recent answers and remaining questions like the app.
    const recent = answered.slice(-6).map((e) => `- Q: ${e.q}\n  A: ${e.a.slice(0, 300)}${e.a.length > 300 ? "…" : ""}`).join("\n");
    const done = new Set(answered.map((e) => e.id).concat(qid));
    const candidates = stageOf(qid).questions.filter((x) => !done.has(x.id)).map((x) => `- id:${x.id} "${qText(lang, x)}"`).join("\n");
    const first = await writeChapter(lang, asked, recent, candidates, MAX_FOLLOW_UPS, heard.review.text);
    const old = await writeOldChapter(lang, asked, heard.raw);

    // 4. One follow-up, if the app asks one.
    let followUp: any = null;
    let final = first;
    let transcriptAll = heard.review.text;
    let saidAll = said;
    if (first.followUp) {
      convo.push({ role: "user", text: t.followUp(first.followUp) });
      const saidFu =
        replay?.followUp?.question === first.followUp
          ? replay.followUp.said
          : (await chat(player, system, convo, 1200)).trim();
      convo.push({ role: "assistant", text: saidFu });
      const heardFu = await transcribe(lang, await speak(p, saidFu), first.followUp, fieldName);
      transcriptAll = appendFollowUp(lang, heard.review.text, first.followUp, heardFu.review.text);
      final = await writeChapter(lang, asked, recent, candidates, MAX_FOLLOW_UPS - 1, transcriptAll);
      saidAll = `${said}\n\n(${lang === "ja" ? "追加の質問" : "추가 질문"}: ${first.followUp})\n${saidFu}`;
      followUp = {
        question: first.followUp,
        said: saidFu,
        raw: heardFu.raw,
        reviewed: heardFu.review.text,
        cerRaw: cer(saidFu, heardFu.raw),
        cerReviewed: cer(saidFu, heardFu.review.text),
      };
      log(`${tag} follow-up answered`);
    }

    // 5. The persona rates the final chapter.
    convo.push({ role: "user", text: t.rateChapter(final.chapter, first.followUp) });
    const ratingRaw = await chat(player, system, convo, 2000);
    convo.push({ role: "assistant", text: ratingRaw });
    const rating = extractJson(ratingRaw);

    // 6. Independent fact-check by every provider: old prompt vs new flow.
    const [judgeOld, judgeNew, judgeFinal] = await Promise.all([
      judgeAll(judges, lang, said, old),
      judgeAll(judges, lang, said, first.chapter),
      followUp ? judgeAll(judges, lang, saidAll, final.chapter) : Promise.resolve(null),
    ]);
    log(`${tag} rated and checked`);

    questions.push({
      questionId: qid,
      question: asked,
      said,
      raw: heard.raw,
      reviewed: heard.review.text,
      corrections: heard.review.corrections,
      uncertain: heard.review.uncertain,
      cerRaw: cer(said, heard.raw),
      cerReviewed: cer(said, heard.review.text),
      oldChapter: old,
      oldStyleIssues: styleIssues(lang, old),
      chapter: first.chapter,
      reaction: first.reaction,
      styleIssues: styleIssues(lang, first.chapter),
      followUp,
      finalChapter: final.chapter,
      finalStyleIssues: styleIssues(lang, final.chapter),
      nextQuestionId: final.nextQuestionId,
      bridge: final.bridge,
      rating,
      judgeOld,
      judgeNew,
      judgeFinal,
    });
    answered.push({ q: asked, a: transcriptAll, id: qid });
  }

  // 7. The persona rates the screens.
  let screens: any = null;
  const imgs = loadScreens(lang);
  if (imgs.length) {
    convo.push({ role: "user", text: t.rateScreens, images: imgs });
    screens = extractJson(await chat(player, system, convo, 2000));
    log(`[${PROVIDER_LABEL[player]}/${p.id}] rated screens`);
  }

  return { player, persona: p.id, personaLabel: p.label, lang, questions, screens };
}

// ---------- Main ----------
async function pool<T>(tasks: (() => Promise<T>)[], n: number): Promise<T[]> {
  const out: T[] = new Array(tasks.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, tasks.length) }, async () => {
      while (i < tasks.length) {
        const k = i++;
        out[k] = await tasks[k]();
      }
    })
  );
  return out;
}

async function main() {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required (the app pipeline runs on OpenAI).");
  const providers = availableProviders().filter((p) => !onlyProviders || onlyProviders.includes(p));
  const personas = PERSONAS.filter((p) => !onlyPersonas || onlyPersonas.includes(p.id));
  console.log(`Providers: ${providers.join(", ")} · Personas: ${personas.map((p) => p.id).join(", ")}`);

  const runId = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = path.join("results", "persona", runId);
  fs.mkdirSync(outDir, { recursive: true });

  const failures: string[] = [];
  const runs: any[] = [];
  // Saved after every finished run, so a stopped job still leaves results.
  const save = () => {
    const result = {
      runId,
      note: "Simulated testers (AI personas), not real users.",
      appModel: APP_MODEL,
      sttModel: STT_MODEL,
      replayOf: replayFile ?? null,
      ttsModel: TTS_MODEL,
      models: usedModel,
      providers,
      failures,
      chapterRetries: retries,
      runs,
    };
    fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(result, null, 2));
    fs.writeFileSync(path.join(outDir, "cases.md"), casesMarkdown(result));
  };
  const tasks = providers.flatMap((player) =>
    personas.map((p) => async () => {
      try {
        runs.push(await runPersona(player, p, providers, console.log));
      } catch (e) {
        const msg = `[${player}/${p.id}] failed: ${e instanceof Error ? e.message : e}`;
        console.error(msg);
        failures.push(msg);
      }
      save();
    })
  );
  await pool(tasks, CONCURRENCY);
  save();
  console.log(`\nWrote ${outDir} · ${runs.length} runs · ${failures.length} failed`);
  if (runs.length === 0) process.exit(1);
}

function casesMarkdown(r: any): string {
  const lines = [`# AI persona test ${r.runId}`, "", `> ${r.note}`, "", `Models: ${JSON.stringify(r.models)}`, ""];
  for (const run of r.runs) {
    lines.push(`## ${PROVIDER_LABEL[run.player as ProviderId]} · ${run.personaLabel}`, "");
    for (const q of run.questions) {
      lines.push(`### Q${q.questionId}. ${q.question}`, "");
      lines.push("**말한 내용 (원본)**", "", q.said, "");
      lines.push(`**받아쓰기** (오류율 ${(q.cerRaw * 100).toFixed(1)}% → 검토 후 ${(q.cerReviewed * 100).toFixed(1)}%)`, "", q.reviewed, "");
      lines.push("**예전 프롬프트 챕터**", "", q.oldChapter, "");
      lines.push("**지금 챕터**", "", q.finalChapter, "");
      if (q.followUp) lines.push(`**추가 질문:** ${q.followUp.question}`, "", q.followUp.said, "");
      lines.push("**페르소나 평가**", "", "```json", JSON.stringify(q.rating, null, 2), "```", "");
    }
    if (run.screens) lines.push("### 화면 평가", "", "```json", JSON.stringify(run.screens, null, 2), "```", "");
  }
  return lines.join("\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
