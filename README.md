# Casa Inteligente RPG (estilo Yume Nikki)

## Cómo jugarlo
- **En línea (GitHub Pages):** abre el link público del repositorio. No hay que instalar nada.
- **En tu computadora (desarrollo):** abre la carpeta en VS Code y pulsa **Go Live** (extensión Live Server). Los módulos JavaScript no cargan con doble clic sobre `index.html`.

Tu progreso se guarda en tu propio navegador, así que nadie afecta la casa de otro.

## Música
Guarda tu canción en `assets/audio/musica.ogg` (o `musica.mp3` / `musica.wav`). Los sonidos de los aparatos ya están integrados en `js/casa/casa.js`.

## Estructura
- `js/scenes/`: título y nexo · `js/casa/casa.js`: la casa, aparatos, sonidos y lógica · `css/`: estilos

**Controles:** flechas/WASD mover · E examinar · Esc o ☰ menú (misiones + simulador, Control IoT, SBC, bitácora) · F pantalla completa · O sonido · N ver red.
Mando: A examinar · B cerrar/menú · X IoT · Y bitácora · Start misiones · LB/RB cambian de pestaña en el menú.

Créditos: Yume Nikki es de Kikiyama; este es un proyecto fan sin fines de lucro.
