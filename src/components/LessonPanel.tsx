import React from 'react';
import { lessons } from '../engine/tutorial';
import { RANKS, rank, suit, type CardId } from '../engine/game';
import { ReadableCard } from './PlayingCard';
import { UiIcon } from './Icons';
import type { LocaleKey } from '../locales/en';

interface LessonPanelProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  step: number;
  complete: boolean;
  feedback: string | null;
  onBack: () => void;
  onUndo: () => void;
  onNext: () => void;
  titleRef?: React.RefObject<HTMLHeadingElement | null>;
  nextBtnRef?: React.RefObject<HTMLButtonElement | null>;
}

export const LessonPanel = React.memo(function LessonPanel({
  t,
  step,
  complete,
  feedback,
  onBack,
  onUndo,
  onNext,
  titleRef,
  nextBtnRef,
}: LessonPanelProps) {
  const lesson = lessons[step];
  const isLast = step === lessons.length - 1;
  const signed = (c: CardId) => t('card', { rank: rank(c), suit: t(suit(c)) });

  const hasDemo = lesson.name === 'order' || lesson.name === 'trumps' || lesson.name === 'highTrump';

  return (
    <aside
      className={`lesson-panel ${hasDemo ? 'has-demo' : ''}`}
      data-zone="lesson"
      aria-labelledby="lesson-title"
    >
      <div className="lesson-heading">
        <small>
          {t('tutorial')} <span>·</span> {t('progress', { n: step + 1, max: lessons.length })}
        </small>
        <div className="lesson-progress" aria-hidden="true">
          {lessons.map((item, idx) => (
            <i key={item.name} className={idx <= step ? 'filled' : ''} />
          ))}
        </div>
      </div>

      <div className="lesson-copy">
        <h1 id="lesson-title" ref={titleRef} tabIndex={-1}>
          {t(lesson.name)}
        </h1>
        <p aria-live="polite">{t(feedback || `${lesson.name}Text`)}</p>
      </div>

      {lesson.name === 'order' && (
        <div className="lesson-demo ranks">
          {RANKS.map((r) => (
            <ReadableCard key={r} card={`${r}h`} label={signed(`${r}h`)} />
          ))}
        </div>
      )}

      {(lesson.name === 'trumps' || lesson.name === 'highTrump') && (
        <div className="lesson-demo">
          <ReadableCard card="6s" label={signed('6s')} />
          <span aria-hidden="true">{lesson.name === 'highTrump' ? '×' : '→'}</span>
          <ReadableCard
            card={lesson.name === 'highTrump' ? '9s' : 'Ah'}
            label={signed(lesson.name === 'highTrump' ? '9s' : 'Ah')}
          />
        </div>
      )}

      <div className="lesson-controls">
        <button
          type="button"
          className="btn ghost"
          disabled={step === 0}
          onClick={onBack}
        >
          {t('back')}
        </button>
        {complete && lesson.move && (
          <button type="button" className="btn ghost" onClick={onUndo}>
            {t('undo')}
          </button>
        )}
        <button
          ref={nextBtnRef}
          type="button"
          className="btn primary"
          data-act="lessonNext"
          disabled={Boolean(lesson.move && !complete)}
          onClick={onNext}
        >
          <UiIcon name={isLast ? 'play' : 'arrow'} />
          <span>{t(isLast ? 'practice' : 'continue')}</span>
        </button>
      </div>
    </aside>
  );
});
