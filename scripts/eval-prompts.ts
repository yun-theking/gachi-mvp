/**
 * Before/after check for the memoir prompts.
 *
 * Runs each sample answer through the OLD chapter prompt and the NEW flow
 * (transcript review → chapter), then writes a side-by-side report with
 * simple automatic checks (style, length).
 *
 *   OPENAI_API_KEY=sk-... npm run eval                        # scripts/eval-samples.json
 *   OPENAI_API_KEY=sk-... npm run eval -- --xlsx export.xlsx   # answers from the admin Excel
 *
 * Output: eval-results.md (not committed).
 */
import fs from "node:fs";
import OpenAI from "openai";
import ExcelJS from "exceljs";
import { reviewPrompt, validateReview, chapterPrompt, chapterMaxTokens } from "../lib/prompts";
import type { Lang } from "../lib/auth";
import { OLD_PROMPT } from "./old-prompt";

interface Sample {
  label: string;
  lang: Lang;
  question: string;
  answer: string;
}

const openai = new OpenAI();

async function chat(system: string, user: string, maxTokens: number, temperature?: number) {
  const r = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    max_tokens: maxTokens,
    temperature,
  });
  return JSON.parse(r.choices[0].message.content ?? "{}");
}

/** Sentence endings that break the book style each language should use. */
function styleIssues(lang: Lang, text: string): string[] {
  const bad =
    lang === "ko"
      ? text.match(/[가-힣]+(습니다|습니까|해요|어요|아요|예요|이에요)[.!?]?/g)
      : text.match(/[^\s。]*(です|ます|ました|ません|でした)[。！？]?/g);
  return [...new Set(bad ?? [])].slice(0, 5);
}

async function loadSamples(): Promise<Sample[]> {
  const i = process.argv.indexOf("--xlsx");
  if (i === -1) return JSON.parse(fs.readFileSync("scripts/eval-samples.json", "utf-8"));

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(process.argv[i + 1]);
  const samples: Sample[] = [];
  wb.eachSheet((sheet) => {
    if (sheet.name === "Overview") return;
    const header = (sheet.getRow(1).values as unknown[]).map(String);
    const col = (name: string) => header.indexOf(name);
    sheet.eachRow((row, n) => {
      if (n === 1) return;
      const v = row.values as unknown[];
      const lang: Lang = String(v[col("Language")]) === "Japanese" ? "ja" : "ko";
      const answer = String(v[col("Answer (Transcript)")] ?? "").trim();
      if (!answer) return;
      samples.push({
        label: `${sheet.name} #${n - 1}`,
        lang,
        question: String(v[col(lang === "ja" ? "Question (Japanese)" : "Question (Korean)")] ?? ""),
        answer,
      });
    });
  });
  return samples.slice(0, 20);
}

async function main() {
  const samples = await loadSamples();
  console.log(`${samples.length} sample(s)`);
  if (!process.env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY is not set.");
    process.exit(1);
  }
  const out: string[] = ["# 회고록 프롬프트 전후 비교", ""];

  for (const s of samples) {
    console.log(`… ${s.label}`);
    const old = await chat(OLD_PROMPT[s.lang](s.question), s.answer, 1024);
    const review = validateReview(
      s.answer,
      await chat(reviewPrompt(s.lang, s.question, ""), s.answer, chapterMaxTokens(s.answer), 0)
    );
    const next = await chat(
      chapterPrompt(s.lang, { asked: s.question, recent: "", candidates: "", followUpsLeft: 3 }),
      review.text,
      chapterMaxTokens(review.text),
      0.3
    );

    const ratio = (t: string) => (t.length / s.answer.length).toFixed(2);
    out.push(
      `## ${s.label}`,
      `**질문:** ${s.question}`,
      "",
      `**답변 (${s.answer.length}자):** ${s.answer}`,
      "",
      `**받아쓰기 검토:** 고친 부분 ${JSON.stringify(review.corrections)} / 확인 필요 ${JSON.stringify(review.uncertain)}`,
      "",
      `### 이전 (${String(old.chapter ?? "").length}자, 답변 대비 ${ratio(String(old.chapter ?? ""))}배)`,
      String(old.chapter ?? ""),
      styleIssues(s.lang, String(old.chapter ?? "")).length
        ? `\n⚠ 문체 섞임: ${styleIssues(s.lang, String(old.chapter ?? "")).join(", ")}`
        : "",
      "",
      `### 이후 (${String(next.chapter ?? "").length}자, 답변 대비 ${ratio(String(next.chapter ?? ""))}배)`,
      String(next.chapter ?? ""),
      "",
      `맞장구: ${next.reaction ?? "-"} / 꼬리질문: ${next.follow_up ?? "-"}`,
      styleIssues(s.lang, String(next.chapter ?? "")).length
        ? `\n⚠ 문체 섞임: ${styleIssues(s.lang, String(next.chapter ?? "")).join(", ")}`
        : "",
      "",
      "---",
      ""
    );
  }

  fs.writeFileSync("eval-results.md", out.join("\n"));
  console.log("→ eval-results.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
