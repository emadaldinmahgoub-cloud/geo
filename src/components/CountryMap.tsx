import { useEffect, useMemo, useState } from 'react';
import { geoAzimuthalEqualArea, geoGraticule10, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { Country } from '../types/game';

interface WorldData {
  collection: FeatureCollection<Geometry>;
  byId: Map<string, Feature<Geometry>>;
}

let cachedWorldPromise: Promise<WorldData> | null = null;
let cachedWorldData: WorldData | null = null;

function loadWorldAtlas(): Promise<WorldData> {
  if (cachedWorldData) return Promise.resolve(cachedWorldData);
  if (!cachedWorldPromise) {
    cachedWorldPromise = import('world-atlas/countries-50m.json').then((mod) => {
      const topo = (mod.default ?? mod) as unknown as Topology<{
        countries: GeometryCollection;
      }>;
      const collection = feature(
        topo,
        topo.objects.countries
      ) as unknown as FeatureCollection<Geometry>;
      const byId = new Map<string, Feature<Geometry>>();
      for (const f of collection.features) {
        if (f.id !== undefined && f.id !== null) {
          byId.set(String(f.id).padStart(3, '0'), f);
        }
      }
      cachedWorldData = { collection, byId };
      return cachedWorldData;
    });
  }
  return cachedWorldPromise;
}

const SPECIAL_SPANS: Record<string, number> = {
  ru: 64,
  ca: 54,
  us: 52,
  cn: 46,
  br: 44,
  au: 42,
  in: 32,
  ar: 34,
  kz: 36,
  dz: 28,
  cd: 26,
  sa: 24,
  mx: 28,
  id: 34,
  sd: 24,
  ly: 22,
  ir: 24,
  mn: 28,
  pe: 22,
  td: 20,
  ne: 20,
  ao: 20,
  ml: 22,
  za: 20,
  co: 20,
  et: 18,
  bo: 19,
  mr: 20,
  eg: 18,
  tz: 18,
  ng: 18,
  ve: 18,
  na: 20,
  pk: 20,
  mz: 22,
  tr: 20,
  cl: 34,
  no: 24,
  se: 22,
  fi: 20,
  jp: 18,
  nz: 20,
  fr: 15,
  es: 15,
  de: 13,
  it: 14,
  gb: 14,
  ua: 18,
  pl: 13,
  ro: 12,
  gr: 12,
  ma: 16,
  mg: 18,
  ke: 15,
  so: 17,
  th: 16,
  vn: 16,
  ph: 16,
  my: 18,
  mm: 18,
  af: 16,
  iq: 14,
  uz: 18,
  tm: 16,
  kg: 14,
  tj: 13,
  sy: 11,
  ye: 15,
  om: 14,
  pg: 16,
  cu: 13,
  is: 14,
  by: 12,
  ec: 13,
  uy: 11,
  py: 12,
  gh: 11,
  ci: 11,
  sn: 11,
  gn: 11,
  cm: 14,
  zm: 15,
  zw: 13,
  bw: 15,
};

const WIDTH = 520;
const HEIGHT = 360;

interface CountryMapProps {
  country: Country;
  state?: 'neutral' | 'correct' | 'wrong';
  compact?: boolean;
  className?: string;
}

export function CountryMap({
  country,
  state = 'neutral',
  compact = false,
  className = '',
}: CountryMapProps) {
  const [world, setWorld] = useState<WorldData | null>(cachedWorldData);

  useEffect(() => {
    let active = true;
    if (!world) {
      loadWorldAtlas().then((data) => {
        if (active) setWorld(data);
      });
    }
    return () => {
      active = false;
    };
  }, [world]);

  const rendered = useMemo(() => {
    if (!world) return null;
    const targetFeature = world.byId.get(country.isoNumeric) ?? null;

    // Choose angular span in degrees so neighbors are always clearly framed
    const spanDeg =
      country.mapSpan ??
      SPECIAL_SPANS[country.code] ??
      (country.tier === 'hard' ? 10.5 : 15);

    const spanRad = (spanDeg * Math.PI) / 180;
    // Scale for azimuthal equal area: r = scale * 2 * sin(theta/2)
    const targetPx = Math.min(WIDTH, HEIGHT) * 0.44;
    const scale = targetPx / Math.max(0.02, Math.sin(spanRad / 4));

    const projection = geoAzimuthalEqualArea()
      .rotate([-country.lon, -country.lat])
      .scale(scale)
      .translate([WIDTH / 2, HEIGHT / 2])
      .clipAngle(Math.min(110, spanDeg * 2.2));

    const pathGen = geoPath(projection);

    const center: [number, number] = [country.lon, country.lat];

    const neighborPaths: Array<{ key: string; d: string }> = [];
    for (let i = 0; i < world.collection.features.length; i++) {
      const f = world.collection.features[i];
      const fId = String(f.id ?? '').padStart(3, '0');
      if (fId === country.isoNumeric) continue;

      const bounds = pathGen.bounds(f);
      if (
        !Number.isFinite(bounds[0][0]) ||
        bounds[1][0] < -80 ||
        bounds[0][0] > WIDTH + 80 ||
        bounds[1][1] < -80 ||
        bounds[0][1] > HEIGHT + 80
      ) {
        continue;
      }

      const d = pathGen(f);
      if (d) {
        neighborPaths.push({ key: `${fId}-${i}`, d });
      }
    }

    const targetPath = targetFeature ? pathGen(targetFeature) : null;
    const targetAreaPx = targetFeature ? pathGen.area(targetFeature) : 0;
    const centerPt = projection(center) ?? [WIDTH / 2, HEIGHT / 2];
    const graticulePath = pathGen(geoGraticule10()) ?? '';

    const needsBeacon = !targetPath || targetAreaPx < 190;

    return {
      neighborPaths,
      targetPath,
      centerPt,
      graticulePath,
      needsBeacon,
    };
  }, [world, country]);

  const highlightFill =
    state === 'correct'
      ? '#0D7A6E'
      : state === 'wrong'
        ? '#C83E37'
        : '#D95D39';
  const highlightStroke =
    state === 'correct'
      ? '#064E47'
      : state === 'wrong'
        ? '#7F1D1D'
        : '#8B2E14';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-atlas-border bg-atlas-ocean ${
        compact ? 'aspect-[16/10]' : 'max-w-[520px] aspect-[520/360] mx-auto shadow-md'
      } ${className}`}
    >
      {!rendered ? (
        <div className="w-full h-full flex items-center justify-center text-sm text-atlas-muted">
          جاري تحميل الخريطة...
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-full block"
          role="img"
          aria-label="خريطة الدولة المحددة بين جيرانها"
        >
          {/* Ocean background */}
          <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="#CFE2F0" />

          {/* Subtle cartographic graticule */}
          {rendered.graticulePath && (
            <path
              d={rendered.graticulePath}
              fill="none"
              stroke="#B2CEE2"
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
          )}

          {/* Neighboring countries */}
          <g>
            {rendered.neighborPaths.map((p) => (
              <path
                key={p.key}
                d={p.d}
                fill="#EEF2F5"
                stroke="#95AFC4"
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Highlighted target country polygon */}
          {rendered.targetPath && (
            <path
              d={rendered.targetPath}
              fill={highlightFill}
              stroke={highlightStroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
              style={{ transition: 'fill 180ms ease, stroke 180ms ease' }}
            />
          )}

          {/* Locator beacon for tiny island nations / microstates (e.g., Vatican, Monaco, Tuvalu, Nauru) */}
          {rendered.needsBeacon && (
            <g>
              <circle
                cx={rendered.centerPt[0]}
                cy={rendered.centerPt[1]}
                r="16"
                fill="none"
                stroke={highlightFill}
                strokeWidth="2.4"
                className="animate-beacon"
              />
              <circle
                cx={rendered.centerPt[0]}
                cy={rendered.centerPt[1]}
                r="10"
                fill={highlightFill}
                fillOpacity="0.22"
                stroke={highlightStroke}
                strokeWidth="1.4"
              />
              <circle
                cx={rendered.centerPt[0]}
                cy={rendered.centerPt[1]}
                r="4.5"
                fill={highlightFill}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
