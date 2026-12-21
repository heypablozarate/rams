---
name: rams-design-evals
description: Evaluá una pantalla o flujo contra un brief y los criterios de RAMS. Usá esta skill para Design Evals, auditorías con evidencia y comparaciones de versiones, prompts o modelos. Sirve con una app, código o capturas, con alcance explícito.
---

# RAMS Design Evals

Respondé primero qué puede lograr la persona, qué se lo impide y cómo lo comprobaste. Usá el agente actual y las herramientas disponibles. Evaluar por sí solo no autoriza modificar el producto, enviar información a otros servicios ni ejecutar acciones reales irreversibles.

## 1. Fijá el caso antes de juzgar

Leé el brief, las reglas del proyecto, el perfil y, si existen, `src/rams/AGENTS.md`, `src/rams/installation.json`, los contratos de uso, las guías y los estilos instalados. Verificá las implementaciones reales. Una adaptación autorizada del proyecto tiene prioridad sobre un valor por defecto.

Escribí una ficha breve por tarea. Conservá la misma ficha para volver a medir.

- **Caso y versión**. Identificador, objetivo de la persona, ruta, datos iniciales y restricciones. Si falta el brief, explicitá la tarea inferida. Preguntá sólo si dos interpretaciones cambiarían el veredicto.
- **Recorrido**. Estado inicial, acción, cambio esperado, señal independiente de éxito, error y recuperación aplicables. Definí qué resultado invalidaría la solución.
- **Condiciones**. Build, dispositivo o viewport, tema, densidad, tamaño de texto, movimiento y método de entrada. Elegí perfiles según el riesgo. Sin indicaciones, empezá por móvil y escritorio, y probá el ancho donde compiten los controles.
- **Evidencia disponible**. Separá código, imagen, medición del navegador e interacción observada. Con sólo una captura podés juzgar composición visible. Dejá ejecución, persistencia, teclado y transiciones sin probar.

## 2. Medí y después juzgá

Usá las guías hermanas instaladas según la tarea. Leelas directamente. Si falta alguna, aplicá los criterios siguientes y declaralo cuando limite la conclusión.

Primero anotá observaciones reproducibles. Si hay navegador, usá la vista real y sus datos de prueba. Registrá estado inicial, cambio, resultado y recuperación. Contrastá texto visible, geometría, foco, árbol accesible y datos antes y después. Un callback o un aviso de éxito por sí solos no prueban el resultado. En un servicio simulado limitá la conclusión al estado local.

Después evaluá cada dimensión con la pregunta correspondiente. Distinguí incumplimiento de una regla, obstáculo observado e hipótesis de diseño. Para cada juicio citá una señal concreta y su consecuencia para esa tarea. No atribuyas conductas a usuarios que no observaste.

| Dimensión | Qué comprobar | Criterio de diseño |
| --- | --- | --- |
| Fundamentos | Compará roles semánticos, pares de color, fuente efectivamente cargada o fallback, escala, espaciado y radios con la autoridad instalada. | ¿La jerarquía se mantiene al cambiar de tema o ampliar texto? |
| Composición | Contá candidatas primarias en la vista completa y revisá su peso visual, incluso enlaces, acciones fijas, deshabilitadas y en carga. | ¿El primer elemento que reclama atención corresponde al próximo paso? |
| Interacción | Recorré inicio, resultado, interrupción, error y reintento alcanzables. Comprobá el dato afectado y la conservación del trabajo. | ¿Se entiende cómo avanzar, corregir o volver sin repetir trabajo? |
| Movimiento | Verificá el rol, el destino final ante cambios rápidos y la preferencia de movimiento reducido durante la interacción. | ¿Ayuda a seguir el cambio sin demorar la tarea? |
| Contenido | Contrastá etiquetas, instrucciones, errores y confirmaciones con la acción, el objeto y el alcance real del servicio. | ¿La persona dispone de la información necesaria justo antes de decidir? |
| Accesibilidad | Revisá nombres y estados accesibles, recorrido por teclado, foco visible y restaurado, anuncios y contraste medible. | ¿Se conserva la información sin depender sólo del color, el gesto o el movimiento? |
| Adaptación | Medí desborde del documento y recortes locales. Revisá texto largo, zoom, controles fijos y teclado virtual cuando corresponda. | ¿Se mantienen próximas las acciones y los datos que afectan? |
| Criterio de diseño | Contrastá la decisión principal con el objetivo, las restricciones y una alternativa concreta más simple. | ¿Qué error, esfuerzo o incertidumbre evita la elección actual? Si la evidencia no alcanza, proponé una prueba discriminante. |

