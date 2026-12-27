import { useEffect, useRef } from 'react';
import { METRO_STATIONS, MiniMapEntity, MONUMENTS } from '../game/types';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  entities: MiniMapEntity[];
  bankAvailable: boolean;
}

export function MiniMap({ playerX, playerZ, playerYaw, entities, bankAvailable }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const half = size / 2;
    const scale = 0.48; // world meters -> px

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Dark warm radar background
    ctx.fillStyle = '#1d1a16';
    ctx.fillRect(0, 0, size, size);

    const toX = (wx: number) => half + (wx - playerX) * scale;
    const toY = (wz: number) => half + (wz - playerZ) * scale;

    // Cross roads
    ctx.strokeStyle = '#3d3730';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(-150));
    ctx.lineTo(toX(0), toY(150));
    ctx.moveTo(toX(-150), toY(0));
    ctx.lineTo(toX(150), toY(0));
    ctx.stroke();

    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(toX(-140), toY(88));
    ctx.lineTo(toX(140), toY(88));
    ctx.moveTo(toX(-140), toY(-86));
    ctx.lineTo(toX(140), toY(-86));
    ctx.moveTo(toX(-86), toY(-110));
    ctx.lineTo(toX(-86), toY(110));
    ctx.moveTo(toX(86), toY(-110));
    ctx.lineTo(toX(86), toY(110));
    ctx.stroke();

    // CP Ring
    ctx.strokeStyle = '#4a4339';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 30 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Dynamic Entities
    for (const e of entities) {
      const ex = toX(e.x);
      const ey = toY(e.z);
      if (e.kind === 'vehicle') {
        ctx.fillStyle = 'rgba(226,232,240,0.45)';
        ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      } else if (e.kind === 'dog') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'couple') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'police') {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'gang') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Metro Stations (M badges)
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const st of METRO_STATIONS) {
      const sx = toX(st.x);
      const sy = toY(st.z);
      ctx.fillStyle = st.lineColor;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText('M', sx, sy + 0.5);
    }

    // Key Landmarks (Bank, Gang, Monuments)
    for (const m of MONUMENTS) {
      const mx = toX(m.x);
      const my = toY(m.z);
      if (m.kind === 'bank') {
        ctx.fillStyle = bankAvailable ? '#f59e0b' : '#64748b';
        ctx.beginPath();
        ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText('₹', mx, my + 0.5);
      } else if (m.kind === 'gang') {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText('G', mx, my + 0.5);
      } else {
        ctx.fillStyle = m.color;
        ctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      }
    }

    // Player heading arrow
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f0e0c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Outer brass bezel ring
    ctx.strokeStyle = 'rgba(245, 198, 120, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 1, 0, Math.PI * 2);
    ctx.stroke();
  }, [playerX, playerZ, playerYaw, entities, bankAvailable]);

  return (
    <div className="flex flex-col items-start gap-1.5">
      <canvas ref={canvasRef} width={148} height={148} className="block rounded-full shadow-lg" />
      <div className="flex items-center gap-2 text-[10px] font-medium text-amber-100/80 px-1">
        <span className="text-amber-400">₹ Bank</span>
        <span aria-hidden="true">·</span>
        <span className="text-red-400">G Gang</span>
        <span aria-hidden="true">·</span>
        <span className="text-amber-300">Dogs</span>
        <span aria-hidden="true">·</span>
        <span className="text-rose-400">Couples</span>
      </div>
    </div>
  );
}
