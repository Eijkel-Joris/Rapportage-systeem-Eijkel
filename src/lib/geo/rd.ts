import proj4 from "proj4";

/**
 * RD New (EPSG:28992). De towgs84-parameters geven ±1 m nauwkeurigheid – ruim voldoende voor foto's en kaartweergave.
 * Voor landmeetkundige precisie is RDNAPTRANS™ nodig.
 */
export const EPSG28992 =
  "+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel " +
  "+towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs +type=crs";

proj4.defs("EPSG:28992", EPSG28992);

/** WGS84 (lat, lon) → RD [x, y] in meters. */
export function wgs84NaarRd(lat: number, lon: number): [number, number] {
  const [x, y] = proj4("EPSG:4326", "EPSG:28992", [lon, lat]);
  return [x, y];
}

/** RD [x, y] → WGS84 { lat, lon }. */
export function rdNaarWgs84(x: number, y: number): { lat: number; lon: number } {
  const [lon, lat] = proj4("EPSG:28992", "EPSG:4326", [x, y]);
  return { lat, lon };
}

/** Ligt een punt binnen het geldigheidsgebied van RD (globaal Nederland)? */
export function binnenRd(x: number, y: number): boolean {
  return x >= -7000 && x <= 300000 && y >= 289000 && y <= 629000;
}

/** EWKT voor PostGIS-invoer via PostgREST. */
export function rdPuntEwkt(x: number, y: number): string {
  return `SRID=28992;POINT(${x.toFixed(2)} ${y.toFixed(2)})`;
}
