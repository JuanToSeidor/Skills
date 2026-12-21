"use client";

import { useState } from "react";
import { CaralIcon, type Icons } from "iconcaral2";
import { GAME_TYPE_LABELS, newGame, type Game, type GameType } from "@/lib/lessonGames";
import type { ConfirmOptions } from "@/components/admin/ConfirmDialog";
import { ChoiceGameEditor } from "./ChoiceGameEditor";
import { FillBlanksEditor } from "./FillBlanksEditor";
import { IconAction, INLINE_INPUT } from "./gameUi";
import { MatchingEditor } from "./MatchingEditor";
import { QuestionExtrasEditor } from "./QuestionExtrasEditor";
import { SimulationEditor } from "./SimulationEditor";

/** A game being edited; `key` is stable across reorders, `newAudio` is a voice-over to upload. */
export interface EditorGame {
  key: string;
  game: Game;
  newAudio?: File | null;
}

let nextKey = 0;
export function toEditorGame(game: Game): EditorGame {
  nextKey += 1;
  return { key: `game-${nextKey}`, game };
}

const PICKER_ICONS: Record<GameType, Icons> = {
  "juegos.multiple-choice": "checkList",
  "juegos.matching": "pin",
  "juegos.time-attack": "clock",
  "juegos.fill-blanks": "coffee",
  "juegos.crestone-simulation": "network",
};

interface GamesEditorProps {
  games: EditorGame[];
  onChange: (games: EditorGame[]) => void;
  /** Types the "+" offers (depends on the lesson type). */
  allowedTypes: GameType[];
  /** Asks before deleting a game (caral modal). */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  readOnly?: boolean;
}

