# Traspaso: migración a hojas inferiores (bottom sheets)

Este documento permite continuar la migración sin haber visto la conversación original. Describe el estado, el componente, el spec, las trampas, las reglas de versión, lo pendiente y lo que nunca se probó en un dispositivo real.

Proyecto: PWA de un solo archivo en JavaScript puro (`index.html`, unas 7100 líneas, más `sw.js`). `gymapp.html` está congelado. Rama `main`, Versión actual: `forma-v199` (la migración llegó hasta `1e03cc9` = `forma-v198`). Los nombres de código (funciones, ids, atributos) van tal como están en el código; léelos allí antes de tocar nada.

Las notas de trabajo originales están en `.agents/tasks/` y esa carpeta no está en git. Todo lo necesario se copió aquí.

## Reglas permanentes del usuario

- Se empuja directo a `main`, sin PR (salvo archivos de workflows de CI/CD, que van por PR). Solo el orquestador puede empujar; una IA que continúe debe empujar ella misma.
- Para cualquier cambio de diseño, seguir `.kiro/skills/unslop/` (`SKILL.md`, `references/tokens.md`, `signs.md`, `visuals.md`, `effects.md`, `refs.md`).
- Mantener la marca Forma: burdeos `#5C1A22`, acento oliva, Cormorant Garamond y Montserrat.
- Al terminar cada grupo: parar, mostrar resultados en vivo y esperar la aprobación del usuario antes de seguir.
- `gymapp.html` no se toca (solo dos constantes de versión, ver sección e).
- No se usan rayas largas (em dash) en textos escritos.

## a. Estado

| Grupo | Contenido | Commits / versión |
|---|---|---|
| 1 (hecho) | Componente de hoja, Quick log, Agua, Pasos, Creatina, `#stdl` compacto | `bd2b292` |
| 2 (hecho) | Escape y capa superior; resto de Health: peso, asistente de medidas, historial de deshacer, editar comida registrada (`lgm`), `skp`, `nap`, `sup`; decisiones del asistente; pie con línea fina en modo oscuro | `f7f2cef` (v196), `fe43d31`, `56edfcd`, v197 = `6ecb177` |
| 3 (hecho) | Finanzas sobre la hoja: `fnAcc`, `fnTx`, `fnMg`, `fnSc`, `fnRl`, `fnRc`, `fnDb`, `fnDd`, `fnIm`, `sr` (recordatorio de pago programado) | `24adaeb`, `929007f` (puerta diferida `srBlocked` con reintento de 600 ms, rebote por datos escritos en `fnDd`/`fnMg`, `tools/sheet-group3-close.test.mjs`), `1e03cc9` = v198 |
| 4 (hecho, sin versión nueva) | Editores del Planner sobre la hoja: `ptk`, `pnt`, `phb`, `pbm`, `pev`, `ptb` | commit `feat: planner editors on the bottom sheet (group 4)`, local, sin empujar |
| 5 (pendiente) | Confirmaciones | ver abajo |
| 6 (pendiente) | Limpieza | ver abajo |

Los commits de los grupos 1 a 4 están sin empujar en el momento de escribir esto (el grupo 4 está confirmado en local sobre `83ca7bc`). Verifica con `git status` y `git log origin/main..HEAD` antes de empezar.

### Grupo 4: editores del Planner (hecho)

Los seis editores del Planner son paneles de `SHP`: `ptk` (tarea), `pnt` (nota), `phb` (hábito), `pbm` (marcador), `pev` (evento) y `ptb` (bloque de rutina, `ttEd` en Diario). Se abren con `plOpen(id, botón)` desde `tnew`/`tedit`, `nnew`/`nedit`, `hnew`/`hedit`, `bmnew`/`bmedit`, `evnew`/`evedit`, `ttadd`/`ttedit` y desde el Dashboard (`dadd`). Cada uno tiene título en `#sht`, X fija, pie fijo (`plSF`) y cuerpo con scroll. Atrás (historial), bloqueo de scroll `glgo` y Escape vienen del registro `data-ov`.

Código quitado: el marcado en línea de los editores en `V.tasks/notes/habits/bookmarks/calendar` y `ttView`, `plFoot`, `plDel`, el bloque `#tted`, el resaltado `.ttb.sel`, y el CSS `.pl-ed`, `.pl-foot`, `.pl-dz`. La lista ya no se oculta al editar (`tedit!=null` y similares): queda visible bajo la hoja.

Decisiones:

