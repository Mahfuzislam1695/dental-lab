"use client";

import dynamic from "next/dynamic";

import { LoadingState } from "@/components/shared/states";

/**
 * Viewer for STL, PLY and OBJ scans. The 3D engine is large and needs a
 * browser, so it is downloaded only when a scan is actually opened.
 */
export const ScanViewer = dynamic(
  () => import("./scan-canvas").then((module) => module.ScanCanvas),
  { ssr: false, loading: () => <LoadingState label="Loading 3D viewer" /> }
);
