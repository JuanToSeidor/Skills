"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "caralstable";
import { CaralIcon } from "iconcaral2";
import GameSuccessScreen from "./GameSuccessScreen";
import CrestoneSimulationGame from "@/components/crestone-sim/CrestoneSimulationGame";
import MarkdownContent from "./MarkdownContent";

interface Option {
  texto: string;
  esCorrecta?: boolean;
  encaje?: number;
  icono?: string;
}

interface Question {
  id?: number;
  pregunta?: string;
  frase?: string;
  opciones: Option[];
  /** Optional markdown read before answering. */
  contexto?: string | null;
  /** Optional markdown shown after answering. */
  explicacion?: string | null;
}

interface Pareja {
  concepto: string;
  definicion: string;
  icono?: string;
}

interface Game {
  id: number;
  __component: string;
  titulo: string;
  subtitulo?: string;
  preguntas?: Question[];
  parejas?: Pareja[];
  /** Matching and simulation: context and explanation of the whole game. */
  contexto?: string | null;
  explicacion?: string | null;
}

interface UnifiedGameSessionProps {
  titulo: string;
  subtitulo?: string;
  juegos: Game[];
  onComplete: () => void;
  onClose?: () => void;
  onDeductHeart?: () => void;
  /** Course rule: after a wrong answer, show the right one before moving on. */
  revealCorrectAnswer?: boolean;
  /** Brand of the course, named in the instructions ("…la frase sobre Crestone"). */
  marca?: string | null;
}

interface Step {
  type: "multiple-choice" | "fill-blanks" | "matching" | "crestone-simulation";
  id: string;
  data: any;
  titulo: string;
  subtitulo?: string;
}

interface CardItem {
  id: number;
  text: string;
  icono?: string;
}

// Helpers
const shuffleArray = <T,>(arr: T[]): T[] => {
  const newArr = [...arr];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

// Parser for sentence placeholders like [1], [2], [3]
interface SentencePart {
  type: "text" | "blank";
  value?: string;
  index?: number;
}

const parseSentence = (frase: string): SentencePart[] => {
  const parts: SentencePart[] = [];
  const regex = /\[([1-3])\]/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(frase)) !== null) {
    const index = match.index;
    if (index > lastIndex) {
      parts.push({ type: "text", value: frase.substring(lastIndex, index) });
    }
    parts.push({ type: "blank", index: parseInt(match[1], 10) });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < frase.length) {
    parts.push({ type: "text", value: frase.substring(lastIndex) });
  }
  return parts;
};

/** Context or explanation of a step (its question, or the whole matching/simulation game). */
const stepMarkdown = (step: Step | undefined, key: "contexto" | "explicacion"): string => {
  const value = step?.data?.[key];
  return typeof value === "string" ? value.trim() : "";
};

// Option Icons renderer for MC and Matching
const renderIcon = (iconName?: string) => {
  const name = iconName ? iconName.toLowerCase().trim() : "";
  let mappedIconName: any = "cube"; // default

  switch (name) {
    case "workflow":
    case "workflows":
      mappedIconName = "mapBranch";
      break;
    case "job":
    case "jobs":
      mappedIconName = "job";
      break;
    case "node":
    case "nodos":
    case "nodo":
      mappedIconName = "cube";
      break;
    case "connection":
    case "connections":
    case "conexion":
    case "conexiones":
      mappedIconName = "network";
      break;
    case "x":
      mappedIconName = "x";
      break;
    case "check":
      mappedIconName = "check";
      break;
    default:
      mappedIconName = "cube";
      break;
  }

  return <CaralIcon name={mappedIconName} size={20} color="currentColor" />;
};

/** Context of a step, read before answering; "Responder" (or "Empezar") reveals the activity. */
function ContextCard({ markdown, actionLabel, onDone }: { markdown: string; actionLabel: string; onDone: () => void }) {
  return (
    <section aria-label="Contexto" className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col gap-4 animate-fade-in select-text">
      <span className="text-xs font-bold uppercase tracking-wider text-info-main">Antes de responder</span>
      <MarkdownContent markdown={markdown} className="max-w-none" />
      <div className="flex justify-end">
        <Button variant="info" className="px-8 py-3 text-base font-bold" onClick={onDone}>
          {actionLabel}
        </Button>
      </div>
    </section>
  );
}