- Borradores: se conservan `tdraft/ndraft/hdraft/bmdraft/evdraft/ttd` solo como estado estructural (prioridad, subtareas, fecha, modo de nota, icono, color, minutos). El texto escrito lo conserva `shSnap`/`shRestore` por id de campo (todos los ids se mantuvieron). Se conservan `tcap/ncap/hcap/bmcap/evcap/ttCap`, que leen el texto al borrador justo antes de un cambio estructural, de guardar y de medir "sucio". Bug corregido: `shRestore` volvía a poner el texto de `tk_newsub` tras `tsubadd`; ahora se vacía el campo de forma explícita.
- Línea base de "sucio": `plOpen` guarda en `PLB[id]` la serialización del borrador al abrir (`PLK[id]`). `plDirty(id)` captura los campos (`PLC`) y compara con esa línea base. Así cuenta también lo estructural (prioridad, subtareas, icono, color, mover bloque) y volver al valor original es limpio. Previsualizar una nota no es dato. Fondo y deslizar rebotan si está sucio y cierran si está limpio; X, Escape, Atrás y Cancelar siempre cierran.
- `plShut(id)` cierra la hoja con `done` tras guardar o borrar. Borrar cierra la hoja y muestra el toast con Deshacer (`undoBegin` toma la foto antes de cerrar); el fondo nunca borra.
- Dashboard `dadd` (tarea, hábito, evento): va primero a la subpestaña (`goSub`) y luego abre la hoja.
- Cambiar de subpestaña cierra la hoja (`nav`). Abrir otro panel (historial de deshacer) reemplaza el contenido con Atrás. `undoOpen` sincroniza antes el texto escrito al borrador (`PLC`) y guarda el editor en `udEd`: Atrás lo restaura con sus valores, y si la hoja se cierra desde el historial `SHP.ud.onClose` pone a `null` `tedit/nedit/hedit/bmedit/evedit/ttEd` (`udDrop`). `onLeave` de un panel solo se ejecuta al salir de ese panel, por eso la limpieza vive en `ud` y no en los editores.
- Validaciones y toasts sin cambios: "Add a title", "Add a name", "Enter a valid URL" (con título por defecto `urlHost`), "End must be after start". Si falla, la hoja sigue abierta con los valores.
- Nota: `nk_body` pasa de 12 a 9 filas para que el pie se vea en la hoja.

Cambios de comportamiento:

- `ttbdel` (borrar bloque) ahora tiene entrada en `undoSpec` ('Deleted block') y muestra toast con Deshacer; antes borraba sin deshacer. `ttdel` (borrar rutina) no cambia.
- Los botones del pie dicen Save, Cancel y Delete (antes "Save task", etc.).
- La lista y la cuadrícula del mes ya no se ocultan al editar; el botón "+" tampoco.

Sin verificar en un navegador real: teclado en el teléfono con la hoja larga de tarea (pie visible, campo enfocado a la vista), deslizar para cerrar, menús dd y selectores de fecha `dpk` dentro de la hoja con el teclado abierto, los `<input type=time>` nativos (`tk_rt`, `ev_time`, `tt_s`, `tt_e`), visibilidad del toast de Deshacer sobre el fondo de la hoja recién cerrada, modo oscuro y escritorio, y foco/cursor tras redibujar en iOS. Pruebas: `tools/sheet-group4.test.mjs` (28 comprobaciones; fallan con `index.html` revertido) más `planner-tanda6b` y `planner-icons` portadas al flujo de hoja.

### Grupo 5: confirmaciones (pendiente)

- `#cfm` (confirmación genérica sí/no, con casilla opcional "No volver a preguntar"): pasa a hoja compacta. Se abre desde `confirmExpert`, `confirmProgMax`, `confirmDiscard`, `confirmReset`, `wmDiscard` e `impConfirm`; usa el callback `cfmCb`.
- `#rsdl` (borrar todos los datos): hoja compacta con el campo ERASE/BORRAR (`rsWord()`); el botón de borrar queda desactivado hasta escribir la palabra. Enter nunca borra. Sigue siendo `destructive` (el fondo no la cierra).
- `#cpy` (copiar sesión de Gym): hoja normal pequeña (tiene chips de destino y aviso de sobrescribir).
- El `confirm()` nativo para borrar un workout (pulsación larga en Gym) pasa a hoja compacta. Existe también en `gymapp.html`, que no se toca.
- Ampliar la puerta de aplazamiento del recordatorio (`srBlocked`) si hace falta: hoy ya espera a `#rsdl` y a cualquier `.mdl` visible; al migrar estos diálogos, la lista de `srBlocked` y de `escTop` debe actualizarse.

### Grupo 6: limpieza (pendiente)

- Borrar los huérfanos `#bkdl`, `#cdl`, `#sdl`, `#wadl` (sección f).
- Quitar CSS y JS viejos que queden sin uso (`.mdl`, `.glgm` donde ya no apliquen).
- Unificar las listas escritas a mano en `lockSync`, `histOpen`, el manejador de `popstate` y el de Escape (sección d).
- Quitar los stubs inofensivos `finroot` que algunos harnesses de pruebas todavía crean (ver `ROOTS` en `tools/sheet-harness.mjs` y pruebas que hacen lo mismo).
- Subida final de versión (sección e).
- Entregar al usuario una lista corta para probar en el teléfono (puede partir de la sección g).

### Lo que sigue en el sistema viejo

- Raíces `.glgm`: `#restroot`, `#glgroot` (Log workout), `#logroot` (Log a meal), `#portroot` (pantalla de porción), `#wmroot` (workout mode).
- Diálogos `.mdl`: `#cfm`, `#rsdl`, `#cpy`, `#mpp`, y los huérfanos `#bkdl`, `#cdl`, `#sdl`, `#wadl`.
- Onboarding `#ob`.
- Editores en línea (borrados de dos toques, presupuesto, metas, configuración de rutina de Gym, editor de entrada del Diario y configuración de rutina `tt_name`/`ttpick`/`ttday`).
- Temporizador de descanso (no migrado).

