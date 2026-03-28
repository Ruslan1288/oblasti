import Svg, { Polygon } from 'react-native-svg';
import { UKRAINE_OBLASTS, findOblastByName } from '@/constants/ukraine-map';
import type { RegionStatus } from '@/lib/api';
import type { ThemeColors } from '@/constants/colors';

interface Props {
  alarms: RegionStatus[];
  width: number;
  C: ThemeColors;
}

const VB_W = 680;
const VB_H = 430;

export function UkraineAlarmMap({ alarms, width, C }: Props) {
  const height = (width / VB_W) * VB_H;

  const activeIds = new Set(
    alarms
      .filter((a) => a.is_active)
      .map((a) => findOblastByName(a.oblast_name)?.id)
      .filter(Boolean) as string[]
  );

  const isDark = C.bg === '#0D1117';

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
      {UKRAINE_OBLASTS.map((oblast) => {
        const isActive = activeIds.has(oblast.id);
        return (
          <Polygon
            key={oblast.id}
            points={oblast.points}
            fill={isActive
              ? (isDark ? '#7D2020' : '#C0392B')
              : (isDark ? '#2A3040' : '#D8E2EC')}
            stroke={isDark ? '#4A5568' : '#8FA8BF'}
            strokeWidth={0.8}
          />
        );
      })}
    </Svg>
  );
}
