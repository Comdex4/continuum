"use client";

import { Sim } from "./registry";
import type { SimProps } from "./SimFrame";

export function SimClient(props: SimProps & { id: string }) {
  return <Sim {...props} />;
}