/** Result of the answered step with its explanation; "Continuar" moves on. */
function ExplanationPanel({
  markdown,
  success,
  onContinue,
  buttonRef,
}: {
  markdown: string;
  success: boolean;
  onContinue: () => void;
  /** Wraps "Continuar" (the caralstable Button takes no ref), to scroll to and focus it. */
  buttonRef: React.Ref<HTMLDivElement>;
}) {
  return (
    <section
      aria-live="polite"
      aria-label="Explicación"
      className={`rounded-2xl border-2 p-6 md:p-8 shadow-sm flex flex-col gap-4 animate-fade-in select-text ${
        success ? "bg-emerald-50/60 border-emerald-500" : "bg-rose-50/60 border-rose-500"
      }`}
    >
      <div className={`flex items-center gap-2 font-extrabold text-lg ${success ? "text-emerald-700" : "text-rose-700"}`}>
        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-white ${success ? "bg-emerald-500" : "bg-rose-500"}`}>
          <CaralIcon name={success ? "check" : "x"} size={18} color="currentColor" />
        </span>
        {success ? "¡Correcto!" : "Respuesta incorrecta"}
      </div>
      <MarkdownContent markdown={markdown} className="max-w-none" />
      <div ref={buttonRef} className="flex justify-end">
        <Button variant={success ? "success" : "info"} className="px-8 py-3 text-base font-bold" onClick={onContinue}>
          Continuar
        </Button>
      </div>
    </section>
  );
}

export default function UnifiedGameSession({
  titulo,
  subtitulo,
  juegos,
  onComplete,
  onClose,
  onDeductHeart,
  revealCorrectAnswer = false,
  marca = null,
}: UnifiedGameSessionProps) {
  // Session steps list and progress
  const [steps, setSteps] = useState<Step[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Stats for success screen
  const [gameStartTime, setGameStartTime] = useState<number>(Date.now());
  const [totalTimeSeconds, setTotalTimeSeconds] = useState<number>(0);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);

  // Review phase states
  const [failedSteps, setFailedSteps] = useState<Step[]>([]);
  const [isReviewPhase, setIsReviewPhase] = useState(false);
  const [reviewCountdown, setReviewCountdown] = useState<number | null>(null);

  // Animation and check state
  const [shakeActive, setShakeActive] = useState(false);
  // Bumped to re-initialise the current step even when its index does not change (repeat, review).
  const [stepNonce, setStepNonce] = useState(0);

  // Simulations only: context card shown before the simulator (first round). Other steps show the context above the activity.
  const [showContextCard, setShowContextCard] = useState(false);
  // Answered step waiting on "Continuar" while its explanation is read: the result it will advance with.
  const [pendingResult, setPendingResult] = useState<"success" | "failure" | null>(null);
  const continueRef = useRef<HTMLDivElement>(null);

  // 1. Multiple Choice state
  // Selected options; more than one only in questions with several right answers.
  const [mcSelected, setMcSelected] = useState<number[]>([]);
  const [mcIsChecked, setMcIsChecked] = useState(false);
  const [mcIsCorrect, setMcIsCorrect] = useState<boolean | null>(null);

  // 2. Fill Blanks state
  const [fbShuffledOptions, setFbShuffledOptions] = useState<Option[]>([]);
  const [fbPlacedWords, setFbPlacedWords] = useState<Record<number, Option | null>>({});
  const [fbActiveSlot, setFbActiveSlot] = useState<number | null>(1);
  const [fbIsChecked, setFbIsChecked] = useState(false);
  const [fbWrongSlots, setFbWrongSlots] = useState<Record<number, boolean>>({});

  // 3. Matching Pairs state
  const [matPool, setMatPool] = useState<number[]>([]);
  const [matActiveConcepts, setMatActiveConcepts] = useState<(CardItem | null)[]>([]);
  const [matActiveDefinitions, setMatActiveDefinitions] = useState<(CardItem | null)[]>([]);
  const [matSelectedConceptId, setMatSelectedConceptId] = useState<number | null>(null);
  const [matSelectedDefinitionId, setMatSelectedDefinitionId] = useState<number | null>(null);
  const [matMatchedIds, setMatMatchedIds] = useState<Set<number>>(new Set());
  const [matFadingIds, setMatFadingIds] = useState<Set<number>>(new Set());
  const [matWrongConceptId, setMatWrongConceptId] = useState<number | null>(null);
  const [matWrongDefinitionId, setMatWrongDefinitionId] = useState<number | null>(null);
  const [matSuccessConceptId, setMatSuccessConceptId] = useState<number | null>(null);
  const [matSuccessDefinitionId, setMatSuccessDefinitionId] = useState<number | null>(null);
  // Right partners of a wrong match, highlighted when the course reveals answers.
  const [matHintIds, setMatHintIds] = useState<Set<number>>(new Set());

  // Create a stable key from games to avoid unnecessary resets on reference changes
  const juegosKey = JSON.stringify(juegos?.map(j => ({ id: j.id, comp: j.__component })) || []);

  // Initialize and flatten games
  useEffect(() => {
    if (!juegos || juegos.length === 0) return;

    const newSteps: Step[] = [];
    juegos.forEach((game, gameIdx) => {
      if (game.__component === "juegos.multiple-choice") {
        (game.preguntas || []).forEach((q: any) => {
          newSteps.push({
            type: "multiple-choice",
            id: `mc-${gameIdx}-${q.id || Math.random()}`,
            data: q,
            titulo: game.titulo,
            subtitulo: game.subtitulo,
          });
        });
      } else if (game.__component === "juegos.fill-blanks") {
        (game.preguntas || []).forEach((q: any) => {
          newSteps.push({
            type: "fill-blanks",
            id: `fb-${gameIdx}-${q.id || Math.random()}`,
            data: q,
            titulo: game.titulo,
            subtitulo: game.subtitulo,
          });
        });
      } else if (game.__component === "juegos.matching") {
        newSteps.push({
          type: "matching",
          id: `match-${gameIdx}-${game.id || Math.random()}`,
          data: game,
          titulo: game.titulo,
          subtitulo: game.subtitulo,
        });
      } else if (game.__component === "juegos.crestone-simulation") {
        newSteps.push({
          type: "crestone-simulation",
          id: `crest-${gameIdx}-${game.id || Math.random()}`,
          data: game,
          titulo: game.titulo,
          subtitulo: game.subtitulo,
        });
      }
    });

    setSteps(shuffleArray(newSteps));
    setCurrentIdx(0);
    setFailedSteps([]);
    setIsReviewPhase(false);
    setGameOver(false);
    setCorrectCount(0);
    setGameStartTime(Date.now());
    setTotalTimeSeconds(0);
    setCurrentStreak(0);
    setMaxStreak(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [juegosKey]);

  const currentStep = steps[currentIdx];

  // Initialize active step sub-states
  useEffect(() => {
    if (!currentStep) return;

    setShakeActive(false);
    setPendingResult(null);
    setShowContextCard(!isReviewPhase && currentStep.type === "crestone-simulation" && stepMarkdown(currentStep, "contexto") !== "");

    if (currentStep.type === "multiple-choice") {
      setMcSelected([]);
      setMcIsChecked(false);
      setMcIsCorrect(null);
    } else if (currentStep.type === "fill-blanks") {
      const q = currentStep.data;
      setFbShuffledOptions(shuffleArray(q.opciones || []));
      setFbPlacedWords({});
      setFbIsChecked(false);
      setFbWrongSlots({});

      const parts = parseSentence(q.frase || "");
      const firstBlank = parts.find((p) => p.type === "blank");
      setFbActiveSlot(firstBlank?.index ?? null);
    } else if (currentStep.type === "matching") {
      const m = currentStep.data;
      const parejasList = m.parejas || [];
      const allIndices = parejasList.map((_: any, idx: number) => idx);
      const initialCount = Math.min(4, parejasList.length);
      const initialIndices = allIndices.slice(0, initialCount);
      const remainingIndices = allIndices.slice(initialCount);

      setMatPool(remainingIndices);
      setMatMatchedIds(new Set());
      setMatFadingIds(new Set());
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);
      setMatWrongConceptId(null);
      setMatWrongDefinitionId(null);
      setMatSuccessConceptId(null);
      setMatSuccessDefinitionId(null);

      const initialConcepts = initialIndices.map((idx: number) => ({
        id: idx,
        text: parejasList[idx].concepto,
        icono: parejasList[idx].icono,
      }));
      const initialDefinitions = initialIndices.map((idx: number) => ({
        id: idx,
        text: parejasList[idx].definicion,
      }));

      setMatActiveConcepts(shuffleArray(initialConcepts));
      setMatActiveDefinitions(shuffleArray(initialDefinitions));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- isReviewPhase is read when the step starts, not tracked
  }, [currentIdx, currentStep, stepNonce]);

  // Bring the explanation and its "Continuar" button into view once a step is answered.
  useEffect(() => {
    if (!pendingResult) return;
    continueRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    continueRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [pendingResult]);

  // Removed early return from here to comply with Rules of Hooks

  // Records the answer of the current step (score, or failed step + lost heart).
  const recordStepResult = (success: boolean) => {
    if (success) {
      if (!isReviewPhase && currentStep.type !== "matching") {
        setCorrectCount((prev) => prev + 1);
      }
    } else if (!isReviewPhase) {
      setFailedSteps((prev) => [...prev, currentStep]);
      if (onDeductHeart) {
        onDeductHeart();
      }
    }
  };

  /**
   * Ends the current step. With an explanation to show (always on success; on failure only
   * when the course reveals the right answer) the step waits on "Continuar"; otherwise it
   * moves on after `delay` ms, as before explanations existed.
   */
  const finishStep = (success: boolean, delay: number, beforeAdvance?: () => void) => {
    const explanation = stepMarkdown(currentStep, "explicacion");
    if (explanation && (success || revealCorrectAnswer)) {
      beforeAdvance?.();
      recordStepResult(success);
      setPendingResult(success ? "success" : "failure");
      return;
    }
    setTimeout(() => {
      beforeAdvance?.();
      recordStepResult(success);
      advanceSession(!success);
    }, delay);
  };

  /** `justFailed`: the step being left was just recorded as failed (its state update is not visible yet). */
  const advanceSession = (justFailed: boolean) => {
    setPendingResult(null);
    if (currentIdx + 1 < steps.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Completed current round
      const failedCount = failedSteps.length + (justFailed && !isReviewPhase ? 1 : 0);
      if (failedCount > 0 && !isReviewPhase) {
        setIsReviewPhase(true);
        setReviewCountdown(3);
      } else {
        setTotalTimeSeconds(Math.round((Date.now() - gameStartTime) / 1000));
        setGameOver(true);
      }
    }
  };

  // Review transition countdown
  useEffect(() => {
    if (reviewCountdown === null) return;
    if (reviewCountdown === 0) {
      setReviewCountdown(null);
      setSteps(failedSteps);
      setFailedSteps([]);
      setCurrentIdx(0);
      setStepNonce((n) => n + 1);
    } else {
      const timer = setTimeout(() => {
        setReviewCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [reviewCountdown, failedSteps]);

  // Transition screen
  if (reviewCountdown !== null) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in font-sans">
        <div className="h-20 w-20 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center animate-pulse">
          <CaralIcon name="sync" size={40} color="currentColor" />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold text-neutral-900">¡Vamos a repasar tus errores!</h2>
          <p className="text-neutral-500 text-sm">
            Repasaremos las preguntas que contestaste incorrectamente para consolidar tu aprendizaje.
          </p>
        </div>
        <div className="text-lg font-extrabold text-orange-600">
          Iniciando repaso en {reviewCountdown} segundos...
        </div>
      </div>
    );
  }

  // Game completed summary
  if (gameOver) {
    return (
      <GameSuccessScreen
        xpEarned={10}
        maxStreak={maxStreak}
        totalTimeSeconds={totalTimeSeconds}
        onRepeat={() => {
          setSteps(shuffleArray([...steps]));
          setCurrentIdx(0);
          setFailedSteps([]);
          setIsReviewPhase(false);
          setGameOver(false);
          setCorrectCount(0);
          setCurrentStreak(0);
          setMaxStreak(0);
          setGameStartTime(Date.now());
          setTotalTimeSeconds(0);
          setStepNonce((n) => n + 1);
        }}
        onComplete={onComplete}
      />
    );
  }

  // Progress Percent
  const progressPercent = (currentIdx / steps.length) * 100;

  // ----------------------------------------------------
  // INTERACTION HANDLERS
  // ----------------------------------------------------

  // 1. Multiple Choice Interaction
  // Several right answers: the student marks them all, then checks. One right answer: a click answers.
  const mcCorrectCount =
    currentStep?.type === "multiple-choice" ? (currentStep.data as Question).opciones.filter((o) => o.esCorrecta).length : 0;
  const mcIsMulti = mcCorrectCount > 1;

  const handleMcOptionSelect = (idx: number) => {
    if (mcIsChecked || gameOver) return;
    if (mcIsMulti) {
      setMcSelected((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
      return;
    }
    checkMcAnswer([idx]);
  };

  /** Right only when the selection is exactly the set of right options. */
  const checkMcAnswer = (selected: number[]) => {
    if (mcIsChecked || gameOver || selected.length === 0) return;
    setMcSelected(selected);
    setMcIsChecked(true);

    const question = currentStep.data as Question;
    const correct =
      selected.every((i) => question.opciones[i]?.esCorrecta) &&
      question.opciones.every((o, i) => !o.esCorrecta || selected.includes(i));
    setMcIsCorrect(correct);

    if (correct) {
      if (!isReviewPhase) {
        setCurrentStreak((prev) => {
          const next = prev + 1;
          setMaxStreak((max) => Math.max(max, next));
          return next;
        });
      }
      finishStep(true, 800);
    } else {
      if (!isReviewPhase) {
        setCurrentStreak(0);
      }
      setShakeActive(true);
      setTimeout(() => setShakeActive(false), 400);
      finishStep(false, revealCorrectAnswer ? 2600 : 1200);
    }
  };

  // 2. Fill Blanks Interaction
  const fbSentenceParts = currentStep && currentStep.type === "fill-blanks" ? parseSentence(currentStep.data.frase || "") : [];
  const fbIsAllFilled = (() => {
    if (!currentStep || currentStep.type !== "fill-blanks") return false;
    const slots = fbSentenceParts.filter((p) => p.type === "blank");
    return slots.every((s) => s.index !== undefined && fbPlacedWords[s.index] !== undefined && fbPlacedWords[s.index] !== null);
  })();

  const getFbNextEmptySlot = (currentPlaced: Record<number, Option | null>) => {
    for (const part of fbSentenceParts) {
      if (part.type === "blank" && part.index !== undefined) {
        if (!currentPlaced[part.index]) {
          return part.index;
        }
      }
    }
    return null;
  };

  const handleFbPlaceWord = (option: Option) => {
    if (fbIsChecked || gameOver) return;

    const isAlreadyUsed = Object.values(fbPlacedWords).some((w) => w && w.texto === option.texto);
    if (isAlreadyUsed) return;

    const newPlaced = { ...fbPlacedWords };
    let targetSlot = fbActiveSlot;

    if (!targetSlot || newPlaced[targetSlot]) {
      targetSlot = getFbNextEmptySlot(newPlaced);
    }

    if (targetSlot !== null) {
      newPlaced[targetSlot] = option;
      setFbPlacedWords(newPlaced);

      const nextEmpty = getFbNextEmptySlot(newPlaced);
      setFbActiveSlot(nextEmpty);
    }
  };

  const handleFbRemoveWord = (slotIndex: number) => {
    if (fbIsChecked || gameOver) return;

    const newPlaced = { ...fbPlacedWords };
    newPlaced[slotIndex] = null;
    setFbPlacedWords(newPlaced);
    setFbActiveSlot(slotIndex);
  };

  const handleFbCheck = () => {
    if (!fbIsAllFilled || fbIsChecked) return;

    setFbIsChecked(true);
    let allCorrect = true;
    const newWrongSlots: Record<number, boolean> = {};

    fbSentenceParts.forEach((part) => {
      if (part.type === "blank" && part.index !== undefined) {
        const word = fbPlacedWords[part.index];
        if (!word || word.encaje !== part.index) {
          allCorrect = false;
          newWrongSlots[part.index] = true;
        }
      }
    });

    setFbWrongSlots(newWrongSlots);

    if (allCorrect) {
      if (!isReviewPhase) {
        setCurrentStreak((prev) => {
          const next = prev + 1;
          setMaxStreak((max) => Math.max(max, next));
          return next;
        });
      }
      finishStep(true, 1200);
    } else {
      if (!isReviewPhase) {
        setCurrentStreak(0);
      }
      setShakeActive(true);
      setTimeout(() => setShakeActive(false), 400);
      finishStep(false, revealCorrectAnswer ? 3200 : 1600);
    }
  };

  // 3. Matching Pairs Interaction
  const handleMatConceptSelect = (id: number) => {
    if (matWrongConceptId !== null || matSuccessConceptId !== null || matFadingIds.has(id)) return;

    if (matSelectedConceptId === id) {
      setMatSelectedConceptId(null);
      return;
    }

    setMatSelectedConceptId(id);

    if (matSelectedDefinitionId !== null) {
      checkMatMatch(id, matSelectedDefinitionId);
    }
  };

  const handleMatDefinitionSelect = (id: number) => {
    if (matWrongDefinitionId !== null || matSuccessDefinitionId !== null || matFadingIds.has(id)) return;

    if (matSelectedDefinitionId === id) {
      setMatSelectedDefinitionId(null);
      return;
    }

    setMatSelectedDefinitionId(id);

    if (matSelectedConceptId !== null) {
      checkMatMatch(matSelectedConceptId, id);
    }
  };

  const checkMatMatch = (conceptId: number, defId: number) => {
    const game = currentStep.data as Game;
    const parejasList = game.parejas || [];

    if (conceptId === defId) {
      setMatSuccessConceptId(conceptId);
      setMatSuccessDefinitionId(defId);
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);

      setMatFadingIds((prev) => {
        const next = new Set(prev);
        next.add(conceptId);
        return next;
      });

      setTimeout(() => {
        setMatMatchedIds((prev) => {
          const next = new Set(prev);
          next.add(conceptId);

          if (next.size === parejasList.length) {
            // All matched successfully!
            finishStep(true, 400);
          }
          return next;
        });

        // Refill
        setMatPool((prevPool) => {
          const nextPool = [...prevPool];
          const nextPairIdx = nextPool.shift();

          setMatActiveConcepts((prevConcepts) =>
            prevConcepts.map((c) => {
              if (c && c.id === conceptId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejasList[nextPairIdx].concepto,
                    icono: parejasList[nextPairIdx].icono,
                  };
                }
                return null;
              }
              return c;
            })
          );

          setMatActiveDefinitions((prevDefs) =>
            prevDefs.map((d) => {
              if (d && d.id === defId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejasList[nextPairIdx].definicion,
                  };
                }
                return null;
              }
              return d;
            })
          );

          return nextPool;
        });

        setMatFadingIds((prev) => {
          const next = new Set(prev);
          next.delete(conceptId);
          return next;
        });
        setMatSuccessConceptId(null);
        setMatSuccessDefinitionId(null);
      }, 400);
    } else {
      setMatWrongConceptId(conceptId);
      setMatWrongDefinitionId(defId);
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);

      if (!isReviewPhase) {
        setCurrentStreak(0);
      }

      if (onDeductHeart) {
        onDeductHeart();
      }

      // The right definition of the chosen concept, and the right concept of the chosen definition.
      if (revealCorrectAnswer) setMatHintIds(new Set([conceptId, defId]));

      setTimeout(() => {
        setMatWrongConceptId(null);
        setMatWrongDefinitionId(null);
        setMatHintIds(new Set());
      }, revealCorrectAnswer ? 1600 : 400);
    }
  };

  // Tim Skills Prompt Selector
  const getPromptText = () => {
    if (!currentStep) return "";
    if (currentStep.type === "multiple-choice") {
      return (currentStep.data as Question).pregunta ?? "Selecciona la opción correcta:";
    } else if (currentStep.type === "fill-blanks") {
      return marca ? `Completa los espacios vacíos en la frase sobre ${marca}:` : "Completa los espacios vacíos en la frase:";
    } else if (currentStep.type === "matching") {
      return "Selecciona las parejas correspondientes. Asocia cada concepto de la izquierda con su definición de la derecha.";
    } else if (currentStep.type === "crestone-simulation") {
      return currentStep.data.descripcion || "Sigue las instrucciones para completar la misión de simulación.";
    }
    return "";
  };

  // Color theme class selector
  const getThemeClasses = () => {
    if (!currentStep) {
      return {
        bg: "from-info-main via-sky-500 to-blue-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-info-main",
        barColor: "bg-info-main",
        svgIcon: null
      };
    }
    if (currentStep.type === "matching") {
      return {
        bg: "from-teal-500 via-emerald-500 to-cyan-600",
        iconColor: "text-teal-100",
        mascotBg: "bg-teal-50",
        mascotBorder: "border-teal-100",
        mascotLabel: "text-teal-600",
        barColor: "bg-emerald-500",
        svgIcon: (
          <CaralIcon name="arrowsLeftRight" size={24} color="currentColor" classname="text-teal-100" />
        ),
      };
    } else if (currentStep.type === "fill-blanks") {
      return {
        bg: "from-sky-500 via-indigo-500 to-purple-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-sky-600",
        barColor: isReviewPhase ? "bg-orange-500" : "bg-sky-500",
        svgIcon: (
          <CaralIcon name="sliderHorizontal" size={24} color="currentColor" classname="text-sky-100" />
        ),
      };
    } else if (currentStep.type === "crestone-simulation") {
      return {
        bg: "from-slate-700 via-slate-800 to-slate-900",
        iconColor: "text-slate-200",
        mascotBg: "bg-slate-100",
        mascotBorder: "border-slate-300",
        mascotLabel: "text-slate-800",
        barColor: "bg-emerald-500",
        svgIcon: (
          <CaralIcon name="play" size={24} color="currentColor" classname="text-slate-200" />
        ),
      };
    } else {
      // Multiple Choice
      return {
        bg: "from-info-main via-sky-500 to-blue-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-info-main",
        barColor: isReviewPhase ? "bg-orange-500" : "bg-info-main",
        svgIcon: (
          <CaralIcon name="clickCheck" size={24} color="currentColor" classname="text-sky-100" />
        ),
      };
    }
  };

  const theme = getThemeClasses();
  const currentContext = stepMarkdown(currentStep, "contexto");
  const currentExplanation = stepMarkdown(currentStep, "explicacion");

  if (!steps || steps.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm font-sans">
        <p className="text-neutral-500 italic">No hay actividades cargadas en esta lección.</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col w-full font-sans select-none ${currentStep?.type === "crestone-simulation" ? "max-w-full my-0 pb-0 gap-0 h-[80vh]" : "max-w-4xl mx-auto my-4 pb-24 gap-6"}`}>
      {/* Inline animations styling */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />

      {/* Header Banner */}
      {currentStep && currentStep.type !== "crestone-simulation" && (
        <div className={`bg-gradient-to-r ${theme.bg} text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between`}>
          <div className="flex flex-col gap-1">
            {currentStep.subtitulo && <span className={`text-xs font-semibold uppercase tracking-wider ${theme.iconColor}`}>{currentStep.subtitulo}</span>}
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">{currentStep.titulo}</h1>
          </div>
          <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
            {theme.svgIcon}
          </div>
        </div>
      )}

      {/* Context of the step: open in the first round, collapsed in the review of mistakes */}
      {currentContext && currentStep.type !== "crestone-simulation" && (
        <details
          key={`${currentStep.id}-${stepNonce}`}
          open={!isReviewPhase}
          className="group bg-white border border-slate-200 rounded-2xl shadow-sm select-text animate-fade-in"
        >
          <summary className="flex cursor-pointer list-none items-center gap-2 px-6 py-4 text-sm font-bold text-info-main [&::-webkit-details-marker]:hidden">
            <span className="transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden>
              <CaralIcon name="chevronRigth" size={16} color="currentColor" />
            </span>
            Contexto
          </summary>
          <div className="border-t border-slate-200 px-6 py-5">
            <MarkdownContent markdown={currentContext} className="max-w-none" />
          </div>
        </details>
      )}

      {/* Progress & Mascot Section */}
      {currentStep && currentStep.type !== "crestone-simulation" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6 relative">
        <div className="flex items-center gap-4 justify-between">
          {onClose && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg">
              <CaralIcon name="arrowLeft" size={20} color="currentColor" />
            </button>
          )}

          {/* Progress Bar */}
          <div className="flex-1 bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className={`${theme.barColor} h-full transition-all duration-300 ease-out`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span className="text-xs font-bold text-slate-500 shrink-0 select-none">
            {isReviewPhase ? "Repaso de Errores" : `Actividad ${currentIdx + 1}/${steps.length}`}
          </span>
        </div>

        {/* Mascot & Speech bubble */}
        {currentStep && (
          <div className="flex items-start gap-4 md:gap-6">
            <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full ${theme.mascotBg} overflow-hidden border ${theme.mascotBorder} shrink-0 flex items-center justify-center shadow-inner`}>
              <img
                src="/img/tim_skills.png"
                alt="Tim Skills"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            {/* Conversation Bubble */}
            <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-none p-4 md:p-5 relative">
              <div className="absolute top-[-1px] left-[-9px] w-0 h-0 border-t-[10px] border-t-slate-50 border-r-[10px] border-r-transparent border-l-[10px] border-l-transparent transform -scale-x-100" />
              <div className="absolute top-[-2px] left-[-10px] w-0 h-0 border-t-[11px] border-t-slate-200 border-r-[11px] border-r-transparent border-l-[11px] border-l-transparent transform -scale-x-100 z-[-1]" />
              <span className={`text-xs font-bold ${theme.mascotLabel} uppercase tracking-wider block mb-1`}>Tim Skills</span>
              <p className="text-neutral-800 font-semibold text-base md:text-lg leading-relaxed">
                {getPromptText()}
              </p>
            </div>
          </div>
        )}

      </div>
      )}

      {/* ----------------------------------------------------
          RENDER STEPS DYNAMICALLY
          ---------------------------------------------------- */}

      {/* 1. Multiple Choice Renderer */}
      {!showContextCard && currentStep.type === "multiple-choice" && (
        <div className="flex flex-col gap-4">
        {mcIsMulti && (
          <p className="text-sm font-bold text-info-main">
            Esta pregunta tiene {mcCorrectCount} respuestas correctas: márcalas todas y pulsa Comprobar.
          </p>
        )}
        <div
          role={mcIsMulti ? "group" : undefined}
          aria-label={mcIsMulti ? `Marca las ${mcCorrectCount} respuestas correctas` : undefined}
          className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${shakeActive ? "animate-shake" : ""}`}
        >
          {(currentStep.data as Question).opciones.map((option, idx) => {
            const isSelected = mcSelected.includes(idx);
            // Each selected option shows whether it was right; a partial answer still fails as a whole.
            const showAsIncorrect = mcIsChecked && isSelected && !option.esCorrecta;
            const showAsCorrect = mcIsChecked && isSelected && Boolean(option.esCorrecta);
            // Course rule: after a wrong answer, the right option(s) light up too.
            const isRevealed = revealCorrectAnswer && mcIsChecked && mcIsCorrect === false && !isSelected && Boolean(option.esCorrecta);

            return (
              <button
                key={idx}
                disabled={mcIsChecked || gameOver}
                onClick={() => handleMcOptionSelect(idx)}
                aria-pressed={mcIsMulti ? isSelected : undefined}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left cursor-pointer transition-all duration-200 select-none shadow-sm w-full ${
                  showAsCorrect || isRevealed
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                    : showAsIncorrect
                      ? "bg-rose-50 border-rose-500 text-rose-800"
                      : isSelected
                        ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01]"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors shrink-0 ${
                    showAsCorrect || isRevealed
                      ? "bg-emerald-500 text-white"
                      : showAsIncorrect
                        ? "bg-rose-500 text-white"
                        : isSelected
                          ? "bg-sky-500 text-white"
                          : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {mcIsChecked && isSelected ? (
                    option.esCorrecta ? renderIcon("check") : renderIcon("x")
                  ) : isRevealed || (mcIsMulti && isSelected) ? (
                    renderIcon("check")
                  ) : (
                    renderIcon(option.icono)
                  )}
                </div>
                <span className="font-semibold text-base flex-1 text-neutral-800">
                  {option.texto}
                  {isRevealed && <span className="block text-xs font-bold text-emerald-700">Respuesta correcta</span>}
                </span>
              </button>
            );
          })}
        </div>
        {mcIsMulti && !pendingResult && (
          <div className="w-full max-w-xs mx-auto">
            <Button
              variant={mcIsChecked ? "success" : mcSelected.length > 0 ? "info" : "default"}
              className="w-full py-3.5 text-base font-bold shadow-md"
              disabled={mcSelected.length === 0 || mcIsChecked}
              onClick={() => checkMcAnswer(mcSelected)}
            >
              {mcIsChecked ? "Comprobado" : "Comprobar"}
            </Button>
          </div>
        )}
        </div>
      )}

      {/* 2. Fill Blanks Renderer */}
      {!showContextCard && currentStep.type === "fill-blanks" && (
        <div className="flex flex-col gap-6">
          {/* Sentence box */}
          <div className={`bg-white border border-slate-200 rounded-3xl p-8 shadow-md text-center ${shakeActive ? "animate-shake" : ""}`}>
            <div className="flex flex-wrap justify-center items-center gap-y-4 text-lg md:text-xl font-medium text-neutral-800 leading-loose">
              {fbSentenceParts.map((part, idx) => {
                if (part.type === "text") {
                  return <span key={idx} className="px-0.5">{part.value}</span>;
                }

                const slotIndex = part.index!;
                const placed = fbPlacedWords[slotIndex];
                const isSlotActive = fbActiveSlot === slotIndex;

                if (!placed) {
                  return (
                    <button
                      key={idx}
                      disabled={fbIsChecked}
                      onClick={() => setFbActiveSlot(slotIndex)}
                      className={`min-w-[120px] h-10 border-2 border-dashed rounded-xl bg-slate-50/50 inline-flex items-center justify-center align-middle mx-1.5 px-2 text-slate-400 font-bold text-sm transition-all focus:outline-none ${
                        isSlotActive
                          ? "border-sky-500 bg-sky-50/50 text-sky-500 ring-2 ring-sky-300"
                          : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {slotIndex}
                    </button>
                  );
                }

                const isWrong = fbWrongSlots[slotIndex];
                let checkStyles = "bg-white border-slate-200 text-neutral-800 shadow-sm";
                if (fbIsChecked) {
                  checkStyles = isWrong
                    ? "bg-rose-50 border-rose-500 text-rose-800"
                    : "bg-emerald-50 border-emerald-500 text-emerald-800";
                }

                // Course rule: a wrong word shows the right one beside it.
                const rightWord =
                  revealCorrectAnswer && fbIsChecked && isWrong
                    ? (currentStep.data as Question).opciones.find((o) => o.encaje === slotIndex)?.texto
                    : undefined;

                return (
                  <span key={idx} className="inline-flex items-center align-middle">
                    <button
                      disabled={fbIsChecked}
                      onClick={() => handleFbRemoveWord(slotIndex)}
                      className={`min-w-[120px] h-10 border-2 rounded-xl inline-flex items-center justify-center align-middle mx-1.5 px-3 font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${checkStyles} ${rightWord ? "line-through" : ""}`}
                    >
                      {placed.texto}
                    </button>
                    {rightWord && (
                      <span className="h-10 border-2 rounded-xl inline-flex items-center justify-center mr-1.5 px-3 font-semibold bg-emerald-50 border-emerald-500 text-emerald-800 animate-fade-in">
                        {rightWord}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Options pool */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col gap-6 items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Opciones de respuesta</span>

            <div className="flex flex-wrap justify-center gap-3 w-full">
              {fbShuffledOptions.map((opt, idx) => {
                const isUsed = Object.values(fbPlacedWords).some((w) => w && w.texto === opt.texto);

                if (isUsed) {
                  return (
                    <div
                      key={idx}
                      className="w-[140px] h-11 bg-slate-200 border-2 border-dashed border-slate-300 rounded-2xl transition-all cursor-default select-none shrink-0"
                    />
                  );
                }

                return (
                  <button
                    key={idx}
                    disabled={fbIsChecked}
                    onClick={() => handleFbPlaceWord(opt)}
                    className="bg-white hover:bg-slate-50 border-2 border-slate-200 active:border-slate-350 text-neutral-800 font-bold px-4 py-2.5 rounded-2xl shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.97] transition-all text-center select-none min-w-[140px] text-base shrink-0"
                  >
                    {opt.texto}
                  </button>
                );
              })}
            </div>

            {/* Action button */}
            <div className="w-full max-w-xs mt-2">
              <Button
                variant={fbIsChecked ? "success" : fbIsAllFilled ? "info" : "default"}
                className="w-full py-3.5 text-base font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
                disabled={!fbIsAllFilled || fbIsChecked}
                onClick={handleFbCheck}
              >
                {fbIsChecked ? (pendingResult ? "Comprobado" : "Guardando...") : "Comprobar"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Matching Pairs Renderer */}
      {!showContextCard && !pendingResult && currentStep.type === "matching" && (
        // Both columns share the grid rows, so a card with a long text grows and its row stays aligned.
        <div
          className="grid grid-cols-2 grid-flow-col gap-x-6 md:gap-x-8 gap-y-4 animate-fade-in"
          style={{ gridTemplateRows: `auto repeat(${matActiveConcepts.length}, auto)` }}
        >
          {/* Left Column: Concepts */}
          <div className="contents">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 text-center mb-1">Conceptos</h3>
            {matActiveConcepts.map((item, idx) => {
              if (!item) {
                return (
                  <div
                    key={`concept-empty-${idx}`}
                    className="min-h-16 md:min-h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                  />
                );
              }

              const isSelected = matSelectedConceptId === item.id;
              const isFading = matFadingIds.has(item.id);
              const isWrong = matWrongConceptId === item.id;
              const isSuccess = matSuccessConceptId === item.id;
              const isHint = !isWrong && matHintIds.has(item.id);

              return (
                <button
                  key={`concept-${item.id}`}
                  onClick={() => handleMatConceptSelect(item.id)}
                  disabled={isFading}
                  className={`flex items-center gap-3 md:gap-4 p-3 md:p-4 min-h-16 md:min-h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 translate-x-4 pointer-events-none" : ""} ${isSuccess
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                      : isHint
                        ? "bg-emerald-50 border-emerald-500 border-dashed text-emerald-800"
                      : isWrong
                        ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                        : isSelected
                          ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01] ring-2 ring-sky-200"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                    }`}
                >
                  <div
                    className={`flex h-9 w-9 md:h-11 md:w-11 items-center justify-center rounded-xl transition-colors shrink-0 ${isSuccess
                      ? "bg-emerald-500 text-white"
                      : isWrong
                        ? "bg-rose-500 text-white"
                        : isSelected
                          ? "bg-sky-500 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {renderIcon(item.icono)}
                  </div>
                  <span className="font-bold text-sm md:text-base text-neutral-800 leading-snug flex-1 min-w-0 break-words">
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Definitions */}
          <div className="contents">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 text-center mb-1">Definiciones</h3>
            {matActiveDefinitions.map((item, idx) => {
              if (!item) {
                return (
                  <div
                    key={`def-empty-${idx}`}
                    className="min-h-16 md:min-h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                  />
                );
              }

              const isSelected = matSelectedDefinitionId === item.id;
              const isFading = matFadingIds.has(item.id);
              const isWrong = matWrongDefinitionId === item.id;
              const isSuccess = matSuccessDefinitionId === item.id;
              const isHint = !isWrong && matHintIds.has(item.id);

              return (
                <button
                  key={`def-${item.id}`}
                  onClick={() => handleMatDefinitionSelect(item.id)}
                  disabled={isFading}
                  className={`flex items-center p-3 md:p-4 min-h-16 md:min-h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 -translate-x-4 pointer-events-none" : ""} ${isSuccess
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                      : isHint
                        ? "bg-emerald-50 border-emerald-500 border-dashed text-emerald-800"
                      : isWrong
                        ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                        : isSelected
                          ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01] ring-2 ring-sky-200"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                    }`}
                >
                  <span className="font-semibold text-xs md:text-sm text-neutral-700 leading-snug flex-1 min-w-0 break-words">
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Explanation after answering (simulations show it in place of the simulator) */}
      {pendingResult && (
        <div className={currentStep.type === "crestone-simulation" ? "max-w-4xl w-full mx-auto my-4" : ""}>
          <ExplanationPanel
            markdown={currentExplanation}
            success={pendingResult === "success"}
            onContinue={() => advanceSession(pendingResult === "failure")}
            buttonRef={continueRef}
          />
        </div>
      )}

      {/* 4. Crestone Simulation Game Renderer */}
      {showContextCard && currentStep.type === "crestone-simulation" && (
        <div className="max-w-4xl w-full mx-auto my-4">
          <ContextCard markdown={currentContext} actionLabel="Empezar" onDone={() => setShowContextCard(false)} />
        </div>
      )}
      {!showContextCard && !pendingResult && currentStep.type === "crestone-simulation" && (
        <div className="w-full h-full animate-fade-in flex-1">
          <CrestoneSimulationGame 
            mission={currentStep.data} 
            onComplete={() => {
              if (!isReviewPhase) {
                setCurrentStreak((prev) => {
                  const next = prev + 1;
                  setMaxStreak((max) => Math.max(max, next));
                  return next;
                });
              }
              finishStep(true, 0);
            }}
            onError={() => {
              if (!isReviewPhase) {
                setCurrentStreak(0);
                if (onDeductHeart) onDeductHeart();
              }
              // We could also record it as an error for review phase if desired, but for simulations losing a heart is the main feedback
            }}
          />
        </div>
      )}
    </div>
  );
}