/** The games of a submodule, edited as students see them, with "+" to add more. */
export function GamesEditor({ games, onChange, allowedTypes, confirm, readOnly }: GamesEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(games.length === 0);

  const update = (key: string, patch: Partial<EditorGame>) =>
    onChange(games.map((g) => (g.key === key ? { ...g, ...patch } : g)));
  const move = (index: number, delta: number) => {
    const next = [...games];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  const add = (tipo: GameType) => {
    onChange([...games, toEditorGame(newGame(tipo))]);
    setPickerOpen(false);
  };

  return (
    <div className="flex w-full flex-col items-center gap-5 py-6">
      {games.length === 0 && readOnly && <p className="text-neutral-800">Este submódulo todavía no tiene juegos.</p>}

      {games.map((item, index) => (
        <div key={item.key} className="flex w-full max-w-[870px] flex-col items-center gap-5">
          {index > 0 && <Timeline />}
          <GameBlock
            item={item}
            index={index}
            count={games.length}
            onChange={(patch) => update(item.key, patch)}
            onMove={(delta) => move(index, delta)}
            onRemove={async () => {
              const ok = await confirm({
                title: `¿Eliminar "${item.game.titulo || GAME_TYPE_LABELS[item.game.tipo]}"?`,
                description: "El juego se quita de este submódulo. El cambio se aplica al guardar.",
                confirmText: "Eliminar juego",
                tone: "danger",
              });
              if (ok) onChange(games.filter((g) => g.key !== item.key));
            }}
            readOnly={readOnly}
          />
        </div>
      ))}

      {!readOnly && (
        <>
          {games.length > 0 && <Timeline />}
          {pickerOpen ? (
            <div role="group" aria-label="Elige el tipo de juego" className="flex w-full max-w-[870px] flex-wrap items-stretch justify-center gap-2.5 p-2.5">
              {allowedTypes.map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => add(tipo)}
                  className="group flex min-w-[120px] max-w-[150px] flex-1 flex-col items-center justify-center gap-2.5 rounded-lg border border-neutral-500 p-2.5 transition-[border-color,transform,box-shadow] hover:-translate-y-0.5 hover:border-info-main hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <span className="rounded-[10px] bg-info-100 p-2.5">
                    <CaralIcon name={PICKER_ICONS[tipo]} size={24} color="var(--color-info-main)" />
                  </span>
                  <span className="text-sm font-medium leading-[14px] text-neutral-800 group-hover:text-info-main">{GAME_TYPE_LABELS[tipo]}</span>
                </button>
              ))}
              {games.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="self-center rounded-md px-3 py-2 text-sm text-neutral-800 hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
                >
                  Cancelar
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => (allowedTypes.length === 1 ? add(allowedTypes[0]) : setPickerOpen(true))}
              aria-label={allowedTypes.length === 1 ? `Agregar ${GAME_TYPE_LABELS[allowedTypes[0]]}` : "Agregar juego"}
              title={allowedTypes.length === 1 ? `Agregar ${GAME_TYPE_LABELS[allowedTypes[0]]}` : "Agregar juego"}
              className="flex size-[30px] items-center justify-center rounded-full border border-neutral-800 bg-container text-neutral-800 transition-colors hover:border-info-main hover:bg-info-100 hover:text-info-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
            >
              <CaralIcon name="plus" size={18} color="currentColor" />
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Timeline() {
  return <div aria-hidden className="h-[60px] w-0.5 bg-neutral-500" />;
}

interface GameBlockProps {
  item: EditorGame;
  index: number;
  count: number;
  onChange: (patch: Partial<EditorGame>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  readOnly?: boolean;
}

function GameBlock({ item, index, count, onChange, onMove, onRemove, readOnly }: GameBlockProps) {
  const { game } = item;
  const setGame = (next: Game) => onChange({ game: next });

  return (
    <section aria-label={`Juego ${index + 1}: ${GAME_TYPE_LABELS[game.tipo]}`} className="flex w-full flex-col gap-5">
      <header className="flex flex-wrap items-center gap-2 border-b border-neutral-500 pb-2">
        <span className="rounded-full bg-info-100 px-3 py-1 text-xs font-medium text-info-hard">
          {index + 1} · {GAME_TYPE_LABELS[game.tipo]}
        </span>
        <input
          value={game.titulo}
          onChange={(e) => setGame({ ...game, titulo: e.target.value })}
          readOnly={readOnly}
          aria-label="Título del juego"
          placeholder="Título del juego"
          className={`${INLINE_INPUT} text-lg font-semibold text-neutral-900`}
        />
        {game.tipo === "juegos.time-attack" && (
          <label className="flex items-center gap-1.5 text-sm text-neutral-800">
            <CaralIcon name="clock" size={18} color="currentColor" />
            <input
              type="number"
              min={5}
              max={3600}
              value={game.tiempoSegundos ?? ""}
              onChange={(e) => setGame({ ...game, tiempoSegundos: e.target.value === "" ? null : Number(e.target.value) })}
              readOnly={readOnly}
              aria-label="Tiempo en segundos"
              className="w-16 rounded-md border border-neutral-800 bg-neutral-400 px-2 py-1 text-neutral-900"
            />
            seg
          </label>
        )}
        {!readOnly && (
          <div className="flex items-center">
            <IconAction icon="arrowUp" label="Subir juego" disabled={index === 0} onClick={() => onMove(-1)} />
            <IconAction icon="arrowDown" label="Bajar juego" disabled={index === count - 1} onClick={() => onMove(1)} />
            <IconAction icon="trash" label="Eliminar juego" danger onClick={onRemove} />
          </div>
        )}
      </header>

      {(game.tipo === "juegos.multiple-choice" || game.tipo === "juegos.time-attack") && (
        <ChoiceGameEditor
          preguntas={game.preguntas}
          onChange={(preguntas) => setGame({ ...game, preguntas })}
          readOnly={readOnly}
          withExtras={game.tipo === "juegos.multiple-choice"}
        />
      )}
      {game.tipo === "juegos.matching" && (
        <MatchingEditor parejas={game.parejas} onChange={(parejas) => setGame({ ...game, parejas })} readOnly={readOnly} />
      )}
      {game.tipo === "juegos.fill-blanks" && (
        <FillBlanksEditor preguntas={game.preguntas} onChange={(preguntas) => setGame({ ...game, preguntas })} readOnly={readOnly} />
      )}
      {game.tipo === "juegos.crestone-simulation" && (
        <SimulationEditor
          game={game}
          onChange={setGame}
          newAudio={item.newAudio ?? null}
          onNewAudio={(file) => onChange({ newAudio: file })}
          readOnly={readOnly}
        />
      )}
      {(game.tipo === "juegos.matching" || game.tipo === "juegos.crestone-simulation") && (
        <QuestionExtrasEditor
          value={game}
          onChange={(patch) => setGame({ ...game, ...patch })}
          readOnly={readOnly}
          label={game.tipo === "juegos.matching" ? "este emparejamiento" : "esta simulación"}
        />
      )}
    </section>
  );
}
