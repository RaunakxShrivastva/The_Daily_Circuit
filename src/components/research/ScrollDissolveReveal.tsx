import React, { useEffect, useRef } from "react";
import { useScroll } from "motion/react";

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_FRONT = `
  precision highp float;
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform float uDissolve;
  uniform vec2 uCenter;
  uniform float uTime;
  uniform float uGrayscale;
  uniform float uEdgeIntensity;
  uniform float uEdgeBrightness;
  varying vec2 vUv;

  float getLuminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float gx = 0.0;
    float gy = 0.0;

    float k00 = getLuminance(texture2D(tex, uv + vec2(-1.0, -1.0) * texelSize).rgb);
    float k01 = getLuminance(texture2D(tex, uv + vec2( 0.0, -1.0) * texelSize).rgb);
    float k02 = getLuminance(texture2D(tex, uv + vec2( 1.0, -1.0) * texelSize).rgb);
    float k10 = getLuminance(texture2D(tex, uv + vec2(-1.0,  0.0) * texelSize).rgb);
    float k12 = getLuminance(texture2D(tex, uv + vec2( 1.0,  0.0) * texelSize).rgb);
    float k20 = getLuminance(texture2D(tex, uv + vec2(-1.0,  1.0) * texelSize).rgb);
    float k21 = getLuminance(texture2D(tex, uv + vec2( 0.0,  1.0) * texelSize).rgb);
    float k22 = getLuminance(texture2D(tex, uv + vec2( 1.0,  1.0) * texelSize).rgb);

    gx = -k00 + k02 - 2.0 * k10 + 2.0 * k12 - k20 + k22;
    gy = -k00 - 2.0 * k01 - k02 + k20 + 2.0 * k21 + k22;
    return sqrt(gx * gx + gy * gy);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p * frequency);
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }

  void main() {
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageResolution.x / uImageResolution.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageResolution.y / uImageResolution.x), 1.0)
    );

    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, uv);
    float gray = getLuminance(texColor.rgb);
    texColor.rgb = mix(texColor.rgb, vec3(gray), uGrayscale);

    vec2 centeredUv = vUv - uCenter;
    float aspect = uResolution.x / uResolution.y;
    centeredUv.x *= aspect;
    float dist = length(centeredUv);
    float angle = atan(centeredUv.y, centeredUv.x);

    float noiseScale = 6.0;
    vec2 pixelatedUv = floor(vUv * uResolution / noiseScale) * noiseScale / uResolution;
    float blockNoise = fbm(pixelatedUv * 100.0) * 0.15;
    float angularNoise = fbm(vec2(angle * 5.0, 0.0)) * 0.15;

    float noisyDist = dist + blockNoise + angularNoise;
    float maxDist = length(vec2(aspect * 0.5, 0.5));
    float normalizedDist = noisyDist / maxDist;

    float dissolveThreshold = uDissolve * 1.5;

    vec2 texelSize = 1.0 / uResolution;
    float edge = clamp(pow(sobel(uTexture, uv, texelSize), 0.7) * 2.0, 0.0, 1.0);

    float dissolveMask = smoothstep(dissolveThreshold - 0.03, dissolveThreshold, normalizedDist);

    vec3 edgeColor = vec3(1.0);
    vec3 finalColor = mix(texColor.rgb, vec3(0.0), uGrayscale);

    float edgeGlow = edge * (uEdgeIntensity * 2.0) * (1.0 + uGrayscale * 3.0);
    finalColor += edgeColor * edgeGlow * uEdgeBrightness;

    float edgeZoneWidth = 0.15 * (1.0 - uDissolve) + 0.02;
    float edgeZone =
      smoothstep(dissolveThreshold - edgeZoneWidth, dissolveThreshold - edgeZoneWidth + 0.04, normalizedDist) *
      smoothstep(dissolveThreshold + 0.02, dissolveThreshold - 0.02, normalizedDist);
    float sparkle = hash(floor(vUv * uResolution / 4.0)) * edgeZone;

    float edgeBrightness = (1.0 - uDissolve) * uEdgeBrightness * (1.0 + uGrayscale * 2.0);
    finalColor += vec3(sparkle * 3.0 * edgeBrightness);

    gl_FragColor = vec4(finalColor, dissolveMask * texColor.a);
  }
`;

