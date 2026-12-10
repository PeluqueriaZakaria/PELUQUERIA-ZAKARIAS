"use client";

import { useEffect, useState } from "react";
import { loadCatalog } from "@/lib/booking/api";
import type { Catalog } from "@/types";

export type CatalogState = { status: "loading" } | { status: "error" } | { status: "ready"; catalog: Catalog | null };

export function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    loadCatalog().then(
      (catalog) => alive && setState({ status: "ready", catalog }),
      () => alive && setState({ status: "error" }),
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
