import { createFileRoute } from "@tanstack/react-router";
import { GameRoot } from "../components/game/GameRoot";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Dual Velocity — 3D Split-Screen 2-Player Racing Game" },
      {
        name: "description",
        content:
          "Dual Velocity is a neon 3D split-screen racing game for two players on one keyboard. Pick a car, race 3 laps on the Neon Circuit, use nitro, and take the win.",
      },
      { property: "og:title", content: "Dual Velocity — Two Drivers. One Track. One Winner." },
      {
        property: "og:description",
        content:
          "Local 2-player split-screen 3D arcade racing in your browser: four cars, nitro boosts, checkpoints and a neon night circuit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GameRoot,
});
