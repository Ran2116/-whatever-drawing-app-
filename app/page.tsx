"use client";

import { useRef, useState } from "react";
import DrawingCanvas, { DrawingCanvasHandle } from "@/components/DrawingCanvas";
import Toolbar from "@/components/Toolbar";

export default function Home() {
  const [mode, setMode] = useState<"draw" | "erase">("draw");
  const [brushSize, setBrushSize] = useState(8);
  const [color, setColor] = useState("#000000");
  const canvasRef = useRef<DrawingCanvasHandle>(null);

  function handleExport() {
    const dataURL = canvasRef.current?.getImageDataURL();
    console.log("Canvas export:", dataURL);
  }

  return (
    <main style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "24px" }}>
      <Toolbar
        mode={mode}
        brushSize={brushSize}
        color={color}
        onModeChange={setMode}
        onBrushSizeChange={setBrushSize}
        onColorChange={setColor}
      />
      <DrawingCanvas
        ref={canvasRef}
        mode={mode}
        brushSize={brushSize}
        color={color}
      />
      <button
        onClick={handleExport}
        style={{ marginTop: "12px", padding: "6px 14px", cursor: "pointer" }}
      >
        Export PNG
      </button>
    </main>
  );
}
