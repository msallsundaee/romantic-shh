"use client";
// The night around the bouquet: dark and calm, with the odd shooting star, and fireworks when they are earned.
// It does not turn when the bouquet is turned.

import { Bursts } from "./Bursts";
import { DriftingPetals } from "./DriftingPetals";
import { Fireflies } from "./Fireflies";
import { NightSky } from "./NightSky";
import { ShootingStars } from "./ShootingStars";

export { burst } from "./Bursts";

export function Atmosphere({ finale }: { finale: boolean }) {
  return (
    <>
      <NightSky />
      <ShootingStars finale={finale} />
      <DriftingPetals finale={finale} />
      <Fireflies />
      <Bursts finale={finale} />
    </>
  );
}
