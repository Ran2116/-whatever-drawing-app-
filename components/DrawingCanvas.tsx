"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { getStroke } from "perfect-freehand";

interface Props {
  mode: "draw" | "erase";
  brushSize: number;
  color: string;
}

export interface DrawingCanvasHandle {
  getImageDataURL: () => string;
}

function getSvgPathFromStroke(points: number[][]): Path2D {
  const path = new Path2D();
  if (points.length < 2) return path;
  path.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    path.lineTo(points[i][0], points[i][1]);
  }
  path.closePath();
  return path;
}

const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(
  ({ mode, brushSize, color }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const currentStroke = useRef<[number, number, number][]>([]);
    const activePointerId = useRef<number | null>(null);

    useImperativeHandle(ref, () => ({
      getImageDataURL: () => {
        return canvasRef.current?.toDataURL("image/png") ?? "";
      },
    }));

    // Mount: set HiDPI dimensions and fill white
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = 800 * dpr;
      canvas.height = 600 * dpr;
      canvas.style.width = "800px";
      canvas.style.height = "600px";
      const ctx = canvas.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 800, 600);
    }, []);

    // Render a stroke onto the canvas
    function renderStroke(points: [number, number, number][], strokeColor: string, size: number) {
      const canvas = canvasRef.current;
      if (!canvas || points.length === 0) return;
      const ctx = canvas.getContext("2d")!;
      const outline = getStroke(points, {
        size,
        thinning: 0.5,
        smoothing: 0.5,
        streamline: 0.5,
      });
      const path = getSvgPathFromStroke(outline);
      ctx.fillStyle = strokeColor;
      ctx.fill(path);
    }

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      function onPointerDown(e: PointerEvent) {
        if (activePointerId.current !== null) return; // already drawing
        activePointerId.current = e.pointerId;
        const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const pressure = e.pressure > 0 ? e.pressure : 0.5;
        currentStroke.current = [[x, y, pressure]];
      }

      function onPointerMove(e: PointerEvent) {
        if (e.pointerId !== activePointerId.current) return;
        const rect = canvas!.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const pressure = e.pressure > 0 ? e.pressure : 0.5;
        currentStroke.current.push([x, y, pressure]);
        const strokeColor = mode === "erase" ? "#ffffff" : color;
        renderStroke(currentStroke.current, strokeColor, brushSize);
      }

      function onPointerUp(e: PointerEvent) {
        if (e.pointerId !== activePointerId.current) return;
        const rect = canvas!.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const pressure = e.pressure > 0 ? e.pressure : 0.5;
        currentStroke.current.push([x, y, pressure]);
        const strokeColor = mode === "erase" ? "#ffffff" : color;
        renderStroke(currentStroke.current, strokeColor, brushSize);
        currentStroke.current = [];
        activePointerId.current = null;
      }

      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);

      return () => {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      };
    }, [mode, brushSize, color]);

    return (
      <canvas
        ref={canvasRef}
        style={{ touchAction: "none", display: "block", cursor: "crosshair" }}
      />
    );
  }
);

DrawingCanvas.displayName = "DrawingCanvas";

export default DrawingCanvas;