Se quitaron en los grupos 1 a 3: `#finroot`, `#sov`, `#lgmroot`, `#skproot`, `#napsroot`, `#stdl` (el marcado viejo).

## b. El componente

### Estructura

Una sola raíz `#shroot` (hermana de `#restroot`, `#glgroot`, etc., justo después de `#wmroot`). Dentro, hasta dos capas:

- `#shm`: la hoja normal.
- `#shn`: una confirmación compacta encima de la hoja.

Cada capa lleva el atributo `data-ov` (`sheet` o `compact`), que es el registro único (`OVN='[data-ov]'`). Estas funciones leen `OVN` y no necesitan que se agregue el id de un panel nuevo a ninguna lista: `lockSync` (bloqueo de scroll con la clase `glgo`), `histOpen` y el manejador de `popstate` (historial), el manejador de Escape, la trampa de Tab (`shTab`) y `rqprompt`.

Estado en memoria: `SH` (capa de hoja), `SK` (capa compacta), `SHP` (registro de paneles). Cada capa abierta es `{id, view, stk, op, seen}`: `id` del panel, `view` (vista actual dentro del panel), `stk` (pila de paneles reemplazados, para Atrás), `op` (opener, para devolver el foco), `seen` (clave `id|view` del último dibujo).

Al cerrar, la capa pierde `data-ov` al instante (deja de contar para bloqueo e historial), recibe la clase `shout` y se quita del DOM 260 ms después (inmediato con `prefers-reduced-motion`).

### Escala z-index (`--z-*`)

Definida en `:root` junto al CSS de la hoja, de menor a mayor:

| Token | Valor | Uso |
|---|---|---|
| `--z-glgm` | 200 | raíces `.glgm` |
| `--z-rt` | 210 | temporizador de descanso / `#mpp` sobre `html.glgo` |
| `--z-por` | 215 | pantalla de porción |
| `--z-rtm` | 220 | workout mode |
| `--z-rtm-top` | 230 | temporizador dentro de workout mode |
| `--z-sheet-bd` | 250 | fondo de la hoja (`.shb`) |
| `--z-sheet` | 251 | hoja (`.shl`) |
| `--z-mdl` | 255 | `.mdl` abierto sobre una hoja |
| `--z-compact-bd` | 260 | fondo de la confirmación compacta |
| `--z-compact` | 261 | confirmación compacta |
| `--z-toast` | 300 | toast y `#rlsug` |

Regla: todo overlay nuevo toma su capa de estos tokens, nunca un número suelto.

### Registrar un panel: forma de `SHP`

```
SHP.<id> = {
  render(view, L) { return { icon, title, body, foot } },  // obligatorio
  v0:        'm',            // vista inicial si shOpen no pasa view
  up(view):  otraVista|null, // vista a la que vuelve el botón Atrás (dentro del mismo panel)
  onUp(view),                // se llama al volver con up()
  onLeave(),                 // Atrás volvió al panel que este había reemplazado
  today:     true,           // se cierra ('nav') al salir del Dashboard/Today
  away(leg): bool,           // se cierra ('nav') si la pestaña pasa a ser leg y esto devuelve true
  dirty:     'auto' | fn,    // datos escritos sin guardar
  destructive: true,         // el fondo y deslizar nunca cierran
  compact:   true,           // variante compacta (capa #shn)
  beforeClose(why), onClose(why)
}
```

`render` devuelve:
- `icon`: nombre de icono (`ic(name)`), opcional.
- `title`: HTML del título (escapar con `esc()` si viene de datos del usuario).
- `body`: HTML del cuerpo, con scroll interno.
- `foot`: o bien HTML ya hecho, o una lista de hasta 3 botones `{a, label, cls, v, danger}` (`shBtns` la convierte; `danger` aplica el estilo `shd`, y la lista se corta a 3).

El encabezado (`shHead`) pone solo el botón Atrás (`data-a="shback"`, si `up(view)` devuelve algo o `stk` no está vacía), el título `<h3 id="sht" tabindex="-1">` (o `shkt` en la capa compacta) y la X (`data-a="shx"`, 44 px).

Hay registros que se crean en bucle (Finanzas: `for(const k in FNR)SHP[k]={fin:true,...}` con `up`/`onUp` añadidos después). Los paneles actuales: `ql`, `ud`, `skp`, `lgm`, `nap`, `sup`, `hab` (Agua, Pasos, Creatina, Sueño y Suplementos como vistas de una misma hoja), `sr`, `std`, `wcf`, `mw`, `wg`, `wdl`, `mdl`, los de Finanzas (`fnAcc`, `fnTx`, `fnMg`, `fnSc`, `fnRl`, `fnRc`, `fnDb`, `fnDd`, `fnIm`) y los del Planner (`ptk`, `pnt`, `phb`, `pbm`, `pev`, `ptb`).

### Cómo se abre y se cierra

API (todas globales en `index.html`):

