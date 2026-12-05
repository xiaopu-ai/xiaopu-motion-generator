import React, { useEffect, useRef, useState } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// ripple-grid-bg · 暗场涟漪网格背景母版
// 移植自 Eagle React Bits · Backgrounds · RippleGrid
// (reactbits.dev/backgrounds/ripple-grid，MIT，原版 ogl+requestAnimationFrame 真实时间驱动)
// 纯 GLSL fragment shader 生成，无状态积累（画面只由 iTime 决定），
// 改帧驱动只需把 iTime 换成 frame/fps，裸 WebGL2 实现，不引入 ogl 依赖。
// ============================================================

const VERT_SRC = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
uniform float iTime;
uniform vec2 iResolution;
uniform vec3 gridColor;
uniform float rippleIntensity;
uniform float gridSize;
uniform float gridThickness;
uniform float fadeDistance;
uniform float vignetteStrength;
uniform float glowIntensity;
uniform float opacity;
uniform float gridRotation;
uniform float fillMode;
in vec2 vUv;
out vec4 fragColor;

float pi = 3.141592;

mat2 rotate(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  uv.x *= iResolution.x / iResolution.y;

  if (gridRotation != 0.0) {
    uv = rotate(gridRotation * pi / 180.0) * uv;
  }

  // fillMode=1:整屏不规则律动(每个网格轴独立慢速波动，无中心聚焦感)
  // fillMode=0(默认关闭):原版围绕中心的涟漪扭曲
  vec2 rippleUv = uv;
  if (fillMode > 0.5) {
    float wobbleX = sin(iTime * 0.6 + uv.y * 1.3) * rippleIntensity;
    float wobbleY = sin(iTime * 0.47 + uv.x * 1.7 + 1.7) * rippleIntensity;
    rippleUv = uv + vec2(wobbleX, wobbleY);
  } else {
    float dist = length(uv);
    float func = sin(pi * (iTime - dist));
    rippleUv = uv + uv * func * rippleIntensity;
  }

  vec2 a = sin(gridSize * 0.5 * pi * rippleUv - pi / 2.0);
  vec2 b = abs(a);

  float aaWidth = 0.5;
  vec2 smoothB = vec2(
    smoothstep(0.0, aaWidth, b.x),
    smoothstep(0.0, aaWidth, b.y)
  );

  vec3 color = vec3(0.0);
  color += exp(-gridThickness * smoothB.x);
  color += exp(-gridThickness * smoothB.y);
  color += 0.5 * exp(-(gridThickness / 4.0) * sin(smoothB.x));
  color += 0.5 * exp(-(gridThickness / 3.0) * smoothB.y);

  if (glowIntensity > 0.0) {
    color += glowIntensity * exp(-gridThickness * 0.5 * smoothB.x);
    color += glowIntensity * exp(-gridThickness * 0.5 * smoothB.y);
  }

  float finalFade = 1.0;
  if (fillMode < 0.5) {
    // 原版中心衰减 + 暗角(仅 fillMode=0 时保留，铺满模式完全不裁切)
    float dist = length(uv);
    float ddd = exp(-2.0 * clamp(pow(dist, fadeDistance), 0.0, 1.0));
    vec2 vignetteCoords = vUv - 0.5;
    float vignetteDistance = length(vignetteCoords);
    float vignette = 1.0 - pow(vignetteDistance * 2.0, vignetteStrength);
    vignette = clamp(vignette, 0.0, 1.0);
    finalFade = ddd * vignette;
  }

  float alpha = length(color) * finalFade * opacity;
  fragColor = vec4(color * gridColor * finalFade * opacity, alpha);
}`;

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m
    ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255]
    : [1, 1, 1];
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`RippleGridBg shader compile error: ${info}`);
  }
  return shader;
}

export interface RippleGridBgProps {
  /** 网格线条颜色(hex),默认对齐 dark-amber 主题 accentAmber */
  gridColor?: string;
  /** 涟漪扭曲强度 */
  rippleIntensity?: number;
  /** 网格密度 */
  gridSize?: number;
  /** 线条粗细(数值越大线越细) */
  gridThickness?: number;
  /** 边缘淡出距离 */
  fadeDistance?: number;
  /** 暗角强度 */
  vignetteStrength?: number;
  /** 发光强度 */
  glowIntensity?: number;
  /** 整体不透明度 */
  opacity?: number;
  /** 网格旋转角度(度) */
  gridRotation?: number;
  /** 涟漪周期(帧数,决定 iTime 走一圈用多少帧,数值越大越慢) */
  cyclePeriodInFrames?: number;
  /**
   * true(默认) = 铺满全屏 + 每轴独立不规则律动,无中心聚焦/暗角,适合整屏氛围底
   * false = 原版围绕中心的涟漪扭曲(有中心衰减+暗角,画面只在中心一小块可见)
   */
  fillScreen?: boolean;
  style?: React.CSSProperties;
}

export const RippleGridBg: React.FC<RippleGridBgProps> = ({
  gridColor = "#E8A04A",
  rippleIntensity = 0.35,
  gridSize = 14,
  gridThickness = 55,
  fadeDistance = 1.6,
  vignetteStrength = 2.2,
  glowIntensity = 0.06,
  opacity = 0.32,
  gridRotation = 0,
  cyclePeriodInFrames = 480,
  fillScreen = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const uniformLocs = useRef<Record<string, WebGLUniformLocation | null>>({});
  const [handle] = useState(() => delayRender("ripple-grid-bg-init"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
    if (!gl) {
      continueRender(handle);
      return;
    }
    glRef.current = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`RippleGridBg program link error: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);

    // 全屏三角形(比两个三角形的 quad 更省一次三角面)
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const posLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    uniformLocs.current = {
      iTime: gl.getUniformLocation(program, "iTime"),
      iResolution: gl.getUniformLocation(program, "iResolution"),
      gridColor: gl.getUniformLocation(program, "gridColor"),
      rippleIntensity: gl.getUniformLocation(program, "rippleIntensity"),
      gridSize: gl.getUniformLocation(program, "gridSize"),
      gridThickness: gl.getUniformLocation(program, "gridThickness"),
      fadeDistance: gl.getUniformLocation(program, "fadeDistance"),
      vignetteStrength: gl.getUniformLocation(program, "vignetteStrength"),
      glowIntensity: gl.getUniformLocation(program, "glowIntensity"),
      opacity: gl.getUniformLocation(program, "opacity"),
      gridRotation: gl.getUniformLocation(program, "gridRotation"),
      fillMode: gl.getUniformLocation(program, "fillMode"),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    setReady(true);
    continueRender(handle);
  }, [handle]);

  useEffect(() => {
    const gl = glRef.current;
    const canvas = canvasRef.current;
    if (!gl || !canvas || !ready) return;

    const dpr = 2; // 固定倍率,渲染环境不依赖 window.devicePixelRatio 保证确定性
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const u = uniformLocs.current;
    // 时间轴:cyclePeriodInFrames 帧走完一个 2π 周期,帧驱动纯函数(同一帧渲两次结果一致)
    const iTime = (frame / cyclePeriodInFrames) * Math.PI * 2;

    gl.uniform1f(u.iTime, iTime);
    gl.uniform2f(u.iResolution, canvas.width, canvas.height);
    gl.uniform3fv(u.gridColor, hexToRgb(gridColor));
    gl.uniform1f(u.rippleIntensity, rippleIntensity);
    gl.uniform1f(u.gridSize, gridSize);
    gl.uniform1f(u.gridThickness, gridThickness);
    gl.uniform1f(u.fadeDistance, fadeDistance);
    gl.uniform1f(u.vignetteStrength, vignetteStrength);
    gl.uniform1f(u.glowIntensity, glowIntensity);
    gl.uniform1f(u.opacity, opacity);
    gl.uniform1f(u.gridRotation, gridRotation);
    gl.uniform1f(u.fillMode, fillScreen ? 1 : 0);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, [
    frame,
    ready,
    width,
    height,
    gridColor,
    rippleIntensity,
    gridSize,
    gridThickness,
    fadeDistance,
    vignetteStrength,
    glowIntensity,
    opacity,
    gridRotation,
    cyclePeriodInFrames,
    fillScreen,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style,
      }}
    />
  );
};
