'use client'

import { useState, useCallback, useRef, MouseEvent } from 'react'

interface PanZoomState {
  scale: number
  position: { x: number; y: number }
}

export function useMapPanZoom(initialScale = 1, minScale = 0.8, maxScale = 3) {
  const [state, setState] = useState<PanZoomState>({
    scale: initialScale,
    position: { x: 0, y: 0 },
  })

  const isDraggingRef = useRef(false)
  const startPosRef = useRef({ x: 0, y: 0 })

  const zoomIn = useCallback(() => {
    setState(prev => ({
      ...prev,
      scale: Math.min(prev.scale + 0.3, maxScale),
    }))
  }, [maxScale])

  const zoomOut = useCallback(() => {
    setState(prev => ({
      ...prev,
      scale: Math.max(prev.scale - 0.3, minScale),
    }))
  }, [minScale])

  const resetPanZoom = useCallback(() => {
    setState({ scale: initialScale, position: { x: 0, y: 0 } })
  }, [initialScale])

  const handleMouseDown = useCallback((e: MouseEvent) => {
    // Only drag if primary click
    if (e.button !== 0) return
    isDraggingRef.current = true
    startPosRef.current = {
      x: e.clientX - state.position.x,
      y: e.clientY - state.position.y,
    }
  }, [state.position])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingRef.current) return
    setState(prev => ({
      ...prev,
      position: {
        x: e.clientX - startPosRef.current.x,
        y: e.clientY - startPosRef.current.y,
      },
    }))
  }, [])

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false
  }, [])

  return {
    scale: state.scale,
    position: state.position,
    zoomIn,
    zoomOut,
    resetPanZoom,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  }
}
