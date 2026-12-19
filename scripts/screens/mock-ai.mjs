// Stand-in for the OpenAI, Gemini and Anthropic APIs, for screenshots and
// for dry runs of scripts/persona-test.ts without keys or network.
//   node scripts/screens/mock-ai.mjs 4010
import http from "node:http";

const PORT = Number(process.argv[2] ?? 4010);

const TEXT = {
  ko: {
    heard:
      "음, 어릴 때 살던 데는 영천 시골이었어요. 마당에 큰 감나무가 한 그루 있었고, 가을 되면 언니하고 장대 들고 감 따고 그랬지요. 집은 초가집이었는데 겨울 되면 아버지가 지붕을 새로 이었어요.",
    chapter:
      "어릴 때 나는 영천 시골에서 살았다. 마당에는 큰 감나무가 한 그루 있었고, 가을이 되면 언니와 장대를 들고 감을 땄다. 집은 초가집이었는데, 겨울이 되면 아버지가 지붕을 새로 이었다.",
    followUp: "그때 언니와 함께 딴 감은 어떻게 하셨나요?",
    reaction: "감나무 아래 풍경이 눈에 선하네요.",
    persona:
      "아이고, 그때는 마 우리 동네가 영천 시골이었는데, 마당에 감나무가 큰 기 하나 있었다 아이가. 가을 되면 언니하고 장대 들고 감 따고 그랬지.",
  },
  ja: {
    heard:
      "ええと、子どもの頃は大阪の天満に住んでました。家の前が商店街で、朝から晩までにぎやかでしたわ。母は八百屋の手伝いをしてて、わたしもよう店番してました。",
    chapter:
      "子どもの頃、私は大阪の天満に住んでいた。家の前は商店街で、朝から晩までにぎやかだった。母は八百屋の手伝いをしており、私もよく店番をした。",
    followUp: "店番をしていた頃、印象に残っているお客さんはいますか？",
    reaction: "にぎやかな商店街の様子が目に浮かびます。",
    persona: "ほんでな、子どもの頃は天満に住んでてな、家の前が商店街やってん。朝から晩までにぎやかやったわ。",
  },
};

const langOf = (s) => (/[\u3040-\u30ff]/.test(s) ? "ja" : "ko");

function chatReply(system, lastUser) {
  const lang = langOf(system);
  const t = TEXT[lang];
  if (/교정자|校正者/.test(system)) {
    return JSON.stringify({ text: lastUser, corrections: [], uncertain: lang === "ko" ? ["영천"] : ["天満"] });
  }
  if (/편집자|編集者/.test(system)) {
    return JSON.stringify({ chapter: t.chapter, reaction: t.reaction, follow_up: t.followUp, next_question_id: null, bridge: null });
  }
  if (/회고록|回顧録/.test(system)) return JSON.stringify({ chapter: t.chapter + " 그 시절은 내 인생의 보물이었다.", next_question_id: null });
  if (/fact-checker/.test(system)) {
    return JSON.stringify({ unsupported: [], contradicted: [], missing_key_points: [], faithfulness: 5 });
  }
  if (/JSON/.test(lastUser)) {
    return JSON.stringify({ accuracy: 4, invented: [], wrong: [], missing: [], readable: 4, feels_like_me: 4, share_family: 5, follow_up_good: 4, easy_to_see: 4, know_what_to_tap: 4, confusing: [], suggestions: [], comment: "mock" });
  }
  return t.persona;
}

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "content-type": type });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

http
  .createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks);
      const url = req.url ?? "";
      if (url.endsWith("/audio/speech")) return send(res, 200, Buffer.alloc(2048, 0), "audio/mpeg");
      if (url.endsWith("/audio/transcriptions")) {
        const lang = /name="language"\r\n\r\nja/.test(raw.toString("latin1")) ? "ja" : "ko";
        return send(res, 200, { text: TEXT[lang].heard });
      }
      let body = {};
      try { body = JSON.parse(raw.toString("utf8") || "{}"); } catch {}
      if (url.endsWith("/chat/completions")) {
        const msgs = body.messages ?? [];
        const system = msgs.find((m) => m.role === "system")?.content ?? "";
        const last = msgs.filter((m) => m.role === "user").at(-1)?.content;
        const lastText = typeof last === "string" ? last : (last ?? []).map((p) => p.text ?? "").join("");
        return send(res, 200, { choices: [{ message: { role: "assistant", content: chatReply(system, lastText) } }] });
      }
      if (url.includes(":generateContent")) {
        const system = body.systemInstruction?.parts?.[0]?.text ?? "";
        const last = (body.contents ?? []).at(-1)?.parts?.map((p) => p.text ?? "").join("") ?? "";
        return send(res, 200, { candidates: [{ content: { parts: [{ text: chatReply(system, last) }] } }] });
      }
      if (url.endsWith("/v1/messages")) {
        const last = (body.messages ?? []).at(-1)?.content?.map((p) => p.text ?? "").join("") ?? "";
        return send(res, 200, { content: [{ type: "text", text: chatReply(body.system ?? "", last) }] });
      }
      send(res, 404, { error: "not mocked", url });
    });
  })
  .listen(PORT, () => console.log(`mock AI on :${PORT}`));
