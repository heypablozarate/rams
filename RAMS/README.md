# RAMS en Elyx

Esta edición pública usa Geist y Geist Serif, como el catálogo web de RAMS.

Abrí el proyecto en Elyx y elegí [RAMS.elyx](RAMS.elyx). El canvas reúne los fundamentos y las 151 familias del catálogo activo, con sus 268 variantes distribuidas en diez categorías. Podés recorrer todo desde el mismo canvas o trabajar en un tablero por categoría.

| Ruta | Contenido |
| --- | --- |
| [foundations/](foundations/) | Color semántico, tipografía, densidad, layout, forma, elevación, movimiento, accesibilidad y marca. |
| [catalog/](catalog/) | Tableros con instancias de las 268 variantes. |
| [library/](library/) | Componentes fuente editables. Elegí la familia para cambiar sus capas y actualizar sus instancias. |
| [Introducción de RAMS](screens/rams-introduction.elyx) | Composiciones Sans y Serif editables, con los colores, el retrato y la barra de vidrio de la introducción web. |
| [Buscador de la documentación](screens/documentation-search.elyx) | Inicio, sin resultados, Typography y lista desplazada a Components en escritorio y Compact. Incluye una muestra Wide a 320 px con texto al 200 %. |
| [states/index.elyx](states/index.elyx) | 1.603 estados visuales adicionales al estado inicial en 151 tableros por familia. |
| [responsive/](responsive/) | 19 comparaciones entre Compact a 390 px y Wide a 1180 px. |
| [tokens/](tokens/) | Valores y roles compartidos. El contexto `theme=dark` cambia la paleta de los tableros. |

El catálogo parte de las muestras del código local de RAMS. El navegador resolvió sus estilos y estados antes de trasladarlos a capas editables. Los iconos, gráficos vectoriales y fotografías se pueden sustituir como recursos. Los estilos dependientes de CSS, el comportamiento de los controles y las transiciones se representan mediante composiciones y estados visuales.

En los tableros de la introducción se usa el perfil público de fuentes del proyecto. La variante Serif usa el peso Regular de Geist Serif incluido. La barra de vidrio se muestra como una capa editable. Su posición fija y el diseño responsivo se implementan en la versión web.

## Estados visuales

Abrí `states/index.elyx` para ubicar el tablero de cada familia. Cada variante empieza por una instancia de su composición inicial y presenta sus cambios visuales en capas editables. El contexto claro u oscuro se aplica a las mismas muestras.

El atlas agrupa por apariencia los recorridos que llegan al mismo resultado. Las transiciones continuas y los valores libres se muestran en fases y límites verificables. Las dependencias externas siguen las condiciones de las muestras del catálogo. [Registro de cobertura por variante](states/coverage.json)

## Layout y tokens

Las filas, columnas y grillas regulares del catálogo y el atlas usan stacks. En los grupos internos, `.auto` ajusta los marcos al contenido y `100%` ocupa la medida disponible del contenedor. Los controles flotantes conservan su anclaje cuando el diseño lo requiere. El flujo principal y las capas flotantes se pueden editar por separado.

`tokens/layout-roles.elyx` se genera desde `../tokens.json` con `node scripts/sync-layout-tokens.mjs` desde el proyecto Elyx. Incluye la tipografía Geist por rol y ancho de referencia, las alturas de controles por densidad, los espacios de superficies y menús, la selección, el foco y las dimensiones de Command y OTP. Los colores y las formas compartidas se reutilizan desde `tokens/colors.elyx` y `tokens/metrics.elyx`. `node scripts/sync-layout-tokens.mjs --check` verifica la sincronización de los roles generados.

### Medidas que conserva Elyx

| Medida o coordenada | Motivo |
| --- | --- |
| Origen de los tableros y medidas de las muestras a 390, 828, 860 y 1180 px | Determinan la referencia de cada composición y permiten comparar estados y densidades. |
| Anclajes de portales, indicadores de gráficos y controles sobre una pista | Su posición expresa el anclaje, el dato o el estado. Incluye los resultados flotantes, el punto de un slider y los anillos que rodean al control. |
| Desplazamiento de carruseles, recortes, máscaras y superposiciones de ilustraciones | Las capas representan una posición o fase concreta. La geometría conserva qué partes se ven y cuáles quedan fuera de cuadro. |
| Caja de texto con recorte, fragmentos de línea de base y pesos de referencia | Algunas capturas reproducen la composición tipográfica del navegador. Los fragmentos se pueden unificar cuando el texto y los estilos de origen permiten reconstruir el párrafo. |
| Ajustes ópticos, proporciones de ilustraciones y distancias exclusivas de una muestra | Se editan donde se usan. Una coincidencia de píxeles puede corresponder a funciones distintas en RAMS. |

Los tamaños que la web calcula con el ancho del viewport o con `em` usan el valor de su perfil de captura en Elyx. Para agregar un perfil, comprobá el rol y la densidad en `../src/baseline/density.css` y en los estilos del componente.

## Tipografía

Las fuentes Geist y Geist Serif están incluidas en `resources/fonts/` con su licencia SIL Open Font License. Las muestras de código usan la fuente de sistema Menlo. Elyx elige los estilos nombrados del archivo. Los pesos intermedios de CSS conservan su valor de referencia en los metadatos de las capas cuando la muestra usa el estilo nombrado más cercano. Los tableros comparativos fijan el tamaño que el navegador resolvió a cada ancho.

[Licencia de Geist](resources/fonts/OFL.txt) · [Licencia de RAMS](../public/rams-source/LICENSE) · [Avisos de atribución](../public/rams-source/NOTICE.md)

## Referencias

Al compilar el catálogo se genera `../public/components.json`. Los valores proceden de `../tokens.json`, `../public/design-system.json` y `../public/motion.json`. Los cambios del canvas se guardan en los archivos Elyx. La implementación web se mantiene en el proyecto padre.
