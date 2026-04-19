import Svg, { Polygon } from 'react-native-svg';
import { UKRAINE_OBLASTS, findOblastByName } from '@/constants/ukraine-map';
import type { RegionStatus, DistrictStatus } from '@/lib/api';
import type { ThemeColors } from '@/constants/colors';

interface Props {
  alarms: RegionStatus[];
  districts?: DistrictStatus[];
  width: number;
  C: ThemeColors;
  onOblastPress?: (oblastName: string, districts: DistrictStatus[]) => void;
}

const VB_W = 680;
const VB_H = 430;

export function UkraineAlarmMap({ alarms, districts = [], width, C, onOblastPress }: Props) {
  const height = (width / VB_W) * VB_H;

  // Області з повною тривогою (oblast-рівень)
  const fullAlarmIds = new Set(
    alarms
      .filter((a) => a.is_active)
      .map((a) => findOblastByName(a.oblast_name)?.id)
      .filter(Boolean) as string[],
  );

  // Області де є тривога тільки на рівні районів/громад
  const partialAlarmIds = new Set(
    districts
      .map((d) => findOblastByName(d.oblast_name)?.id)
      .filter((id): id is string => !!id && !fullAlarmIds.has(id)),
  );

  const isDark = C.bg === '#0D1117';

  const fillFor = (id: string) => {
    if (fullAlarmIds.has(id)) return isDark ? '#8B2020' : '#C0392B';
    if (partialAlarmIds.has(id)) return isDark ? '#5C3030' : '#E8967A';
    return isDark ? '#2A3040' : '#D8E2EC';
  };

  const handlePress = (oblast: (typeof UKRAINE_OBLASTS)[0]) => {
    if (!onOblastPress) return;
    const isFullAlarm = fullAlarmIds.has(oblast.id);
    const isPartialAlarm = partialAlarmIds.has(oblast.id);
    // Не показуємо попап якщо тривоги немає взагалі
    if (!isFullAlarm && !isPartialAlarm) return;
    const oblastDistricts = districts.filter(
      (d) => findOblastByName(d.oblast_name)?.id === oblast.id,
    );
    const name = isFullAlarm
      ? (alarms.find((a) => findOblastByName(a.oblast_name)?.id === oblast.id)?.oblast_name ??
        oblast.nameUk)
      : oblast.nameUk;
    onOblastPress(name, oblastDistricts);
  };

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
      {UKRAINE_OBLASTS.map((oblast) => (
        <Polygon
          key={oblast.id}
          points={oblast.points}
          fill={fillFor(oblast.id)}
          stroke={isDark ? '#4A5568' : '#8FA8BF'}
          strokeWidth={0.8}
          onPress={() => handlePress(oblast)}
        />
      ))}
    </Svg>
  );
}
