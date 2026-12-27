import {
  Box3,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { PLYLoader } from "three/addons/loaders/PLYLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

import type { ScanFormat } from "@/lib/files";

export interface ScanModel {
  /** The scan, moved so that its centre sits at the origin. */
  object: Object3D;
  /** Radius of the sphere that encloses the scan, for framing the camera. */
  radius: number;
  /** Frees the GPU memory held by the scan. */
  dispose: () => void;
}

/** Plaster-like surface. Scans are often open shells, so both sides are lit. */
function createMaterial(geometry?: BufferGeometry): MeshStandardMaterial {
  const hasColors = geometry?.hasAttribute("color") ?? false;
  return new MeshStandardMaterial({
    color: hasColors ? 0xffffff : 0xe8e2d6,
    vertexColors: hasColors,
    roughness: 0.6,
    metalness: 0.05,
    side: DoubleSide,
  });
}

function fromGeometry(geometry: BufferGeometry): ScanModel {
  if (!geometry.hasAttribute("normal")) geometry.computeVertexNormals();
  geometry.center();
  geometry.computeBoundingSphere();
  const material = createMaterial(geometry);

  return {
    object: new Mesh(geometry, material),
    radius: geometry.boundingSphere?.radius ?? 0,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

function fromObj(text: string): ScanModel {
  const group = new OBJLoader().parse(text);
  const material = createMaterial();
  const geometries: BufferGeometry[] = [];
  group.traverse((child) => {
    if (child instanceof Mesh) {
      const geometry: BufferGeometry = child.geometry;
      if (!geometry.hasAttribute("normal")) geometry.computeVertexNormals();
      geometries.push(geometry);
      child.material = material;
    }
  });

  const box = new Box3().setFromObject(group);
  group.position.sub(box.getCenter(new Vector3()));

  return {
    object: group,
    radius: box.getSize(new Vector3()).length() / 2,
    dispose: () => {
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Parses a scan file into something the viewer can draw. Throws when the file
 * is damaged or holds no surface.
 */
export function buildScanModel(data: ArrayBuffer, format: ScanFormat): ScanModel {
  const model =
    format === "obj"
      ? fromObj(new TextDecoder().decode(data))
      : fromGeometry(format === "stl" ? new STLLoader().parse(data) : new PLYLoader().parse(data));
  if (!(model.radius > 0)) {
    model.dispose();
    throw new Error("The scan contains no surface");
  }
  return model;
}