- `shOpen(id, {view, opener})`: abre. Si ya hay una hoja abierta, no apila: llama a `shGo` y reemplaza el contenido (aparece el botón Atrás). Si el panel es `compact`, abre la capa `#shn` encima (si ya hay una compacta, reemplaza su contenido). Una apertura, una entrada de historial (`histPush`). Pasa `opener: b` (el botón pulsado) para devolver el foco al cerrar; `shOpener` guarda solo `data-a`, `data-v`, `data-id` o `id` validados con `^\w+$`.
- `shGo(id, view)`: reemplaza el contenido de la hoja abierta. Si cambia de panel, empuja el anterior en `stk`.
- `shBack()`: primero `up(view)` (vista anterior del mismo panel); si no hay, saca de `stk` el panel reemplazado (y llama `onLeave`).
- `shClose(why, k)`: cierra la capa `k` (`'m'` hoja, `'k'` compacta; por defecto la compacta si existe). Cerrar la hoja cierra también la compacta que tenga encima. Restaura scroll, el historial (`histSync`) y el foco al opener (salvo `why=='nav'`). Si hay un recordatorio pendiente (`srPend`) y ya no queda ninguna capa, dispara `srFlush()`.
- `shTryClose(k, src)`: el cierre que respeta las reglas (fondo y deslizar rebotan con datos escritos o `destructive`). X, Escape, Atrás y 'done' siempre cierran.
- `shRedraw(leg)`: repinta en su sitio (los valores escritos, el scroll, el foco y el cursor sobreviven; `dd()` se ejecuta de nuevo). `leg` permite cerrar paneles con `today` o `away`.
- `shPop()`: lo usa `popstate` (Atrás del sistema): cierra primero la compacta, luego la hoja, con `why='back'`.

Motivos de cierre (`why`): `'x'`, `'esc'`, `'bd'` (fondo), `'swipe'`, `'back'`, `'done'` (acción terminada), `'nav'` (quien llama abre otra cosa).

### Cambiar contenido dentro de la misma hoja

Sin apilar: `shOpen` con otro `id` mientras hay hoja abierta equivale a `shGo`. El panel anterior queda en `SH.stk` y el botón Atrás lo recupera. Dentro de un panel con varias vistas se usa `SH.view=...; shPaint('m')` o `shGo(id, nuevaVista)` junto con `up(view)`. Solo se permite una hoja a la vez; la única excepción es una confirmación compacta encima.

### Repintado y borrador de valores

`shPaint(k)` dibuja. Primera vez: inserta `shUnit` y llama `dd()`. Después: sustituye cabecera, cuerpo y pie. Si la vista es la misma (`L.seen==id|view`), antes del dibujo toma `shSnap` (todo `input/textarea/select` con `id`, su valor y su valor por defecto del marcado), y tras el dibujo `shRestore` devuelve lo escrito, salvo si el dato de fondo cambió (entonces gana el nuevo valor por defecto). También restaura `scrollTop` y el foco con `selectionStart/End` (`shAe`, `shFocus`). Si la vista cambió, el scroll va a 0 y el foco al título.

Por eso los campos del cuerpo necesitan `id` para sobrevivir a un redibujado.

### Rebote con datos escritos

`dirty` en el panel: `'auto'` compara cada campo con su valor por defecto (`shDirty`; ignora los `<select>`) o una función que devuelve verdadero. Con datos escritos, tocar el fondo (`click` sobre `.shb`) o deslizar hacia abajo llama `shBounce` (clase `shbn`, 400 ms, desactivada con movimiento reducido) y no cierra. Un panel `destructive` rebota siempre con fondo y deslizar. Si hay un menú `dd` o un selector de fecha abierto, el primer toque en el fondo solo lo cierra.

Escape cierra igual que la X aunque haya datos escritos.

### Zona de arrastre

Solo en la hoja normal (la compacta no tiene asa ni arrastre). El gesto empieza en `#shh` (asa `.shg` y cabecera), no en los botones (`pointerdown` con `closest('#shh')` y sin `closest('button')`). `.shh` lleva `touch-action:none`. Mientras se arrastra: `translateY` de la hoja y el fondo se desvanece. Al soltar: cierra si pasó el 25% de la altura o si fue un golpe rápido (`dy>24` y `dy/dt>.6`) y pasa por `shTryClose('m','swipe')`; si no, vuelve con transición (`--d2`, `--ease`).

### Teclado y visualViewport

`vvBind`/`vvSync` escriben `--vvh` y `--vvt` en `<html>` desde `visualViewport` (`height`, `offsetTop`). `.shl` usa `inset:var(--vvt,0px) 0 auto;height:var(--vvh,100dvh)`, así que la hoja siempre ocupa el área visible sobre el teclado. `shVv` escucha `resize` y `scroll` de `visualViewport` y llama `shFit`: recoloca menús abiertos (`shPopFix`) y hace `scrollIntoView({block:'nearest'})` del campo con foco dentro de `.shc`. El manejador `focusin` también devuelve el foco a la hoja si algo fuera lo toma (excepto `#toast` y `.mdl`) y asegura que el campo enfocado sea visible.

