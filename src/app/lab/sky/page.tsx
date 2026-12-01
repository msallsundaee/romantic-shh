"use client";
// TEMPORARY bench for the night atmosphere: /lab/sky (?finale, ?zoom). Deleted before shipping.
import dynamic from "next/dynamic";

const Bench = dynamic(() => import("./Bench"), { ssr: false });

export default function Sky() {
  return <Bench />;
}
