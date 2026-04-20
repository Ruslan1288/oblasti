import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 512,
          height: 512,
          background: '#0A0A0A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 110,
        }}
      >
        <div
          style={{
            width: 320,
            height: 320,
            background: '#1C3A6E',
            borderRadius: 72,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '3px solid #2563EB',
          }}
        >
          <div
            style={{
              fontSize: 192,
              lineHeight: 1,
              display: 'flex',
            }}
          >
            🇺🇦
          </div>
        </div>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
