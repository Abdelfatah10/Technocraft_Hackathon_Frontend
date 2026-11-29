'use client'

import React, { memo } from 'react'
import { WilayaGeoData } from './AlgeriaMapData'

interface WilayaPathProps {
  wilaya: WilayaGeoData
  isSelected: boolean
  isHighlighted: boolean
  onClick: (wilaya: WilayaGeoData) => void
  onMouseEnter: (wilaya: WilayaGeoData, event: React.MouseEvent) => void
  onMouseLeave: () => void
}

export const WilayaPath = memo(function WilayaPath({
  wilaya,
  isSelected,
  isHighlighted,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: WilayaPathProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick(wilaya)
    }
  }

  // Determine styling based on state
  const fillStyle = 'fill-blue-500/20 dark:fill-blue-500/30'
  let strokeStyle = 'stroke-blue-600/70 dark:stroke-blue-400/80 stroke-[1.5]'

  if (isHighlighted) {
    strokeStyle = 'stroke-amber-600 stroke-2'
  }

  if (isSelected) {
    strokeStyle = 'stroke-blue-900 dark:stroke-blue-100 stroke-[3.5]'
  }

  return (
    <g
      className="group focus:outline-none cursor-pointer"
      tabIndex={0}
      role="button"
      aria-label={`Wilaya ${String(wilaya.number).padStart(2, '0')}: ${wilaya.nameAr} (${wilaya.nameEn})`}
      onClick={() => onClick(wilaya)}
      onKeyDown={handleKeyDown}
      onMouseEnter={(e) => onMouseEnter(wilaya, e)}
      onMouseLeave={onMouseLeave}
    >
      <path
        d={wilaya.path}
        className={`transition-colors duration-200 ease-out ${fillStyle} ${strokeStyle}`}
      />
      <text
        x={wilaya.center.x}
        y={wilaya.center.y}
        className={`pointer-events-none text-[11px] font-black select-none ${
          isSelected
            ? 'fill-blue-900 dark:fill-blue-100 text-[13px] drop-shadow-md'
            : 'fill-emerald-950 dark:fill-emerald-100'
        }`}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {String(wilaya.number).padStart(2, '0')}
      </text>
    </g>
  )
})
