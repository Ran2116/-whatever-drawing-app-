import { fal } from "@fal-ai/client";

fal.config({ credentials: process.env.FAL_KEY });

export async function POST() {
  try {
    const result = await fal.run("fal-ai/flux-2/klein/4b", {
      input: {
        prompt: "a detailed illustration based on a sketch",
        num_inference_steps: 4,
      },
    });

    const images = (result.data as { images: { url: string }[] }).images;
    const imageUrl = images?.[0]?.url;

    if (!imageUrl) {
      return Response.json({ error: "No image returned" }, { status: 500 });
    }

    return Response.json({ imageUrl });
  } catch (err) {
    console.error("fal.ai error:", err);
    return Response.json({ error: "Generation failed" }, { status: 500 });
  }
}
