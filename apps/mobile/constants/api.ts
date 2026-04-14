const BASE_HOST = process.env.EXPO_PUBLIC_API_HOST ?? 'localhost';

export const API = {
  alarm: `http://${BASE_HOST}:8081`,
  shelters: `http://${BASE_HOST}:8082`,
  outage: `http://${BASE_HOST}:8083`,
  curfew: `http://${BASE_HOST}:8084`,
} as const;

export const ENDPOINTS = {
  alarms: `${API.alarm}/v1/alarms`,
  registerToken: `${API.alarm}/v1/tokens`,
  sheltersNearby: `${API.shelters}/v1/shelters/nearby`,
  sheltersGeoJSON: `${API.shelters}/v1/shelters/geojson/kyiv-oblast.json`,
  outageSchedule: (group: string, date: string) =>
    `${API.outage}/v1/schedules/group/${encodeURIComponent(group)}?date=${date}`,
  curfews: `${API.curfew}/v1/curfews`,
} as const;

export const KYIV_OBLAST_UID = 'kyiv_oblast';
export const DEFAULT_REGION = {
  latitude: 50.4501,
  longitude: 30.5234,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};
