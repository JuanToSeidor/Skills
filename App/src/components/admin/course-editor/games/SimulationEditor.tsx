"use client";

import { useId } from "react";
import type { Game, SimulationRequirement } from "@/lib/lessonGames";
import { mediaUrl } from "@/components/admin/courseDisplay";
import { FIELD, Field } from "../CourseGeneralPanel";
import { previewUrlForFile } from "../FileDropzone";
import { AddButton, IconAction, TimBubble, INLINE_INPUT } from "./gameUi";

type Simulation = Extract<Game, { tipo: "juegos.crestone-simulation" }>;

/** Fields of the simulator's "create connection" form (CreateConnectionForm) a requirement can check. */
const CONNECTION_FIELDS: { key: string; label: string }[] = [
  { key: "name", label: "Nombre de la conexión" },
  { key: "dataSource", label: "Origen o destino (ej. SAP ABAP)" },
  { key: "hostAddress", label: "Host" },
  { key: "portNumber", label: "Puerto" },
  { key: "userName", label: "Usuario" },
  { key: "password", label: "Contraseña" },
];

interface SimulationEditorProps {
  game: Simulation;
  onChange: (game: Simulation) => void;
  /** Voice-over picked in this session (uploaded on save). */
  newAudio: File | null;
  onNewAudio: (file: File | null) => void;
  readOnly?: boolean;
}

/** Crestone simulator mission: what the student must create and which values the form must have. */
export function SimulationEditor({ game, onChange, newAudio, onNewAudio, readOnly }: SimulationEditorProps) {
  const id = useId();
  const set = (patch: Partial<Simulation>) => onChange({ ...game, ...patch });
  const setReq = (index: number, patch: Partial<SimulationRequirement>) =>
    set({ requisitos: game.requisitos.map((r, i) => (i === index ? { ...r, ...patch } : r)) });
  const audioUrl = newAudio ? previewUrlForFile(newAudio) : game.audio ? mediaUrl(game.audio.url) : null;

  return (
    <div className="flex flex-col gap-5">
      <TimBubble>
        <textarea
          value={game.descripcion}
          onChange={(e) => set({ descripcion: e.target.value })}
          readOnly={readOnly}
          rows={1}
          aria-label="Descripción de la misión"
          placeholder="Explica la misión: qué conexión debe crear el alumno y con qué datos…"
          className={`${INLINE_INPUT} resize-none text-xl leading-8 text-neutral-900 [field-sizing:content] md:text-[26px] md:leading-[40px]`}
        />
      </TimBubble>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        <Field label="Tipo de conexión" htmlFor={`${id}-tipo`}>
          <select
            id={`${id}-tipo`}
            value={game.conexion}
            onChange={(e) => set({ conexion: e.target.value === "destination" ? "destination" : "source" })}
            disabled={readOnly}
            className={`${FIELD} px-3 py-2`}
          >
            <option value="source">Origen (Source)</option>
            <option value="destination">Destino (Destination)</option>
          </select>
        </Field>

        <Field label="Voz de Tim (audio)" htmlFor={`${id}-audio`}>
          <div className="flex flex-col gap-2">
            {audioUrl && (
              <div className="flex items-center gap-2">
                <audio src={audioUrl} controls className="h-10 min-w-0 flex-1" />
                {!readOnly && (
                  <IconAction
                    icon="trash"
                    label="Quitar audio"
                    danger
                    onClick={() => {
                      onNewAudio(null);
                      set({ audio: null });
                    }}
                  />
                )}
              </div>
            )}
            {!readOnly && (
              <input
                id={`${id}-audio`}
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onNewAudio(file);
                  e.target.value = "";
                }}
                className="text-sm text-neutral-800 file:mr-3 file:rounded-md file:border file:border-neutral-800 file:bg-container file:px-3 file:py-1.5 file:text-neutral-900"
              />
            )}
          </div>
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-neutral-900">Requisitos de la misión</h4>
        <p className="text-sm text-neutral-800">
          Cada requisito revisa un campo del formulario de conexión. El alumno completa la misión cuando todos coinciden.
        </p>
        {game.requisitos.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-y-1 text-sm">
              <thead className="text-left text-neutral-800">
                <tr>
                  <th className="px-2 font-medium">Campo</th>
                  <th className="px-2 font-medium">Texto en el panel</th>
                  <th className="px-2 font-medium">Valor esperado</th>
                  <th className="px-2 font-medium">Ícono</th>
                  <th className="px-2 font-medium" title="El ícono es un logo de marca">Marca</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {game.requisitos.map((req, index) => (
                  <tr key={index}>
                    <td className="px-1">
                      <input
                        value={req.key}
                        onChange={(e) => setReq(index, { key: e.target.value })}
                        readOnly={readOnly}
                        list={`${id}-fields`}
                        aria-label={`Campo del requisito ${index + 1}`}
                        placeholder="dataSource"
                        className={`${FIELD} px-2 py-1.5`}
                      />
                    </td>
                    <td className="px-1">
                      <input
                        value={req.label}
                        onChange={(e) => setReq(index, { label: e.target.value })}
                        readOnly={readOnly}
                        aria-label={`Texto del requisito ${index + 1}`}
                        placeholder="Origen: SAP ABAP"
                        className={`${FIELD} px-2 py-1.5`}
                      />
                    </td>
                    <td className="px-1">
                      <input
                        value={req.expected}
                        onChange={(e) => setReq(index, { expected: e.target.value })}
                        readOnly={readOnly}
                        aria-label={`Valor esperado del requisito ${index + 1}`}
                        placeholder="SAP ABAP"
                        className={`${FIELD} px-2 py-1.5`}
                      />
                    </td>
                    <td className="px-1">
                      <input
                        value={req.iconName}
                        onChange={(e) => setReq(index, { iconName: e.target.value })}
                        readOnly={readOnly}
                        aria-label={`Ícono del requisito ${index + 1}`}
                        placeholder="database"
                        className={`${FIELD} px-2 py-1.5`}
                      />
                    </td>
                    <td className="px-1 text-center">
                      <input
                        type="checkbox"
                        checked={req.useBrand}
                        onChange={(e) => setReq(index, { useBrand: e.target.checked })}
                        disabled={readOnly}
                        aria-label={`El ícono del requisito ${index + 1} es un logo de marca`}
                        className="size-4 accent-info-main"
                      />
                    </td>
                    <td>
                      {!readOnly && (
                        <IconAction
                          icon="x"
                          label={`Quitar requisito ${index + 1}`}
                          onClick={() => set({ requisitos: game.requisitos.filter((_, i) => i !== index) })}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <datalist id={`${id}-fields`}>
              {CONNECTION_FIELDS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </datalist>
          </div>
        )}
        {!readOnly && (
          <AddButton
            onClick={() => set({ requisitos: [...game.requisitos, { key: "", label: "", expected: "", iconName: "", useBrand: false }] })}
          >
            Agregar requisito
          </AddButton>
        )}
      </div>
    </div>
  );
}
