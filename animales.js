/* =====================================================================
   INSTRUCTIVO PARA AGREGAR UN SET NUEVO
   1) Copia este archivo en sets/ con otro nombre (ej: sets/comidas.js).
   2) Cambia id (único, sin espacios), nombre y la lista de palabras.
   3) Cada palabra: p = palabra, etiquetas = lista de conceptos que la describen.
      Cuantas más etiquetas compartan dos palabras, más "parecidas" se consideran:
      así se elige la palabra del impostor y así el bot deduce quién miente.
   4) Abre index.html y agrega una línea:  <script src="sets/comidas.js"></script>
   Recomendado: 20 palabras o más por set, con 3 a 6 etiquetas cada una.
   ===================================================================== */
registrarSet({
  id: 'animales',
  nombre: 'Animales',
  palabras: [
    { p: 'León',      etiquetas: ['felino', 'sabana', 'carnívoro', 'salvaje', 'grande', 'áfrica'] },
    { p: 'Tigre',     etiquetas: ['felino', 'selva', 'carnívoro', 'salvaje', 'grande', 'asia'] },
    { p: 'Gato',      etiquetas: ['felino', 'doméstico', 'mascota', 'carnívoro', 'pequeño'] },
    { p: 'Perro',     etiquetas: ['canino', 'doméstico', 'mascota', 'carnívoro', 'leal'] },
    { p: 'Lobo',      etiquetas: ['canino', 'salvaje', 'carnívoro', 'bosque', 'manada'] },
    { p: 'Zorro',     etiquetas: ['canino', 'salvaje', 'bosque', 'astuto', 'pequeño'] },
    { p: 'Elefante',  etiquetas: ['sabana', 'herbívoro', 'grande', 'áfrica', 'trompa'] },
    { p: 'Jirafa',    etiquetas: ['sabana', 'herbívoro', 'grande', 'áfrica', 'cuello'] },
    { p: 'Caballo',   etiquetas: ['doméstico', 'herbívoro', 'granja', 'grande', 'montura'] },
    { p: 'Vaca',      etiquetas: ['doméstico', 'herbívoro', 'granja', 'leche', 'grande'] },
    { p: 'Oveja',     etiquetas: ['doméstico', 'herbívoro', 'granja', 'lana', 'pequeño'] },
    { p: 'Cerdo',     etiquetas: ['doméstico', 'granja', 'omnívoro', 'barro'] },
    { p: 'Gallina',   etiquetas: ['ave', 'granja', 'huevo', 'doméstico', 'plumas'] },
    { p: 'Águila',    etiquetas: ['ave', 'salvaje', 'carnívoro', 'vuela', 'plumas', 'montaña'] },
    { p: 'Pingüino',  etiquetas: ['ave', 'hielo', 'nada', 'plumas', 'polo'] },
    { p: 'Delfín',    etiquetas: ['mar', 'mamífero', 'nada', 'inteligente'] },
    { p: 'Tiburón',   etiquetas: ['mar', 'carnívoro', 'peligroso', 'nada', 'pez'] },
    { p: 'Oso',       etiquetas: ['bosque', 'salvaje', 'omnívoro', 'grande', 'hibernación'] },
    { p: 'Mono',      etiquetas: ['selva', 'árbol', 'inteligente', 'omnívoro'] },
    { p: 'Serpiente', etiquetas: ['reptil', 'peligroso', 'selva', 'veneno', 'carnívoro'] },
    { p: 'Cocodrilo', etiquetas: ['reptil', 'río', 'carnívoro', 'peligroso', 'grande'] },
    { p: 'Conejo',    etiquetas: ['doméstico', 'herbívoro', 'pequeño', 'orejas', 'mascota'] }
  ]
});
