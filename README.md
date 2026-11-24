# CUENCA · Diorama urbano

Maqueta interactiva del Parque Calderón y sus frentes históricos. La geometría se construye en el navegador con Three.js y datos geográficos locales.

Con Node.js 22 y npm, ejecuta:

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. Arrastra para orbitar, usa el botón derecho para desplazar y la rueda para acercar. En pantalla táctil usa un dedo para orbitar y dos para desplazar o acercar. Patrimonio permite enfocar ocho lugares. Ambiente controla la iluminación, el cielo y la resolución.

```sh
npm test
npm run build
# Con Chromium instalado
npm run test:browser
```

La prueba inicia un servidor local temporal. Con una sesión gráfica local, `BROWSER_GPU=native npm run test:browser` comprueba las ocho fichas y actualiza la galería usando la GPU del equipo. Admite `CHROMIUM_PATH` y `SITE_URL`. [Fuentes y licencia geográfica](docs/REFERENCES.md) · [Estado y capturas](docs/PROGRESS.md).

Para medir cadencia a 1920 × 1080 con una GPU física y una sesión gráfica local, ejecuta `npm run test:performance`.

En **Movilidad** puedes seguir los vehículos en el plano y acercarte a Benigno Malo pulsando su nombre. Cambia la entrada de vehículos o restringe el tramo entre Bolívar y Sucre. Los vehículos que ya entraron terminan de salir. **Deshacer** recupera el ajuste anterior y **Restaurar base** recupera la demanda normal y abre la calle. La simulación conserva la hora y los viajes en curso. Los conteos corresponden a la actividad de la maqueta.
