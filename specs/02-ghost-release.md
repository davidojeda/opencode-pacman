# SPEC 02 — Liberación automática de fantasmas

> **Status:** Approved
> **Depends on:** `01-four-ghost-personalities`
> **Date:** 2026-12-02
> **Objective:** Liberar automáticamente durante el primer movimiento a los dos fantasmas que comienzan dentro de la pen, evitando que queden atrapados en la jaula.

## Scope

**In:**

- Mantener inicialmente a `hunter` y `random` dentro de la pen.
- Liberar automáticamente a ambos durante la primera actualización de movimiento.
- Colocar a los fantasmas liberados en celdas exteriores transitables y cercanas a la puerta.
- Usar las posiciones exteriores:
  - `hunter`: `(12,11)`
  - `random`: `(15,11)`
- Mantener las posiciones exteriores actuales:
  - `ambusher`: `(13,11)`
  - `patroller`: `(14,11)`
- Repetir la liberación después de cada colisión que reinicie las posiciones.
- Conservar las personalidades, velocidades, colores, HUD, túneles, paredes y reglas de puertas existentes.

**Out of scope:**

- Cambiar las estrategias de movimiento de los fantasmas.
- Añadir nuevos estados visuales, animaciones, sonidos o HUD.
- Modificar la geometría de `MAZE`.
- Añadir diferencias de velocidad o nuevos niveles.

## Data model

La partida añadirá un indicador para evitar liberar más de una vez por vida:

```js
{
  ghostsReleased: false
}
```

- `ghostsReleased` comienza en `false`.
- En la primera actualización de movimiento se coloca `hunter` en `(12,11)` y `random` en `(15,11)`, y pasa a `true`.
- Tras una colisión, las posiciones vuelven a sus valores iniciales y `ghostsReleased` vuelve a `false`.
- Las cuatro posiciones exteriores deben ser celdas transitables y no modificar `MAZE`.

## Implementation plan

1. Añadir al estado de partida el indicador de liberación y definir las posiciones exteriores de salida.
2. Implementar la liberación automática de `hunter` y `random` al comenzar el primer movimiento de cada vida.
3. Integrar la liberación con los reinicios por colisión, manteniendo las personalidades y temporizadores correctamente.
4. Ejecutar `node --check` para todos los archivos JavaScript y verificar manualmente el inicio, la salida de la pen, las colisiones y los reinicios mediante servidor HTTP local.

## Acceptance criteria

- [ ] Una partida nueva crea `hunter` y `random` dentro de la pen, pero solo antes del primer movimiento.
- [ ] Durante la primera actualización de movimiento, `hunter` pasa a `(12,11)`.
- [ ] Durante la primera actualización de movimiento, `random` pasa a `(15,11)`.
- [ ] `ambusher` permanece en `(13,11)` y `patroller` en `(14,11)`.
- [ ] Los cuatro fantasmas quedan fuera de la pen después del primer movimiento.
- [ ] Ningún fantasma queda bloqueado en una pared o dentro de la jaula.
- [ ] La liberación solo ocurre una vez por vida.
- [ ] Una colisión reinicia las posiciones y permite una nueva liberación en el primer movimiento posterior.
- [ ] Las personalidades, velocidades, colores, HUD, túneles y reglas de puertas permanecen funcionales.
- [ ] `MAZE` no se modifica.
- [ ] Todos los archivos JavaScript pasan `node --check`.
- [ ] El juego inicia y puede jugarse mediante `python3 -m http.server 8000 --directory src`.

## Decisions

- **Sí:** mantener la creación inicial de `hunter` y `random` dentro de la pen para conservar la configuración de la especificación anterior.
- **Sí:** liberar ambos fantasmas automáticamente en el primer movimiento, sin requerir una acción adicional del jugador.
- **Sí:** usar `(12,11)` y `(15,11)` para evitar solapamientos con `ambusher` y `patroller`.
- **Sí:** repetir el proceso después de cada reinicio por colisión.
- **No:** modificar `MAZE` o las estrategias de personalidad.
- **No:** añadir una animación o estado visual específico de salida.

## Risks

| Risk | Mitigation |
| --- | --- |
| Un fantasma liberado aparece en una pared. | Validar las cuatro posiciones con las reglas de transitabilidad antes de usarlas. |
| La liberación se ejecuta en cada frame. | Usar `ghostsReleased` como guardia de una sola ejecución por vida. |
| El reinicio deja el indicador activo. | Restablecer `ghostsReleased` junto con las posiciones y temporizadores. |
| La liberación provoca una colisión inmediata. | Usar cuatro celdas exteriores distintas y cercanas a la puerta. |

## What is **not** in this spec

- Nuevas personalidades o cambios en sus objetivos.
- Estados de miedo, power-ups o fantasmas vulnerables.
- Cambios en velocidades, dificultad, niveles o geometría del laberinto.
- Nuevos elementos visuales, sonidos o datos persistentes.
