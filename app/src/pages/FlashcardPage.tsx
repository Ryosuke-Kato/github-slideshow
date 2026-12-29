import { useEffect, useState } from "react";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import {
  applyFlashAnswer,
  dueCardsForLanguage,
  hasAnySaves,
  languageStats,
  loadFlashMastery,
  loadSavedPhrases,
  masteryFor,
  saveFlashMastery,
  type FlashCard,
  type FlashMasteryMap,
  type SavedPhrase,
} from "../lib/flashcards";
import { speakText, translateText } from "../lib/translate";
import { uiCopyFor } from "../lib/uiCopy";

type Mode = "home" | "session" | "done";

export function FlashcardPage() {
  const { savedItems, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const [mastery, setMastery] = useState<FlashMasteryMap>(() => loadFlashMastery());
  const [phrases, setPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const [mode, setMode] = useState<Mode>("home");
  const [sessionLang, setSessionLang] = useState<string | null>(null);
  const [deck, setDeck] = useState<FlashCard[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [translation, setTranslation] = useState("");
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState(false);
  const [roundMastered, setRoundMastered] = useState(0);

  const stats = languageStats(savedItems, phrases, mastery);
  const card = deck[index] ?? null;

  useEffect(() => {
    saveFlashMastery(mastery);
  }, [mastery]);

  useEffect(() => {
    const reload = () => setPhrases(loadSavedPhrases());
    window.addEventListener("focus", reload);
    window.addEventListener("currents:phrases-changed", reload);
    return () => {
      window.removeEventListener("focus", reload);
      window.removeEventListener("currents:phrases-changed", reload);
    };
  }, []);

  useEffect(() => {
    if (!card || !flipped) return;
    if (card.kind === "phrase" && card.translation) {
      setTranslating(false);
      setTranslateError(false);
      setTranslation(card.translation);
      return;
    }
    if (card.language === settings.firstLanguage) {
      setTranslating(false);
      setTranslateError(false);
      setTranslation("");
      return;
    }
    let cancelled = false;
    setTranslating(true);
    setTranslateError(false);
    setTranslation("");
    void translateText(card.phrase, card.language, settings.firstLanguage)
      .then((text) => {
        if (cancelled) return;
        setTranslation(text);
        setTranslating(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTranslateError(true);
        setTranslating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [card, flipped, settings.firstLanguage]);

  const startSession = (language: string) => {
    const nextDeck = dueCardsForLanguage(savedItems, phrases, language, mastery);
    if (nextDeck.length === 0) return;
    setSessionLang(language);
    setDeck(nextDeck);
    setIndex(0);
    setFlipped(false);
    setTranslation("");
    setTranslateError(false);
    setRoundMastered(0);
    setMode("session");
  };

  const answer = (know: boolean) => {
    if (!card) return;
    const before = masteryFor(mastery, card.id).correctStreak;
    const nextMap = applyFlashAnswer(mastery, card.id, know);
    setMastery(nextMap);
    if (know && before + 1 >= 2) setRoundMastered((n) => n + 1);

    const nextIndex = index + 1;
    if (nextIndex >= deck.length) {
      setMode("done");
      return;
    }
    setIndex(nextIndex);
    setFlipped(false);
    setTranslation("");
    setTranslateError(false);
  };

  const dueAfterRound =
    sessionLang == null
      ? 0
      : languageStats(savedItems, phrases, mastery).find((row) => row.language === sessionLang)
          ?.due ?? 0;

  const kindLabel =
    card?.kind === "video"
      ? copy.flashVideo
      : card?.kind === "phrase"
        ? copy.flashPhrase
        : copy.flashNews;

  return (
    <div className="page page--flash">
      <header className="page-header">
        <p className="brand">Polyjournal</p>
        <h1>{copy.review}</h1>
        <p className="lede">{copy.practiceSaved}</p>
      </header>

      <SectionTabs
        label={copy.reviewTabs}
        tabs={[
          { to: "/review/flashcards", label: copy.flashcard },
          { to: "/review/saved", label: copy.saved },
        ]}
      />

      {mode === "home" ? (
        !hasAnySaves(savedItems, phrases) ? (
          <div className="empty-state">
            <h2>{copy.noSaves}</h2>
            <p>{copy.noSavesHint}</p>
          </div>
        ) : stats.every((row) => row.due === 0) ? (
          <div className="empty-state">
            <h2>{copy.flashNoDue}</h2>
            <p>{copy.flashNoDueHint}</p>
          </div>
        ) : (
          <div className="lang-stat-list" role="list" aria-label={copy.flashcard}>
            {stats.map((row) => (
              <div key={row.language} className="lang-stat" role="listitem">
                <div className="lang-stat__text">
                  <h2>{row.language}</h2>
                  <p>
                    {row.due} / {row.saved} · {copy.flashDueSavedHint}
                  </p>
                </div>
                <button
                  type="button"
                  className="tag-add-confirm"
                  disabled={row.due === 0}
                  onClick={() => startSession(row.language)}
                >
                  {copy.flashStart}
                </button>
              </div>
            ))}
          </div>
        )
      ) : null}

      {mode === "session" && card ? (
        <div className="flash-session">
          <div className="flash-progress" aria-hidden="true">
            <div
              className="flash-progress__bar"
              style={{ width: `${((index + 1) / deck.length) * 100}%` }}
            />
          </div>
          <p className="flash-progress__label">
            {index + 1} / {deck.length}
            {sessionLang ? ` · ${sessionLang}` : ""}
          </p>

          <button
            type="button"
            className={`flash-card ${flipped ? "is-flipped" : ""}`}
            onClick={() => setFlipped(true)}
            aria-label={copy.flashFlipHint}
          >
            <span className="flash-card__chip">
              {kindLabel}
              {card.sourceLabel ? ` · ${card.sourceLabel}` : ""}
            </span>
            <span className="flash-card__mastery">
              {masteryFor(mastery, card.id).correctStreak}/2
            </span>
            <p className="flash-card__phrase">{card.phrase}</p>
            {!flipped ? <span className="flash-card__hint">{copy.flashFlipHint}</span> : null}
            {flipped ? (
              <div className="flash-card__back">
                {card.language === settings.firstLanguage && card.kind !== "phrase" ? (
                  <p className="flash-card__translation">{copy.flashSameLanguage}</p>
                ) : null}
                {card.language !== settings.firstLanguage && translating ? (
                  <p>{copy.flashTranslating}</p>
                ) : null}
                {card.language !== settings.firstLanguage && translateError ? (
                  <p>{copy.flashTranslateFailed}</p>
                ) : null}
                {(card.kind === "phrase" || card.language !== settings.firstLanguage) &&
                !translating &&
                !translateError &&
                translation ? (
                  <p className="flash-card__translation">{translation}</p>
                ) : null}
              </div>
            ) : null}
          </button>

          <div className="flash-actions">
            <button
              type="button"
              className="flash-actions__speak"
              onClick={() => speakText(card.phrase, card.language)}
            >
              {copy.flashSpeak}
            </button>
            <div className="flash-actions__grade">
              <button type="button" className="flash-no" onClick={() => answer(false)}>
                {copy.flashDontKnow}
              </button>
              <button type="button" className="flash-yes" onClick={() => answer(true)}>
                {copy.flashKnow}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {mode === "done" ? (
        <div className="flash-done">
          <h2>{copy.flashSessionDone}</h2>
          <p>
            {roundMastered} {copy.flashMasteredCount}
          </p>
          <p>
            {dueAfterRound} {copy.flashStillDue}
          </p>
          <div className="flash-done__actions">
            {sessionLang && dueAfterRound > 0 ? (
              <button type="button" className="tag-add-confirm" onClick={() => startSession(sessionLang)}>
                {copy.flashAgain}
              </button>
            ) : null}
            <button
              type="button"
              className="tag-add-cancel"
              onClick={() => {
                setMode("home");
                setDeck([]);
                setSessionLang(null);
              }}
            >
              {copy.flashBack}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
