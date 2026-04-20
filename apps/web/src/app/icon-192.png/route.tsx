import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 192,
          height: 192,
          background: '#0A0A0A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 40,
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            background: '#1C3A6E',
            borderRadius: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #2563EB',
          }}
        >
          <div
            style={{
              fontSize: 72,
              lineHeight: 1,
              display: 'flex',
            }}
          >
            🇺🇦
          </div>
        </div>
      </div>
    ),
    { width: 192, height: 192 },
  );
}
