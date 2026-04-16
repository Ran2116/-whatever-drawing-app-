"use client";

interface Props {
  mode: "draw" | "erase";
  brushSize: number;
  color: string;
  onModeChange: (mode: "draw" | "erase") => void;
  onBrushSizeChange: (size: number) => void;
  onColorChange: (color: string) => void;
}

export default function Toolbar({
  mode,
  brushSize,
  color,
  onModeChange,
  onBrushSizeChange,
  onColorChange,
}: Props) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 0", marginBottom: "8px" }}>
      <button
        onClick={() => onModeChange("draw")}
        style={{
          padding: "6px 14px",
          fontWeight: mode === "draw" ? "bold" : "normal",
          background: mode === "draw" ? "#222" : "#eee",
          color: mode === "draw" ? "#fff" : "#222",
          border: "1px solid #ccc",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        Draw
      </button>
      <button
        onClick={() => onModeChange("erase")}
        style={{
          padding: "6px 14px",
          fontWeight: mode === "erase" ? "bold" : "normal",
          background: mode === "erase" ? "#222" : "#eee",
          color: mode === "erase" ? "#fff" : "#222",
          border: "1px solid #ccc",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        Erase
      </button>
      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        Size: {brushSize}
        <input
          type="range"
          min={2}
          max={40}
          value={brushSize}
          onChange={(e) => onBrushSizeChange(Number(e.target.value))}
        />
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        Color:
        <input
          type="color"
          value={color}
          onChange={(e) => onColorChange(e.target.value)}
        />
      </label>
    </div>
  );
}
