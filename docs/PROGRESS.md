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
- La red vehicular tiene 14 tramos dirigidos, cuatro entradas y cinco salidas. Autos y taxis amarillos comparten geometría procedural instanciada. Los vehículos mantienen distancia, frenan antes de los cruces y reservan el giro hasta despejar la esquina. La semilla, las entradas y el paso fijo de 1/24 s permiten reproducir recorridos. El inicio adelanta un minuto de tráfico para poblar el sector.
- **Movilidad** muestra el plano de la red, vehículos presentes, vehículos en espera (menos de 0,35 m/s fuera de un giro) y peatones en marcha. Permite enfocar Benigno Malo, graduar la entrada y restringir el tramo entre Bolívar y Sucre. Las rutas cambian inmediatamente y las barreras aparecen después del último vehículo comprometido. Deshacer y restaurar modifican los ajustes sin retirar agentes de la escena.
- El cielo, la lluvia y el pavimento húmedo cambian gradualmente. En alta calidad el follaje oscila más durante la lluvia y el tránsito reduce su velocidad de crucero. La calidad baja conserva las copas estáticas para reutilizar el render arquitectónico.
- En la primera captura, el panel tapaba la plaza. Se trasladó al lateral en escritorio y se añadió una cámara para ver la calzada frente a la Catedral Nueva. [Vista general con movilidad](screenshots/movilidad.png) · [Inspección de Benigno Malo](screenshots/benigno-malo.png).
- Las decisiones de circulación y las fuentes están en [Referencias](REFERENCES.md). El escenario utiliza un carril por tramo, prioridad por orden de llegada y peatones circunscritos a los caminos del parque. Quedan pendientes la calibración con aforos y señalización de campo y las pruebas en teléfonos físicos.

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
