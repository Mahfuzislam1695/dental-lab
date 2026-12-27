"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import type { ScanFormat } from "@/lib/files";

import { buildScanModel, type ScanModel } from "./build-model";

const FIELD_OF_VIEW = 45;

/** True when the browser can create a WebGL context at all. */
function supportsWebGl(): boolean {
  const canvas = document.createElement("canvas");
  return canvas.getContext("webgl2") !== null || canvas.getContext("webgl") !== null;
}

function parseScan(data: ArrayBuffer, format: ScanFormat): ScanModel | null {
  try {
    return buildScanModel(data, format);
  } catch (error) {
    console.error("The scan could not be parsed", error);
    return null;
  }
}

export interface ScanCanvasProps {
  /** Bytes of the scan file. */
  data: ArrayBuffer;
  format: ScanFormat;
  /** Name of the scan, for the accessible description of the view. */
  name: string;
}

/** Draws a 3D scan that can be rotated, zoomed and panned with mouse or touch. */
export function ScanCanvas({ data, format, name }: ScanCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<() => void>(undefined);
  const [webGl] = useState(supportsWebGl);
  const model = useMemo(() => parseScan(data, format), [data, format]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !model || !webGl) return;

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `3D view of ${name}`);
    canvas.className = "block size-full rounded-lg outline-none";
    container.append(canvas);

    const distance = (model.radius / Math.sin((FIELD_OF_VIEW * Math.PI) / 360)) * 1.15;
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, distance / 100, distance * 100);
    camera.position.set(distance * 0.45, distance * 0.4, distance * 0.8);

    // The key light travels with the camera, so the side being looked at is always lit.
    const keyLight = new DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(0.4, 0.8, 1);
    camera.add(keyLight);

    const scene = new Scene();
    scene.add(new AmbientLight(0xffffff, 0.9), camera, model.object);

    const render = () => renderer.render(scene, camera);

    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = model.radius * 0.2;
    controls.maxDistance = distance * 10;
    controls.saveState();
    controls.addEventListener("change", render);
    resetRef.current = () => controls.reset();

    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      render();
    });
    resize.observe(container);

    return () => {
      resize.disconnect();
      resetRef.current = undefined;
      controls.removeEventListener("change", render);
      controls.dispose();
      // Buffers are uploaded again if the same model is shown once more.
      model.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [model, name, webGl]);

  if (!webGl) {
    return (
      <p role="alert" className="p-6 text-center text-sm text-detail-label">
        This browser cannot show 3D scans. Download the file to open it in other software.
      </p>
    );
  }
  if (!model) {
    return (
      <p role="alert" className="p-6 text-center text-sm text-detail-label">
        This scan could not be read. The file may be damaged.
      </p>
    );
  }

  return (
    <div>
      <div
        ref={containerRef}
        className="h-[60vh] min-h-64 w-full cursor-grab rounded-lg bg-linear-to-b from-tile to-panel-closed active:cursor-grabbing"
      />
      <div className="mt-2 flex items-center justify-between gap-4 text-sm text-detail-label">
        <p>Drag to rotate, scroll or pinch to zoom, right-drag to pan.</p>
        <button
          type="button"
          onClick={() => resetRef.current?.()}
          className="shrink-0 rounded border border-primary/50 px-2.5 py-1 font-medium text-primary transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          Reset view
        </button>
      </div>
    </div>
  );
}
