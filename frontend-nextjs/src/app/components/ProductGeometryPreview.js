"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Path, Shape, Vector2 } from "three";
import { useMemo, useState } from "react";

function positive(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function unitToMm(unit) {
  return {
    mm: 1,
    cm: 10,
    m: 1000,
    in: 25.4,
    ft: 304.8,
  }[unit || "mm"] || 1;
}

function buildRawGeometry(dimensions) {
  const m = dimensions?.measurements || {};
  const get = (key) => positive(dimensions?.[key] ?? m[key]);
  let result = null;

  switch (dimensions?.shape) {
    case "cuboid":
    case "extrusion": {
      const l = get("length"), w = get("width"), h = get("height");
      if (l && w && h) result = {
        type: "box",
        values: [l, h, w],
        label: dimensions.shape === "extrusion" ? "Extrusion" : "Cuboid",
      };
      break;
    }
    case "plate": {
      const l = get("length"), w = get("width"), t = get("thickness");
      if (l && w && t) result = {
        type: "box", values: [l, t, w], label: "Plate",
      };
      break;
    }
    case "cylinder": {
      const d = get("diameter"), h = get("height");
      if (d && h) result = {
        type: "cylinder", values: [d / 2, d / 2, h], label: "Cylinder",
      };
      break;
    }
    case "stepped-cylinder": {
      const rawSections = dimensions?.measurements?.sections;

      if (!Array.isArray(rawSections) || rawSections.length === 0) {
        result = { error: "Add at least one stepped-cylinder section." };
        break;
      }

      if (rawSections.length > 20) {
        result = { error: "A stepped cylinder can have a maximum of 20 sections." };
        break;
      }

      const sections = rawSections.map((section) => ({
        diameter: Number(section?.diameter),
        length: Number(section?.length),
      }));

      const invalid = sections.some((section) =>
        !Number.isFinite(section.diameter) ||
        !Number.isFinite(section.length) ||
        section.diameter <= 0 ||
        section.length <= 0
      );

      if (invalid) {
        result = { error: "Every stepped-cylinder section needs a positive diameter and length." };
        break;
      }

      const maxRadius = Math.max(...sections.map((section) => section.diameter / 2));
      const totalLength = sections.reduce((sum, section) => sum + section.length, 0);

      result = {
        type: "steppedCylinder",
        values: [maxRadius, totalLength],
        sections,
        label: "Stepped cylinder",
      };
      break;
    }
    case "bottle-profile": {
      const custom = Array.isArray(m.customMeasurements)
        ? m.customMeasurements
        : [];

      const readCustom = (name) => {
        const entry = custom.find((item) => item?.name === name);
        return positive(entry?.value);
      };

      const bodyDiameter = readCustom("bodyDiameter");
      const bodyHeight = readCustom("bodyHeight");
      const neckDiameter = readCustom("neckDiameter");
      const neckHeight = readCustom("neckHeight");
      const shoulderHeight = readCustom("shoulderHeight");

      if (!bodyDiameter || !bodyHeight || !neckDiameter ||
          !neckHeight || !shoulderHeight) {
        result = {
          error: "Enter all five bottle measurements to preview the profile.",
        };
      } else if (neckDiameter >= bodyDiameter) {
        result = {
          error: "Bottle neck diameter must be smaller than body diameter.",
        };
      } else {
        const totalHeight = bodyHeight + shoulderHeight + neckHeight;
        const bottomY = -totalHeight / 2;
        const bodyTopY = bottomY + bodyHeight;
        const neckBottomY = bodyTopY + shoulderHeight;
        const topY = totalHeight / 2;

        result = {
          type: "bottleProfile",
          values: [bodyDiameter / 2, totalHeight],
          points: [
            [0, bottomY],
            [bodyDiameter / 2, bottomY],
            [bodyDiameter / 2, bodyTopY],
            [neckDiameter / 2, neckBottomY],
            [neckDiameter / 2, topY],
            [0, topY],
          ],
          label: "Bottle profile",
        };
      }
      break;
    }
    case "sphere": {
      const d = get("diameter") || get("radius") * 2;
      if (d) result = { type: "sphere", values: [d / 2], label: "Sphere" };
      break;
    }
    case "cone": {
      const d = get("diameter"), h = get("height");
      if (d && h) result = {
        type: "cone", values: [d / 2, h], label: "Cone",
      };
      break;
    }
    case "frustum": {
      const top = get("diameter"), bottom = get("outerDiameter"), h = get("height");
      if (top && bottom && h) result = {
        type: "cylinder", values: [top / 2, bottom / 2, h], label: "Frustum",
      };
      break;
    }
    case "rod": {
      const d = get("diameter"), l = get("length");
      if (d && l) result = {
        type: "cylinder", values: [d / 2, d / 2, l], label: "Rod / shaft",
      };
      break;
    }
    case "disc": {
      const d = get("diameter"), t = get("thickness");
      if (d && t) result = {
        type: "cylinder", values: [d / 2, d / 2, t], label: "Disc",
      };
      break;
    }
    case "tube": {
      const outer = get("outerDiameter");
      const inner = get("innerDiameter");
      const length = get("length");

      if (!outer) result = { error: "Enter a valid outer diameter for the tube." };
      else if (!inner) result = { error: "Enter a valid inner diameter for the tube." };
      else if (inner >= outer) result = { error: "Tube inner diameter must be smaller than its outer diameter." };
      else if (!length) result = { error: "Enter a valid tube length." };
      else result = {
        type: "hollowCylinder",
        values: [outer / 2, inner / 2, length],
        label: "Tube",
      };
      break;
    }
    case "ring": {
      const outer = get("outerDiameter");
      const inner = get("innerDiameter");
      const thickness = get("thickness");

      if (!outer) result = { error: "Enter a valid outer diameter for the ring." };
      else if (!inner) result = { error: "Enter a valid inner diameter for the ring." };
      else if (inner >= outer) result = { error: "Ring inner diameter must be smaller than its outer diameter." };
      else if (!thickness) result = { error: "Enter a valid ring thickness." };
      else result = {
        type: "hollowCylinder",
        values: [outer / 2, inner / 2, thickness],
        label: "Ring",
      };
      break;
    }
    default:
      return null;
  }

  if (!result) return null;
  if (result.error) return result;

  const factor = unitToMm(dimensions?.unit);
  const values = result.values.map((value) => value * factor);
  const sections = result.sections?.map((section) => ({
    radius: (section.diameter / 2) * factor,
    length: section.length * factor,
  }));
  const points = result.points?.map(([radius, height]) => [
    radius * factor,
    height * factor,
  ]);

  let halfExtents;
  if (result.type === "box") {
    halfExtents = [values[0] / 2, values[1] / 2, values[2] / 2];
  } else if (result.type === "sphere") {
    halfExtents = [values[0], values[0], values[0]];
  } else if (result.type === "cone") {
    const radius = values[0];
    const height = values[1];
    halfExtents = [radius, height / 2, radius];
  } else if (
    result.type === "steppedCylinder" ||
    result.type === "bottleProfile"
  ) {
    halfExtents = [values[0], values[1] / 2, values[0]];
  } else {
    const radius = Math.max(values[0], values[1]);
    const height = values[2];
    halfExtents = [radius, height / 2, radius];
  }

  return { ...result, values, sections, points, halfExtents };
}

function PreviewObject({ geometry, scale = 1, position = [0, 0, 0] }) {
  const material = (
    <meshStandardMaterial color="#4f9bd8" roughness={0.48} metalness={0.18} />
  );

  const scaled = geometry.values.map((value) => value * scale);

  if (geometry.type === "steppedCylinder") {
    return (
      <group>
        {geometry.sections.map((section, index) => {
          const sectionLength = section.length * scale;
          const precedingLength = geometry.sections
            .slice(0, index)
            .reduce((total, item) => total + item.length * scale, 0);
          const centreY =
            -scaled[1] / 2 + precedingLength + sectionLength / 2;

          return (
            <mesh
              key={index}
              position={[
                position[0],
                position[1] + centreY,
                position[2],
              ]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry
                args={[
                  section.radius * scale,
                  section.radius * scale,
                  sectionLength,
                  48,
                ]}
              />
              {material}
            </mesh>
          );
        })}
      </group>
    );
  }

  if (geometry.type === "bottleProfile") {
    return (
      <mesh position={position} castShadow receiveShadow>
        <latheGeometry
          args={[
            geometry.points.map(
              ([radius, height]) =>
                new Vector2(radius * scale, height * scale)
            ),
            48,
          ]}
        />
        {material}
      </mesh>
    );
  }

  if (geometry.type === "box") {
    return (
      <mesh position={position} castShadow receiveShadow>
        <boxGeometry args={scaled} />
        {material}
      </mesh>
    );
  }

  if (geometry.type === "sphere") {
    return (
      <mesh position={position} castShadow receiveShadow>
        <sphereGeometry args={[scaled[0], 40, 28]} />
        {material}
      </mesh>
    );
  }

  if (geometry.type === "cone") {
    return (
      <mesh position={position} castShadow receiveShadow>
        <coneGeometry args={[scaled[0], scaled[1], 48]} />
        {material}
      </mesh>
    );
  }

  if (geometry.type === "hollowCylinder") {
    const outerRadius = scaled[0];
    const innerRadius = scaled[1];
    const depth = scaled[2];

    const crossSection = new Shape();
    crossSection.absarc(
      0, 0, outerRadius, 0, Math.PI * 2, false
    );

    const innerHole = new Path();
    innerHole.absarc(
      0, 0, innerRadius, 0, Math.PI * 2, true
    );
    crossSection.holes.push(innerHole);

    return (
      <mesh
        position={[
          position[0],
          position[1] + depth / 2,
          position[2],
        ]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        <extrudeGeometry
          args={[crossSection, {
            depth,
            bevelEnabled: false,
            curveSegments: 48,
          }]}
        />
        {material}
      </mesh>
    );
  }

  return (
    <mesh position={position} castShadow receiveShadow>
      <cylinderGeometry args={[scaled[0], scaled[1], scaled[2], 48]} />
      {material}
    </mesh>
  );
}

function buildSinglePreview(dimensions) {
  const raw = buildRawGeometry(dimensions);
  if (!raw) return null;
  if (raw.error) return { error: raw.error };

  const largest = Math.max(...raw.values);
  return {
    geometry: raw,
    scale: 2.6 / largest,
  };
}

function buildAssemblyPreview(dimensions, exploded = false) {
  const components = dimensions?.components || [];

  if (!components.length) {
    return { error: "Add components with dimensions to create an assembly preview." };
  }

  const prepared = [];
  const missing = [];

  components.forEach((component, index) => {
    const name = component.name || `Component ${index + 1}`;
    const geometry = buildRawGeometry(component);

    if (!geometry) {
      missing.push(`${name}: enter supported shape dimensions`);
      return;
    }

    if (geometry.error) {
      missing.push(`${name}: ${geometry.error}`);
      return;
    }

    const quantity = Number(component.quantity ?? 1);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      missing.push(`${name}: quantity must be a whole number between 1 and 100`);
      return;
    }

    const positions = quantity === 1
      ? [component.position || {}]
      : Array.isArray(component.instances)
        ? component.instances
        : [];

    if (quantity > 1 && positions.length !== quantity) {
      missing.push(
        `${name}: provide individual centre coordinates for all ${quantity} instances`
      );
      return;
    }

    const factor = unitToMm(component.unit || dimensions.unit);

    positions.forEach((position, instanceIndex) => {
      const hasPosition = position && ["x", "y", "z"].every((axis) =>
        position[axis] !== undefined &&
        position[axis] !== null &&
        position[axis] !== "" &&
        Number.isFinite(Number(position[axis]))
      );

      if (!hasPosition) {
        missing.push(
          quantity === 1
            ? `${name}: enter all three centre coordinates`
            : `${name}: enter all three centre coordinates for instance ${instanceIndex + 1}`
        );
        return;
      }

      const coordinates = ["x", "y", "z"].map(
        (axis) => Number(position[axis]) * factor
      );

      prepared.push({
        name,
        componentIndex: index,
        instanceNumber: instanceIndex + 1,
        quantity,
        geometry,
        coordinates,
      });
    });
  });

  if (missing.length) {
    return {
      error: "Complete the following details before displaying the assembly:",
      missing,
    };
  }

  if (!prepared.length) {
    return { error: "No components are ready for preview." };
  }

  const originalBounds = [0, 1, 2].map((axis) => {
    const lows = prepared.map(
      (item) => item.coordinates[axis] - item.geometry.halfExtents[axis]
    );
    const highs = prepared.map(
      (item) => item.coordinates[axis] + item.geometry.halfExtents[axis]
    );
    return [Math.min(...lows), Math.max(...highs)];
  });

  const originalLargestSpan = Math.max(
    ...originalBounds.map(([min, max]) => max - min),
    1
  );
  const assemblyCenter = originalBounds.map(
    ([min, max]) => (min + max) / 2
  );

  // Find the centre of each component group. Repeated instances stay together.
  const groupCentres = new Map();

  prepared.forEach((item) => {
    const current = groupCentres.get(item.componentIndex) || {
      total: [0, 0, 0],
      count: 0,
    };

    item.coordinates.forEach((coordinate, axis) => {
      current.total[axis] += coordinate;
    });
    current.count += 1;
    groupCentres.set(item.componentIndex, current);
  });

  groupCentres.forEach((group) => {
    group.centre = group.total.map((value) => value / group.count);
  });

  const explodedDistance = originalLargestSpan * 0.22;

  const displayComponents = prepared.map((item) => {
    const group = groupCentres.get(item.componentIndex);
    const direction = group.centre.map(
      (coordinate, axis) => coordinate - assemblyCenter[axis]
    );
    const magnitude = Math.hypot(...direction);

    const displayCoordinates = item.coordinates.map((coordinate, axis) => {
      if (!exploded || magnitude < 0.000001) return coordinate;

      return coordinate +
        (direction[axis] / magnitude) * explodedDistance;
    });

    return { ...item, displayCoordinates };
  });

  const bounds = [0, 1, 2].map((axis) => {
    const lows = displayComponents.map(
      (item) => item.displayCoordinates[axis] - item.geometry.halfExtents[axis]
    );
    const highs = displayComponents.map(
      (item) => item.displayCoordinates[axis] + item.geometry.halfExtents[axis]
    );
    return [Math.min(...lows), Math.max(...highs)];
  });

  const largestSpan = Math.max(
    ...bounds.map(([min, max]) => max - min),
    1
  );
  const scale = 2.6 / largestSpan;
  const center = bounds.map(([min, max]) => (min + max) / 2);

  return {
    components: displayComponents.map((item) => ({
      ...item,
      position: item.displayCoordinates.map(
        (coordinate, axis) => (coordinate - center[axis]) * scale
      ),
    })),
    scale,
  };
}

export default function ProductGeometryPreview({ dimensions }) {
  const isMulti = dimensions?.shape === "multi-component";
  const [exploded, setExploded] = useState(false);

  const preview = useMemo(
    () => isMulti
      ? buildAssemblyPreview(dimensions, exploded)
      : buildSinglePreview(dimensions),
    [dimensions, isMulti, exploded]
  );

  const singleGeometry = !isMulti && preview?.geometry;

  return (
    <div style={{
      display: "grid",
      gap: 10,
      padding: 14,
      border: "1px solid #334155",
      borderRadius: 10,
      background: "#0d1625",
    }}>
      <div>
        <h3 style={{ margin: 0, color: "#e2e8f0", fontSize: 16 }}>
          Live 3D product preview
        </h3>
        <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: 12 }}>
          Drag to rotate and scroll to zoom. The preview updates as you enter measurements and positions.
        </p>
      </div>

      {isMulti && preview?.components && (
        <button
          type="button"
          onClick={() => setExploded((current) => !current)}
          aria-pressed={exploded}
          style={{
            justifySelf: "start",
            padding: "8px 12px",
            border: "1px solid #52647a",
            borderRadius: 6,
            background: exploded ? "#1d4ed8" : "#17263a",
            color: "#e2e8f0",
            cursor: "pointer",
            fontSize: 12,
          }}
        >
          {exploded ? "Show actual assembly positions" : "Show exploded view"}
        </button>
      )}

      <div style={{
        height: 320,
        overflow: "hidden",
        borderRadius: 8,
        background: "#080f1b",
      }}>
        {(singleGeometry || (isMulti && preview?.components)) ? (
          <Canvas camera={{ position: [4, 3.2, 4], fov: 42 }}>
            <ambientLight intensity={0.75} />
            <directionalLight position={[5, 7, 5]} intensity={1.5} />
            <directionalLight position={[-4, 2, -3]} intensity={0.45} />

            {singleGeometry ? (
              <PreviewObject
                geometry={singleGeometry}
                scale={preview.scale}
              />
            ) : (
              preview.components.map((component, index) => (
                <PreviewObject
                  key={`${component.componentIndex}-${component.instanceNumber}-${index}`}
                  geometry={component.geometry}
                  scale={preview.scale}
                  position={component.position}
                />
              ))
            )}

            <gridHelper args={[5, 10, "#52647a", "#26364a"]} position={[0, -1.45, 0]} />
            <OrbitControls makeDefault enableDamping />
          </Canvas>
        ) : (
          <div style={{
            height: "100%",
            display: "grid",
            placeItems: "center",
            padding: 24,
            textAlign: "center",
            color: "#94a3b8",
            fontSize: 13,
          }}>
            <div>
              {preview?.error || (
                dimensions?.shape
                  ? "Enter all required positive measurements for this shape. This shape may not yet be supported by the viewer."
                  : "Select a shape and enter its verified dimensions to generate a preview."
              )}
              {preview?.missing?.map((item) => (
                <div key={item} style={{ marginTop: 6 }}>{item}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {singleGeometry && (
        <p style={{ margin: 0, color: "#93c5fd", fontSize: 12 }}>
          {singleGeometry.label} · {dimensions.unit || "mm"}
        </p>
      )}

      {isMulti && preview?.components && (
        <div style={{ color: "#93c5fd", fontSize: 12 }}>
          **Assembly components**
          {preview.components.map((component, index) => (
            <div key={`${component.componentIndex}-${component.instanceNumber}-${index}`}>
              {component.name}
              {component.quantity > 1
                ? ` · Instance ${component.instanceNumber} of ${component.quantity}`
                : " · Single instance"}
            </div>
          ))}
          <p style={{ color: "#94a3b8" }}>
            {exploded
              ? "Exploded view: component groups are visually separated. This does not change their saved centre coordinates."
              : "Each instance is shown at its own specified centre coordinates. Repeated components are not placed automatically."}
          </p>
        </div>
      )}

      <p style={{ margin: 0, color: "#94a3b8", fontSize: 11, lineHeight: 1.5 }}>
        This is a proportional, illustrative preview, not a CAD model or manufacturing drawing.
        It does not infer missing measurements, tolerances, wall thicknesses or component positions.
        Component positions are interpreted as component-centre coordinates relative to the assembly origin.
      </p>
    </div>
  );
}
