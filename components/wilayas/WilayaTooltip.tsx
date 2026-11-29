'use client'

import React, { memo, forwardRef } from 'react'
import { WilayaGeoData } from './AlgeriaMapData'

interface WilayaTooltipProps {
  wilaya: WilayaGeoData | null
  visible: boolean
}

export const WilayaTooltip = memo(
  forwardRef<HTMLDivElement, WilayaTooltipProps>(function WilayaTooltip(
    { wilaya, visible },
    ref
  ) {
    if (!visible || !wilaya) return null

    return (
      <div
        ref={ref}
        className="fixed z-50 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 animate-in fade-in zoom-in-95 duration-75"
        style={{ left: 0, top: 0 }}
      >
        <div className="bg-gray-900 dark:bg-neutral-900 text-white px-3.5 py-2 rounded-xl shadow-xl border border-gray-700 dark:border-neutral-700 text-xs flex flex-col gap-1 min-w-[140px] text-center">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1 font-bold">
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">
              {String(wilaya.number).padStart(2, '0')}
            </span>
            <span className="text-sm font-extrabold">{wilaya.nameAr}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-300 font-medium">
            <span>Latin:</span>
            <span className="text-white font-semibold">{wilaya.nameEn}</span>
          </div>
        </div>
      </div>
    )
  })
)
