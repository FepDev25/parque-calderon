# Estado del diorama

## Fase 1 · primera versión del 24 de noviembre de 2026

El visor utiliza Vite, módulos JavaScript y Three.js. La escena genera edificios, ventanas, cubiertas, cúpulas, tracerías, vegetación, estatua y peatones a partir de código. Agrupa las repeticiones por malla, material e identificador de selección. La proyección y el generador pseudoaleatorio se comparten con las pruebas.

El área principal incluye el parque con trazado radial, la Catedral Nueva, El Sagrario, el Seminario San Luis, Santa Ana, el entorno floral y frentes históricos basados en parcelas. El reloj, la iluminación diurna y nocturna, la pausa, las velocidades 1×/2×/5×, los tres ambientes y las dos calidades son operativos. Los 56 peatones transitan una red de caminos con paso fijo de 1/24 s. La interfaz permite seleccionar cuatro lugares desde el catálogo o la escena y recuperar el encuadre inicial.

## Revisión visual

Se ejecutó Chromium local. La primera revisión detectó superposición de título y cúpulas, poca articulación lateral y parcelas descartadas por su centroide. Se recompuso la vista, se recortaron los polígonos en los límites y se revisaron las bóvedas, las linternas, los nervios de las cúpulas y los remates de las torres frente a las fotografías.

## Arranque y pruebas

```sh
npm ci
npm run dev -- --host 127.0.0.1
npm test
npm run build
npm run test:browser
```

La última orden requiere Chromium local y arranca un servidor temporal. La suite unitaria cubre transformación y posición geográfica, repetibilidad de semillas, avance del reloj y permanencia de peatones en el grafo.

## Fase 2 · fidelidad arquitectónica

Se contrastaron las fachadas y cubiertas con fotografías y con la documentación de Gatto Sobral recopilada por Paola Preti. El catálogo actual incluye ocho lugares. Cada frente nuevo tiene geometría propia y una cámara orientada a sus rasgos reconocibles. [Referencias y alcance](REFERENCES.md).

| Lugar | Cambios y captura |
| --- | --- |
| Catedral Nueva | Cabecera redondeada, ventanas del ábside, relieves en las puertas y teja procedimental según el faldón. [Detalle](screenshots/catedral.png) |
| El Sagrario | Portada sobre Sucre con rosetón, campanario lateral perforado en dos cuerpos, naves escalonadas, atrio y rejas. [Detalle](screenshots/vieja.png) |
| Seminario San Luis | Dos patios, galerías de madera, arcadas abiertas y terraza hacia Benigno Malo. [Detalle](screenshots/seminario.png) |
| Palacio Municipal | Torre con parasoles, paño acristalado y cuerpo de mármol elevados sobre el portal. [Detalle](screenshots/municipio.png) |
| Corte Provincial | Parcela completa, acceso diagonal, pilastras y dos volúmenes de cubierta diferenciados. [Detalle](screenshots/corte.png) |
| Gobernación y Casa del Parque | Portal con balcón de banderas en Bolívar y fachada ocre con balcones en la esquina de Luis Cordero. [Gobernación](screenshots/gobernacion.png) · [Casa del Parque](screenshots/casa.png) |
| Parque Calderón | Monumento arrodillado con bandera y reja, ocho araucarias, palmeras, pileta, glorieta, doble farol y caminos secundarios curvos. [Detalle](screenshots/parque.png) |

Durante la revisión en Chromium se corrigieron la oclusión del Palacio Municipal por la catedral, el recorte de la Corte, el relieve del portal del Seminario y la iluminación nocturna de los hitos. La galería se regeneró con la escena revisada. Seis pruebas unitarias cubren también el nuevo recorte. La prueba de navegador recorre las ocho fichas y verifica la selección directa sobre los nuevos frentes.

### Verificación de la escena revisada

Se ejecutaron `npm test`, `npm run build`, `BROWSER_GPU=native npm run test:browser` y `npm run test:performance`. La compilación conserva el aviso sobre el tamaño del paquete que contiene Three.js. Se guardaron trece capturas de Chromium. La verificación incluyó la vista contraria, inspección de fachadas, lluvia, noche y viewport móvil.

En Chromium 158.0.8127.36, con la Intel Iris Xe (Mesa, ANGLE/OpenGL ES 3.2) y viewport de 1920 × 1080, la escena de Fase 2 registró 60,0 FPS en la Catedral Nueva, 59,8 en la vista general, 60,0 durante la órbita y 59,7 con lluvia en calidad alta. En baja se observaron 59,8 FPS en la vista general y 60,0 en órbita. Se tomaron 240 intervalos por escenario después de 20 de calentamiento. El percentil 95 fue de 17 ms en los seis casos.

## Prioridades siguientes

- Afinar alturas y vanos si se dispone de levantamientos o referencias fechadas adicionales. Las casas secundarias, el mobiliario y los puestos de flores conservan proporciones interpretativas.
- Desarrollar la Fase 3 con destinos peatonales, evitación, circulación validada y ediciones reversibles.
- Ampliar las mediciones a otras GPU y comprobar dispositivos táctiles reales.

## Galería verificada

| Vista | Captura |
| --- | --- |
| Parque y catedral de día | [Vista general](screenshots/hero.png) |
| Bóvedas, torres y cúpulas | [Catedral Nueva](screenshots/catedral.png) |
| Cambio de ángulo | [Vista desde el otro costado](screenshots/reverso.png) |
| Alumbrado nocturno | [Noche](screenshots/noche.png) |
| Precipitación y pavimento húmedo | [Lluvia](screenshots/lluvia.png) |
| Encuadre vertical | [Móvil, 390 × 844](screenshots/movil.png) |

La prueba de navegador comprobó el marcador de la catedral, catálogo, pausa, velocidad, hora, clima, resolución, zoom, rotación, reinicio y selección de El Sagrario en un viewport móvil. No registró errores de consola ni excepciones de página. El navegador conectado por MCP estaba desconectado durante la investigación inicial. Las verificaciones y las imágenes proceden de Chromium controlado por Playwright.

La prueba en software usó Chromium 158 y SwiftShader, con viewport de 1360 × 840 y simulación activa. En 25 cuadros de calidad baja la media pasó de 634,5 a 239,2 ms/cuadro tras reducir geometría, sustituir materiales, reducir resolución y reutilizar color y profundidad de la arquitectura cuando la cámara permanece quieta. Esta ejecución sigue siendo lenta sin aceleración gráfica.

La producción se compila con éxito. Vite informa de un paquete JavaScript superior a 500 kB sin comprimir, que incluye el motor 3D.

## Medición de referencia en GPU física · Fase 1

`npm run test:performance` abre Chromium con ventana y arranca un servidor temporal. Ejecución con Chromium 158.0.8127.36, ANGLE sobre OpenGL ES 3.2, Mesa Intel Iris Xe Graphics (RPL-P), viewport de 1920 × 1080 y simulación activa. Se midieron intervalos de `requestAnimationFrame` durante 260 cuadros por escenario, descartando los 20 iniciales. La prueba también seleccionó la catedral directamente sobre la geometría y comprobó su ficha.

| Escenario | FPS observados | Percentil 95 del intervalo |
| --- | ---: | ---: |
| Alta, inspección de la Catedral Nueva | 59,5 | 17 ms |
| Alta, vista general | 59,8 | 17 ms |
| Alta, cámara en órbita | 60,0 | 17 ms |
| Alta, lluvia | 60,0 | 17 ms |
| Baja, vista general | 60,0 | 17 ms |
| Baja, cámara en órbita | 60,0 | 17 ms |

Las muestras reflejan la cadencia de presentación en ese equipo. Quedan pendientes pruebas térmicas prolongadas y mediciones en teléfonos físicos.

## Fase 3 · ciudad viva · 24 de noviembre de 2026

- Los 56 peatones eligen destinos en los senderos cartografiados, buscan rutas A*, caminan con separación lateral, adaptan el paso a quien va delante y descansan al llegar. El paso de las piernas depende de la distancia recorrida.
- La red vehicular tiene 16 tramos dirigidos, cuatro entradas y cinco salidas. Autos y taxis amarillos comparten geometría procedural instanciada. Los vehículos mantienen distancia, frenan antes de los cruces y reservan el giro hasta despejar la esquina. La semilla, las entradas y el paso fijo de 1/24 s permiten reproducir recorridos. El inicio adelanta un minuto de tráfico para poblar el sector.
- **Movilidad** muestra el plano de la red, vehículos presentes, vehículos en espera (menos de 0,35 m/s fuera de un giro) y peatones en marcha. Permite enfocar Benigno Malo, graduar la entrada y restringir el tramo entre Bolívar y Sucre. Las rutas cambian inmediatamente y las barreras aparecen después del último vehículo comprometido. Deshacer y restaurar modifican los ajustes sin retirar agentes de la escena.
- El cielo, la lluvia y el pavimento húmedo cambian gradualmente. En alta calidad el follaje oscila más durante la lluvia y el tránsito reduce su velocidad de crucero. La calidad baja conserva las copas estáticas para reutilizar el render arquitectónico.
- En la primera captura, el panel tapaba la plaza. Se trasladó al lateral en escritorio y se añadió una cámara para ver la calzada frente a la Catedral Nueva. [Vista general con movilidad](screenshots/movilidad.png) · [Inspección de Benigno Malo](screenshots/benigno-malo.png).
- Las decisiones de circulación y las fuentes están en [Referencias](REFERENCES.md). El escenario utiliza un carril por tramo, semáforos y reservas para resolver la prioridad, y peatones circunscritos a los caminos del parque. Quedan pendientes la calibración con aforos y señalización de campo y las pruebas en teléfonos físicos.

