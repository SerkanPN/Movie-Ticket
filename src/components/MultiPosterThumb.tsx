import { useEffect, useRef, useState } from 'react';
import { renderMultiPosterToCanvas } from '../engine/multiPosterRenderer';
import { MultiPosterDocument } from '../types/ticket';

interface MultiPosterThumbProps {
  multiDoc: MultiPosterDocument;
  className?: string;
}

export function MultiPosterThumb({ multiDoc, className = '' }: MultiPosterThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    document.fonts.ready.then(() => {
      if (mounted) setFontsLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderMultiPosterToCanvas(canvas, multiDoc, 0.28);
  }, [multiDoc, fontsLoaded]);

  return (
    <canvas
      ref={canvasRef}
      className={`max-h-full max-w-full object-contain rounded drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)] ${className}`}
    />
  );
}
