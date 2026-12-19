import type { Lang } from "../../lib/auth";

/**
 * Simulated testers for the AI persona test (scripts/persona-test.ts).
 * Each answers three real bank questions in order: an early common one,
 * one from their field, and a later common one.
 */
export interface Persona {
  id: string;
  lang: Lang;
  /** Short label for reports. */
  label: string;
  /** Field section id from data/question_bank.json (101 = A, …). */
  fieldStageId: number;
  questionIds: number[];
  /** Who they are, how they talk, how they use a phone. Written in their language. */
  profile: string;
  /** For the read-aloud voice that turns their answer into audio. */
  voice: string;
  voiceStyle: string;
}

export const PERSONAS: Persona[] = [
  {
    id: "p1",
    lang: "ko",
    label: "78세 여성 · 경상도 · 전업주부",
    fieldStageId: 101,
    questionIds: [10101, 20003, 10802],
    profile: `78세 여성. 경상북도 영천에서 태어나 대구에서 평생 살림을 함. 남편은 5년 전에 먼저 떠났고 자녀는 셋(아들 둘, 딸 하나).
경상도 사투리를 진하게 씀("~했다 아이가", "그래가꼬", "마"). 말이 길고 이야기가 옆길로 자주 샘.
연도는 잘 기억 못 하고 "큰애 낳고 얼마 안 됐을 때" 식으로 말함. 스마트폰은 카톡과 유튜브 정도만 씀. 글씨가 작으면 잘 안 보임.`,
    voice: "sage",
    voiceStyle: "A 78-year-old Korean woman from Gyeongsang province. Speak slowly with a strong Gyeongsang accent, warm, with natural pauses and hesitations.",
  },
  {
    id: "p2",
    lang: "ko",
    label: "72세 남성 · 서울 · 은행원 출신",
    fieldStageId: 103,
    questionIds: [10302, 20202, 10901],
    profile: `72세 남성. 서울 출신, 1977년 은행에 입행해 지점장으로 정년퇴직. 아내와 둘이 삶.
말이 짧고 딱딱함. 연도, 숫자, 직함을 정확히 기억하고 정확하게 말함. 감정 표현은 적음.
스마트폰은 은행 앱, 뉴스 정도는 능숙하게 씀. 쓸데없이 화려한 문장을 싫어함.`,
    voice: "onyx",
    voiceStyle: "A 72-year-old Korean man from Seoul, retired bank manager. Speak in a measured, dry, matter-of-fact tone, slightly slow.",
  },
  {
    id: "p3",
    lang: "ko",
    label: "85세 여성 · 전라도 · 농사",
    fieldStageId: 104,
    questionIds: [10104, 20302, 10604],
    profile: `85세 여성. 전라남도 나주에서 평생 논농사와 배 농사를 지음. 자녀 다섯 중 둘째 아들과 같이 삶.
전라도 사투리를 씀("~했당께", "거시기", "워메"). 귀가 어두워서 같은 말을 반복하기도 하고, 기억이 오락가락해서 앞뒤 순서가 섞임.
스마트폰은 손주가 깔아준 것만 겨우 씀. 버튼이 작거나 글이 많으면 어려워함.`,
    voice: "shimmer",
    voiceStyle: "An 85-year-old Korean woman from Jeolla province. Speak very slowly, with a Jeolla accent, some repetition and long pauses, a little frail.",
  },
  {
    id: "p4",
    lang: "ko",
    label: "68세 남성 · 부산 · 조선소 용접공 출신",
    fieldStageId: 105,
    questionIds: [10402, 20401, 11004],
    profile: `68세 남성. 부산 영도 출신, 20살부터 조선소에서 용접공으로 38년 일함. 지금은 동네 복지관에서 용접 기술을 가르침.
부산 사투리를 약간 씀. 말은 거칠지만 핵심은 분명함. 기술 용어(CO2 용접, 아크, 블록 등)를 자연스럽게 씀.
스마트폰을 잘 다루고 새 앱도 금방 배움. 글이 꾸며지거나 자기가 안 한 말이 들어가면 바로 지적하는 까다로운 성격.`,
    voice: "ash",
    voiceStyle: "A 68-year-old Korean man from Busan, former shipyard welder. Speak with a mild Busan accent, a bit gruff but clear, normal pace.",
  },
  {
    id: "p5",
    lang: "ja",
    label: "80歳女性 · 大阪 · 商店経営",
    fieldStageId: 102,
    questionIds: [10101, 20101, 10601],
    profile: `80歳の女性。大阪・天満で生まれ育ち、夫と二人で50年間乾物屋を営んだ。夫は3年前に亡くなり、店は閉めた。娘が一人、孫が二人。
大阪弁で話す（「〜やねん」「ほんでな」「せやから」）。話好きで、話があちこちに飛ぶ。
スマホはLINEで孫とやりとりする程度。小さい字は老眼で読みにくい。`,
    voice: "coral",
    voiceStyle: "An 80-year-old Japanese woman from Osaka. Speak in a warm Kansai dialect, slowly, chatty, with natural pauses.",
  },
];