const FRAGMENT_SHADER_BACK = `
  precision highp float;
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform float uEdgeIntensity;
  uniform float uDarkness;
  uniform float uGrayscale;
  varying vec2 vUv;

  float getLuminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float gx = 0.0;
    float gy = 0.0;

    float k00 = getLuminance(texture2D(tex, uv + vec2(-1.0, -1.0) * texelSize).rgb);
    float k01 = getLuminance(texture2D(tex, uv + vec2( 0.0, -1.0) * texelSize).rgb);
    float k02 = getLuminance(texture2D(tex, uv + vec2( 1.0, -1.0) * texelSize).rgb);
    float k10 = getLuminance(texture2D(tex, uv + vec2(-1.0,  0.0) * texelSize).rgb);
    float k12 = getLuminance(texture2D(tex, uv + vec2( 1.0,  0.0) * texelSize).rgb);
    float k20 = getLuminance(texture2D(tex, uv + vec2(-1.0,  1.0) * texelSize).rgb);
    float k21 = getLuminance(texture2D(tex, uv + vec2( 0.0,  1.0) * texelSize).rgb);
    float k22 = getLuminance(texture2D(tex, uv + vec2( 1.0,  1.0) * texelSize).rgb);

    gx = -k00 + k02 - 2.0 * k10 + 2.0 * k12 - k20 + k22;
    gy = -k00 - 2.0 * k01 - k02 + k20 + 2.0 * k21 + k22;
    return sqrt(gx * gx + gy * gy);
  }

  void main() {
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageResolution.x / uImageResolution.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageResolution.y / uImageResolution.x), 1.0)
    );

    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, uv);
    float gray = getLuminance(texColor.rgb);
    texColor.rgb = mix(texColor.rgb, vec3(gray), uGrayscale);

    vec2 texelSize = 1.0 / uResolution;
    float edge = clamp(pow(sobel(uTexture, uv, texelSize), 0.7) * 2.0, 0.0, 1.0);

    vec3 baseColor = mix(texColor.rgb, vec3(0.0), uDarkness);
    baseColor += vec3(1.0) * (edge * uEdgeIntensity * 2.0);

    gl_FragColor = vec4(clamp(baseColor, 0.0, 1.0), texColor.a);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertSrc: string, fragSrc: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("Program link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

export interface ScrollDissolveRevealProps {
  imageFront: string;
  imageBack: string;
  className?: string;
  containerClassName?: string;
  children?: React.ReactNode;
}

/**
 * Pure WebGL implementation of VengeanceUI's ScrollDissolveReveal shaders
 * (Sobel edge glow + FBM radial dissolve + sparkle) at 60/120fps on demand.
 */
export function ScrollDissolveReveal({
  imageFront,
  imageBack,
  className = "",
  containerClassName = "",
  children,
}: ScrollDissolveRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;

    const progBack = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER_BACK);
    const progFront = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER_FRONT);
    if (!progBack || !progFront) return;

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let texFront: WebGLTexture | null = null;
    let texBack: WebGLTexture | null = null;
    let imgFrontSize = [1280, 720];
    let imgBackSize = [1280, 720];
    let disposed = false;

    const loadTex = (src: string, cb: (tex: WebGLTexture, w: number, h: number) => void) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed) return;
        const tex = gl.createTexture();
        if (!tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        cb(tex, img.naturalWidth || 1280, img.naturalHeight || 720);
        renderFrame();
      };
      img.src = src;
    };

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const renderFrame = () => {
      if (disposed || !texFront || !texBack) return;
      resize();
      const w = canvas.width;
      const h = canvas.height;
      const progress = scrollYProgress.get();

      gl.clearColor(0.02, 0.02, 0.03, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // 1. Draw Back Texture (Reverse Sobel Edge Reveal)
      gl.useProgram(progBack);
      const posBack = gl.getAttribLocation(progBack, "aPosition");
      gl.enableVertexAttribArray(posBack);
      gl.vertexAttribPointer(posBack, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texBack);
      gl.uniform1i(gl.getUniformLocation(progBack, "uTexture"), 0);
      gl.uniform2f(gl.getUniformLocation(progBack, "uResolution"), w, h);
      gl.uniform2f(gl.getUniformLocation(progBack, "uImageResolution"), imgBackSize[0], imgBackSize[1]);
      const acc = Math.min(1.0, progress * 1.1);
      gl.uniform1f(gl.getUniformLocation(progBack, "uEdgeIntensity"), 0.6 * (1.0 - acc));
      gl.uniform1f(gl.getUniformLocation(progBack, "uDarkness"), 1.0 - acc);
      gl.uniform1f(gl.getUniformLocation(progBack, "uGrayscale"), 1.0 - acc);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // 2. Draw Front Texture (Sobel + FBM Radial Dissolve + Sparkle)
      gl.useProgram(progFront);
      const posFront = gl.getAttribLocation(progFront, "aPosition");
      gl.enableVertexAttribArray(posFront);
      gl.vertexAttribPointer(posFront, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texFront);
      gl.uniform1i(gl.getUniformLocation(progFront, "uTexture"), 0);
      gl.uniform2f(gl.getUniformLocation(progFront, "uResolution"), w, h);
      gl.uniform2f(gl.getUniformLocation(progFront, "uImageResolution"), imgFrontSize[0], imgFrontSize[1]);
      gl.uniform1f(gl.getUniformLocation(progFront, "uDissolve"), progress);
      gl.uniform2f(gl.getUniformLocation(progFront, "uCenter"), 0.5, 0.5);
      gl.uniform1f(gl.getUniformLocation(progFront, "uTime"), performance.now() / 1000);
      gl.uniform1f(gl.getUniformLocation(progFront, "uGrayscale"), Math.min(1.0, progress / 0.4));
      gl.uniform1f(gl.getUniformLocation(progFront, "uEdgeIntensity"), progress * 0.5);
      gl.uniform1f(gl.getUniformLocation(progFront, "uEdgeBrightness"), 1.0 - progress);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    loadTex(imageFront, (t, w, h) => {
      texFront = t;
      imgFrontSize = [w, h];
    });
    loadTex(imageBack, (t, w, h) => {
      texBack = t;
      imgBackSize = [w, h];
    });

    const unsubScroll = scrollYProgress.on("change", () => {
      requestAnimationFrame(renderFrame);
    });
    const ro = new ResizeObserver(() => requestAnimationFrame(renderFrame));
    ro.observe(canvas);

    return () => {
      disposed = true;
      unsubScroll();
      ro.disconnect();
      if (texFront) gl.deleteTexture(texFront);
      if (texBack) gl.deleteTexture(texBack);
      gl.deleteBuffer(quadBuf);
      gl.deleteProgram(progBack);
      gl.deleteProgram(progFront);
    };
  }, [imageFront, imageBack, scrollYProgress]);

  return (
    <div ref={containerRef} className={`relative h-[220vh] w-full ${containerClassName}`}>
      <div className={`sticky top-0 h-screen w-full overflow-hidden bg-black ${className}`}>
        <canvas ref={canvasRef} className="block h-full w-full" />
        {children}
      </div>
    </div>
  );
}
