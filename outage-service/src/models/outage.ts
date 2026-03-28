export type OutageType = 'definite' | 'possible';

export interface OutageWindow {
  id: number;
  groupNumber: number;
  subgroup: string | null;
  date: string;        // 'YYYY-MM-DD'
  startTime: string;   // 'HH:MM'
  endTime: string;     // 'HH:MM'
  type: OutageType;
  createdAt: Date;
}

export interface OutageGroup {
  id: number;
  groupNumber: number;
  subgroup: string | null;
  streetName: string;
  houseFrom: number;
  houseTo: number | null;
  isEven: boolean | null;
  district: string;
}

export interface DeviceToken {
  token: string;
  platform: 'ios' | 'android';
  groupNumber: number;
  subgroup: string | null;
  reminderMinutesBefore: number;
  registeredAt: Date;
}

export interface ScheduleResponse {
  groupNumber: number;
  subgroup: string | null;
  windows: OutageWindow[];
}
