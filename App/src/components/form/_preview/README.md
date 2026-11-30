# Cres_Juan - Preview de formularios

Proyecto chico (Vite + React + Tailwind) para visualizar, sin lógica ni backend,
los formularios de conexión de **Source** y **Destination** que están en las
carpetas `../Source` y `../Destination` (un nivel arriba de esta carpeta).

No es el proyecto real de datasync: son los mismos componentes visuales, pero
sin `react-hook-form`, sin validaciones, sin llamadas a API. Solo sirve para
ver cómo se ven los formularios.

## Requisitos

- Node.js instalado (18 o superior).

## Cómo levantarlo

1. Abrir una terminal dentro de esta carpeta (`Cres_Juan/_preview`).
2. Instalar dependencias (solo la primera vez):

```bash
npm install
```

3. Levantar el servidor:

```bash
npm run dev
```

4. Abrir en el navegador la URL que muestra la terminal (por defecto):

```
http://localhost:5183
```

## Cómo se usa

- Arriba a la izquierda hay dos pestañas: **Source** y **Destination**.
- Debajo aparece la lista de formularios de esa categoría (AWS, Oracle,
  SAP4HANA, ODATA, Snowflake, etc.). Al hacer click en uno se muestra su
  formulario a la derecha.
- Algunos formularios tienen un selector o switch que cambia los campos que
  se muestran (por ejemplo, en **ODATAForm** el "Authentication Type" cambia
  entre Basic Auth / Api Key / Session Login; en **DataBricksForm** el modo
  de autenticación cambia entre Access Token y Client ID/Secret; en
  **TeradataForm** el switch "Custom Connection" muestra/oculta Logmech y
  Tmode). Esos selectores sí funcionan para poder ver las distintas variantes.
- El resto de los campos (inputs, botones) son solo visuales: no guardan
  datos ni validan nada.

## Estructura

```
Cres_Juan/
├── Source/          -> formularios de origen (uno por sistema)
├── Destination/      -> formularios de destino (uno por sistema)
└── _preview/          -> este proyecto, que solo IMPORTA y muestra
    ├── src/App.tsx    -> arma la lista y el selector
    └── ...
```

Si se agrega o cambia un archivo dentro de `Source/` o `Destination/`, no hace
falta tocar nada de `_preview`: con `npm run dev` corriendo, los cambios se
reflejan solos (salvo que se agregue un archivo NUEVO, en ese caso hay que
importarlo y sumarlo en `src/App.tsx`).