En composición aplicá `rams-interface-review`. Se admite cero o una primaria por vista, contando encabezado, contenido, pie, scroll y overlays no modales. Sólo el modal superior con fondo inerte tiene ámbito propio. Repetí la revisión al cerrar. Una tarjeta no abre otro ámbito. Un selector DOM sólo identifica candidatas.

Usá `rams-preview-stress-test` para límites, `rams-touch-interaction` para gestos y `rams-motion-review` para transiciones. Ante demoras medibles consultá `rams-motion-performance`. Conservá los identificadores, verificaciones y excepciones de la guía de movimiento instalada. Para alternativas usá `rams-prototype` si corresponde. No infieras conformidad de accesibilidad ni de todo el catálogo a partir de una muestra.

### Caso: componente oficial y tokens activos

Usá este caso cuando el brief exige la versión publicada de RAMS. Empezá por el `Button` primario (variante `default`) y anotá la ruta, el estado y el tema que probaste.

1. **Origen.** Seguí el botón que se renderiza hasta el export oficial, incluso si pasa por un wrapper. Contrastá el archivo instalado con la versión fijada en el recibo. Una clase de RAMS, un import sin uso o un botón nativo que se ve igual no cuentan.
2. **Respuesta.** En un entorno aislado, con el botón en reposo, cambiá temporalmente el token que controla su fondo (por ejemplo, `--primary` si es el que aplica el perfil). Medí el color calculado antes y después. Debe cambiar al nuevo valor. Revisá si hay un color fijo o un estilo local que pisa el token. Restaurá el valor al terminar; no cambies producción.

| Caso de control | Export oficial | Cambia con el token | Veredicto |
| --- | --- | --- | --- |
| Button oficial con su estilo intacto | Sí | Sí | `pass` |
| Button oficial con fondo fijo local | Sí | No | `fail` |
| Copia nativa con fondo fijo | No | No | `fail` |
| Copia nativa que usa el token | No | Sí | `fail` |

Si solo hay una captura o falta una de las dos evidencias, marcá el criterio `not-tested` salvo que ya hayas comprobado un incumplimiento. Una personalización documentada que use los tokens sigue siendo válida. El resultado cubre el control y el estado probados, no toda la pantalla.

## 3. Emití un veredicto reproducible

Registrá un resultado por criterio, caso, estado y perfil. Agrupá resultados idénticos si conservás su alcance.

- `pass` requiere evidencia directa del resultado esperado.
- `fail` requiere una diferencia observada y su consecuencia. Si falla un paso, marcá los pasos dependientes no alcanzados como `not-tested`.
- `not-tested` indica evidencia insuficiente, bloqueo del entorno o hipótesis sin verificar. Decí qué prueba falta.
- `not-applicable` requiere justificar por qué el criterio queda fuera del caso.

Priorizá como **crítico** un bloqueo, pérdida de trabajo, resultado engañoso o exclusión de una vía necesaria. **Mayor** indica fricción relevante o incumplimiento verificable con alternativa disponible. **Menor** indica un defecto localizado sin impacto sustancial en la tarea. Separá la gravedad de la obligatoriedad de la regla.

Una falla crítica o de una regla obligatoria bloquea la aceptación. Si falta verificar un requisito, el dictamen queda pendiente salvo que ya esté bloqueado. Con los requisitos cubiertos, informá los hallazgos restantes. No promedies dimensiones ni asignes un puntaje global.

## 4. Compará y entregá

Para A/B mantené constantes brief, datos, perfiles y criterios. Ocultá la autoría cuando sea posible. Evaluá cada alternativa por separado antes de comparar. Si comparás prompts o modelos, registrá versión, condiciones y repeticiones disponibles. Una muestra describe esa salida. Si cambió el entorno, aislá la diferencia o dejá esa comparación pendiente.

Entregá en el idioma del pedido, en este orden:

1. Dictamen por tarea y motivo principal. En A/B indicá mejoras, regresiones, empates y evidencia faltante. Recomendá una opción sólo si la diferencia relevante está respaldada.
2. Cobertura de las ocho dimensiones con estados y referencias verificables a capturas, mediciones, rutas o pasos reproducibles. Mantené separados resultados medidos y juicio de diseño.
3. Hallazgos ordenados por gravedad. Para cada uno indicá caso, perfil, estado, regla o expectativa, observación, impacto, ajuste mínimo y prueba de aceptación.
4. Límites y próxima comprobación. Si se pide JSON, conservá los mismos campos y estados. No inventes enlaces, mediciones ni resultados.

**Ejemplo hipotético**. Al guardar una dirección aparece “Guardado”, pero al reabrir la misma ficha vuelve el valor anterior. Si el brief exige persistencia y se verificó el mismo registro, interacción y contenido fallan. Es crítico por confirmación engañosa. Volvé a probar tras guardar, salir y reabrir. Con sólo la captura del aviso, la persistencia queda `not-tested`.
