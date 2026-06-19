'use client'
import { LineChart, Line, BarChart, Bar, ResponsiveContainer, Tooltip, XAxis } from 'recharts'

interface Props {
  data: any[]
  dataKey: string
  type?: 'line' | 'bar'
  color?: string
  height?: number
}

const TT = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 8, padding: '6px 10px', fontSize: 12, color: '#f0f0f0' }}>
      {payload[0].value}
    </div>
  )
}

export default function MiniChart({ data, dataKey, type = 'line', color = '#00afb9', height = 60 }: Props) {
  if (!data?.length) return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 12 }}>No data</div>

  return (
    <ResponsiveContainer width="100%" height={height}>
      {type === 'bar'
        ? <BarChart data={data} margin={{ top: 2, bottom: 2 }}>
            <Bar dataKey={dataKey} fill={color} radius={[3, 3, 0, 0]} />
            <Tooltip content={<TT />} />
          </BarChart>
        : <LineChart data={data} margin={{ top: 2, bottom: 2 }}>
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} />
            <Tooltip content={<TT />} />
          </LineChart>
      }
    </ResponsiveContainer>
  )
}
