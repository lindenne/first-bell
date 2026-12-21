import { WALL_FRAGMENT_SHADER, WALL_VERTEX_SHADER } from "./wall-shaders";

const MAX_PIXEL_RATIO = 1.5;
// Narrow frames crop toward the sunlit side of the wall.
const FOCUS_X = 0.84;

interface WallRendererOptions {
  canvas: HTMLCanvasElement;
  wallSrc: string;
  leavesSrc: string;
  onReady: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;

  return image.decode().then(() => image);
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();

  for (const [shaderType, source] of [
    [gl.VERTEX_SHADER, WALL_VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, WALL_FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(shaderType);

    if (!shader) {
      return null;
    }

    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);

  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function bindTexture(
  gl: WebGLRenderingContext,
  image: HTMLImageElement,
  unit: number,
) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/** Draws the wall with moving leaf shadows. Returns a function that stops it. */
export function startWallRenderer({
  canvas,
  wallSrc,
  leavesSrc,
  onReady,
}: WallRendererOptions): () => void {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  const program = gl ? createProgram(gl) : null;

  // The photo underneath stays visible when WebGL is not available.
  if (!gl || !program) {
    return () => {};
  }

  let frameId = 0;
  let isStopped = false;
  let isOnScreen = true;
  let hasLoaded = false;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );

  const positionLocation = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  const resolutionLocation = gl.getUniformLocation(program, "resolution");
  const focusLocation = gl.getUniformLocation(program, "focusX");
  const timeLocation = gl.getUniformLocation(program, "time");
  gl.uniform1i(gl.getUniformLocation(program, "wall"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "leaves"), 1);

  function resize() {
    if (!gl) {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);

    canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
    gl.uniform1f(focusLocation, FOCUS_X);
  }

  function draw(timestampMs: number) {
    if (!gl || isStopped || !isOnScreen) {
      frameId = 0;
      return;
    }

    gl.uniform1f(timeLocation, timestampMs / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frameId = requestAnimationFrame(draw);
  }

  function resume() {
    if (hasLoaded && isOnScreen && !isStopped && frameId === 0) {
      frameId = requestAnimationFrame(draw);
    }
  }

  // Stop drawing once the hero is scrolled away so the page stays light on battery.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    resume();
  });
  const resizeObserver = new ResizeObserver(resize);

  Promise.all([loadImage(wallSrc), loadImage(leavesSrc)])
    .then(([wallImage, leavesImage]) => {
      if (isStopped) {
        return;
      }

      bindTexture(gl, wallImage, 0);
      bindTexture(gl, leavesImage, 1);
      hasLoaded = true;
      resizeObserver.observe(canvas);
      visibilityObserver.observe(canvas);
      resize();
      resume();
      onReady();
    })
    .catch(() => {
      // Keep the still photo when a texture cannot load.
    });

  return () => {
    isStopped = true;
    cancelAnimationFrame(frameId);
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
  };
}
