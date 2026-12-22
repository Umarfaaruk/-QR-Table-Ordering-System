import { useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Download, Printer, QrCode } from 'lucide-react'
import toast from 'react-hot-toast'
import { MAX_TABLES, tableLabel } from '../utils/table'

const tableIds = (count: number) => Array.from({ length: count }, (_, i) => `table-${i + 1}`)

function downloadQR(tableId: string) {
  const canvas = document.getElementById(`qr-${tableId}`) as HTMLCanvasElement | null
  if (!canvas) return
  const url = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = url
  link.download = `cafe-spice-${tableId}.png`
  link.click()
}

export default function QRGenerator() {
  const [tableCount, setTableCount] = useState(10)
  const [tables, setTables] = useState(() => tableIds(10))

  const generate = () => {
    const n = Math.max(1, Math.min(MAX_TABLES, Math.floor(tableCount)))
    setTableCount(n)
    setTables(tableIds(n))
    toast.success(`Generated ${n} QR code${n === 1 ? '' : 's'}`)
  }

  return (
    <div>
      {/* Controls */}
      <div className="no-print mb-6 flex flex-wrap items-end gap-4 rounded-2xl glass p-5">
        <div>
          <label htmlFor="table-count" className="mb-1 block text-sm font-semibold text-white/60">Number of Tables</label>
          <input
            id="table-count"
            type="number"
            min={1}
            max={MAX_TABLES}
            value={tableCount}
            onChange={(e) => setTableCount(Number(e.target.value))}
            className="w-32 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
          />
        </div>
        <button
          onClick={generate}
          className="flex items-center gap-2 rounded-xl bg-gradient-gold px-5 py-2.5 font-bold text-charcoal shadow-glow-gold transition hover:brightness-105"
        >
          <QrCode size={18} /> Generate QR Codes
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 font-bold text-white transition hover:bg-white/10"
        >
          <Printer size={18} /> Print All
        </button>
        <p className="ml-auto self-center text-sm text-white/40">
          Each code links to <code className="rounded bg-white/10 px-1.5 py-0.5 text-white/70">/menu/&lt;table&gt;</code>
        </p>
      </div>

      {/* Grid */}
      <div className="print-area">
        <div className="mb-4 hidden text-center print:block">
          <h1 className="text-2xl font-black text-black">Café Spice — Scan to Order</h1>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {tables.map((tableId) => {
            const url = `${window.location.origin}/menu/${tableId}`
            return (
              <div
                key={tableId}
                className="flex flex-col items-center rounded-2xl border border-white/10 bg-white p-4 shadow-lg transition hover:-translate-y-1 hover:shadow-glow-gold print:break-inside-avoid print:shadow-none"
              >
                <div className="rounded-xl bg-white p-2">
                  <QRCodeCanvas id={`qr-${tableId}`} value={url} size={560} style={{ width: 140, height: 140 }} level="M" marginSize={4} fgColor="#1a1a2e" />
                </div>
                <p className="mt-3 text-lg font-extrabold text-gray-900">{tableLabel(tableId)}</p>
                <p className="text-[10px] text-gray-400">Scan to view menu</p>
                <button
                  onClick={() => downloadQR(tableId)}
                  className="no-print mt-3 flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  <Download size={14} /> Download
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