### Menús dd y selectores de fecha

Siguen en el DOM dentro de `.shc`, pero `shPlace` los dibuja con `position:fixed` según `visualViewport`, arriba o abajo del botón según el espacio, de modo que el scroll de la hoja no los recorta ni el teclado los tapa. Se reposicionan al cambiar la clase, al hacer scroll y en `visualViewport` `resize/scroll`.

### Cómo crear una hoja nueva (ejemplo mínimo)

1. Registrar el panel con la forma de `SHP`.
2. Abrirlo con `shOpen('demo',{opener:b})` desde el manejador de clic.
3. Manejar sus botones `data-a` en el manejador global de clic (`document.addEventListener('click',guarded(e=>{const b=e.target.closest('button')...` donde ya están `shx` y `shback`). El `data-a` de cada botón del `foot` o del cuerpo debe tener su rama allí.
4. Para cerrar tras guardar: `shClose('done','m')` (no `'x'`, porque `'done'` no cuenta como descartar).

```js
/* 1. registro (junto a los demás SHP.*) */
SHP.demo = {
  dirty: 'auto',   // rebote de fondo y deslizar si el usuario escribió
  render(v, L) {
    return {
      icon: 'plus',
      title: 'Demo',
      body: '<label class="f">Name<input id="dm_n" value=""></label>',  // id obligatorio para sobrevivir a un redibujado
      foot: [{ a: 'demosave', label: 'Save', cls: 'p' }, { a: 'demox', label: 'Cancel', cls: 't' }]
    };
  }
};

/* 2. apertura (en la rama del botón que la lanza) */
if (a == 'demoo') { shOpen('demo', { opener: b }); return }

/* 3. acciones (en el manejador global de clic, junto a 'shx' y 'shback') */
if (a == 'demosave') { S.demo = $('#dm_n').value.trim(); save(); shClose('done', 'm'); return }
if (a == 'demox')    { shTryClose('m', 'x'); return }
```

Este esquema (registro `SHP.demo`, `shOpen`, `shDirty('m')`, clic en `.shb` que rebota con datos escritos, `shTryClose('m','esc')` que cierra) se probó con `tools/sheet-harness.mjs` contra el `index.html` real: la hoja se abre con `#shm`, el botón `demosave` existe en el pie, `shDirty('m')` da `true` tras escribir, el fondo no cierra y Escape sí. Para una hoja compacta agrega `compact: true` y un `foot` de hasta 3 botones; usa `destructive: true` si es un borrado.

Los paneles que cambian con datos de la app (listas, Finanzas) llaman `shRedraw()` después de modificar el estado, en vez de reabrir.

## c. Spec y decisiones tomadas

### Forma

- Móvil: hoja inferior de hasta 85% de la altura visible, con asa, scroll interno, título y X fijos. Si el formulario es largo, las acciones del pie quedan fijas.
- Escritorio: hoja centrada de máximo 480 px (`.shs{max-width:480px}`).
- Variante compacta: título, texto y hasta 3 botones, sin asa, estilo destructivo disponible (`danger` / `destructive`).
- Animación apagada con `prefers-reduced-motion` (`shRed()`).
- `data-a="sov"` y los nombres `.sov-*` se conservan.
- `dd()` se ejecuta solo al montar y al redibujar. Los menús dd y los selectores de fecha están fijos sobre la hoja.

### Cierres

- X (44 px), toque en el fondo, deslizar hacia abajo (más del 25% o un golpe rápido), Escape y Atrás del sistema.
- Con datos escritos sin guardar, el fondo y deslizar rebotan (no cierran).
- Escape cierra igual que la X, aun con datos escritos, y solo cierra la capa de arriba. Orden (`escTop`): confirmación compacta `#shn`, menú dd o selector de fecha abierto, `.mdl` visible (una confirmación como `#wcf` está sobre el formulario del que vino), hoja `#shm`, raíces `.glgm` viejas.
- Las confirmaciones destructivas nunca se cierran tocando el fondo.
- Una entrada de historial por hoja abierta.
- Una sola hoja a la vez: abrir otro panel reemplaza el contenido con botón Atrás. Única excepción: una confirmación compacta encima.
- Que `#udl` (historial de deshacer) se abra sobre otra hoja reemplaza el contenido con Atrás.
- El recordatorio de pago programado (`#srdl`, panel `sr`) nunca se abre sobre una hoja ni la reemplaza. Se guarda en `srPend` y `srFlush` lo abre 600 ms después de que se cierra la última hoja (`why` distinto de `'nav'`). Tampoco se abre sobre `#rsdl`, `#ob`, raíces viejas, `.mdl` visibles ni con un campo enfocado. `srBlocked()` decide y `srTick` reintenta cada 600 ms sin perder el pendiente.
- Cerrar el recordatorio de cualquier forma que no sea una acción terminada equivale a "Not yet" (`srlater`, `srlast`, `WAGAP`), como el diálogo viejo.

### Excepciones que NO se migran

