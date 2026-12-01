<div align="center">

# CUENCA · Diorama urbano

**Una maqueta viva del Parque Calderón y su centro histórico, construida enteramente con código.**

Geografía real · arquitectura procedural · peatones, tráfico y clima simulados en el navegador

**[Explorar la demo en vivo en dioramacue.fepdev.app ↗](https://dioramacue.fepdev.app/)**

[Galería](#galería) · [Controles](#qué-puedes-hacer) · [Ejecutar](#cómo-ejecutarlo) · [Estado](docs/PROGRESS.md) · [Fuentes](docs/REFERENCES.md)

</div>

[![Vista general del Parque Calderón de día](docs/screenshots/readme/hero.jpg)](https://dioramacue.fepdev.app/)

Cuenca no se reconoce por un edificio aislado, sino por una relación precisa entre la Catedral Nueva, la plaza, sus calles estrechas y los portales del Seminario. Este proyecto reconstruye esa relación con una unidad de escena igual a un metro y la convierte en un diorama explorable: las cúpulas azules, la tracería de las portadas, las araucarias del parque, el adoquín de Santa Ana y el amarillo de los taxis se generan en el navegador, sin modelos 3D descargados.

No es una imagen ni un vídeo. Es una escena Three.js que puedes orbitar, recorrer y poner en hora directamente en [dioramacue.fepdev.app](https://dioramacue.fepdev.app/).

## Galería

| | |
| :---: | :---: |
| ![Catedral Nueva y sus cúpulas](docs/screenshots/readme/catedral.jpg) | ![Parque Calderón en detalle](docs/screenshots/readme/parque.jpg) |
| **Catedral Nueva.** Tres cúpulas altas de cerámica azul, tracería, arcos y cubiertas de teja. | **Parque Calderón.** Trazado radial, araucarias, glorieta, pileta y el monumento a Abdón Calderón. |
| ![Vista nocturna a las 21:00](docs/screenshots/readme/noche.jpg) | ![Panel de Movilidad](docs/screenshots/readme/movilidad.jpg) |
| **21:00.** El reloj simulado enciende faroles, portales y fachadas; el cielo cambia con la hora. | **Movilidad.** Aforo real de la simulación, demanda vehicular y cierre reversible de Benigno Malo. |
| ![Vida cotidiana bajo los portales de San Luis](docs/screenshots/readme/benigno.jpg) | ![Interfaz en un teléfono](docs/screenshots/readme/movil.jpg) |
| **Benigno Malo.** Betuneros, artesanos y compradores con horarios y recorridos propios. | **Móvil.** La misma maqueta con controles táctiles y paneles adaptados. |

Hay más capturas —vista opuesta, cielo nublado, fachadas y encuadres móviles— en [la galería verificada](docs/PROGRESS.md#galería-verificada) y en `docs/screenshots/`.

## Qué puedes hacer

**Explorar.** Arrastra para orbitar, usa el botón derecho para desplazar y la rueda para acercar. La etiqueta de la Catedral Nueva y el plano del sector permiten saltar a lugares concretos. Todo el encuadre se recupera con **Restablecer vista**.

**Patrimonio.** Un catálogo de **32 lugares** —calles, edificios y espacios— con búsqueda, filtros y encuadres guiados. Cada ficha explica qué se modeló y permite inspeccionar la Catedral Nueva, El Sagrario, el Seminario San Luis, el Palacio Municipal, la Corte Provincial, la Gobernación, Santa Ana, el Carmen y las casas del entorno. En algunas fichas hay escenas adicionales: el bus turístico, los betuneros del soportal, las espumillas junto al atrio o el recorrido a la Plaza de las Flores.

**Movilidad.** Sigue los vehículos en el minimapa, cambia la entrada entre baja, normal y alta, o restringe el tramo de Benigno Malo entre Bolívar y Sucre. Los autos que ya entraron terminan de salir, los semáforos coordinan sus fases y los conteos de vehículos, personas en espera y peatones salen del estado real de la simulación. **Deshacer** y **Restaurar base** revierten el cambio sin reiniciar el día.

**Ambiente.** Pausa, acelera a 2× o 5× y mueve la hora simulada de 00:00 a 23:59. El sol, la luz nocturna y las ventanas encendidas se interpolan de forma continua. Tres cielos —despejado, nublado y lluvia— modifican la luz, el viento y el pavimento. La calidad alta añade detalle; la baja reduce geometría y resolución para equipos modestos.

Los controles de la interfaz funcionan con teclado, la escena respeta `prefers-reduced-motion`, los estados de foco son visibles y se avisa si WebGL no está disponible.

## Cómo ejecutarlo

La versión publicada se puede probar sin instalar nada en [dioramacue.fepdev.app](https://dioramacue.fepdev.app/). Para ejecutarlo en local se requiere **Node.js 22** y npm.

```sh
npm ci
npm run dev
```

Abre la dirección que imprime Vite (por defecto `http://localhost:5173`).

```sh
npm test               # 67 pruebas de Node: geografía, semillas, rutas, tráfico y tiempo
npm run build          # compilación de producción en dist/
npm run test:browser   # Playwright + Chromium: escritorio, móvil y capturas
npm run screenshots:readme  # regenera la galería de este README
npm run test:performance
```

`npm run test:browser` inicia un servidor temporal y guarda las capturas en `docs/screenshots/`. Necesita Chromium; se puede indicar con `CHROMIUM_PATH`. Con una sesión gráfica, `BROWSER_GPU=native` usa la GPU del equipo. `SITE_URL` permite probar una compilación ya servida y `SCREENSHOT_DIR` cambia el destino de las imágenes.

## Cómo está construido

| Pieza | Implementación |
| --- | --- |
| **Geografía** | Recorte de OpenStreetMap (221 ways) reproyectado a un sistema local en metros: origen −2.897°, −79.0049°, +X este, +Y arriba, −Z norte. Sin dependencias de red en tiempo de ejecución. |
| **Arquitectura** | Generadores propios para parcelas, muros, vanos, arcos, cornisas, balcones, cubiertas y cúpulas. Cada landmark tiene geometría autoral; el resto se compone por frentes y tipologías. |
| **Materiales** | Texturas y variación procedurales: teja, ladrillo, piedra, revoque envejecido, madera, adoquín y vegetación. Sin fotografías aplicadas como sustituto de geometría. |
| **Simulación** | Paso fijo de 1/24 s con interpolación de render. Grafo peatonal, rutas y evitación local; carriles dirigidos, giros válidos, colas y semáforos; reloj, clima y acciones reversibles. |
| **Rendimiento** | Instancing y geometría fusionada, materiales compartidos, sombras acotadas, DPR limitado, presets de calidad y caché de arquitectura cuando la cámara está quieta. |
| **Interfaz** | HTML semántico, CSS y JavaScript nativo, sin framework de UI. Tipografía editorial, paneles translúcidos y estados de interacción propios. |

La pila es deliberadamente pequeña: **Vite 6**, **Three.js 0.180**, JavaScript con módulos ES y **Playwright** para las pruebas de navegador. Los datos geográficos derivados viven en `public/data/site.json`; la proyección, las semillas y el catálogo están separados de la escena para poder probarlos sin WebGL.

## Pruebas y rendimiento

La suite pasa **67 pruebas de Node** y la compilación de producción. La prueba de navegador recorre el catálogo, los encuadres, el reloj, el clima, la calidad, el tráfico, el bus y los paneles en escritorio y móvil, y falla si hay errores de consola.

Las mediciones más recientes, registradas el **30 de noviembre de 2026** en Chromium 158 con una **Intel Iris Xe** a **1920 × 1080** y la simulación activa, dieron entre **36,8 y 46,0 FPS en calidad alta** y **60,0 FPS en baja**. Son mediciones puntuales, no garantías: dependen de la GPU, la resolución y la escena. Condiciones, metodología y resultados por escenario en [docs/PROGRESS.md](docs/PROGRESS.md).

La compilación produce un paquete de unos **932 kB de JavaScript (301 kB gzip)**, en su mayoría Three.js; Vite avisa del tamaño. Servir los archivos con compresión y almacenamiento en caché de largo plazo es suficiente para este proyecto.

![Lluvia sobre el parque](docs/screenshots/readme/lluvia.jpg)

## Alcance y aproximaciones

- La maqueta es **interpretativa, no un levantamiento**. Alturas, vanos y detalles sin fuente fechada se aproximan y se documentan por separado.
- El clima y el tráfico son **de la simulación**, no datos en vivo de Cuenca.
- Los horarios de betuneros, artesanos y vendedores, y la ubicación exacta de algunos puestos, son recreaciones inspiradas en observaciones fechadas.
- La calidad baja simplifica geometría y sombras; no es una versión distinta de la ciudad.
- Los resultados de rendimiento corresponden al equipo y la fecha indicados.

## Parte del ecosistema de Pa' Donde

Este diorama está pensado para sostenerse y mostrarse como una pieza interactiva propia, con su propio recorrido patrimonial y simulación urbana en el navegador. Al mismo tiempo, vive integrado dentro de la landing de **[Pa' Donde](https://padonde.fepdev.app/)**, la aplicación para descubrir lugares, planes y eventos reales en Cuenca según tu momento, compañía y zona.

## Documentación

- [Referencias, licencias y qué establece cada fuente](docs/REFERENCES.md)
- [Estado del proyecto, capturas y bitácora de cada corte](docs/PROGRESS.md)
- [Trazado del parque](docs/PARK-LAYOUT.md) · [Vida cotidiana](docs/VIDA-COTIDIANA.md) · [Benigno Malo y Santa Ana](docs/BENIGNO-MALO-Y-SANTA-ANA.md)

## Créditos

Geometría, materiales, personajes y vehículos generados por código para este proyecto. Huellas, calles y elementos derivados de **© OpenStreetMap contributors**, disponibles bajo **ODbL 1.0**. Three.js (MIT), Vite (MIT) y Playwright (Apache-2.0). Las fotografías y descripciones usadas como referencia se citan en [docs/REFERENCES.md](docs/REFERENCES.md) y no se distribuyen como parte de la escena.
