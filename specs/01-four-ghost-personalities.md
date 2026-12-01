# SPEC 01 — Personalidades de cuatro fantasmas

> **Status:** Approved
> **Depends on:** Ninguna
> **Date:** 2026-11-30
> **Objective:** Ampliar Pac-Man a cuatro fantasmas con comportamientos diferenciados, incluyendo un cazador que persiga agresivamente a Pac-Man.

## Scope

**In:**

- Configurar cuatro fantasmas por partida: `hunter`, `ambusher`, `patroller` y `random`.
- Mantener dos fantasmas dentro de la pen y colocar dos fuera, cerca de la puerta, en celdas transitables.
- Implementar decisiones de movimiento que respeten paredes, puertas, túneles y callejones existentes.
- Hacer que el `hunter` persiga agresivamente a Pac-Man mediante la dirección válida que reduzca su distancia de ruta.
- Hacer que el `ambusher` persiga un objetivo situado cuatro casillas delante de Pac-Man.
- Hacer que el `patroller` alterne entre perseguir durante 6 segundos y dispersarse durante 4 segundos hacia una esquina fija.
- Hacer que el `random` mantenga su dirección y solo elija otra en intersecciones o cuando llegue a un callejón.
- Reutilizar los cuatro colores de fantasmas existentes sin añadir nombres ni HUD.

**Out of scope (for future specs):**

- Fantasmas vulnerables, píldoras de poder y estados de miedo.
- Diferencias de velocidad, niveles, dificultad configurable o inteligencia adaptativa.
- Animaciones o formas visuales nuevas para distinguir personalidades.
- Persistencia, sonidos, puntuaciones adicionales o cambios en el laberinto.

## Data model

Los cambios reutilizan el estado de partida existente y añaden únicamente datos de comportamiento a cada fantasma:

```js
{
  x: 13,
  y: 14,
  dir: 'up',
  speed: GHOST_SPEED,
  kind: 'hunter',
  mode: 'chase',
  modeTimer: 0,
  scatterTarget: { x: 1, y: 1 }
}
```

- `kind` identifica la estrategia: `hunter`, `ambusher`, `patroller` o `random`.
- `mode` y `modeTimer` solo se usan para el `patroller`; el temporizador se expresa en segundos acumulados por el bucle de actualización.
- `scatterTarget` solo se usa para el `patroller` y será una esquina fija válida del laberinto.
- Las posiciones iniciales serán:
  - `hunter`: `(13,14)`, dentro de la pen.
  - `random`: `(14,14)`, dentro de la pen.
  - `ambusher`: `(13,11)`, fuera de la pen y frente a la puerta.
  - `patroller`: `(14,11)`, fuera de la pen y frente a la puerta.
- El objetivo del `ambusher` será la cuarta casilla válida en la dirección actual de Pac-Man; si encuentra una pared antes, usará la última casilla válida alcanzada.

## Implementation plan

1. Actualizar `src/js/maze.js` para declarar cuatro posiciones iniciales con sus tipos y mantener las posiciones fuera de la pen en celdas transitables. Verificar que una partida nueva crea cuatro fantasmas sin modificar `MAZE`.
2. Extender `src/js/game.js` con los datos de estado necesarios para los modos del patrullero y con funciones de selección de objetivos/direcciones. Mantener funcionales el movimiento actual, los túneles, las colisiones y los reinicios.
3. Implementar en `src/js/game.js` las cuatro estrategias: persecución agresiva del cazador, anticipación del emboscador, alternancia temporizada del patrullero y selección aleatoria únicamente en intersecciones para el fantasma aleatorio.
4. Ajustar el reinicio de posiciones y los temporizadores para que cada vida restaure las cuatro personalidades en su estado inicial. Ejecutar la comprobación sintáctica de todos los archivos JavaScript y dejar el juego listo para verificación manual mediante servidor HTTP local.

## Acceptance criteria

- [ ] Una partida nueva contiene exactamente cuatro fantasmas.
- [ ] Los fantasmas aparecen con los tipos `hunter`, `ambusher`, `patroller` y `random`, sin duplicados.
- [ ] Dos fantasmas comienzan dentro de la pen y dos comienzan fuera, en celdas transitables cercanas a la puerta.
- [ ] El `hunter` elige repetidamente movimientos que reducen la distancia de ruta hacia Pac-Man y no atraviesa paredes.
- [ ] El `ambusher` dirige su movimiento hacia cuatro casillas delante de Pac-Man, o hacia la última casilla válida antes de una pared.
- [ ] El `patroller` permanece en modo persecución durante 6 segundos y en modo dispersión durante 4 segundos, alternando ambos modos.
- [ ] El `random` conserva su dirección entre intersecciones y cambia de dirección solo al llegar a una intersección o a un callejón.
- [ ] Los cuatro fantasmas pueden atravesar el túnel y respetan las reglas actuales de puertas y paredes.
- [ ] Una colisión con cualquiera de los cuatro fantasmas resta una vida y reinicia las cuatro posiciones correctamente.
- [ ] El juego mantiene los cuatro colores existentes y no añade elementos visuales nuevos al HUD.
- [ ] Todos los archivos JavaScript pasan `node --check`.
- [ ] El juego inicia y se puede jugar mediante `python3 -m http.server 8000 --directory src`.

## Decisions

- **Sí:** cuatro estrategias concretas (`hunter`, `ambusher`, `patroller`, `random`) para que cada fantasma tenga una conducta observable diferente.
- **Sí:** persecución agresiva permanente para `hunter`, sin fase de dispersión.
- **Sí:** dos fantasmas dentro y dos fuera de la pen para que las diferencias se observen desde el comienzo.
- **Sí:** anticipación de cuatro casillas para `ambusher`; equilibra diferenciación y previsibilidad.
- **Sí:** ciclo de 6 segundos de persecución y 4 segundos de dispersión para `patroller`.
- **Sí:** decisión del fantasma `random` solo en intersecciones; evita cambios de dirección visualmente inestables.
- **Sí:** reutilizar colores y HUD actuales; la diferenciación se expresa mediante el comportamiento.
- **No:** BFS u otra lógica de búsqueda global para introducir navegación compleja; se mantiene una selección local compatible con el movimiento actual.
- **No:** añadir estados de miedo o power-ups; requieren una especificación independiente.

## Risks

| Risk | Mitigation |
| --- | --- |
| Un objetivo del emboscador queda detrás de una pared o fuera del laberinto. | Validar cada casilla anticipada y conservar la última posición válida. |
| Un fantasma externo queda bloqueado al iniciar. | Usar `(13,11)` y `(14,11)`, celdas transitables frente a la puerta, y comprobar `canMove` durante la actualización. |
| El temporizador del patrullero depende de la frecuencia del monitor. | Acumular tiempo con el delta del bucle o una conversión explícita de frames a segundos, en vez de asumir una frecuencia visual fija. |
| Los fantasmas se concentran y hacen imposible el inicio. | Mantener las velocidades y las reglas de giro actuales; la verificación manual debe cubrir movimiento, túnel y reinicio tras colisión. |

## What is **not** in this spec

- Estados de miedo, power-ups o fantasmas comestibles.
- Nuevas animaciones, formas o etiquetas visuales.
- Cambios al laberinto, niveles, velocidades o dificultad configurable.
- Persistencia, sonidos o multijugador.
