import { GAME_TYPE_LABELS, type Game } from "@/lib/lessonGames";
import { sentenceBlanks } from "./FillBlanksEditor";

/** Problems that would leave a game unplayable on the campus; empty when every game is ready. */
export function validateGames(games: Game[]): string[] {
  const problems: string[] = [];
  games.forEach((game, i) => {
    const name = `Juego ${i + 1} (${game.titulo.trim() || GAME_TYPE_LABELS[game.tipo]})`;
    if (!game.titulo.trim()) problems.push(`${name}: falta el título.`);

    switch (game.tipo) {
      case "juegos.multiple-choice":
      case "juegos.time-attack":
        game.preguntas.forEach((q, qi) => {
          const where = `${name}, pregunta ${qi + 1}`;
          if (!q.pregunta.trim()) problems.push(`${where}: escribe la pregunta.`);
          if (q.opciones.filter((o) => o.texto.trim()).length < 2) problems.push(`${where}: necesita al menos 2 opciones con texto.`);
          if (q.opciones.some((o) => !o.texto.trim())) problems.push(`${where}: hay opciones sin texto.`);
          if (!q.opciones.some((o) => o.esCorrecta)) problems.push(`${where}: marca al menos una opción correcta.`);
        });
        if (game.tipo === "juegos.time-attack" && !(game.tiempoSegundos && game.tiempoSegundos >= 5 && game.tiempoSegundos <= 3600)) {
          problems.push(`${name}: el tiempo debe estar entre 5 y 3600 segundos.`);
        }
        break;
      case "juegos.fill-blanks":
        game.preguntas.forEach((q, qi) => {
          const where = `${name}, frase ${qi + 1}`;
          const blanks = sentenceBlanks(q.frase);
          if (blanks.length === 0) problems.push(`${where}: marca al menos un espacio con [1].`);
          const missing = blanks.filter((b) => !q.opciones.some((o) => o.encaje === b && o.texto.trim()));
          if (missing.length) problems.push(`${where}: falta la respuesta de ${missing.map((b) => `[${b}]`).join(", ")}.`);
          if (q.opciones.some((o) => !o.texto.trim())) problems.push(`${where}: hay opciones sin texto.`);
        });
        break;
      case "juegos.matching":
        if (game.parejas.length < 2) problems.push(`${name}: necesita al menos 2 parejas.`);
        if (game.parejas.some((p) => !p.concepto.trim() || !p.definicion.trim())) problems.push(`${name}: completa cada concepto y su definición.`);
        break;
      case "juegos.crestone-simulation":
        if (!game.descripcion.trim()) problems.push(`${name}: explica la misión.`);
        if (game.requisitos.length === 0) problems.push(`${name}: agrega al menos un requisito.`);
        if (game.requisitos.some((r) => !r.key.trim() || !r.expected.trim())) problems.push(`${name}: cada requisito necesita campo y valor esperado.`);
        break;
    }
  });
  return problems;
}
