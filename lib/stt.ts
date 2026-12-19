/**
 * Speech-to-text model. gpt-transcribe replaces whisper-1 (retired by OpenAI
 * on 26 Feb 2027) and misheard about a third fewer characters on the AI
 * persona test's dialect recordings (5.0% → 3.4%). Override with STT_MODEL.
 */
export const STT_MODEL = process.env.STT_MODEL || "gpt-transcribe";