Log a meal (`#logroot`), pantalla de porción (`#portroot`), workout mode (`#wmroot`), rest timer (`#restroot`, no migrado), onboarding `#ob`, Log workout (`#glgroot`), `#mpp` (editor de meal plan, abre sobre Log a meal), fechas nativas de Finanzas (`<input type=date>`: `fin_date`, `fin_td`, `rc_date`, `sc_start`, `sc_edate`, `db_due`, `dd_date`, `rl_cv*`), editores en línea (borrados de dos toques, presupuesto, metas, configuración de rutina de Gym, Diario) y `gymapp.html` (congelado).

### Asistente de medidas (panel `mw`)

- La flecha del encabezado retrocede un paso desde el paso 2 (`shback` llama `mwStep(-1,0)` si `mw.i>0`); solo en el paso 1 regresa al Quick log. El botón "Previous" se mantiene.
- Borrador sin guardar (valores y paso) en memoria: `mwDraft`, con clave por fecha (`mwK`). Se restaura el mismo día, se borra al guardar (`mwFinish`), al Cancelar (`mwClose`) y al recargar la página (no se persiste). Si ya hay un registro guardado de ese día, el registro guardado gana (`mwStart` descarta el borrador).

### Pasos (`#stdl`, panel `std`)

Compacto: tres botones +1000/+2000/+5000 en el cuerpo y un único botón de pie "Not counting steps today". Cerrar sin acción aplaza (`stlater`).

### Cambio `data-t` a `data-ty`

Los botones del gestor de categorías de Finanzas usan `data-ty` en lugar de `data-t` porque un manejador global de clic trata cualquier botón con `data-t` como enlace de pestaña. El botón `gcalccopy` de Gym probablemente tiene el mismo fallo (`data-t="${esc(txt)}"`); ya existía y se dejó como está.

### Deshacer

Los nombres de acción del deshacer no cambian (sección d). Los borrados de Finanzas no tienen entrada de deshacer (tarea futura).

### Decisiones de preguntas abiertas del grupo 3

El deshacer de Finanzas queda como tarea futura; el aplazamiento espera 600 ms; `fnDd` y `fnMg` rebotan con datos escritos.

## d. Trampas conocidas

- **`<select>` ocultos.** Una regla global hace `select{display:none}` y `dd()` los reemplaza por un widget. Si dibujas HTML con selects fuera de `shPaint`, llama `dd()` tras dibujar. `shPaint` ya lo hace al montar y al redibujar. Los `<select>` se ignoran en `shDirty('auto')`.
- **Menús dd en hojas con scroll.** El menú y el selector de fecha viven dentro de `.shc` (que tiene `overflow-y:auto`); sin `position:fixed` se recortarían. Por eso `.shs .ddl,.shs .dpl{position:fixed}` y `shPlace` los coloca con `visualViewport`. No cambies esto sin probar en un teléfono con teclado.
- **Finanzas redibuja todo.** `finMount` repinta con cada cambio de estado. El redibujado debe conservar valores escritos, foco y cursor: ya lo hace `shPaint` si los campos tienen `id` y si el dato de fondo no cambió. Si el dato cambió, gana el valor nuevo del marcado.
- **Nombres de acción del deshacer.** `undoBegin(a,b)` es la primera línea del manejador global de clic y usa `undoSpec(a,b)` por el nombre de `data-a`. Renombrar un `data-a` o mover un botón de borrado hace perder su entrada de deshacer sin avisar. Lista completa en `undoSpec` (no cambiar): `del`, `delf`, `mpdel`, `wdel`, `mdel`, `npdel`, `gdel`, `gdelm`, `bmdel`, `evdel`, `hdel`, `jdel`, `ndel`, `tdel`, `ttdel`, `supdel`. Etiquetas que ve el usuario: "Removed from log", "Deleted food", "Removed from meal plan", "Deleted weigh-in", "Deleted measurement", "Cleared nap", "Deleted workout" (`gdel`, `gdelm`), "Deleted bookmark", "Deleted event", "Deleted habit", "Deleted journal entry", "Deleted note", "Deleted task", "Deleted routine", "Deleted supplement". Los borrados de Finanzas NO están en `undoSpec`.
- **Botón Atrás e historial.** Una hoja abierta = una entrada (`histPush`). `histSync` retira entradas sobrantes (`hd` contra `histOpen()`), con un retraso de 60 ms. `popstate` cierra la capa de arriba con `shPop()`. Cerrar con `'nav'` no devuelve el foco ni dispara el recordatorio pendiente. Reemplazar contenido no crea otra entrada.
- **Listas escritas a mano.** `lockSync`, `histOpen`, el manejador de `popstate` y el de Escape (`escTop`) todavía nombran a mano las raíces `.glgm` viejas (`#restroot,#glgroot,#logroot,#portroot,#wmroot`) y los `.mdl`; `lockSync` además lista `#sdl,#cdl,#wadl,#bkdl,#rsdl`. Lo nuevo entra por `OVN`. `srBlocked` y `escTop` repiten esa lista. Se unifican en el grupo 6.
- **`data-t` en botones.** Un botón con `data-t` se trata como enlace de pestaña por un manejador global. Usa otro atributo (`data-ty`).
- **Ids únicos.** `shSnap` y `shFocus` buscan por `id`; dos campos con el mismo `id` en la hoja rompen la restauración.
- **El foco** va al título al abrir (`h3` con `tabindex=-1`) y se devuelve al opener al cerrar.
- **Estado compartido con Quick log.** Varias vistas de `hab` y `ql` comparten el estado `day`; los paneles `today` se cierran al salir del Dashboard.

