// npm run publier : construit l'application dans ../../challenges/desert-guard, servie par « Les Nuits de 2026 »
import { build } from "vite";
import { build as esbuild } from "esbuild";
import fs from "node:fs";
Object.assign(process.env, { BASE: "/c/desert-guard/", VITE_API_BASE: "/api/desert", VITE_TRACKS: "local" });
const sortie = "../../challenges/desert-guard";
await build({ build: { outDir: sortie, emptyOutDir: true } });
await esbuild({ entryPoints: ["server/store.ts"], bundle: true, platform: "node", format: "cjs", outfile: "../../desert-store.js", define: { "import.meta": "{}" } });
fs.writeFileSync(sortie + "/challenge.json", JSON.stringify({ title: "Desert Guard 2040", author: "thndrgo-bit, Chady Osman", type: "IoT", description: "Le cockpit d'un explorateur du désert : santé, eau, météo, GPS hors ligne et carte des ressources vitales.", lieu: "observatoire", epoque: "futur", updated: 1 }, null, 2) + "\n");
