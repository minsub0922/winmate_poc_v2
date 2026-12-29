const FLOOR_WIDTH = 15;
const FLOOR_DEPTH = 10.5;
const WALL_HEIGHT = 2.2;
const SCALE = 32;
const FACES = ["#e6edf4", "#d2dde8", "#c4d2df"];
const WALL_FACES = ["#ebf1f6", "#dee7ef", "#d4e0eb"];
const SCREEN_FACES = ["#e2eaf2", "#b8c8d7", "#c6d4e2"];
let sceneImage;
function drawScene(doc) {
  const canvas = doc.createElement("canvas");
  const padding = 3;
  canvas.width = Math.ceil((FLOOR_WIDTH + FLOOR_DEPTH) * SCALE) + 2 * padding;
  canvas.height = Math.ceil(((FLOOR_WIDTH + FLOOR_DEPTH) / 2 + WALL_HEIGHT + 0.35) * SCALE) + 2 * padding;
  const ctx = canvas.getContext("2d");
  const point = (x, z, elevation) => [(x - z + FLOOR_DEPTH) * SCALE + padding, ((x + z) / 2 - elevation + WALL_HEIGHT) * SCALE + padding];
  const face = (fill, points) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fill();
  };
  function box(x, z, width, depth, height, { base = 0, colors = FACES } = {}) {
    const right = x + width, front = z + depth, top = base + height;
    const a = point(x, z, top), b = point(right, z, top);
    const c = point(right, front, top), d = point(x, front, top);
    const lowerRight = point(right, front, base);
    face(colors[2], [b, c, lowerRight, point(right, z, base)]);
    face(colors[1], [d, c, lowerRight, point(x, front, base)]);
    face(colors[0], [a, b, c, d]);
  }
  const chair = (x, z, back) => {
    box(x + 0.14, z + 0.14, 0.57, 0.57, 0.34);
    box(x, z, 0.85, 0.85, 0.18, { base: 0.34 });
    box(x, z + (back === "front" ? 0.69 : 0), 0.85, 0.16, 0.6, { base: 0.48 });
  };
  box(0, 0, FLOOR_WIDTH, FLOOR_DEPTH, 0.35, { base: -0.35, colors: ["#edf2f6", "#dbe5ee", "#d0dce7"] });
  box(0, 0, FLOOR_WIDTH, 0.18, WALL_HEIGHT, { colors: WALL_FACES });
  box(0, 0.18, 0.18, 7.4, WALL_HEIGHT, { colors: WALL_FACES });
  box(8.65, 0.18, 0.14, 2.65, 1.52, { colors: WALL_FACES });
  box(10.1, 0.65, 3.9, 1.12, 0.53);
  box(11.82, 0.96, 0.43, 0.36, 0.95, { base: 0.53 });
  box(10.35, 1.07, 3.4, 0.23, 1.62, { base: 1.25, colors: SCREEN_FACES });
  box(0.46, 2.25, 0.75, 2.55, 0.76);
  chair(3.55, 1.55, "back");
  chair(5.55, 1.55, "back");
  for (const x of [3.22, 6.27]) {
    for (const z of [2.7, 4.09]) box(x, z, 0.18, 0.18, 0.98);
  }
  box(2.98, 2.44, 3.75, 2.05, 0.19, { base: 0.98 });
  chair(3.55, 4.74, "front");
  chair(5.55, 4.74, "front");
  box(8.25, 6.19, 4.31, 1.45, 0.45);
  box(8.25, 6.19, 4.31, 0.31, 0.77, { base: 0.45 });
  box(8.25, 6.5, 0.35, 1.14, 0.36, { base: 0.45 });
  box(12.21, 6.5, 0.35, 1.14, 0.36, { base: 0.45 });
  box(8.62, 6.55, 1.76, 1.04, 0.16, { base: 0.45 });
  box(10.42, 6.55, 1.76, 1.04, 0.16, { base: 0.45 });
  box(9.81, 8.51, 1.39, 0.53, 0.38);
  box(9.36, 8.26, 2.28, 1.03, 0.13, { base: 0.38 });
  return canvas.toDataURL();
}
export function createBirdseyeShimmer(doc) {
  sceneImage ??= drawScene(doc);
  const scene = doc.createElement("span");
  scene.className = "birdseye-shimmer-scene";
  scene.setAttribute("aria-hidden", "true");
  scene.style.setProperty("--birdseye-scene", `url("${sceneImage}")`);
  return scene;
}
