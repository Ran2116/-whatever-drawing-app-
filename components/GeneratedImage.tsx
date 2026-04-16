"use client";

interface Props {
  imageUrl: string | null;
  isGenerating: boolean;
}

export default function GeneratedImage({ imageUrl, isGenerating }: Props) {
  const containerStyle: React.CSSProperties = {
    width: "800px",
    height: "600px",
    border: "1px solid #ccc",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f9f9f9",
    overflow: "hidden",
  };

  if (isGenerating) {
    return (
      <div style={containerStyle}>
        <span style={{ color: "#888", fontSize: "14px" }}>Generating…</span>
      </div>
    );
  }

  if (imageUrl) {
    return (
      <div style={containerStyle}>
        <img
          src={imageUrl}
          alt="Generated"
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <span style={{ color: "#aaa", fontSize: "14px" }}>Your generated image will appear here</span>
    </div>
  );
}
