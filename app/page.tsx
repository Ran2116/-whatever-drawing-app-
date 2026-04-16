"use client";

import { useRef, useState } from "react";
import DrawingCanvas, { DrawingCanvasHandle } from "@/components/DrawingCanvas";
import Toolbar from "@/components/Toolbar";
import GeneratedImage from "@/components/GeneratedImage";

export default function Home() {
  const [mode, setMode] = useState<"draw" | "erase">("draw");
  const [brushSize, setBrushSize] = useState(8);
  const [color, setColor] = useState("#000000");
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const canvasRef = useRef<DrawingCanvasHandle>(null);

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.imageUrl) {
        setGeneratedImageUrl(data.imageUrl);
      }
    } catch (err) {
      console.error("Generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main style={{ display: "flex", flexDirection: "row", alignItems: "flex-start", gap: "32px", padding: "24px" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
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
          onClick={handleGenerate}
          disabled={isGenerating}
          style={{
            marginTop: "12px",
            padding: "6px 14px",
            cursor: isGenerating ? "not-allowed" : "pointer",
            opacity: isGenerating ? 0.6 : 1,
          }}
        >
          {isGenerating ? "Generating…" : "Generate"}
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ height: "44px", display: "flex", alignItems: "center" }}>
          <span style={{ fontSize: "13px", color: "#888" }}>fal.ai output</span>
        </div>
        <GeneratedImage imageUrl={generatedImageUrl} isGenerating={isGenerating} />
      </div>
    </main>
  );
}
