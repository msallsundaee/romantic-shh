"use client";
// TEMPORARY tuning bench for the bouquet: /lab?t=30 (&view=side|back|top, &dark, &letter). Deleted before shipping.
import dynamic from "next/dynamic";

const Bench = dynamic(() => import("./Bench"), { ssr: false });

export default function Lab() {
  return <Bench />;
}
