"use client";
// TEMPORARY: see page.tsx.
import { Canvas } from "@react-three/fiber";
import { Bouquet } from "@/components/scene/Bouquet";
import Scene from "@/components/scene/Scene";

const VIEWS: Record<string, [number, number, number]> = { top: [0, 13, 0.01], side: [13, 0.4, 0], back: [0, 2.6, -13], front: [0, 0.5, 13] };
const noop = () => {};

export default function Bench() {
  const q = new URLSearchParams(window.location.search);
  const view = VIEWS[q.get("view") ?? ""];
  const t = Number(q.get("t") ?? 0);
  return (
    <div style={{ position: "fixed", inset: 0, background: "#050507" }}>
      {view ? (
        <Canvas camera={{ position: view, fov: 28 }} onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
          <color attach="background" args={["#20202a"]} />
          <hemisphereLight args={["#ffffff", "#8a8a9a", 1.4]} />
          <directionalLight position={[-5, 4, 5]} intensity={2.2} />
          <Bouquet playing run={0} startAt={t} onBloomed={noop} onTouch={noop} />
        </Canvas>
      ) : (
        <Scene playing={!q.has("dark")} run={0} letter={q.has("letter")} finale={q.has("finale")} startAt={t} onBloomed={noop} onTouch={(flower, at) => console.log("touch", flower, at)} />
      )}
    </div>
  );
}