Verificación reproducible desde la raíz con Node.js y Chromium local:

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
BROWSER_GPU=native npm run test:browser
npm run test:performance
```

Pasaron 11 pruebas, incluidas separación en hora de mayor demanda, exclusión mutua en intersecciones, desvío al restringir Benigno Malo, recuperación de rutas al reabrir, repetibilidad del tráfico y llegada de peatones. Chromium completó la prueba de escritorio y móvil emulado sin excepciones ni errores de consola. Se inspeccionaron el plano, la vista de la calle, la lluvia y el encuadre móvil. La compilación de producción conservó la advertencia de tamaño del paquete que contiene Three.js.

Con Chromium 158 y Mesa Intel Iris Xe (RPL-P) a 1920 × 1080, la cadencia media fue 59,5 FPS en vista general alta, 59,8 en órbita alta y 60,0 en detalle, lluvia y las dos vistas de calidad baja. Cada escenario midió 240 intervalos tras descartar 20 de calentamiento. El percentil 95 fue 17 ms en los seis casos. La siguiente fase prioriza accesibilidad y rendimiento en dispositivos físicos de menor potencia.

## Ajuste entre las fases 3 y 4 · veredas y acceso a la Catedral Nueva

- Se generaron calzadas de adoquín y veredas elevadas con bordillos a partir de los ejes de las calles. En Benigno Malo y Sucre, la baldosa roja envuelve la esquina curva de la catedral. Se ajustaron los pasos peatonales próximos a la esquina y se limitaron los caminos y las rutas peatonales del parque al lado interior del bordillo.
- Los tres pórticos de Benigno Malo incorporan bóvedas, arquivoltas y puertas retiradas hacia el interior. Los escalones están junto a las puertas. Un vano lateral conecta el pórtico sur con Sucre.
- Se contrastaron las capturas de agosto de 2022, la panorámica navegable y una fotografía de agosto de 2023. Las cotas son aproximadas. Quedan por verificar el acabado posterior de la vereda de la catedral y el encuentro con Santa Ana. La simulación de peatones sigue dentro del parque. [Referencias del ajuste](REFERENCES.md#veredas-y-pórticos-de-la-catedral-nueva).
- La vista de Movilidad permite acercarse a Benigno Malo. El registro de Chromium incluye un [detalle del pórtico](screenshots/portico-catedral.png), un [detalle de la esquina](screenshots/esquina-catedral.png) y el [frente completo desde el parque](screenshots/benigno-malo.png).

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
BROWSER_GPU=native npm run test:browser
npm run test:performance
```

Pasaron 14 pruebas unitarias. Las nuevas comprobaciones verifican la continuidad del pavimento rojo, el espacio libre para los vehículos en los giros, los límites de la red peatonal y la profundidad de los arcos mediante rayos sobre la geometría. Vite conserva su aviso de tamaño del paquete que incluye Three.js.

La prueba de navegador pasó en escritorio y móvil emulado, con inspección visual del adoquín y las veredas, órbita, noche y lluvia. En Chromium 158.0.8127.36, Mesa Intel Iris Xe (RPL-P) y viewport de 1920 × 1080, se observaron 59,8 FPS en la vista general en alta y 60,0 FPS en el detalle de la catedral, la órbita, la lluvia y las dos vistas en baja. El percentil 95 fue de 17 ms en los seis casos, medido en 240 intervalos por vista tras 20 de calentamiento.

## Veredas en todo el recorte · revisión por calle

