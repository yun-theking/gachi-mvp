"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageProvider";
import { IconMic } from "./icons";
import { useRecorder } from "@/hooks/useRecorder";
import * as api from "@/lib/interviewApi";
import type { TranscriptReview } from "@/lib/interviewApi";

/** Below this many characters per second of recording, the end was probably not heard. */
const MIN_CHARS_PER_SECOND = 1.5;
const MIN_SECONDS_FOR_WARNING = 20;

/**
 * Shown after speech-to-text, before a chapter is written: the person sees
 * what was heard, can fix it, and confirms. Words the AI already corrected
 * and words it wasn't sure about are listed so they're easy to check.
 *
 * Fixing by touch is hard for many older people, so a word can also be
 * fixed by voice: tap it (or a flagged word), press "말로 고치기", and say it.
 */
export default function TranscriptReviewPanel({
  review,
  text,
  onChange,
  onConfirm,
  onRerecord,
  questionId,
  recordingSeconds,
}: {
  review: TranscriptReview;
  text: string;
  onChange: (text: string) => void;
  onConfirm: () => void;
  onRerecord: () => void;
  questionId?: number;
  /** Length of the recording, to warn when much less text came back than expected. */
  recordingSeconds?: number;
}) {
  const { dict: t } = useLanguage();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<{ start: number; end: number } | null>(null);
  const [fixState, setFixState] = useState<"idle" | "recording" | "working">("idle");
  const [fixNote, setFixNote] = useState("");

  // Bring the heard text into view (the question card sits above it).
  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // The whole text is always visible: the box grows instead of scrolling inside.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 4}px`;
  }, [text]);

  const rememberSelection = () => {
    const el = textareaRef.current;
    if (el) selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  /** The selected text, or the word around the cursor when nothing is selected. */
  const targetRange = (): { start: number; end: number } | null => {
    const sel = selectionRef.current;
    if (!sel) return null;
    if (sel.end > sel.start) return sel;
    const isSpace = (c: string | undefined) => !c || /[\s.,!?。、！？]/.test(c);
    let start = sel.start;
    let end = sel.start;
    while (start > 0 && !isSpace(text[start - 1])) start--;
    while (end < text.length && !isSpace(text[end])) end++;
    return end > start ? { start, end } : null;
  };

  // Tapping a doubtful word selects it in the text, ready to retype or say again.
  const focusWord = (word: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const at = el.value.indexOf(word);
    el.focus();
    if (at >= 0) {
      el.setSelectionRange(at, at + word.length);
      selectionRef.current = { start: at, end: at + word.length };
    }
  };

  const fixRecorder = useRecorder({
    onRecorded: async (blob) => {
      const range = targetRange();
      if (!range) {
        setFixState("idle");
        return;
      }
      setFixState("working");
      try {
        const heard = await api.transcribe(blob, questionId, { mode: "fix" });
        const said = heard.text.trim().replace(/[.。]$/, "");
        if (!said) {
          setFixNote(t.reviewFixNothing);
        } else {
          const before = text.slice(range.start, range.end);
          onChange(text.slice(0, range.start) + said + text.slice(range.end));
          selectionRef.current = { start: range.start, end: range.start + said.length };
          setFixNote(t.reviewFixDone(before, said));
        }
      } catch {
        setFixNote(t.reviewFixFailed);
      }
      setFixState("idle");
    },
  });

  const startFix = async () => {
    if (!targetRange()) {
      setFixNote(t.reviewFixPickFirst);
      return;
    }
    setFixNote("");
    if (await fixRecorder.start()) setFixState("recording");
    else setFixNote(t.micDenied);
  };

  const target = targetRange();
  const heardChars = text.replace(/\s/g, "").length;
  const probablyCutOff =
    !!recordingSeconds &&
    recordingSeconds >= MIN_SECONDS_FOR_WARNING &&
    heardChars / recordingSeconds < MIN_CHARS_PER_SECOND;

  return (
    <div ref={panelRef} className="panel-enter w-full max-w-xl flex flex-col gap-4 scroll-mt-20">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-2xl font-bold text-text">{t.reviewTitle}</h2>
        <p className="text-lg text-text-dim leading-relaxed">{t.reviewHint}</p>
      </div>

      {probablyCutOff && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border-2 border-danger/50 bg-danger/5 p-4">
          <p className="text-lg font-semibold text-danger">{t.reviewCutOffTitle}</p>
          <p className="text-base text-text leading-relaxed">{t.reviewCutOffBody}</p>
          <button
            onClick={onRerecord}
            className="min-h-[48px] rounded-xl bg-danger text-bg font-semibold text-lg"
          >
            {t.reviewRerecord}
          </button>
        </div>
      )}

      {review.uncertain.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-danger/40 bg-danger/5 p-4">
          <p className="text-lg font-semibold text-danger">{t.reviewUncertainLabel}</p>
          <p className="text-base text-text-dim">{t.reviewUncertainHint}</p>
          <div className="flex flex-wrap gap-2">
            {review.uncertain.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => focusWord(w)}
                className="min-h-[48px] px-4 rounded-xl border border-danger/40 bg-bg text-lg font-semibold text-text"
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => {
          onChange(e.target.value);
          rememberSelection();
        }}
        onSelect={rememberSelection}
        onClick={rememberSelection}
        onKeyUp={rememberSelection}
        rows={4}
        className="w-full resize-none overflow-hidden rounded-2xl border-2 border-border bg-surface px-4 py-4 text-xl leading-relaxed text-text focus:outline-none focus:border-accent"
      />

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface2/60 p-4">
        <p className="text-lg font-semibold text-text">{t.reviewFixTitle}</p>
        <p className="text-base text-text-dim leading-relaxed">{t.reviewFixHint}</p>
        <button
          type="button"
          onClick={fixState === "recording" ? () => fixRecorder.stop() : startFix}
          disabled={fixState === "working"}
          className={`mt-1 min-h-[52px] rounded-xl flex items-center justify-center gap-2 font-semibold text-lg disabled:opacity-60 ${
            fixState === "recording" ? "bg-danger text-bg" : "bg-bg border-2 border-accent text-accent-dark"
          }`}
        >
          <IconMic className="w-6 h-6" />
          {fixState === "recording"
            ? t.reviewFixStop
            : fixState === "working"
            ? t.reviewFixWorking
            : target
            ? t.reviewFixAction(text.slice(target.start, target.end))
            : t.reviewFixActionNoWord}
        </button>
        {fixNote && (
          <p aria-live="polite" className="text-base font-semibold text-accent-dark">
            {fixNote}
          </p>
        )}
      </div>

      {review.corrections.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface2/60 p-4">
          <p className="text-lg font-semibold text-accent-dark">{t.reviewCorrectedLabel}</p>
          <ul className="flex flex-col gap-1">
            {review.corrections.map((c) => (
              <li key={`${c.from}→${c.to}`} className="text-lg text-text">
                <span className="line-through text-text-dim">{c.from}</span>
                {" → "}
                <span className="font-semibold">{c.to}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={onRerecord}
        className="self-center min-h-[44px] text-lg text-text-dim underline py-2 hover:text-accent-dark transition-colors"
      >
        {t.reviewRerecord}
      </button>

      {/* Kept in view above the bottom menu, however long the text is. */}
      <div className="sticky bottom-[4.5rem] z-10 -mx-4 px-4 pt-3 pb-3 bg-bg/95 backdrop-blur border-t border-border flex flex-col gap-1">
        <button
          onClick={onConfirm}
          disabled={text.trim().length < 2 || fixState !== "idle"}
          className="w-full py-4 rounded-2xl bg-accent text-bg font-semibold text-xl tracking-wide disabled:opacity-60"
        >
          {t.reviewConfirm}
        </button>
      </div>
    </div>
  );
}
