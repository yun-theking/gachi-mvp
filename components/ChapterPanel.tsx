"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageProvider";
import ChapterIllustration from "./ChapterIllustration";
import { IMAGES_ENABLED } from "@/lib/features";

interface Props {
  label?: string;
  questionKo?: string;
  transcript?: string;
  chapter: string;
  meta?: string;
  /** Lets an illustration be drawn for this answer, when images are on. */
  questionId?: number | null;
}

export default function ChapterPanel({
  label,
  questionKo,
  transcript,
  chapter,
  meta,
  questionId,
}: Props) {
  const { dict: t } = useLanguage();
  // What was said is kept out of the way, so the chapter is clearly the one to read.
  const [showTranscript, setShowTranscript] = useState(false);

  return (
    <div className="panel-enter w-full max-w-xl bg-surface border border-border rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <span className="text-base font-semibold text-accent-dark">
          {label ?? t.chapterLabelDefault}
        </span>
        {meta && <span className="text-sm text-text-muted">{meta}</span>}
      </div>

      {questionKo && (
        <p className="text-base text-accent-dark leading-relaxed">
          Q. {questionKo}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-base font-bold text-text">{t.chapterFinalLabel}</span>
        <p className="font-serif text-text text-xl leading-9 whitespace-pre-wrap">{chapter}</p>
      </div>

      {transcript && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="self-start min-h-[44px] text-base font-semibold text-text-dim underline"
          >
            {showTranscript ? t.transcriptHide : t.transcriptShow}
          </button>
          {showTranscript && (
            <p className="text-lg text-text-dim leading-relaxed border-l-2 border-border pl-3 whitespace-pre-wrap">
              {transcript}
            </p>
          )}
        </div>
      )}
      {IMAGES_ENABLED && questionId ? <ChapterIllustration questionId={questionId} /> : null}
    </div>
  );
}