Se recorrieron Benigno Malo, Simón Bolívar, Mariscal Sucre, Luis Cordero y Padre Aguirre en Browse, incluidos los tramos exteriores visibles. La Plaza de las Flores se revisó desde Sucre y desde la continuación peatonal de Padre Aguirre. Para Santa Ana se contrastó una fotografía a nivel de peatón. Las fotos de la obra municipal de 2026 guiaron la vereda interior del parque. [Recorrido, fechas y decisiones de modelado](REFERENCES.md#recorrido-de-las-veredas-del-sector).

- Se ajustaron los anchos y el acabado de las veredas por frente, los bordillos, los bordes amarillos de las calzadas y los pasos cebra. Las esquinas mantienen su continuidad geométrica. [Bolívar y Luis Cordero](screenshots/veredas-bolivar-cordero.png).
- En Sucre se modelaron el dibujo semicircular de travertino, la andesita y las bandas podotáctiles del parque. En el lado municipal se añadieron la fila de alcorques arbolados, los setos bajos y los bolardos. El lado de la Corte incluye la anteplaza elevada, un árbol y bancas. [Sucre](screenshots/veredas-sucre.png).
- En Flores, el pavimento gris con incrustaciones claras continúa por debajo de los puestos y hacia el tramo peatonal. El borde casi a nivel conserva los bolardos de piedra y se añadieron dos alcorques. Santa Ana quedó como un paso continuo de piedra con macetas junto a la catedral. Se incorporaron los árboles junto a la reja de El Sagrario y una jardinera en Luis Cordero al norte de Bolívar. [Plaza de las Flores](screenshots/veredas-flores.png).

Los materiales y la vegetación se generan proceduralmente. Las cotas y posiciones de cada planta son estimaciones. El acabado de los extremos visibles se prolonga a partir del tramo documentado. Los peatones simulados siguen en la red interior del parque, cuyo piso ahora queda a nivel con sus andenes.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
BROWSER_GPU=native npm run test:browser
npm run test:performance
```

La suite tiene 15 pruebas. La nueva comprueba que los tramos revisados tengan superficies diferenciadas, los cruces queden dentro de las calzadas y el borde de Flores tenga un desnivel menor que las otras veredas.

Se inspeccionó también [el pavimento y las macetas de Santa Ana a altura de peatón](screenshots/veredas-santa-ana.png) con una cámara de inspección. La escena de producción conserva el encuadre habitual de la maqueta.

Con Chromium 158.0.8127.36 y Mesa Intel Iris Xe (RPL-P) a 1920 × 1080, la última medición obtuvo 59,8 FPS en vista general alta y 60,0 FPS en el detalle, la órbita, la lluvia y las dos vistas de calidad baja. El percentil 95 fue de 17 ms en todos los casos, con 240 intervalos medidos tras 20 de calentamiento en cada escenario. Los planos bajos del pavimento reciben las sombras de los edificios y los árboles y se excluyeron del cálculo de sombras como emisores.

Pasaron las 15 pruebas, la compilación y la revisión final en Chromium de escritorio y móvil emulado. La revisión verificó selección de hitos, órbita, movilidad, noche y lluvia. Vite mantiene el aviso de tamaño del paquete que incluye Three.js.

## Pulido por cuadras · Palacio Municipal

Se compararon los frentes de Sucre, Benigno Malo y Luis Cordero con panorámicas y con el alzado fotográfico y las plantas de Paola Preti. Se reconstruyeron los cinco cuerpos del Palacio Municipal, los pórticos, la torre, el patio con graderío y el acceso lateral. BanEcuador y los dos frentes inmediatos en Luis Cordero tienen volúmenes y fachadas propios. Los árboles se posicionan desde el bordillo. Las bases, la vegetación y el ancho peatonal pasan comprobaciones de separación de las fachadas. El plano de la interfaz usa las huellas interpretadas para esta cuadra.

[Comparación por ángulos y referencias](REFERENCES.md#cuadra-del-palacio-municipal) · [Antes](screenshots/municipio-antes.png) · [Después](screenshots/municipio.png). Se trabajó en el recorte existente, con proporciones interpretativas hacia el límite de exposición de Presidente Córdova.

La validación del Palacio Municipal pasó en Chromium de escritorio y móvil emulado, además de las pruebas de geometría y compilación. En la medición de Chromium 158 con Mesa Intel Iris Xe a 1920 × 1080 se observaron 59,8 FPS en vista general alta y 60,0 FPS en los otros cinco escenarios. El percentil 95 fue de 17 ms. Se midieron 240 intervalos por vista después de 20 de calentamiento.

## Pulido por cuadras · Casa del Parque y Catedral Vieja

Se reconstruyó el frente de Luis Cordero entre Bolívar y Sucre con referencias de calle y el levantamiento fotográfico universitario. La Casa del Parque tiene un soportal profundo hacia Luis Cordero y accesos cercanos al frente de Bolívar. La Casa de los Canónigos recuperó su fachada blanca con pórtico, marcos azul grisáceo y balcón. El atrio cercado, la vereda exterior rojiza, los alcorques, la puerta y los escalones de El Sagrario se ajustaron en ambos lados de la esquina. La antigua Casa Vinueza recibió una fachada propia en Sucre.

[Comparación con las referencias](REFERENCES.md#frente-oriental-de-luis-cordero) · [Tramo completo](screenshots/cordero-tramo.png). Los anchos y las alturas son aproximados. Los modelos sólo abarcan el recorte de exposición existente.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
BROWSER_GPU=native npm run test:browser
npm run test:performance
```

Pasaron 18 pruebas, incluida la comprobación de que los soportales tienen profundidad libre y la reja separa la vereda del atrio en ambos lados. Vite compiló la producción y Chromium completó la revisión de escritorio y móvil emulado. Se inspeccionaron el tramo completo, las dos galerías y la esquina de la catedral en capturas de la escena.

En la escena final, Chromium 158.0.8127.36 con Mesa Intel Iris Xe y viewport de 1920 × 1080 registró 59,3 FPS en la vista general de calidad alta y 60,0 FPS en las otras cinco vistas del guion de rendimiento. El percentil 95 fue de 17 ms en cada caso. Vite conserva su aviso de tamaño del paquete que contiene Three.js.

### Revisión del acceso de El Sagrario por Luis Cordero

El primer pase dejó el volumen del campanario demasiado cerca de la calzada y prolongó la arcada sobre parte del muro con ventanas. Se corrigió con el panorama del 750 Luis Cordero aportado por el usuario y dos panoramas contiguos recorridos en Browse. El portal tiene puerta roja de arco rebajado, columnas con volutas y contrafuertes inclinados. Su eje coincide con la abertura de la reja, con un cambio de nivel corto entre la vereda y el atrio. Se rehízo el campanario, se ajustó el final de la arcada blanca y se completó el frente con ventanas, macetas, farol y alcorques. La ficha de Catedral Vieja encuadra ahora el acceso que mira al parque.

[Entrada desde la calle](screenshots/sagrario-entrada.png) · [Campanario](screenshots/sagrario-campanario.png) · [Esquina con Sucre](screenshots/cordero-atrio.png) · [Fuentes y estimaciones](REFERENCES.md#frente-oriental-de-luis-cordero).

Pasaron las 19 pruebas, incluida la comprobación de la abertura de la reja, el retiro de la puerta y el paso libre entre los alcorques y el atrio. También pasaron `npm run build` y `BROWSER_GPU=native npm run test:browser` en escritorio y móvil emulado. Con `npm run test:performance`, Chromium 158 con Mesa Intel Iris Xe a 1920 × 1080 registró 59,8 FPS en la vista general de calidad alta y 60,0 FPS en las otras cinco vistas. El percentil 95 fue de 17 ms.

## Pulido por cuadras · Gobernación del Azuay

Se reconstruyó el frente norte de Simón Bolívar entre Benigno Malo y Luis Cordero y la parte visible de ambos costados. La Gobernación tiene un soportal de siete arcos sobre un zócalo de piedra, una escalera y una rampa independientes, un balcón con la inscripción en relieve y una galería de celosías hacia Luis Cordero. Los cuatro frentes vecinos tienen ritmos de arcos, ventanería y balcones propios. El Pasaje Hortensia Mata tiene profundidad detrás del arco central. La vereda rojiza pasa al pie de las plataformas de piedra y continúa en las esquinas. Las cinco plantas interpretadas se usan también en el plano.

[Antes](screenshots/gobernacion-antes.png) · [Esquina actual](screenshots/gobernacion-esquina.png) · [Cuadra completa](screenshots/gobernacion-cuadra.png) · [Recorrido de referencia](REFERENCES.md#cuadra-de-la-gobernación-del-azuay).

Las cotas y las cubiertas posteriores se estimaron dentro del recorte existente. Pasaron `npm test` con 20 pruebas y `npm run build`. Las comprobaciones de geometría verifican el desnivel por los peldaños, la pendiente libre de la rampa, la profundidad del Pasaje y la continuidad de la vereda fuera de la calzada.

`BROWSER_GPU=native npm run test:browser` pasó en Chromium de escritorio y móvil emulado, incluida la selección del hito. En `npm run test:performance`, Chromium 158 con Mesa Intel Iris Xe a 1920 × 1080 registró de 39,4 a 42,4 FPS en los cuatro escenarios de calidad alta y de 51,6 a 57,0 FPS en los dos de calidad baja. El percentil 95 osciló entre 22 y 117 ms en alta y entre 22 y 23 ms en baja.

### Corrección de los accesos de la Gobernación

Se giró el tramo de seis peldaños para que suba hacia el oeste, paralelo a Bolívar y adosado al zócalo. La rampa arranca a nivel de la vereda por Luis Cordero y sube hacia el interior, detrás del murete. Las aberturas de las dos fachadas comunican alrededor del pilar de esquina. El último tramo interior se interpretó a partir de las vistas de calle. La prueba de geometría comprueba el sentido de los peldaños, la entrada lateral libre y la progresión de altura de la rampa.

[Gradas desde Bolívar](screenshots/gobernacion-acceso.png) · [Rampa desde Luis Cordero](screenshots/gobernacion-rampa.png).

Pasaron las 20 pruebas de `npm test`, `npm run build` y `BROWSER_GPU=native npm run test:browser` en escritorio y móvil emulado. Se revisaron los accesos a nivel de calle desde ambos lados.

## Pulido por cuadras · Simón Bolívar junto al Seminario San Luis

Se reconstruyeron los frentes entre Benigno Malo y Padre Aguirre. El Seminario presenta vitrinas y puertas individuales sobre Bolívar, un cuerpo alto intermedio y el tramo de alero de madera que conecta con el anexo comercial. Los siete frentes de la acera opuesta tienen geometría propia, incluidos el torreón de Montesinos Arce, la Casa Sojos, la Casa de Loza y el edificio acristalado inmediato.

Se trazaron las dos veredas rojizas hasta las fachadas y se añadieron el adoquín diagonal, los bordillos curvos y los pasos marcados. El tablero se extendió hasta 21,5 m hacia el oeste alrededor de Bolívar para incluir el cruce de Padre Aguirre y el inicio de la siguiente cuadra. Las cubiertas y los fondos posteriores son estimados.

[A nivel de calle desde Benigno Malo](screenshots/bolivar-oeste-benigno.png) · [Esquina Montesinos Arce](screenshots/bolivar-oeste-montesinos.png) · [Casa de Loza](screenshots/bolivar-oeste-loza.png) · [Padre Aguirre](screenshots/bolivar-oeste-padre.png) · [Tramo completo](screenshots/bolivar-oeste-tramo.png) · [Referencias](REFERENCES.md#simón-bolívar-junto-al-seminario-san-luis).

Pasaron las 21 pruebas de `npm test`, `npm run build` y `BROWSER_GPU=native npm run test:browser` en escritorio y móvil emulado. La prueba nueva comprueba ambas veredas, su separación de la calzada y el paso de Bolívar por Padre Aguirre. En `npm run test:performance`, Chromium 158 con Mesa Intel Iris Xe a 1920 × 1080 registró 59,8 FPS en la vista general de calidad alta y 60,0 FPS en las otras cinco vistas, con un percentil 95 de 17 ms.

## Pulido por cuadras · Seminario San Luis

Se reconstruyó el conjunto entre Benigno Malo, Simón Bolívar, Padre Aguirre y Santa Ana a partir de las panorámicas de calle, la vista satelital y el levantamiento publicado por la Universidad de Cuenca. La vereda de Benigno Malo llega a la esquina de Bolívar y continúa con la misma baldosa diagonal bajo los quince arcos. Se añadieron bordillos curvos, rebaje peatonal, zócalos de piedra, puertas paneladas, bóvedas, faroles y carritos con sombrillas. El acceso principal abre el paso hasta el patio adoquinado.

El claustro occidental es más angosto, con cuatro parterres y una fuente central. Las galerías de madera recorren ambos patios. Las cubiertas de teja y la terraza del frente recuperaron la distribución vista en el satélite, con un desnivel diferenciado en los tres pabellones. El cuerpo intermedio comunica los patios. Hacia Bolívar y Santa Ana se abrieron accesos en los muros y en Padre Aguirre se añadieron la vereda exterior, la reja y el traspatio. El conjunto cabe en el recorte actual.

[Esquina de Bolívar](screenshots/san-luis-esquina.png) · [Vereda y soportal](screenshots/san-luis-frente.png) · [Acceso](screenshots/san-luis-acceso.png) · [Patios y cubiertas](screenshots/san-luis-patios.png) · [Santa Ana](screenshots/san-luis-santa-ana.png) · [Padre Aguirre](screenshots/san-luis-padre-aguirre.png) · [Referencias](REFERENCES.md#seminario-san-luis-y-sus-cuatro-frentes).

Las cotas del edificio, las pendientes de vereda y la distribución del mobiliario se estimaron de las vistas disponibles. Los interiores comerciales se representaron mediante sus puertas, vitrinas y umbrales.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
BROWSER_GPU=native npm run test:browser
npm run test:performance
```

Pasaron las 23 pruebas y la compilación. Las pruebas nuevas verifican que ambas franjas de vereda coinciden en nivel, que el rebaje llega a la calzada y que las aberturas de los patios y los accesos quedan libres. Chromium completó las pruebas en escritorio y móvil emulado. Se revisaron seis ángulos de la escena, incluidos los dos cruces, el pasaje y una vista cenital.

En `npm run test:performance`, Chromium 158.0.8127.36 con Mesa Intel Iris Xe a 1920 × 1080 registró 59,7–60,0 FPS en calidad alta y 59,3–60,0 FPS en baja, con un percentil 95 de 17 ms en los seis escenarios. Vite mantiene el aviso de tamaño del paquete que contiene Three.js.

### Fase 3 · Señalética y bolardos alrededor del Parque Calderón

- El recorrido en Google Maps cubrió las cuatro calles del parque, Plaza de las Flores y el cruce de Bolívar con Padre Aguirre. La maqueta incorpora los bolardos troncopiramidales del parque y del Municipio y ajusta los bolardos pétreos de Flores. Las hileras siguen las curvas del bordillo y respetan los accesos a las cebras y los postes.
- Se incorporaron semáforos vehiculares en seis cruces, placas de calle, señales de sentido único y estacionamiento, señal direccional, cartel de la Casa del Parque, gabinete, cámaras y registros de calzada. Padre Aguirre y Bolívar comparten un nodo del grafo vial. Los autos esperan antes del cruce y arrancan con luz verde. Las lentes comparten el estado del tráfico incluso en calidad baja.
- [Bolívar y Benigno Malo](screenshots/senaletica-bolivar-benigno.png) · [Sucre y Luis Cordero](screenshots/senaletica-sucre-cordero.png) · [Bolívar y Padre Aguirre](screenshots/senaletica-padre-aguirre.png) · [Plaza de las Flores](screenshots/senaletica-plaza-flores.png).
- Las panorámicas consultadas son de agosto de 2022. Las posiciones y los textos secundarios son interpretaciones visuales. Quedan por verificar en campo la configuración tras la reapertura de 2026 y los ciclos reales de los semáforos. Próxima prioridad de movilidad: extender el grafo peatonal a las cebras y revisar los accesos de vereda.
- Inicio con `npm run dev`. Verificación con `npm test` (25 pruebas), `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-signals-final BROWSER_GPU=native npm run test:browser`. La prueba de navegador pasó con GPU nativa, incluida la vista móvil emulada de 390 × 844. La compilación emite el aviso de Vite sobre un bloque JavaScript de más de 500 kB.
- `npm run test:performance` en Chromium 158, 1920 × 1080, ANGLE sobre Intel Iris Xe. En la corrida final se observaron 49,2 FPS en vista general de calidad alta, 56,4 FPS en lluvia y 56,2 FPS en vista general de calidad baja. La vista de detalle de la Catedral marcó 47,1 FPS. Durante la primera parte de la medición también se ejecutaba la prueba de navegador.

### Fase 3 · Inventario del interior del Parque Calderón

- Se alinearon las panorámicas y la vista satelital de Google Maps con las calles, la glorieta y los senderos OSM. La foto de noviembre de 2026 y las imágenes de reapertura complementaron el recorrido. [Plano, fuentes por sector y cotas interpretadas](PARK-LAYOUT.md).
- La maqueta tiene 14 canteros con contornos propios, 33 bancas individuales de listones, una banca alrededor de un árbol, 26 faroles, 12 papeleras, ocho araucarias, siete palmeras y grupos de setos, plantas de hoja gris, flores y rosetas. Se reconstruyó la pileta octogonal y se detallaron los apoyos, la cubierta escalonada y las gradas de la glorieta.
- La pileta se desplazó ligeramente dentro del mismo jardín para despejar la diagonal de Bolívar y Luis Cordero. La hilera de astas deja libre el eje sur. Una prueba verifica que los canteros y muebles mantengan libres los corredores peatonales del modelo.
- Se conservan las posiciones aproximadas de los troncos y el mobiliario visibles. Las especies, las piezas ocultas por copas y las posiciones posteriores a la reapertura que no aparecen en las fotos quedan por verificar. Próxima prioridad de movilidad: conectar los senderos secundarios y las cebras al grafo peatonal.
- Inicio con `npm run dev`. Verificación con `npm test` (26 pruebas), `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-park-browser BROWSER_GPU=native npm run test:browser`.
- Chromium 158 completó la prueba de escritorio y la vista móvil emulada. En `npm run test:performance`, a 1920 × 1080 con Intel Iris Xe, se observaron 59,5 FPS en vista general de calidad alta, 56 FPS en lluvia y 60 FPS en vista general de calidad baja.

### Fase 3 · Remodelación de Mariscal Sucre

- El frente antes esquemático entre Benigno Malo y Padre Aguirre ahora incluye el Salón del Pueblo con portales abiertos y miradores, el muro y las alas del Carmen, el Santuario Mariano y Plaza de las Flores. La Puerta Santa de la Catedral Nueva incorpora arquivoltas y hojas con herrajes. Se añadió selección del Salón y la Plaza desde Patrimonio y la escena.
- Se actualizaron el perfil de las veredas, el adoquín y las copas y alcorques del tramo municipal. El corte de la maqueta incluye ahora las primeras fachadas después de Padre Aguirre y llega por el este al frente del Teatro Sucre. Se mantienen los ejes y sentidos ya modelados. [Fuentes y capturas por parada](REFERENCES.md#recorrido-de-mariscal-sucre).
- Las alturas, fondos de los patios, cotas de vereda y puestos se interpretaron a partir de vistas fechadas. Queda por contrastar en campo la distribución actual de los puestos y el detalle de los interiores. Próxima prioridad de movilidad: conectar al grafo peatonal las veredas y cebras del corredor.
- Inicio con `npm run dev`. Verificación con `npm test` (27 pruebas), `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-sucre-browser BROWSER_GPU=native npm run test:browser`.
- Pasaron la selección por menú y por clic de ambos lugares nuevos, y las pruebas de noche, lluvia y móvil emulado. A 1920 × 1080, Chromium 158 con Intel Iris Xe registró 58,3 FPS en vista general de calidad alta, 55,8 FPS en órbita y 53,9 FPS en lluvia con `npm run test:performance`. Vite mantiene el aviso sobre el tamaño del bloque JavaScript.

### Fase 3 · Corrección de cámara en Sucre

- Se reprodujo el recorte al orbitar después de seleccionar el Salón del Pueblo o Plaza de las Flores. Sus presets dejaban la cámara ortográfica a 9,9 y 11,5 m del pivote. La distancia de cada preset se interpretaba como distancia de órbita y permitía que el plano cercano seccionara la base, las fachadas y las cúpulas. Las transiciones ahora interpolan el ángulo manteniendo un radio derivado de los límites del modelo. La rueda modifica el zoom y la interacción manual interrumpe el viaje.
- Se ajustaron los encuadres del Salón, de Flores y de la Catedral Vieja. Se limitaron los desplazamientos del pivote al volumen de la escena y se corrigieron dos argumentos de rotación que dejaban fuera del render las mesas de flores y la base de tres jardineras.
- Pasaron 28 pruebas con `npm test`, la compilación con `npm run build` y la prueba de Chromium con `SCREENSHOT_DIR=/tmp/cuenca-camera/final BROWSER_GPU=native npm run test:browser`. Se repitió la selección, la rueda y la órbita con transiciones activadas en 1920 × 1054. [Flores tras orbitar](screenshots/camara-flores-orbita.png) · [Salón tras orbitar](screenshots/camara-salon-orbita.png).

### Fase 3 · Remodelación de Padre Aguirre

- Se recorrieron las dos aceras entre Simón Bolívar y Mariscal Sucre en Browse. La cuadra incluye el voladizo y los ventanales de Dos Chorreras, el patio y el cuerpo bajo del Seminario, la entrada de Santa Ana, ocho volúmenes diferenciados de la acera occidental y el Edificio San Agustín. La ficha **Patrimonio → Padre Aguirre** encuadra el tramo.
- La Catedral tiene una fachada baja con puertas y rejas retraídas, ventanas de retícula y cornisa de ladrillo que gira hacia Sucre. El ábside se eleva detrás con ventanas altas, parapeto calado y pináculos. El ancho de la calzada varía por estación. Las aceras siguen los retiros de las fachadas y se rebaja el bordillo frente al garaje del Seminario. El pavimento peatonal continúa hacia Plaza de las Flores.
- [Cuadra completa](screenshots/padre-aguirre-cuadra.png) · [Planta](screenshots/padre-aguirre-planta.png) · [Ábside](screenshots/padre-aguirre-abside.png) · [Santa Ana](screenshots/padre-aguirre-pasaje.png) · [Desde Bolívar](screenshots/padre-aguirre-desde-bolivar.png) · [Desde Sucre](screenshots/padre-aguirre-desde-sucre.png) · [Fuentes del recorrido](REFERENCES.md#recorrido-de-padre-aguirre). Las vistas a altura de calle se tomaron con una cámara de inspección.
- Los anchos y las alturas son aproximaciones visuales. Quedan por verificar en campo las pendientes y los patios ocultos, y por conectar las aceras del corredor al grafo peatonal.
- Inicio con `npm run dev`. Pasaron las 30 pruebas de `npm test`, la compilación con `npm run build` y la prueba de escritorio y móvil emulado con `SCREENSHOT_DIR=/tmp/cuenca-aguirre-browser BROWSER_GPU=native npm run test:browser`. Se comprobó la selección de Padre Aguirre, la circulación vehicular y las vistas de noche y lluvia. Vite conserva el aviso de tamaño del bloque de Three.js.
- Con `npm run test:performance`, Chromium 158.0.8127.36 e Intel Iris Xe a 1920 × 1080 registraron 60 FPS en vista general y detalle de calidad alta, 59,8 FPS en órbita y 54,5 FPS en lluvia. Las dos vistas de calidad baja registraron 60 FPS. El percentil 95 fue de 17 ms en las vistas secas y 33 ms en lluvia.

### Fase 4 · Catálogo de Patrimonio

- El catálogo del sector modelado pasó de 11 a 32 fichas. Incluye seis calles, 21 edificios y cinco espacios públicos o monumentos. Se añadieron búsqueda por nombre y alias con o sin tildes, filtros, enlaces a lugares cercanos y regreso al resultado anterior. [Fuentes y alcance](REFERENCES.md#catálogo-de-patrimonio).
- Las calles se pueden seleccionar en el modelo mediante sus calzadas, veredas o, en Santa Ana, el pavimento del pasaje. Al seleccionar una calle en escena se usa el encuadre más cercano al clic. La Catedral Nueva, la Catedral Vieja y el Seminario San Luis tienen encuadres adicionales. Los 32 encuadres principales centran la geometría seleccionable de su lugar.
- [Calles del sector](screenshots/patrimonio-calles.png) · [Casa de los Canónigos](screenshots/patrimonio-canonigos.png) · [Bolívar hacia Padre Aguirre](screenshots/patrimonio-bolivar.png) · [Santa Ana](screenshots/patrimonio-santa-ana.png) · [Ficha móvil](screenshots/patrimonio-movil.png).
- Inicio con `npm run dev`. Pasaron las 33 pruebas de `npm test`, la compilación con `npm run build` y la revisión con `SCREENSHOT_DIR=/tmp/cuenca-patrimonio-final BROWSER_GPU=native npm run test:browser`. Chromium comprobó búsqueda, filtros, teclado, selección en escena, encuadres y móvil a 390 × 844. Vite conserva el aviso sobre el tamaño del bloque JavaScript.
- Con `npm run test:performance`, Chromium 158.0.8127.36 e Intel Iris Xe a 1920 × 1080 registraron 54,8 FPS en vista general de calidad alta, 59,3 en el detalle de la Catedral, 55,4 en órbita y 50,9 en lluvia. Las vistas de calidad baja registraron 57,6 y 57,8 FPS. El percentil 95 fue de 17 a 33 ms.
- El Teatro Sucre se puede inspeccionar desde su frente modelado. Las calles y los edificios fuera del tablero quedan fuera del catálogo. Los siguientes hitos requieren huellas y geometría fieles antes de incorporarse.

## Revisión posfase 3 · Plaza de las Flores y El Carmen

- El recorrido del 25 de noviembre de 2026 en Browse cubrió la plaza desde Sucre, el cruce de Padre Aguirre, el costado del templo y la vista satelital de la manzana. [Fuentes, fechas y alcance](REFERENCES.md#plaza-de-las-flores-y-santuario-del-carmen).
- Se corrigió la planta del atrio y la distribución de los toldos, las jardineras, los árboles y el pavimento. El centro queda libre hacia la iglesia y el pavimento continúa por el tramo peatonal de Padre Aguirre. Se detallaron los frentes de la cuadra occidental y el ala baja del convento.
- El Santuario Mariano ahora incorpora los dos campanarios abiertos, la portada y puerta con profundidad, el perfil quebrado, el costado de Padre Aguirre y la nave hasta su cierre posterior. El recorte suroccidental rodea la nave completa e incluye el patio angosto y el claustro con su fuente. El plano en pantalla abarca el nuevo recorte.
- En Patrimonio hay dos encuadres de la plaza y tres del santuario. Las posiciones de los puestos y las proporciones de detalle son aproximadas. El inventario conserva fotos de 2015 y 2022 como referencias fechadas. El interior de la iglesia queda fuera del alcance de esta ronda.
- Comandos de revisión `npm run dev`, `npm test`, `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-flores-smoke npm run test:browser`. Las pruebas verifican el acceso libre, la continuidad peatonal, el retranqueo de los vanos, los dos campanarios y la cubierta al fondo. La prueba de caudal mide ocho minutos después del arranque para incluir el cambio de longitud de los recorridos tras ampliar la base.
- Capturas del simulador en Chromium. [Atrio desde Padre Aguirre](screenshots/flores-atrio-remapeado.png) · [Portada del Carmen](screenshots/carmen-nueva-portada.png) · [Cubiertas y claustro](screenshots/carmen-cubierta-claustro.png).
- Verificación final. Pasaron las 35 pruebas de Node, la compilación de producción y la suite de Playwright en Chromium 158. Se comprobaron la selección por clic, los encuadres, la órbita, el zoom, la vista móvil, la noche y la lluvia. La muestra de 25 cuadros en calidad baja a 1360 × 840 registró 663 ms por cuadro con SwiftShader. La muestra corresponde a renderizado por software.

## Revisión posfase 3 · Catedral Nueva

- Revisión de Benigno Malo, Sucre y Padre Aguirre en Street View, del costado Santa Ana desde su entrada occidental y una fotografía del pasaje, y del techo desde satélite y la terraza. Se cotejaron la planta y los alzados con el estudio de Simón Andrés Calle G. [Referencias y cobertura](REFERENCES.md#revisión-exterior-de-la-catedral-nueva).
- Se modelaron las seis cúpulas de la nave en la secuencia correcta y la semicúpula del ábside. Se diferenciaron los dos tambores con óculos y el central con vanos altos. Los dos niveles de bóvedas siguen seis tramos, con cornisas curvas, grupos de ventanas y pináculos.
- En Benigno Malo se abrieron los vanos superiores de ambas torres y el paso entre vestíbulos. Se rehízo la tracería principal y se añadieron relieves. En Sucre se corrigieron la Puerta Santa y su eje con el rosetón. En Santa Ana se modeló el arco ciego y el encuentro con el tramo posterior. En Padre Aguirre se ajustaron las ventanas altas, el giro de la cornisa y la curva de la cubierta del ábside.
- En Patrimonio se verificaron seis encuadres. [Benigno Malo](screenshots/catedral-revision-benigno.png) · [Sucre](screenshots/catedral-revision-sucre.png) · [Padre Aguirre](screenshots/catedral-revision-aguirre.png) · [Santa Ana](screenshots/catedral-revision-santa-ana.png) · [Cubiertas](screenshots/catedral-revision-cubierta.png).
- Pasaron `npm test` (36 pruebas), `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-catedral/smoke BROWSER_GPU=native npm run test:browser`. La suite completa corrió en Chromium 158.0.8127.36 con ANGLE/OpenGL. La muestra de 25 cuadros en calidad baja a 1360 × 840 registró 19,1 ms por cuadro. Para iniciar el simulador se usa `npm run dev`.

## Propuesta · Vida cotidiana alrededor del Parque Calderón

- La [hoja de ruta](VIDA-COTIDIANA.md) reúne las fuentes consultadas el 25 de noviembre de 2026, las escenas por lugar y los criterios de revisión. Propone comenzar con nuevos peatones procedurales y acciones en puntos reconocibles, incorporar el bus panorámico y luego extender los recorridos peatonales hasta los puestos y la parada. Esta ronda fue de investigación y diseño.

## Próxima gran implementación · Peatones y escenas de calle

- Se acordó un [elenco de 32 perfiles](VIDA-COTIDIANA.md#elenco-aprobado). El [plan de sesiones](VIDA-COTIDIANA.md#propuesta-de-sesiones) comienza con cuerpos, prendas y animación dentro del parque, y sigue con la compra de espumillas, el corredor hasta Plaza de las Flores, el resto del elenco y la revisión visual y de rendimiento.
- La base actual son 56 agentes con rutas dentro del parque. El trabajo pendiente incluye destinos fuera del parque, coordinación de los cruces, compras y ocupación de muebles. El bus y el embarque siguen en la hoja de ruta.
- Para retomar, iniciar con `npm run dev`. Comprobar cada corte con `npm test`, `npm run build` y `BROWSER_GPU=native npm run test:browser`. Medir la base y los cortes de renderizado con `npm run test:performance`. Se actualizó la documentación de alcance y planificación.

### Sesiones 1 y 2 · Peatones procedurales y primera compra

- Los 56 paseantes del parque usan cuerpos articulados, ropa y objetos procedurales. La primera selección incluye tres combinaciones de sombrero, macana y pollera, junto a ropa contemporánea de jóvenes, adultos y mayores. La animación usa zancadas ligadas al desplazamiento, giros, bastón, fundas y mochilas. Los modelos se dibujan por instancias y la vista general simplifica la articulación.
- La escena de espumillas funciona en una acera de Sucre junto a la Catedral Nueva. Dos clientes pueden coincidir. El segundo espera, el charol consume un cono por entrega y el comprador sale con el cono visible. Los encuentros usan el paso fijo y los controles de tiempo del simulador. El charol se repone automáticamente al agotar su contenido. El contador suma los personajes activos de la escena a los 56 del parque.
- En **Patrimonio → Parque Calderón → Paseantes** y **Patrimonio → Benigno Malo → Espumillas** se puede acercar la cámara. [Paseantes](screenshots/peatones-parque.png) · [Entrega de espumilla](screenshots/espumillas-entrega.png) · [Referencias y aproximaciones](REFERENCES.md#peatones-y-espumillas).
- Pasaron `npm test` (39 pruebas), `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-peatones-verificado BROWSER_GPU=native npm run test:browser`. La prueba de navegador cubrió dos entregas, pausa, 5×, órbita, noche, lluvia y el encuadre móvil de 390 × 844. Vite conserva el aviso de tamaño del paquete JavaScript.
- Se ejecutó `npm run test:performance` en Chromium 158.0.8127.36, 1920 × 1080, con Intel Iris Xe y ANGLE/OpenGL. La base registró 52,7 FPS en la vista general alta y 55,3 en baja. La corrida final registró 22,3 y 48,5 FPS en esos encuadres. La calidad alta mostró variaciones amplias entre corridas. En una comparación consecutiva de 150 cuadros por muestra con el mismo código, desactivando temporalmente el dibujo de peatones, se midieron 44,0 FPS con peatones y 49,2 al omitir su dibujo en alta. En baja fueron 53,4 y 53,6 FPS. La comparación se hizo con un servidor de prueba temporal.
- El siguiente corte del [plan](VIDA-COTIDIANA.md#propuesta-de-sesiones) es conectar el parque y Plaza de las Flores. Queda pendiente completar el resto de los 32 perfiles. Los recorridos de la compra actual ocurren en la misma acera.

### Corrección · Circulación y zancada de los peatones

- Se reprodujo la concentración de 24 personas en un radio de 5 m durante una corrida de la versión anterior. Los peatones elegían cruces interiores como destinos de descanso y frenaban detrás de otros caminantes en la misma trayectoria.
- Las pausas breves se trasladaron a los accesos. Los destinos se reparten según la demanda, los recorridos consideran el tráfico peatonal y las personas pueden adelantar o ceder espacio dentro del ancho de los senderos. La separación se comprueba sobre el desplazamiento completo de cada paso y los peatones se apartan antes de llegar a las bancas.
- La marcha define por separado el giro del hombro y la flexión hacia delante del codo. Las rodillas flexionan hacia delante con longitudes de pierna constantes, el pie de apoyo permanece a la altura del pavimento y el pie libre se eleva hasta 5,2 cm. Se ajustaron el alcance del brazo y la distancia entre vendedor y cliente para la espumilla.
- Con los 56 peatones habituales se comprobaron diez minutos simulados. En las muestras de esa corrida hubo hasta 9 personas en un radio de 5 m, 328 llegadas, una separación mínima entre centros de 0,42 m y pausas por tráfico de menos de 3 s. Las muestras de paso no invadieron jardín, banca ni calzada. Pasaron las 41 pruebas y `npm run build`. Para iniciar se usa `npm run dev`.
- En una corrida de 30 minutos simulados hubo 1.021 llegadas. La demora individual por tráfico llegó a 6 s y la concentración máxima fue de 11 peatones en 5 m. En Chromium se observó el cruce central durante cuatro minutos simulados y se revisaron dos ángulos en cuatro poses consecutivas de una zancada. Pasó `SCREENSHOT_DIR=/tmp/cuenca-peatones-corregidos BROWSER_GPU=native npm run test:browser`, incluida la entrega y el encuadre móvil. [Cruce central a los cuatro minutos](screenshots/peatones-centro-4min.png) · [Zancada desde dos ángulos](screenshots/peatones-zancada.png).

### Corrección · Pelo sobre el rostro

- El pelo largo que usa, entre otros, el peatón de buzo y mochila invadía los ojos y las cejas. La variante con trenzas compartía el defecto. La nueva malla fija por separado las alturas de la frente, las sienes y la nuca.
- Se verificaron los cuatro peinados desde veinte ángulos con rayos sobre los rasgos. Se revisó en Chromium el rostro del peatón de mochila desde el frente y desde arriba. Pasaron `npm test` (42 pruebas) y `npm run build`. [Rostro en el simulador](screenshots/peaton-rostro-corregido.png).

### Sesión 3 · Del parque a Plaza de las Flores

- **Patrimonio → Parque Calderón → Seguir recorrido a Flores** acompaña a la compradora durante la ida, el pedido y la entrega, y el regreso con el ramo. El seguimiento también se puede activar desde Plaza de las Flores. El encuadre **Puesto de ramos** permite quedarse en la plaza.
- El recorrido sale del cuadrante suroccidental, usa las cebras de Benigno Malo y Mariscal Sucre y sigue la vereda sur pasando por el Salón del Pueblo. Cuatro rebajes unen la calzada y el pavimento de la maqueta. El peatón espera el rojo de la calle que va a cruzar y a que salga el último vehículo comprometido. El cruce mantiene detenidos los giros hasta llegar al otro lado.
- Dos floristas y un ayudante atienden el mercado. La florista del primer puesto arma y entrega un ramo con papel, tallos y flores modelados en código. Los recorridos del parque y la escena de espumillas comparten el espacio con la compradora.
- Partir de `npm run dev`. Las pruebas nuevas comprueban los cuatro rebajes sobre la geometría, el margen en las veredas, el regreso con el ramo, el tráfico con demanda alta y cierres, y la convivencia con el flujo del parque. El tramo modelado corresponde a un recorrido de ida y vuelta por el mismo corredor. Las cotas del rebaje y el funcionamiento de los semáforos son interpretaciones de la maqueta.
- Pasaron `npm test` (47 pruebas), `npm run build` y la suite `SCREENSHOT_DIR=/tmp/cuenca-flores-corredor-smoke BROWSER_GPU=native npm run test:browser`. Después de ajustar la cámara se repitió el recorrido completo en Chromium a 1440 × 900, con los dos cruces y el regreso a los 44 s en 5×. La prueba unitaria de la cámara tomó 141 muestras del corredor sobre la geometría. La verificación móvil usó una ventana emulada de 390 × 844. [Cruce de Sucre](screenshots/flores-cruce-sucre.png) · [Entrega del ramo](screenshots/flores-entrega-ramo.png) · [Regreso al parque](screenshots/flores-regreso-con-ramo.png).

### Sesiones 4 y 6 · Elenco, pulido y pruebas

- Quedaron 32 perfiles procedurales con proporciones, vestimenta, poses y objetos propios, incluidas cinco variantes de chola cuencana. Las actividades se distribuyen entre el parque, los portales de Bolívar, Luis Cordero y Flores. El contador parte de 83 personas activas, con 46 paseantes de fondo, y varía según los turnos. [Elenco y encuadres](VIDA-COTIDIANA.md).
- Las escenas incluyen lectura y compras junto a dos bancas, saludos, fotografías, reparto, artesanías, jardinería, lustrabotas y entregas de chifles o canguil. Se ajustó la inclinación de los cuerpos, el apoyo del cepillo y el contacto de la pollera con el regazo. La revisión de portales corrigió la altura de las pisadas sobre el piso continuo y desplazó los pasos al interior de la galería. [Bancas y lectura](screenshots/elenco-bancas.png) · [Encuentro en la banca](screenshots/elenco-encuentro.png) · [Bajo los portales](screenshots/elenco-portales.png) · [Lustrabotas](screenshots/elenco-lustrabotas.png).
- La compra de espumillas alterna cinco perfiles e incluye a una persona adulta que compra con su acompañante infantil. La compradora de Flores alterna entre tres perfiles. La silla hace el recorrido completo por los cuatro rebajes y lleva el ramo en el regazo al volver. La verificación visual incluyó el cruce y la entrega mediante avance acelerado de los pasos del simulador en un servidor temporal. [Cruce en silla de ruedas](screenshots/elenco-silla-cruce.png) · [Compra de flores](screenshots/elenco-silla-flores.png).
- La pasajera espera en una ubicación simulada de Luis Cordero y la vestimenta festiva aparece durante el paseo familiar. El bus, el embarque y las jornadas con su propia programación siguen en la hoja de ruta. Las escenas de venta y los horarios son aproximaciones. [Espera junto a El Sagrario](screenshots/elenco-cordero.png) · [Referencias de los personajes](REFERENCES.md#peatones-y-espumillas).
- Para iniciar, usar `npm run dev`. Para verificar, ejecutar `npm test`, `npm run build`, `SCREENSHOT_DIR=/tmp/cuenca-elenco-verificado BROWSER_GPU=native npm run test:browser` y `npm run test:performance`. Se añadieron comprobaciones de separación durante la lluvia, apoyo en el pavimento, compras, acompañamiento infantil y cuatro cruces por visita en silla. La compilación conserva el aviso de tamaño del paquete de Vite.
- Pasaron 51 pruebas. La verificación en Chromium 158.0.8127.36 incluyó la pausa durante una entrega de espumilla, la velocidad 5×, los encuadres nuevos, la órbita, la noche y la lluvia. La revisión del elenco incluyó una lámina temporal que usó el renderizador y las mallas procedurales del simulador. La prueba móvil de 390 × 844 detectó que la calidad baja omitía las bancas. Se marcaron sus piezas como necesarias en ambas calidades y se añadió una comprobación de las bancas ocupadas. Se repitió la suite en la compilación de producción con `npx vite preview --host 127.0.0.1 --port 4179` y `SITE_URL=http://127.0.0.1:4179/ SCREENSHOT_DIR=/tmp/cuenca-elenco-produccion BROWSER_GPU=native npm run test:browser`. [Encuentro en móvil](screenshots/elenco-encuentro-movil.png).
- En la compilación final, Chromium a 1920 × 1080 con Intel Iris Xe, Mesa y ANGLE/OpenGL midió 46,5 FPS frente a la catedral, 48,5 en vista general, 43,8 durante la órbita, 58,1 en **Oficios junto al parque** y 58,5 en ese encuadre con lluvia en calidad alta. En baja fueron 60,0 en vista general y durante la órbita, y 59,9 cerca de los oficios. El percentil 95 de la vista general fue de 33 ms en alta y 17 ms en baja. Se tomaron 240 intervalos por encuadre. Una corrida anterior registró 25,5 FPS en la vista general alta, con 167 ms en el percentil 95. La calidad alta mostró variación entre corridas.

### Corrección · Polleras y flexión del codo

- La pollera interpola una forma que cubre el regazo y cae por delante de las rodillas. Se conserva la cintura y se dibuja la parte visible de las piernas debajo del borde. El ajuste se comparte entre las cuatro mallas de pollera y se verificó en Chromium desde el frente y de tres cuartos en ambas calidades. [Pollera y saludo en la banca](screenshots/elenco-pollera-sentada.png).
- Los codos se orientan con el movimiento de las muñecas para mantener la flexión hacia delante. Se suavizó la subida y bajada de manos al fotografiar, consultar el teléfono y saludar. La cámara y el teléfono quedan sujetos entre ambas manos cuando el gesto alcanza su posición. Se revisaron los dos fotógrafos junto a Benigno Malo en Chromium. [Gesto de fotografía](screenshots/elenco-codos-fotografia.png).
- Las pruebas cubren ambos brazos durante el gesto y usan rayos sobre las cuatro polleras para comprobar la cobertura de ambas rodillas en tres estaturas. Pasaron las 53 pruebas de `npm test`, `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-pose-smoke BROWSER_GPU=native npm run test:browser`.

### Bus turístico de dos pisos

- La parada queda en Luis Cordero junto al atrio de El Sagrario. Sale hacia Simón Bolívar, continúa a Benigno Malo, toma Mariscal Sucre y vuelve al mismo lugar. El encuadre **Parada del bus turístico** y el botón **Seguir bus turístico** están en **Patrimonio → Luis Cordero**. En **Movilidad** se ve el vehículo rojo en el plano de tráfico. [Parada y fila](screenshots/bus-turistico-parada.png) · [Giro en Bolívar](screenshots/bus-turistico-giro-bolivar.png) · [Referencia de la parada](REFERENCES.md#bus-turístico-del-parque-calderón).
- La carrocería, las puertas móviles, la escalera y el piso superior abierto se generan en código. Seis personas esperan en la acera, avanzan por la puerta y la escalera, y se sientan arriba. Al regresar bajan por la misma escalera y otro grupo se acerca a la parada. [Embarque](screenshots/bus-turistico-embarque.png) · [Piso abierto](screenshots/bus-turistico-piso-abierto.png) · [Desembarque](screenshots/bus-turistico-desembarque.png).
- El primer embarque dura al menos 11 minutos del reloj. Después de cada regreso la parada dura al menos 30 minutos simulados. La salida espera a que el grupo tome asiento y a que el tráfico despeje el carril. Se usa el paso fijo, por lo que funcionan la pausa y las velocidades 1×, 2× y 5×. Si se restringe Benigno Malo, el bus que ya salió termina su vuelta y espera en la parada antes de volver a salir. El circuito corto y el intervalo se eligieron para la maqueta.
- Ejecutar `npm run dev` para iniciar y `npm test`, `npm run build` y `SCREENSHOT_DIR=/tmp/cuenca-tour-smoke BROWSER_GPU=native npm run test:browser` para verificar. Las pruebas cubren el espacio que ocupa el bus en los giros, su separación de los autos, los semáforos, la restricción de Benigno y los cruces de la compradora de Flores. En Chromium también se revisaron los pasos a la escalera, el giro, la vuelta a la parada y la segunda salida mediante avance controlado del mismo paso fijo.
- Pasaron 57 pruebas, la compilación y la revisión de navegador, incluida la salida a 5× desde **Seguir bus turístico**. Con `npm run test:performance`, Chromium 158 con Intel Iris Xe a 1920 × 1080 registró 54,8 FPS en vista general alta y 60,0 en baja, con percentiles 95 de 33 y 17 ms. La órbita registró 48,6 FPS en alta y 59,8 en baja. Son mediciones de la corrida local.

### Investigación · Vida cotidiana de todo el año · 29 de noviembre de 2026

- El usuario aplazó las jornadas festivas y pidió investigar actividades habituales antes de desarrollar escenas nuevas. [Un día ordinario en el Parque Calderón](VIDA-COTIDIANA.md#investigación--un-día-ordinario-en-el-parque-calderón) registra las fuentes y el alcance de cada idea.
- Los candidatos con mejor encaje son la vendedora itinerante de pan de canasta, el torno de las Carmelitas y los encuentros de personas mayores en mañanas laborables. También se documentaron la venta religiosa, el paseo con helado, el acceso a la terraza por Santa Ana y mejoras a los oficios ya representados. Las comprobaciones en campo de accesos y puestos figuran en la investigación.
- El trabajo de esta ronda se limitó a investigación y documentación. El servidor local se inicia con `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.

### Implementación · Cinco escenas cotidianas · 29 de noviembre de 2026

- Parque Calderón incorpora el recorrido del carrito de pan con canastos tejidos, entrega de la funda y reducción de existencias. Tres personas mayores llegan, conversan en una banca y se despiden durante la mañana simulada. [Pan de canasta](screenshots/cotidiana-pan-de-canasta.png) · [Amigos de la mañana](screenshots/cotidiana-amigos.png)
- En El Carmen la compradora recoge el vaso rosado por un torno animado. En el pórtico de la Catedral Nueva el vendedor ofrece paquetes de velas y estampas en una mesa al costado del paso. La entrega conserva el objeto al cambiar de mano. [Agua de pítimas](screenshots/cotidiana-pitimas.png) · [Pítimas en móvil](screenshots/cotidiana-pitimas-movil.png) · [Velas y estampitas](screenshots/cotidiana-velas.png)
- En Simón Bolívar, el mostrador de Helados La Tienda se modeló con revestimiento de madera y piso azul y crema. Dos personas compran paletas, usan las cebras de Bolívar y Benigno Malo con reservas coordinadas con el tráfico y se sientan en el parque. El encuadre a nivel de calle recupera la profundidad del conjunto al comenzar a orbitar. [Mostrador](screenshots/cotidiana-heladeria.png) · [Cruce de Bolívar](screenshots/cotidiana-helados-bolivar.png) · [Cruce de Benigno Malo](screenshots/cotidiana-helados-benigno.png) · [Paletas en la banca](screenshots/cotidiana-paletas-banca.png)
- Se revisaron las capturas de Chromium y se corrigieron trayectorias junto a canteros, la separación entre los compradores, la reaparición al comenzar un nuevo ciclo y las oclusiones de los encuadres. Se eliminaron las ocho fotos temporales. La ubicación exacta del torno, de la mesa de velas y del vano de la heladería se mantiene interpretada. [Encuadres y controles](VIDA-COTIDIANA.md#las-cinco-escenas-en-la-maqueta) · [Procedencia visual](REFERENCES.md#referencias-visuales-de-las-cinco-escenas)
- Pasaron 60 pruebas, la compilación y la suite de Chromium con GPU nativa contra el servidor local. La revisión recorrió las cinco escenas a 5×, capturó los dos cruces y comprobó la ventana de la mañana y el torno en móvil emulado de 390 × 844. La muestra de 25 cuadros de Chromium 158.0.8127.88 en calidad baja a 1360 × 840 registró 17,7 ms por cuadro. Vite conserva el aviso de tamaño del paquete JavaScript.

```sh
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
npm test
npm run build
SITE_URL=http://127.0.0.1:5173/ SCREENSHOT_DIR=/tmp/cuenca-cotidiana-capturas BROWSER_GPU=native npm run test:browser
```

### Benigno Malo · Portales, Santa Ana y comercio de calle · 30 de noviembre de 2026

- El vano lateral norte de la Catedral Nueva conecta su pórtico con Santa Ana. Se conservaron los machones y se modelaron la bóveda y su piso. Los tres pórticos se comunican bajo los arcos transversales. Santa Ana tiene adoquín, bandas de piedra y continuidad con la vereda en ambas entradas. [Arco lateral](screenshots/benigno-arco.png) · [Entrada desde Benigno Malo](screenshots/benigno-entrada-santa-ana.png).
- Dos recorridos bidireccionales incorporan 23 paseantes. Uno va desde el soportal de San Luis hacia Sucre por los pórticos de la Catedral. El otro recorre Santa Ana hasta Padre Aguirre. Cerca del arco cede el paso el flujo que llega después. Un puesto junto al pórtico norte reutiliza el charol y el ciclo de espumillas. El soportal de San Luis incorpora un carrito de pan con entregas y un lustrabotas con cliente sentado. [Espumillas](screenshots/benigno-espumillas.png) · [Pan de canasta](screenshots/benigno-pan.png) · [Lustrabotas](screenshots/benigno-lustrabotas.png).
- Los encuadres están en Patrimonio, en las fichas de Benigno Malo, Santa Ana y Catedral Nueva. Los puestos, las pendientes y los ciclos representan interpretaciones del sector. Queda por comprobar en campo la ubicación habitual de los vendedores y las cotas del acceso. [Fuentes y fotografías](REFERENCES.md#el-paso-entre-la-catedral-y-el-seminario) · [Santa Ana en 390 × 844](screenshots/benigno-santa-ana-movil.png).
- Pasaron 62 pruebas, la compilación y la suite de escritorio y móvil de Chromium. Las pruebas de geometría verifican el hueco, los machones, la continuidad del pavimento y ambos recorridos. La simulación sostuvo los dos flujos durante 285 segundos con un tramo de lluvia, y comprobó que las ventas de espumillas y pan se repiten. La suite capturó ambas entregas y verificó los encuadres nuevos. Se repitieron el encuadre móvil y la entrega de pan después de ajustar las dos cámaras.
- En una muestra de 25 cuadros a 1360 × 840 en calidad baja, Chromium 158.0.8127.88 con GPU nativa registró 22,4 ms por cuadro. La compilación mantiene el aviso sobre el tamaño del paquete de Vite.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
SCREENSHOT_DIR=/tmp/cuenca-benigno-final BROWSER_GPU=native npm run test:browser
```

### Tráfico y flota de Cuenca · 30 de noviembre de 2026

- Se quitó la parada de 0,55 s que se aplicaba al llegar a cualquier cruce. Un auto que encuentra luz verde, espacio delante y salida disponible mantiene la marcha. La velocidad baja de forma gradual al acercarse a una curva, una cola o una luz roja. Dos autos con el mismo recorrido pueden cruzar uno detrás de otro manteniendo distancia. Un movimiento incompatible y una cebra reservada siguen deteniendo el paso.
- Se coordinó el desfase de los cuatro semáforos del parque y se aumentó la frecuencia de entradas. Las distancias y el punto de detención dependen de la longitud del vehículo. En ocho minutos de observación después de dos de calentamiento, con demanda normal, piso seco y sin activar el bus ni las reservas peatonales, el promedio pasó de 22,8 a 28,4 vehículos y las salidas de 16 a 22,5 por minuto de simulación. En alta se observaron 40,5 vehículos de media con un tope de 44. Las cifras y las fases son propias de la maqueta.
- La flota genera seis carrocerías, con versiones amarillas del sedán y del compacto. Añade capós, pasos de rueda, cristales curvos, retrovisores, llantas que ruedan y giran, luces de freno, platón abierto y rótulos y placas de taxi. La mezcla se orientó con los registros de EMOV y con fotos de Cuenca y de fabricantes. **Patrimonio → Benigno Malo → Cruce con Sucre** permite ver los autos cerca de los semáforos. [Fuentes](REFERENCES.md#flota-y-circulación-alrededor-del-parque) · [Cruce en la escena](screenshots/trafico-cruce-sucre.png) · [Detalle de la flota](screenshots/trafico-flota.png).
- Pasaron las 63 pruebas y la compilación. Las nuevas aserciones verifican el paso a velocidad en verde, el respeto de la cebra, las seis carrocerías y la separación en giros compartidos. La simulación también mantuvo los cruces del recorrido a Flores y las vueltas del bus bajo demanda alta y lluvia. El ajuste adelantó algunos cruces peatonales y expuso un solapamiento entre una compradora de espumillas y la de flores. Ambas ceden espacio en ese tramo.
- Chromium completó la revisión de escritorio y móvil, incluidas las compras de las escenas anteriores, el cierre de Benigno Malo, los nuevos encuadres y la salida del bus. En Chromium 158.0.8127.88 con Intel Iris Xe, Mesa y ANGLE/OpenGL a 1920 × 1080, se observaron 46,0 FPS en la vista general alta y 43,5 en la órbita alta, con un percentil 95 de 33 ms. La vista general y la órbita en baja registraron 60,0 FPS y un percentil 95 de 17 ms. Cada caso usa 240 intervalos después de 20 de calentamiento. Vite mantiene el aviso sobre el tamaño del paquete JavaScript.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
SCREENSHOT_DIR=/tmp/cuenca-trafico-final BROWSER_GPU=native npm run test:browser
npm run test:performance
```

### Corrección del cruce de Benigno Malo y Sucre · 30 de noviembre de 2026

- La revisión anterior permitía seguir en verde solo a vehículos que iban hacia la misma salida. En los cruces con un carril de entrada, los autos que siguen recto y los que doblan ahora comparten el verde y conservan su separación. El controlador da 18 s de verde y 2 s de amarillo, con un intervalo nominal de 1,5 s en rojo para dejar salir a quienes ya entraron.
- En Benigno Malo y Sucre, si una persona cruza uno de los ramales de entrada, el ramal perpendicular conserva su verde hasta que termine el cruce. En Bolívar, las cebras de salida requieren un intervalo peatonal protegido porque se puede llegar a ellas desde más de una entrada. Los tiempos pertenecen a la maqueta.
- La prueba parte de dos colas de siete carros, con sedanes, camionetas y movimientos alternados. Los siete pasan en el primer verde de su vía, con menos de 3,2 s entre entradas consecutivas. El cruce peatonal de Benigno Malo se prueba mientras la cola de Sucre circula. Las capturas muestran una repetición en Chromium con las fases visibles en el encuadre **Patrimonio → Benigno Malo → Cruce con Sucre**. [Benigno Malo en verde](screenshots/trafico-verde-benigno.png) · [Sucre en verde](screenshots/trafico-verde-sucre.png).
- Pasaron las 64 pruebas de Node, la compilación y la suite de Chromium contra el sitio de producción, en escritorio y móvil emulado. Se comprobaron el recorrido en silla de ruedas, las compras de paletas y el bus. En dos corridas de 800 s, con demanda normal y alta y un tramo de lluvia, las muestras de la geometría vehicular no detectaron solapamientos de carrocerías superiores a 1,5 cm.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
npm exec -- vite preview --host 127.0.0.1 --port 4194 --strictPort
SITE_URL=http://127.0.0.1:4194/ SCREENSHOT_DIR=/tmp/cuenca-colas-produccion BROWSER_GPU=native npm run test:browser
```

### Investigación · Benigno Malo y Calle Santa Ana · 30 de noviembre de 2026

- La [nueva hoja de ruta](BENIGNO-MALO-Y-SANTA-ANA.md) reúne el comercio documentado para la cuadra de Bolívar a Sucre y las referencias visuales del callejón hasta Padre Aguirre. El primer corte propuesto agrupa a los betuneros y recrea el relevo artesanal al atardecer. El segundo refina la galería florida, la escultura y el acceso al mirador de la Catedral.
- Quedan por confirmar la distribución habitual de vendedores tras la reapertura del parque y la posición de las ventanas arqueológicas. La hoja de ruta registra las fechas de las fuentes, los puntos aproximados y las vistas y comandos para verificar cada corte. Esta ronda se limitó a investigación y documentación.

### Implementación · Betuneros y artesanos de Benigno Malo · 30 de noviembre de 2026

- Bajo las arcadas de San Luis, cerca de Bolívar, tres sillones procedurales reúnen a los betuneros. Un trabajador prepara los materiales, cepilla ambos zapatos y pule con un paño. Otro espera y el tercero alterna la conversación con un cliente que lee el periódico. Se modelaron los sillones, apoyapiés, ruedas, taburetes y latas de betún. [Cuadra completa](screenshots/benigno-cuadra-completa.png) · [Betuneros agrupados](screenshots/benigno-betuneros-agrupados.png) · [Detalle del lustrado](screenshots/benigno-detalle-betunero.png).
- De 08:00 a 18:00 están los betuneros. A las 18:00 los relevan tres exhibidores de bisutería sobre una manta, una mesa y un estuche. Los compradores se acercan, miran las piezas y prueban una pulsera. A medianoche se retira la escena. El reloj cambia el mobiliario y los personajes juntos, incluso al ajustar la hora en pausa. Las cantidades, lugares exactos y horarios son decisiones de la maqueta inspiradas en las observaciones fechadas. [Bisutería al atardecer](screenshots/benigno-bisuteria-atardecer.png) · [Vista móvil](screenshots/benigno-bisuteria-movil.png) · [Fuentes y próximos cortes](BENIGNO-MALO-Y-SANTA-ANA.md).
- Se ajustaron los dos carriles peatonales bajo las arcadas y se conservaron libres el acceso al patio de San Luis, la esquina de Bolívar y el paso hacia Santa Ana. Pasaron 65 pruebas de Node y la compilación de producción. La suite de Chromium incluyó las compras y los cruces existentes, el relevo de los puestos al mover el reloj en pausa y las vistas de escritorio y móvil. Una comprobación adicional cruzó las 18:00 a 5×, adelantó el reloj más allá de medianoche y revisó el encuadre móvil final de ambos turnos.
- En Chromium 158.0.8127.88 con Intel Iris Xe, Mesa y ANGLE/OpenGL a 1920 × 1080, el encuadre **Artesanos al atardecer** registró 34,6 FPS en calidad alta y 60,0 FPS en baja. El percentil 95 fue de 33,4 y 16,8 ms. Cada muestra tomó 240 intervalos después de 20 de calentamiento, con la simulación activa. Vite conserva el aviso de tamaño del paquete JavaScript.

```sh
npm run dev -- --host 127.0.0.1
node --experimental-test-isolation=none --test tests/*.test.js
npm run build
SCREENSHOT_DIR=/tmp/cuenca-benigno-corte1 BROWSER_GPU=native npm run test:browser
```

### Implementación · Calle Santa Ana · 30 de noviembre de 2026

- La galería de San Luis tiene postes de madera con bases de piedra y un balcón abierto. Los vanos y umbrales quedan al fondo del soportal, detrás de las canastas y jardineras. Se detallaron las macetas de terracota, la piedra gris del pasaje y el ladrillo del muro norte de la Catedral. Al anochecer se encienden los focos de la galería y los puntos de luz a ras de piso. [Galería florida](screenshots/santa-ana-galeria-florida.png) · [Noche](screenshots/santa-ana-galeria-noche.png) · [Vista móvil](screenshots/santa-ana-galeria-movil.png).
- La escultura de Santa Ana y María se modeló con dos figuras de piedra, pliegues, ménsula y placa. El acceso al mirador tiene un arco, una reja retranqueada, un rótulo y los primeros peldaños visibles. La ubicación exacta de la puerta y los detalles de carpintería son aproximaciones. El recorrido turístico y la escalera completa quedan fuera de este corte. [Escultura](screenshots/santa-ana-escultura.png) · [Acceso a la terraza](screenshots/santa-ana-acceso-mirador.png) · [Referencias](REFERENCES.md#galería-florida-escultura-y-acceso-a-la-terraza).
- En **Patrimonio → Calle Santa Ana** hay cinco encuadres en perspectiva. Los botones y la rueda acercan la vista. Arrastrar vuelve a la cámara orbital de la maqueta. Se conservó el paso continuo de ambos flujos peatonales. [Desde Benigno Malo](screenshots/santa-ana-desde-benigno.png) · [Desde Padre Aguirre](screenshots/santa-ana-desde-padre-aguirre.png) · [Siguiente corte](BENIGNO-MALO-Y-SANTA-ANA.md#orden-de-implementación).
- Pasaron 66 pruebas de Node, la compilación y la suite de Chromium contra la compilación de producción. La prueba de navegador cubrió los cinco encuadres, el zoom, la órbita y el regreso a la vista general. La vista móvil detectó que el ajuste de calidad baja omitía elementos estructurales del balcón. Se conservaron los postes, la baranda, la reja y los escalones en ambas calidades, se añadieron comprobaciones de geometría y se repitió la revisión móvil y con lluvia contra la compilación final. Vite mantiene el aviso de tamaño del paquete JavaScript.
- En Chromium 158.0.8127.88 con Intel Iris Xe, Mesa y ANGLE/OpenGL a 1920 × 1080, **Galería florida** registró 42,2 FPS de día en calidad alta, 36,8 de noche en alta y 60,0 de noche en baja. Los percentiles 95 fueron 41,1, 33,4 y 16,8 ms respectivamente. Cada caso tomó 240 intervalos después de 20 de calentamiento con la simulación en marcha.

```sh
npm run dev -- --host 127.0.0.1
npm test
npm run build
npm exec -- vite preview --host 127.0.0.1 --port 4195 --strictPort
SITE_URL=http://127.0.0.1:4195/ SCREENSHOT_DIR=/tmp/cuenca-santa-ana-corte2 BROWSER_GPU=native npm run test:browser
```

### Corrección del flujo peatonal en Santa Ana · 30 de noviembre de 2026

- Cuando dos peatones llegaban juntos al extremo de Padre Aguirre, el giro de 90 grados acercaba al primero al cuerpo del segundo. La separación de seguridad detuvo al primero y acabó reuniendo a los doce peatones en una fila. Se redondeó la vuelta dentro de la entrada pavimentada. El recorrido conserva los doce peatones con circulación en ambos sentidos y el cruce compartido en Benigno Malo mantiene su regla de paso.
- La prueba de regresión reproduce la detención al cabo de unos seis minutos en seco con el trazado anterior. Con el giro corregido, cada peatón completa al menos seis vueltas en 30 minutos de movimiento a paso fijo, tanto en seco como con lluvia, sin quedarse detenido dos segundos seguidos en la entrada. La prueba de geometría comprueba que la nueva trayectoria tenga piso continuo y quede libre a tres alturas.
- En Chromium se adelantó la simulación en pasos fijos con los demás personajes y el tráfico activos. En diez minutos en seco seguidos de veinte con la marcha ajustada por lluvia, los doce peatones completaron ocho vueltas cada uno. Coincidieron como máximo dos en los últimos 5,4 m del pasaje y ninguno se detuvo en ese tramo. [Giro en Padre Aguirre](screenshots/santa-ana-flujo-padre-aguirre.png).
- Pasaron las 67 pruebas de Node, la compilación y la suite de Chromium en escritorio y móvil emulado contra la compilación de producción. Vite mantiene el aviso sobre el tamaño del paquete JavaScript.

```sh
node --test tests/benigno.test.js
npm test
npm run build
npm exec -- vite preview --host 127.0.0.1 --port 4195 --strictPort
SITE_URL=http://127.0.0.1:4195/ SCREENSHOT_DIR=/tmp/cuenca-santa-ana-flujo-produccion BROWSER_GPU=native npm run test:browser
```

### Documentación · README demostrativo · 30 de noviembre de 2026

- El README se reescribió para presentar el proyecto con la escena actual: portada, galería, modos de uso, comandos, arquitectura, mediciones y aproximaciones. Enlaza las capturas nuevas de `screenshots/readme/` y la documentación existente.
- Las capturas anteriores se conservan. La galería del README usa ocho imágenes nuevas de la escena actual: vista general, Catedral Nueva, Parque Calderón, noche a las 21:00, lluvia a las 10:30, panel de Movilidad con demanda alta, artesanos de Benigno Malo a las 18:00 y móvil a 390 × 844 con un paso de zoom.
- Las capturas se tomaron con Playwright y Chromium 158 sobre SwiftShader a 1600 × 1000 (móvil 390 × 844), sin GPU física. `npm run screenshots:readme` repite la serie en `screenshots/readme/` y falla si aparecen errores de consola. No sustituyen la revisión visual con GPU nativa registrada en los cortes anteriores.
- Pasaron las 67 pruebas de Node y la compilación de producción. Esta ronda no modificó geometría ni simulación.

```sh
npm test
npm run build
npm run screenshots:readme
```