## e. Reglas de versión y pruebas

### Versión

- Subir la versión **solo después** de que el usuario apruebe una entrega, y en un commit aparte.
- Cambiar juntos: `CACHE` en `sw.js` (`const CACHE = 'forma-vNNN'`), y `BUILD_VER` y `BUILD_TS` en `index.html` (`const BUILD_TS='...',BUILD_VER='forma-vNNN'`) y en `gymapp.html`. En `gymapp.html` se editan solo esas dos constantes. `BUILD_VER` debe ser igual a `CACHE`.
- `BUILD_TS` es un ISO-8601 UTC, debe ser posterior al anterior y se elige a mano porque el reloj del sandbox va atrasado. Valor actual (v199): `2026-12-21T03:00:00Z`.
- La versión está fijada (pin) en pruebas: `tools/ui-tanda1.test.mjs`, `tools/profile-tanda6a.test.mjs`, `tools/dashboard-quicklog.test.mjs`, `tools/bottom-sheet.test.mjs`. Actualízalas en el mismo commit de subida.

### Pruebas

No hay navegador en el sandbox (Playwright no alcanza localhost), así que las pruebas usan harnesses con DOM falso que cargan el `<script>` real de `index.html` en un `vm`.

- `tools/sheet-harness.mjs`: arranca el script real (`boot(state, lang)`), con árbol de elementos real para `#shroot` (`tools/sheet-dom.mjs`); simula clics, `popstate` con historial, Escape/Tab, eventos de puntero con reloj falso, `visualViewport` y `prefers-reduced-motion`.
- `tools/bottom-sheet.test.mjs` (componente), `tools/sheet-group2.test.mjs`, `sheet-group2b.test.mjs`, `sheet-group3.test.mjs`, `sheet-group3b.test.mjs`, `tools/sheet-group3-close.test.mjs` (puerta del recordatorio y rebote de `fnDd`/`fnMg`), `tools/sheet-group4.test.mjs` (los seis editores del Planner: abrir, validar, guardar, borrar con deshacer, cierres, sucio, historial, bloqueo de scroll, redibujo, CSS ganador, `dd`, movimiento reducido). Más las pruebas de cada módulo (`finance-*`, `tracking`, `undo-history`, etc.).
- `tools/contrast-check.mjs`: contraste de color.

Correr todas:

```
for f in tools/*.test.mjs; do node "$f"; done; node tools/contrast-check.mjs
```

Hoy: 113 archivos `*.test.mjs` más `contrast-check.mjs` = 114 ejecuciones, todas pasan.

### Verificación en navegador real

La app publicada está en GitHub Pages: https://kenjygandolfo-coder.github.io/2222222/ . Para detectar que terminó el despliegue, consulta `index.html` publicado hasta ver una cadena marcadora nueva (por ejemplo el `BUILD_VER`). Antes de recargar: desregistrar el service worker y vaciar las cachés.

### Verificado en el sitio publicado (tras el grupo 3)

- Todos los paneles de Finanzas abren con título, campos y pie fijo.
- Escape cierra; el fondo se rechaza con datos escritos; Atrás cierra.
- El redibujado conserva valor, foco y cursor.
- El menú dd es `position:fixed` y queda dentro del viewport.
- Importación CSV de punta a punta: CSV con punto y coma, miles con punto y decimales con coma, 12 filas con un duplicado dentro del archivo y una que coincide con una transacción existente: 11 nuevas, 1 duplicada; importes guardados exactos en unidades menores (ejemplo: -185.400,50 = -18540050); al reimportar, 0 nuevas / 12 duplicadas; se reutiliza el formato CSV guardado.
- Asistente de deuda, pasos 1 a 3, con Atrás conservando valores; guardado como cuenta de préstamo id 4 más un pago programado.
- Detalle de deuda con amortización (E.A. 24%, 24 meses, 10.000.000 da cuota 517.326); Pay registra un par de transferencias y el saldo baja a 9.482.674.
- Transacción dividida guardada con subtotales que suman el monto.

### Centavos al editar e "Installments paid" (resuelto en `2d427b7`)

Antes eran dos problemas conocidos. Ya no hay problemas conocidos pendientes en esta lista.

1. Centavos al editar una transacción (por ejemplo la importada -185.400,50): el campo mostraba unidades enteras y al guardar se redondeaba a pesos (-185.401). El origen es anterior a la migración a hojas, introducido en `e98ed7a`: `fmtMoney` redondea el COP a pesos enteros y `parseAmount` vuelve a redondear. Arreglo: los formularios de edición usan `finBareX`/`FIN_EX` para mostrar el importe exacto en unidades menores y `parseAmount` lo conserva, de modo que abrir y guardar no cambia el valor.
2. "Installments paid" en el detalle de deuda quedaba en 0 / 24 después de un Pay manual. Arreglo: `finShort` cuenta una cuota como pagada solo si el pago cubre la cuota completa, incluido el seguro, con tolerancia de 49 unidades menores para COP y 0 para USD; el Pay prellena la cuota exacta.
3. Prueba nueva: `tools/finance-exact-edit.test.mjs` (45 comprobaciones). También se ajustaron `tools/fin-extract.mjs` y `tools/number-format.test.mjs`.

