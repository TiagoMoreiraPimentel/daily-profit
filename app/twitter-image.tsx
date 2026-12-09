import { ImageResponse } from 'next/og'

export const alt = 'Daily Profit — Descubra seu lucro real por dia'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'linear-gradient(160deg, #09090b 0%, #064e3b 60%, #10b981 130%)',
          padding: '80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            fontSize: 72,
            fontWeight: 700,
            color: 'white',
            textAlign: 'center',
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
          }}
        >
          <span>Você sabe quanto</span>
          <span>lucrou hoje?</span>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 28,
            color: '#a7f3d0',
            marginTop: 40,
            textAlign: 'center',
          }}
        >
          Descubra seu lucro real, dia a dia.
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 24,
            color: 'white',
            marginTop: 80,
            fontWeight: 600,
          }}
        >
          dailyprofit.com.br
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}