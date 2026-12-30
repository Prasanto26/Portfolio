// Mutable scroll/pointer state shared between React (writer) and the WebGL loop (reader).
export const store = {
  raw: {}, // section id -> scroll progress 0..1
  p: {}, // the same, eased each frame by the engine
  active: 'hero',
  intro: 0, // preloader -> name formation
  pointer: { x: 0, y: 0 },
  lamp: true, // pull-cord: false keeps the room at night
  drawer: false,
  project: 0,
  typed: '', // text on the typewriter paper
}