## f. Huérfanos por borrar en el grupo 6

Ningún código abre estos cuatro diálogos (la auditoría lo confirmó); solo existe el marcado `<div class="mdl" id="...">` y sus funciones de cierre.

| Id | Qué era | Funciones/marcado en `index.html` |
|---|---|---|
| `#bkdl` | Aviso "Back up your data" | `bkShowDlg()` (sin llamadores), `bkclose()`, ramas `bkgo`, `bksh`, `bktom`, `bkdismiss`, textos `#bkdt`, `#bksh` |
| `#cdl` | Aviso de creatina | `cclose()` |
| `#sdl` | Aviso de sueño | `sclose2()` |
| `#wadl` | Aviso de agua | `waclose()` |

Además aparecen en `lockSync` (`#sdl:not([hidden]),#cdl:not([hidden]),#wadl:not([hidden]),#bkdl:not([hidden])`) y en el manejador de Escape de `.mdl`. Antes de borrar, busca con `grep -n "bkdl\|\bcdl\b\|\bsdl\b\|\bwadl\b" index.html` y revisa el uso de `bkclose` y de las ramas `bk*`, por si `bklater`/`bkdismiss` se usan en otro sitio (por ejemplo `rqprompt`, la puerta de recordatorios).

Pruebas que los mencionan (editar al borrar, y confirmar con `grep -n "\bbkdl\b\|\bcdl\b\|\bsdl\b\|\bwadl\b" tools/*.mjs`):

- `tools/alerts-icons.test.mjs` (línea 80, lista `['cfm','cpy','sdl','cdl','wadl','bkdl','rsdl']`).
- `tools/bottom-sheet.test.mjs` (línea 35, comentario; línea 389 y siguiente: exige que los cuatro sigan en el marcado y que nada los abra; hay que invertir o quitar esas aserciones).

Revisa también pruebas de lógica pura de los avisos que ya no existirían (`tools/creatine-prompt.test.mjs`, `tools/sleep-prompt.test.mjs`, `tools/water-prompt.test.mjs`) para ver si dependen del diálogo o solo de funciones puras que siguen en uso.

## g. Sin verificar en un dispositivo real

Todo lo siguiente se probó solo con harness de DOM falso o por lectura de código:

- Orden z de las confirmaciones (compacta sobre `.mdl`, `.glgm`, hoja).
- Teclado en iOS y Android: `visualViewport`, `--vvh`/`--vvt`, `scrollIntoView` de campos, colocación de menús dd con el teclado abierto.
- Gestos táctiles: arrastre desde `#shh` (`touch-action:none`), umbral del 25% y golpe rápido, fondo, conflictos con el scroll del cuerpo.
- Foco: al título al abrir, trampa de Tab, devolución al opener.
- Bloqueo de scroll en iOS (`html.glgo` con `overflow:hidden`; iOS suele ignorarlo).
- Animación de entrada y salida, rebote, y `prefers-reduced-motion`.
- Lectores de pantalla: `role="dialog"`, `aria-modal`, `aria-labelledby` del título.
- Finanzas sin probar (grupo 3): editor de reglas y editor de categorías con datos reales; recordatorio `#srdl` y su aplazamiento en un dispositivo real; `ddedit` hacia el asistente con Atrás; `sctx` (transacción a pago programado) con Atrás; pago extra; guardado de Reconcile; borrado de cuenta con dos toques; modo oscuro y escritorio de las hojas de Finanzas.
- Planner (grupo 4): ver la lista al final de la sección del grupo 4 (teclado, `dpk`, `time`, toast de Deshacer, oscuro, escritorio).
- Salto de peso `wcf` sobre Weight y sobre Profile; asistente de medidas con borrador entre cierres en el teléfono.

## h. Tareas futuras acordadas

Solo título y una línea; los detalles los tiene el usuario.

1. **Simplificar el panel de Agua.** Hacer más simple la vista de agua dentro de `hab`.
2. **Panel de Sueño con horas rápidas.** Añadir horas rápidas para registrar el sueño.
3. **Tarjeta unificada "Mood & stress".** Unir estado de ánimo y estrés en una sola tarjeta.
4. **Creatina como suplemento más dentro de Supplements.** Con migración de datos sin pérdida (hoy `S.cre` es aparte).
5. **Estado "planned" en comidas de meal plan.** Reemplaza el botón "Ate it".
6. **Paleta semántica de estado (traffic light).** Tokens `--st-*` y escala `--sc-1` a `--sc-5`.
7. **Deshacer para borrados de Finanzas.** Añadir entradas a `undoSpec` para los borrados de Finanzas, hoy sin deshacer.
8. **Log a meal: quitar "Meal" y "Amount" del Pick.** Mostrar comidas recientes.
