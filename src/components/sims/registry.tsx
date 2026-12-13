"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { SimProps } from "./SimFrame";
import type { SimMeta } from "./meta";


const loading = () => <div className="ticks flex h-[360px] items-center justify-center border border-line"><p className="label pulse-dot">Loading instrument</p></div>;

export const SIMS: Record<string, { meta: SimMeta; Component: ComponentType<SimProps> }> = {
  tangent: {
    meta: { id: "tangent", title: "Secant → tangent", subject: "Mathematics", conceptId: "derivative", model: "exact", description: "Shrink h and watch the difference quotient converge to the derivative." },
    Component: dynamic(() => import("./TangentSim"), { ssr: false, loading }),
  },
  slice: {
    meta: { id: "slice", title: "Partial-derivative slices", subject: "Mathematics", conceptId: "partial-derivative", model: "exact", description: "Contours of f(x, y), slices along each axis, and the gradient." },
    Component: dynamic(() => import("./SliceSim"), { ssr: false, loading }),
  },
  molecules: {
    meta: { id: "molecules", title: "Kinetic gas pressure", subject: "Physics", conceptId: "fluid-density-pressure", model: "numerical", description: "Pressure as the momentum flux of molecular impacts." },
    Component: dynamic(() => import("./MoleculesSim"), { ssr: false, loading }),
  },
  "pressure-tank": {
    meta: { id: "pressure-tank", title: "Hydrostatic tank", subject: "Fluid dynamics", conceptId: "hydrostatic-pressure", model: "exact", description: "Pressure grows linearly with depth, whatever the container's shape." },
    Component: dynamic(() => import("./TankSim"), { ssr: false, loading }),
  },
  venturi: {
    meta: { id: "venturi", title: "Venturi meter", subject: "Fluid dynamics", conceptId: "bernoulli", model: "exact", description: "Continuity and Bernoulli in a contracting pipe, with piezometers and cavitation." },
    Component: dynamic(() => import("./VenturiSim"), { ssr: false, loading }),
  },
  couette: {
    meta: { id: "couette", title: "Shear between plates", subject: "Fluid dynamics", conceptId: "viscosity", model: "exact", description: "Couette–Poiseuille flow: velocity profile, dye lines and wall shear stress." },
    Component: dynamic(() => import("./CouetteSim"), { ssr: false, loading }),
  },
  reynolds: {
    meta: { id: "reynolds", title: "Reynolds' experiment", subject: "Fluid dynamics", conceptId: "reynolds-number", model: "illustrative", description: "Laminar, transitional and turbulent pipe flow, with velocity profiles." },
    Component: dynamic(() => import("./ReynoldsSim"), { ssr: false, loading }),
  },
  airfoil: {
    meta: { id: "airfoil", title: "Airfoil in potential flow", subject: "Aerospace", conceptId: "airfoil-lift", model: "exact", description: "Joukowski airfoil with the Kutta condition: streamlines, Cp and lift." },
    Component: dynamic(() => import("./AirfoilSim"), { ssr: false, loading }),
  },
  orbit: {
    meta: { id: "orbit", title: "Two-body orbit", subject: "Aerospace", conceptId: "orbital-mechanics", model: "numerical", description: "Change the periapsis speed: circle, ellipse, escape." },
    Component: dynamic(() => import("./OrbitSim"), { ssr: false, loading }),
  },
};

export function Sim({ id, ...props }: SimProps & { id: string }) {
  const s = SIMS[id];
  if (!s) return <p className="text-bad text-sm">Unknown instrument “{id}”.</p>;
  const C = s.Component;
  return <C {...props} />;
}
