'use client'

import React, { useState, useCallback, useMemo, useRef, memo } from 'react'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { ALGERIA_WILAYAS_DATA, WilayaGeoData } from './AlgeriaMapData'
import { WilayaPath } from './WilayaPath'
import { WilayaTooltip } from './WilayaTooltip'
import { useMapPanZoom } from './useMapPanZoom'

export interface AlgeriaMapProps {
  selectedWilaya?: WilayaGeoData | null
  onWilayaClick?: (wilaya: WilayaGeoData) => void
  highlightedWilayas?: number[]
  className?: string
}

export const AlgeriaMap = memo(function AlgeriaMap({
  selectedWilaya: propSelectedWilaya = null,
  onWilayaClick,
  highlightedWilayas = [],
  className = '',
}: AlgeriaMapProps) {
  // Controlled or uncontrolled selection
  const [internalSelectedWilaya, setInternalSelectedWilaya] = useState<WilayaGeoData | null>(null)
  const selectedWilaya = propSelectedWilaya !== undefined ? propSelectedWilaya : internalSelectedWilaya

  // Tooltip state & DOM ref
  const [hoveredWilaya, setHoveredWilaya] = useState<WilayaGeoData | null>(null)
  const [isTooltipVisible, setIsTooltipVisible] = useState(false)
  const tooltipRef = useRef<HTMLDivElement>(null)

  // Zoom & Pan hook
  const {
    scale,
    position,
    zoomIn,
    zoomOut,
    resetPanZoom,
    handleMouseDown,
    handleMouseMove: handlePanMouseMove,
    handleMouseUp,
  } = useMapPanZoom(1, 0.8, 2.5)

  const highlightedSet = useMemo(() => new Set(highlightedWilayas), [highlightedWilayas])

  const handleWilayaClick = useCallback(
    (wilaya: WilayaGeoData) => {
      setInternalSelectedWilaya(wilaya)
      if (onWilayaClick) {
        onWilayaClick(wilaya)
      }
    },
    [onWilayaClick]
  )

  // High performance hover handlers using ref DOM positioning
  const handleMouseEnter = useCallback((wilaya: WilayaGeoData, e: React.MouseEvent) => {
    setHoveredWilaya(wilaya)
    setIsTooltipVisible(true)
    if (tooltipRef.current) {
      tooltipRef.current.style.left = `${e.clientX}px`
      tooltipRef.current.style.top = `${e.clientY}px`
    }
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (tooltipRef.current) {
        tooltipRef.current.style.left = `${e.clientX}px`
        tooltipRef.current.style.top = `${e.clientY}px`
      }
      handlePanMouseMove(e)
    },
    [handlePanMouseMove]
  )

  const handleMouseLeave = useCallback(() => {
    setIsTooltipVisible(false)
    setHoveredWilaya(null)
  }, [])

  const wilayaList = useMemo(() => Object.values(ALGERIA_WILAYAS_DATA), [])

  return (
    <div
      className={`bg-white dark:bg-[#0a0a0c] rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-xs overflow-hidden flex flex-col relative ${className}`}
    >
      {/* Control Bar */}
      <div className="p-3 sm:p-4 border-b border-gray-100 dark:border-neutral-800 bg-gray-50/70 dark:bg-neutral-900/50 flex items-center justify-between gap-3">
        <div className="flex items-center rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden shadow-2xs">
          <button
            onClick={zoomIn}
            className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300 border-r border-gray-200 dark:border-neutral-800 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <button
            onClick={zoomOut}
            className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300 border-r border-gray-200 dark:border-neutral-800 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={resetPanZoom}
            className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300 cursor-pointer"
            title="Reset View"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div
        className="relative flex-1 min-h-[460px] sm:min-h-[520px] bg-gray-50/40 dark:bg-black overflow-hidden flex items-center justify-center p-4 cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        <div
          className="transition-transform duration-150 ease-out w-full h-full flex items-center justify-center select-none"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          }}
        >
          <svg
            viewBox="0 0 1000 1000"
            className="w-full h-auto max-h-[500px] sm:max-h-[580px] drop-shadow-md"
            preserveAspectRatio="xMidYMid meet"
            aria-label="Interactive Algeria Wilayas Map"
          >
            {wilayaList.map(wilaya => (
              <WilayaPath
                key={wilaya.id}
                wilaya={wilaya}
                isSelected={selectedWilaya?.id === wilaya.id}
                isHighlighted={highlightedSet.has(wilaya.id)}
                onClick={handleWilayaClick}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              />
            ))}
          </svg>
        </div>

        <WilayaTooltip
          ref={tooltipRef}
          wilaya={hoveredWilaya}
          visible={isTooltipVisible}
        />
      </div>
    </div>
  )
})
