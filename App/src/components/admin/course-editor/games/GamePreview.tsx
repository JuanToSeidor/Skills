"use client";

import type { ComponentProps } from "react";
import TimeAttackGame from "@/components/campus/TimeAttackGame";
import UnifiedGameSession from "@/components/campus/UnifiedGameSession";
import { mediaUrl } from "@/components/admin/courseDisplay";
import { previewUrlForFile } from "../FileDropzone";
import type { EditorGame } from "./GamesEditor";

/** Plays the unsaved games with the campus game components, exactly as a student would. */
export function GamePreview({ titulo, games }: { titulo: string; games: EditorGame[] }) {
  if (games.length === 0) {
    return <p className="py-10 text-center text-neutral-800">Agrega un juego para verlo en la vista previa.</p>;
  }

  // Same rule as the campus lesson page: a time attack takes the whole lesson.
  const timeAttack = games.find((g) => g.game.tipo === "juegos.time-attack")?.game;
  if (timeAttack && timeAttack.tipo === "juegos.time-attack") {
    return (
      <div className="flex flex-col gap-2">
        {games.length > 1 && (
          <p className="text-sm text-warning-main">
            En el campus, un Time attack ocupa toda la lección: los demás juegos de este submódulo no se muestran.
          </p>
        )}
        <TimeAttackGame
          titulo={timeAttack.titulo}
          subtitulo={timeAttack.subtitulo ?? undefined}
          tiempoSegundos={timeAttack.tiempoSegundos ?? undefined}
          preguntas={withoutNulls(timeAttack.preguntas)}
          onComplete={() => {}}
        />
      </div>
    );
  }

  return (
    <UnifiedGameSession
      // A new key restarts the session whenever the games change.
      key={JSON.stringify(games.map((g) => g.game))}
      titulo={titulo || "Vista previa"}
      juegos={withoutNulls(games.map((item, index) => toCampusGame(item, index))) as CampusGames}
      onComplete={() => {}}
    />
  );
}

type CampusGames = ComponentProps<typeof UnifiedGameSession>["juegos"];

/** The campus components take optional fields as undefined, where the editor keeps null. */
type NoNulls<T> = T extends null ? undefined : T extends (infer U)[] ? NoNulls<U>[] : T extends object ? { [K in keyof T]: NoNulls<T[K]> } : T;
function withoutNulls<T>(value: T): NoNulls<T> {
  return JSON.parse(JSON.stringify(value, (_key, v) => (v === null ? undefined : v)));
}

/** Editor game → the shape the campus receives from Strapi. */
function toCampusGame({ game, newAudio }: EditorGame, index: number) {
  const base = { id: index + 1, __component: game.tipo, titulo: game.titulo, subtitulo: game.subtitulo ?? undefined };
  if (game.tipo !== "juegos.crestone-simulation") return { ...game, ...base };
  const audioUrl = newAudio ? previewUrlForFile(newAudio) : game.audio ? mediaUrl(game.audio.url) : null;
  return {
    ...base,
    descripcion: game.descripcion,
    contexto: game.contexto,
    explicacion: game.explicacion,
    requirementsJson: { type: game.conexion, fields: game.requisitos },
    Audio: audioUrl ? { url: audioUrl } : null,
  };
}
