import React, { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { UnitSystem } from '../types/weather';
import { describeWeatherCode, formatTemp } from '../utils/weatherCodes';

interface WeatherCharacterStageProps {
  weatherCode: number;
  isDay: boolean;
  temperatureC: number;
  windSpeedKmh: number;
  locationName: string;
  unit: UnitSystem;
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
}

export const WeatherCharacterStage: React.FC<WeatherCharacterStageProps> = ({
  weatherCode,
  isDay,
  temperatureC,
  windSpeedKmh,
  locationName,
  unit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const liveInfo = describeWeatherCode(weatherCode, isDay);
  const effectiveScene = (() => {
    if (liveInfo.atmosphereTone === 'storm') return 'storm';
    if (liveInfo.atmosphereTone === 'rain') return 'rain';
    if (liveInfo.atmosphereTone === 'snow') return 'snow';
    if (!isDay) return 'night';
    if (liveInfo.atmosphereTone === 'cloudy' || liveInfo.atmosphereTone === 'fog') return 'cloudy';
    return 'sunny';
  })();

  const isFoggy = liveInfo.atmosphereTone === 'fog';
  const sceneCaption = `${liveInfo.label} · ${formatTemp(temperatureC, unit)}`;

  const walkStateRef = useRef({
    walkPhase: 0,
    charPosRatio: 0.28,
    dir: 1 as 1 | -1,
    clockSec: 0,
    lightningFlash: 0,
    cheerTimer: 0,
  });

  const triggerCheerHop = () => {
    walkStateRef.current.cheerTimer = 0.85;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let isVisible = true;

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Particle pools centered around the character's overhead cloud zone
    const drops: Drop[] = Array.from({ length: 48 }, () => ({
      x: (Math.random() - 0.5) * 140,
      y: Math.random() * 190,
      len: 10 + Math.random() * 9,
      speed: 5.5 + Math.random() * 3.5,
    }));

    const flakes: Flake[] = Array.from({ length: 38 }, () => ({
      x: (Math.random() - 0.5) * 150,
      y: Math.random() * 190,
      r: 1.8 + Math.random() * 2.4,
      speed: 1.0 + Math.random() * 1.1,
      drift: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const drawHockneyScene = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = walkStateRef.current;

      if (!reducedMotion) {
        st.clockSec += dt;
        const speedFactor = effectiveScene === 'storm' ? 1.15 : effectiveScene === 'sunny' ? 0.95 : 1.0;
        st.walkPhase += dt * 6.4 * speedFactor;
        st.charPosRatio += st.dir * dt * 0.068 * speedFactor;
        if (st.charPosRatio >= 0.82) {
          st.charPosRatio = 0.82;
          st.dir = -1;
        } else if (st.charPosRatio <= 0.18) {
          st.charPosRatio = 0.18;
          st.dir = 1;
        }

        if (st.cheerTimer > 0) {
          st.cheerTimer = Math.max(0, st.cheerTimer - dt);
        }

        if (effectiveScene === 'storm') {
          if (Math.random() < 0.009 && st.lightningFlash <= 0) {
            st.lightningFlash = 1;
          }
          st.lightningFlash = Math.max(0, st.lightningFlash - dt * 3.6);
        } else {
          st.lightningFlash = 0;
        }
      }

      const { walkPhase, charPosRatio, dir, clockSec, lightningFlash, cheerTimer } = st;
      const hopHeight = cheerTimer > 0 ? Math.sin((cheerTimer / 0.85) * Math.PI) * 20 : 0;
      const windSway = Math.sin(clockSec * 1.8) * Math.min(6, 1.5 + windSpeedKmh * 0.12);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const horizonY = height * 0.62;
      const terraceTopY = horizonY;

      // 1. SKY GRADIENT (Hockney acrylic luminosity)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      if (effectiveScene === 'sunny') {
        skyGrad.addColorStop(0, '#8AD0EA');
        skyGrad.addColorStop(0.55, '#BBE6F3');
        skyGrad.addColorStop(1, '#DCF3F8');
      } else if (effectiveScene === 'cloudy') {
        skyGrad.addColorStop(0, '#93B2C2');
        skyGrad.addColorStop(0.6, '#BDD1DA');
        skyGrad.addColorStop(1, '#DCE5E9');
      } else if (effectiveScene === 'rain') {
        skyGrad.addColorStop(0, '#5E7F94');
        skyGrad.addColorStop(0.6, '#87A5B5');
        skyGrad.addColorStop(1, '#AFC4CE');
      } else if (effectiveScene === 'storm') {
        skyGrad.addColorStop(0, '#33465C');
        skyGrad.addColorStop(0.65, '#4E6379');
        skyGrad.addColorStop(1, '#6C8094');
      } else if (effectiveScene === 'snow') {
        skyGrad.addColorStop(0, '#9FB9C9');
        skyGrad.addColorStop(0.6, '#C8D9E2');
        skyGrad.addColorStop(1, '#E5EEF2');
      } else {
        // night
        skyGrad.addColorStop(0, '#10213D');
        skyGrad.addColorStop(0.65, '#1D375E');
        skyGrad.addColorStop(1, '#2B4A73');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 2);

      // Subtle lightning illumination
      if (lightningFlash > 0.05) {
        ctx.fillStyle = `rgba(235, 246, 255, ${lightningFlash * 0.25})`;
        ctx.fillRect(0, 0, width, horizonY);
      }

      // Soft distant background clouds / gliding Hockney birds
      if (effectiveScene === 'sunny' || effectiveScene === 'cloudy') {
        const bgCloudX = ((clockSec * 11) % (width + 140)) - 70;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(bgCloudX, horizonY * 0.22, 14, 0, Math.PI * 2);
        ctx.arc(bgCloudX + 14, horizonY * 0.19, 17, 0, Math.PI * 2);
        ctx.arc(bgCloudX + 28, horizonY * 0.23, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (effectiveScene === 'sunny') {
        // Two gentle gliding horizon birds
        ctx.strokeStyle = 'rgba(30, 58, 95, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        [0, 1].forEach((bIdx) => {
          const bx = ((clockSec * 22 + bIdx * 180) % (width + 80)) - 40;
          const by = horizonY * (0.26 + bIdx * 0.08) + Math.sin(clockSec * 3 + bIdx) * 3;
          const flap = Math.sin(clockSec * 7 + bIdx * 1.4) * 3;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by - flap);
          ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
          ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by - flap);
          ctx.stroke();
        });
      }

      // 2. DISTANT HOCKNEY MOUNTAINS (Turquoise & Viridian peaks from reference painting)
      const isNight = effectiveScene === 'night';
      const isStorm = effectiveScene === 'storm';

      // Far misty ridge
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width * 0.18, horizonY * 0.48);
      ctx.lineTo(width * 0.36, horizonY * 0.54);
      ctx.lineTo(width * 0.56, horizonY * 0.34);
      ctx.lineTo(width * 0.78, horizonY * 0.49);
      ctx.lineTo(width, horizonY * 0.38);
      ctx.lineTo(width, horizonY);
      ctx.closePath();
      ctx.fillStyle = isNight
        ? '#1A3452'
        : isStorm
        ? '#4B677B'
        : effectiveScene === 'snow'
        ? '#8BA8B8'
        : '#6EAEC5';
      ctx.fill();

      // Iconic central Hockney teal-turquoise mountain peak
      ctx.beginPath();
      ctx.moveTo(width * 0.28, horizonY);
      ctx.quadraticCurveTo(width * 0.52, horizonY * 0.36, width * 0.65, horizonY * 0.25);
      ctx.quadraticCurveTo(width * 0.76, horizonY * 0.27, width * 0.94, horizonY);
      ctx.closePath();
      ctx.fillStyle = isNight
        ? '#163D4F'
        : isStorm
        ? '#2D5E6B'
        : effectiveScene === 'snow'
        ? '#6794A1'
        : '#1E8FA8';
      ctx.fill();

      // Left lush emerald hillside
      ctx.beginPath();
      ctx.moveTo(0, horizonY * 0.12);
      ctx.quadraticCurveTo(width * 0.24, horizonY * 0.42, width * 0.48, horizonY);
      ctx.lineTo(0, horizonY);
      ctx.closePath();
      ctx.fillStyle = isNight
        ? '#123828'
        : isStorm
        ? '#1B5A3D'
        : effectiveScene === 'snow'
        ? '#3E6E5E'
        : '#1B8245';
      ctx.fill();

      // Right rising green mountain slope
      ctx.beginPath();
      ctx.moveTo(width * 0.5, horizonY);
      ctx.quadraticCurveTo(width * 0.78, horizonY * 0.35, width, horizonY * 0.14);
      ctx.lineTo(width, horizonY);
      ctx.closePath();
      ctx.fillStyle = isNight
        ? '#143D2B'
        : isStorm
        ? '#1E6142'
        : effectiveScene === 'snow'
        ? '#457866'
        : '#198C47';
      ctx.fill();

      // 3. PAINTERLY FOLIAGE CLUSTERS & CYPRESSES along the horizon
      const foliageColors = isNight
        ? ['#0E2B1E', '#18422D', '#234C33']
        : isStorm
        ? ['#154A31', '#226641', '#356E44']
        : ['#146B37', '#2E8B45', '#5C9B48', '#A59563'];

      const bushPositions = [
        { x: 0.05, r: 28, c: 0 },
        { x: 0.12, r: 34, c: 1 },
        { x: 0.19, r: 24, c: 2 },
        { x: 0.33, r: 26, c: 3 },
        { x: 0.41, r: 22, c: 1 },
        { x: 0.62, r: 24, c: 2 },
        { x: 0.72, r: 30, c: 0 },
        { x: 0.89, r: 27, c: 3 },
        { x: 0.96, r: 32, c: 1 },
      ];
      bushPositions.forEach((b, bIdx) => {
        ctx.beginPath();
        ctx.arc(width * b.x, horizonY - b.r * 0.25, b.r, Math.PI, 0);
        ctx.fillStyle = foliageColors[b.c % foliageColors.length];
        ctx.fill();

        // Warm twinkling Christmas fairy lights along hillside foliage
        const lightColors = ['#F87171', '#FBBF24', '#34D399'];
        for (let l = -1; l <= 1; l++) {
          const lx = width * b.x + l * (b.r * 0.42);
          const ly = horizonY - b.r * 0.45 + Math.abs(l) * 4;
          const twinkle = 0.55 + 0.45 * Math.sin(clockSec * 3.2 + bIdx * 1.3 + l);
          ctx.fillStyle = lightColors[(bIdx + l + 3) % lightColors.length];
          ctx.globalAlpha = twinkle;
          ctx.beginPath();
          ctx.arc(lx, ly, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });

      // Signature slender cypress spire (left) + decorated Christmas pine (right)
      const leftCx = width * 0.44;
      ctx.beginPath();
      ctx.moveTo(leftCx - 5, horizonY);
      ctx.quadraticCurveTo(leftCx + windSway * 0.6, horizonY - 46, leftCx + 5, horizonY);
      ctx.closePath();
      ctx.fillStyle = isNight ? '#0B2318' : '#0F4D28';
      ctx.fill();

      // Decorated Poolside Christmas Tree on the right
      const treeX = width * 0.77;
      const treeTopY = horizonY - 56;
      const treeSway = windSway * 0.35;
      ctx.fillStyle = isNight ? '#0D3322' : '#14532D';
      ctx.beginPath();
      ctx.moveTo(treeX + treeSway, treeTopY);
      ctx.lineTo(treeX - 15, horizonY);
      ctx.lineTo(treeX + 15, horizonY);
      ctx.closePath();
      ctx.fill();

      // Golden star topper & twinkling tree ornaments
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(treeX + treeSway, treeTopY - 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      [
        { dx: -4, dy: 18, c: '#EF4444' },
        { dx: 5, dy: 24, c: '#FDE047' },
        { dx: -6, dy: 34, c: '#38BDF8' },
        { dx: 6, dy: 40, c: '#EF4444' },
        { dx: 0, dy: 46, c: '#FDE047' },
      ].forEach((orn, idx) => {
        ctx.fillStyle = orn.c;
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(clockSec * 4 + idx);
        ctx.beginPath();
        ctx.arc(treeX + orn.dx + treeSway * 0.4, treeTopY + orn.dy, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Optional snow dusting on hillside if snowy
      if (effectiveScene === 'snow') {
        ctx.fillStyle = 'rgba(244, 248, 252, 0.38)';
        ctx.beginPath();
        ctx.moveTo(0, horizonY - 8);
        ctx.quadraticCurveTo(width * 0.5, horizonY - 14, width, horizonY - 6);
        ctx.lineTo(width, horizonY);
        ctx.lineTo(0, horizonY);
        ctx.closePath();
        ctx.fill();
      }

      // 4. HOCKNEY TERRACE PROMENADE & TURQUOISE POOL FOREGROUND
      const walkwayBottomY = height * 0.76;
      const poolTopY = height * 0.805;

      // Sandstone tiled promenade where the character walks
      const tileGrad = ctx.createLinearGradient(0, terraceTopY, 0, walkwayBottomY);
      tileGrad.addColorStop(0, isNight ? '#5C5852' : '#DFC9A6');
      tileGrad.addColorStop(1, isNight ? '#4F4D49' : '#D4BFA1');
      ctx.fillStyle = tileGrad;
      ctx.fillRect(0, terraceTopY, width, walkwayBottomY - terraceTopY);

      // Perspective flagstone tile lines on promenade
      ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.08)' : 'rgba(130, 108, 78, 0.25)';
      ctx.lineWidth = 1;
      const tileCols = 14;
      for (let i = 0; i <= tileCols; i++) {
        const topX = (i / tileCols) * width;
        const botX = width * 0.5 + (topX - width * 0.5) * 1.18;
        ctx.beginPath();
        ctx.moveTo(topX, terraceTopY);
        ctx.lineTo(botX, walkwayBottomY);
        ctx.stroke();
      }
      const midTileY = (terraceTopY + walkwayBottomY) / 2;
      ctx.beginPath();
      ctx.moveTo(0, midTileY);
      ctx.lineTo(width, midTileY);
      ctx.stroke();

      // Cream/ochre pool coping stone border
      ctx.fillStyle = isNight ? '#6E6454' : '#EED6AA';
      ctx.fillRect(0, walkwayBottomY, width, poolTopY - walkwayBottomY);

      // Terracotta waterline mosaic band
      const mosaicH = 8;
      ctx.fillStyle = isNight ? '#4E2D24' : '#8E4B3A';
      ctx.fillRect(0, poolTopY, width, mosaicH);
      ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.08)' : 'rgba(240, 214, 170, 0.35)';
      for (let x = 0; x < width; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, poolTopY);
        ctx.lineTo(x, poolTopY + mosaicH);
        ctx.stroke();
      }

      // Luminous turquoise/cerulean Hockney swimming pool
      const waterTop = poolTopY + mosaicH;
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, height);
      if (isNight) {
        waterGrad.addColorStop(0, '#0C4673');
        waterGrad.addColorStop(1, '#125D8E');
      } else if (isStorm || effectiveScene === 'rain') {
        waterGrad.addColorStop(0, '#106BA3');
        waterGrad.addColorStop(1, '#268BC2');
      } else {
        waterGrad.addColorStop(0, '#0D89DC');
        waterGrad.addColorStop(0.55, '#25A8EA');
        waterGrad.addColorStop(1, '#5CC9F5');
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterTop, width, height - waterTop);

      // Animated white Hockney caustic ripple lines on the water
      ctx.strokeStyle = isNight
        ? 'rgba(186, 230, 253, 0.25)'
        : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.4;
      const cellW = 54;
      for (let row = 0; row < 2; row++) {
        const baseY = waterTop + 14 + row * 22;
        if (baseY > height - 4) continue;
        ctx.beginPath();
        for (let x = 0; x <= width + cellW; x += 18) {
          const wave =
            Math.sin(x * 0.045 + clockSec * 1.4 + row * 1.9) * 5 +
            Math.cos(x * 0.02 - clockSec * 0.9) * 3;
          const py = baseY + wave;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }

      // Small environmental details: sun glints on water, rain splash rings, night fireflies
      if (effectiveScene === 'sunny') {
        for (let g = 0; g < 6; g++) {
          const gx = ((width * (0.14 + g * 0.15) + Math.sin(clockSec * 0.7 + g) * 14) % width);
          const gy = waterTop + 10 + (g % 2) * 18;
          const glintAlpha = Math.max(0, Math.sin(clockSec * 3.1 + g * 1.7)) * 0.85;
          if (glintAlpha > 0.12 && gy < height - 4) {
            ctx.fillStyle = `rgba(255, 255, 255, ${glintAlpha})`;
            ctx.beginPath();
            ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (effectiveScene === 'rain' || effectiveScene === 'storm') {
        for (let r = 0; r < 5; r++) {
          const phase = (clockSec * 1.8 + r * 0.23) % 1;
          const rx = width * (0.12 + r * 0.19);
          const ry = waterTop + 10 + (r % 2) * 18;
          if (ry < height - 6) {
            ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - phase) * 0.55})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(rx, ry, 4 + phase * 11, 1.6 + phase * 3.2, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (isNight) {
        for (let f = 0; f < 6; f++) {
          const fx = width * (0.1 + f * 0.16) + Math.sin(clockSec * 1.1 + f * 2) * 12;
          const fy = horizonY - 12 - (f % 3) * 14 + Math.cos(clockSec * 1.6 + f) * 5;
          const glow = 0.25 + 0.65 * Math.abs(Math.sin(clockSec * 2.2 + f * 1.4));
          ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Fog mist bands across hillside if foggy
      if (isFoggy) {
        ctx.fillStyle = 'rgba(236, 243, 247, 0.42)';
        ctx.fillRect(0, horizonY * 0.45, width, 24);
        ctx.fillStyle = 'rgba(236, 243, 247, 0.3)';
        ctx.fillRect(0, horizonY * 0.7, width, 20);
      }

      // 5. CHARACTER POSITION ON THE PROMENADE
      const charX = width * charPosRatio;
      const groundY = walkwayBottomY - 8;
      const stride = Math.sin(walkPhase);
      const bob = Math.abs(Math.sin(walkPhase)) * 3.5;

      // Ground shadow (sharp diagonal Hockney shadow in sun, soft oval otherwise)
      ctx.save();
      if (effectiveScene === 'sunny') {
        ctx.fillStyle = 'rgba(72, 62, 46, 0.34)';
        ctx.beginPath();
        ctx.ellipse(charX - 18 * dir, groundY + 2, 24, 5.5, -0.18 * dir, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = isNight ? 'rgba(0, 0, 0, 0.38)' : 'rgba(55, 65, 81, 0.22)';
        ctx.beginPath();
        ctx.ellipse(charX, groundY + 2, 16, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 6. DRAW WEATHER DIRECTLY ON TOP OF THE CHARACTER (sun, cloud, rain, snow, moon)
      const weatherAnchorY = groundY - 128;

      if (effectiveScene === 'sunny') {
        // Luminous golden sun directly above him
        const sunY = Math.max(42, weatherAnchorY - 10);
        const sunPulse = 1 + Math.sin(clockSec * 2.2) * 0.04;
        ctx.save();
        ctx.translate(charX, sunY);
        ctx.scale(sunPulse, sunPulse);

        // Soft warm aura
        const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 42);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        aura.addColorStop(0.6, 'rgba(251, 191, 36, 0.18)');
        aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();

        // Crisp Hockney sun rays
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let r = 0; r < 10; r++) {
          const ang = (r / 10) * Math.PI * 2 + clockSec * 0.25;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
          ctx.lineTo(Math.cos(ang) * 27, Math.sin(ang) * 27);
          ctx.stroke();
        }

        // Sun disc
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(-4, -4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effectiveScene === 'night') {
        // Crescent moon & stars above him
        const moonY = Math.max(40, weatherAnchorY - 12);
        ctx.save();
        ctx.translate(charX, moonY);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14294A';
        ctx.beginPath();
        ctx.arc(6, -3, 12, 0, Math.PI * 2);
        ctx.fill();

        // Nearby twinkling stars
        const stars = [
          { x: -28, y: -12, s: 1.8 },
          { x: 26, y: -16, s: 1.5 },
          { x: -20, y: 14, s: 1.2 },
          { x: 32, y: 8, s: 1.6 },
        ];
        stars.forEach((st, idx) => {
          const alpha = 0.55 + Math.sin(clockSec * 2.5 + idx) * 0.35;
          ctx.fillStyle = `rgba(254, 249, 195, ${alpha})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.s, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else {
        // Cloud directly above him (cloudy, rain, storm, snow)
        const cloudY = Math.max(40, weatherAnchorY - 14);
        const cloudDrift = Math.sin(clockSec * 1.3) * 3;
        const cx = charX + cloudDrift;

        // Raindrops or Snowflakes pouring from cloud onto/around umbrella/character
        if (effectiveScene === 'rain' || effectiveScene === 'storm') {
          const windTilt = effectiveScene === 'storm' ? -2.2 : -0.9;
          const umbrellaTopY = groundY - 82 - bob;
          ctx.save();
          ctx.strokeStyle =
            effectiveScene === 'storm'
              ? 'rgba(186, 220, 250, 0.78)'
              : 'rgba(219, 240, 255, 0.82)';
          ctx.lineWidth = effectiveScene === 'storm' ? 1.8 : 1.5;
          ctx.lineCap = 'round';

          drops.forEach((d) => {
            if (!reducedMotion) {
              d.y += d.speed * (effectiveScene === 'storm' ? 1.35 : 1) * dt * 55;
              d.x += windTilt * dt * 55;
              if (d.y > groundY - cloudY) {
                d.y = 10 + Math.random() * 14;
                d.x = (Math.random() - 0.5) * 124;
              }
            }
            const worldX = cx + d.x;
            const worldY = cloudY + d.y;

            // Stop raindrops that hit the umbrella canopy right above the character!
            const dxUmb = worldX - (charX + 6 * dir);
            const hitsUmbrella =
              Math.abs(dxUmb) < 33 && worldY >= umbrellaTopY - 2 && worldY <= umbrellaTopY + 14;
            if (hitsUmbrella) {
              // Tiny umbrella splash
              ctx.fillStyle = 'rgba(255,255,255,0.7)';
              ctx.beginPath();
              ctx.arc(worldX, umbrellaTopY + 2, 1.3, 0, Math.PI * 2);
              ctx.fill();
              if (!reducedMotion) {
                d.y = 8 + Math.random() * 10;
                d.x = (Math.random() - 0.5) * 124;
              }
              return;
            }

            if (worldY < groundY + 16) {
              ctx.beginPath();
              ctx.moveTo(worldX, worldY);
              ctx.lineTo(worldX + windTilt * 1.8, worldY + d.len);
              ctx.stroke();
            }
          });
          ctx.restore();
        } else if (effectiveScene === 'snow') {
          ctx.save();
          flakes.forEach((f) => {
            if (!reducedMotion) {
              f.y += f.speed * dt * 45;
              f.drift += dt * 2;
              if (f.y > groundY - cloudY + 10) {
                f.y = 8 + Math.random() * 10;
                f.x = (Math.random() - 0.5) * 136;
              }
            }
            const worldX = cx + f.x + Math.sin(f.drift) * 6;
            const worldY = cloudY + f.y;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(worldX, worldY, f.r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        // Draw painterly Cloud directly above him
        ctx.save();
        ctx.translate(cx, cloudY);
        const cloudColor =
          effectiveScene === 'storm'
            ? '#475569'
            : effectiveScene === 'rain'
            ? '#64748B'
            : '#F8FAFC';
        const cloudHighlight =
          effectiveScene === 'storm'
            ? '#64748B'
            : effectiveScene === 'rain'
            ? '#94A3B8'
            : '#FFFFFF';

        // Cloud base & puffs
        ctx.fillStyle = cloudColor;
        ctx.beginPath();
        ctx.roundRect(-42, -6, 84, 24, 12);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-20, -6, 16, 0, Math.PI * 2);
        ctx.arc(2, -12, 21, 0, Math.PI * 2);
        ctx.arc(24, -4, 15, 0, Math.PI * 2);
        ctx.fill();

        // Top painterly highlight
        ctx.fillStyle = cloudHighlight;
        ctx.beginPath();
        ctx.arc(1, -14, 15, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fill();

        // Lightning bolt beneath storm cloud
        if (effectiveScene === 'storm' && (lightningFlash > 0.35 || Math.sin(clockSec * 3.1) > 0.96)) {
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.moveTo(2, 16);
          ctx.lineTo(-7, 29);
          ctx.lineTo(0, 29);
          ctx.lineTo(-5, 42);
          ctx.lineTo(8, 25);
          ctx.lineTo(1, 25);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. DRAW THE WALKING CHARACTER (Samsung Weather Charm + Hockney Coral Blazer Outfit)
      if (cheerTimer > 0) {
        const burstProgress = 1 - cheerTimer / 0.85;
        const burstRadius = 18 + burstProgress * 26;
        const burstAlpha = Math.max(0, 1 - burstProgress);
        for (let s = 0; s < 6; s++) {
          const ang = -Math.PI + (s / 5) * Math.PI;
          const sx = charX + Math.cos(ang) * burstRadius;
          const sy = groundY - 62 - hopHeight + Math.sin(ang) * burstRadius * 0.65;
          ctx.fillStyle = s % 2 === 0 ? `rgba(240, 113, 103, ${burstAlpha})` : `rgba(251, 191, 36, ${burstAlpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4 * (1 - burstProgress * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      ctx.translate(charX, groundY - bob - hopHeight);
      ctx.scale(dir, 1);

      const legAngle = stride * 0.42;
      const armAngle = -stride * 0.36;
      const holdingUmbrella = effectiveScene === 'rain' || effectiveScene === 'storm';

      // Back Arm
      ctx.save();
      ctx.translate(-2, -46);
      ctx.rotate(-armAngle * 0.85);
      ctx.fillStyle = '#CC473D'; // shaded coral sleeve
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, 23, 4.5);
      ctx.fill();
      ctx.fillStyle = '#F2C09C'; // hand
      ctx.beginPath();
      ctx.arc(0, 24, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Back Leg (pale seafoam-mint Hockney trousers + brown loafer)
      ctx.save();
      ctx.translate(-3, -24);
      ctx.rotate(-legAngle);
      ctx.fillStyle = '#7AA8A2';
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10, 23, 4);
      ctx.fill();
      ctx.fillStyle = '#5B3A29';
      ctx.beginPath();
      ctx.ellipse(2.5, 24, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front Leg
      ctx.save();
      ctx.translate(2, -24);
      ctx.rotate(legAngle);
      ctx.fillStyle = '#96C4BD';
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10.5, 23, 4);
      ctx.fill();
      ctx.fillStyle = '#6E4935';
      ctx.beginPath();
      ctx.ellipse(2.5, 24, 7.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Torso: Hockney's Coral-Pink Blazer & Crisp Collar
      ctx.save();
      // Inner shirt front
      ctx.fillStyle = '#6C8BB2';
      ctx.beginPath();
      ctx.roundRect(-8, -51, 16, 28, 6);
      ctx.fill();

      // Coral blazer body (slightly rounded Samsung Weather character silhouette)
      ctx.fillStyle = '#E6584D';
      ctx.beginPath();
      ctx.roundRect(-11, -52, 22, 30, 8);
      ctx.fill();

      // Blazer lapel detail
      ctx.fillStyle = '#F07167';
      ctx.beginPath();
      ctx.moveTo(2, -51);
      ctx.lineTo(8, -42);
      ctx.lineTo(3, -34);
      ctx.closePath();
      ctx.fill();

      // Cozy Christmas Evergreen & Gold Striped Scarf
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.roundRect(-10.5, -55, 21, 7.5, 3.8);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-8.5, -50, 7, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-8.5, -40, 7, 2.5);
      ctx.restore();

      // Head (Samsung Weather expressive rounded proportions + Hockney tousled golden hair)
      ctx.save();
      ctx.translate(1, -64);

      // Face
      ctx.fillStyle = '#F7C9A6';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rosy cheek (Samsung Weather warmth)
      ctx.fillStyle = 'rgba(230, 88, 77, 0.25)';
      ctx.beginPath();
      ctx.arc(5, 3.5, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Eyes / Sunglasses
      if (effectiveScene === 'sunny') {
        // Cool dark sunglasses
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(1, -4, 11.5, 4.8, 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(1, -2);
        ctx.lineTo(-6, -2.5);
        ctx.stroke();
      } else {
        // Friendly dark eyes
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(5.5, -1.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Friendly expression mouth
      ctx.strokeStyle = '#8C523B';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (effectiveScene === 'storm') {
        ctx.arc(6, 5.5, 2.5, Math.PI * 1.1, Math.PI * 1.9);
      } else {
        ctx.arc(6, 3.5, 3, 0.15, Math.PI * 0.85);
      }
      ctx.stroke();

      // Tousled golden-sandy hair (matching Hockney painting)
      ctx.fillStyle = '#C99B58';
      ctx.beginPath();
      ctx.arc(-2, -4, 12.5, Math.PI * 0.72, Math.PI * 2.02);
      ctx.quadraticCurveTo(9, -12, 11, -5);
      ctx.quadraticCurveTo(2, -7, -5, -1);
      ctx.quadraticCurveTo(-9, 4, -12, 2);
      ctx.closePath();
      ctx.fill();

      // Hair highlight
      ctx.fillStyle = '#DFB675';
      ctx.beginPath();
      ctx.arc(-2, -9, 6.5, Math.PI, Math.PI * 1.9);
      ctx.fill();

      // Festive Santa Hat with bouncing fluffy pom-pom!
      const pomBounce = Math.sin(walkPhase) * 1.8 - (cheerTimer > 0 ? 2.5 : 0);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-12.5, -8.5);
      ctx.quadraticCurveTo(-2, -26, 9.5, -18 + pomBounce * 0.4);
      ctx.quadraticCurveTo(13, -14, 11.5, -8.5);
      ctx.closePath();
      ctx.fill();

      // Fluffy white fur trim band
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-13.5, -11, 25.5, 5.2, 2.6);
      ctx.fill();

      // Santa hat pom-pom
      ctx.beginPath();
      ctx.arc(-11.5, -15.5 + pomBounce, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Front Arm & Umbrella (if raining/storming)
      if (holdingUmbrella) {
        // Arm raised holding umbrella handle
        ctx.save();
        ctx.translate(2, -46);
        ctx.fillStyle = '#E6584D';
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.lineTo(10, -10);
        ctx.lineTo(13, -3);
        ctx.lineTo(2, 6);
        ctx.closePath();
        ctx.fill();

        // Hand gripping handle
        ctx.fillStyle = '#F7C9A6';
        ctx.beginPath();
        ctx.arc(12, -7, 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Umbrella shaft
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(12, -2);
        ctx.lineTo(12, -44);
        ctx.stroke();

        // Curved J-handle
        ctx.beginPath();
        ctx.arc(9.5, -1, 2.5, 0, Math.PI);
        ctx.stroke();

        // Festive Peppermint Candy-Cane Umbrella canopy!
        ctx.translate(12, -40);
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(0, 6, 32, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // Crisp white peppermint center & side stripes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.quadraticCurveTo(-10, -10, -11, 6);
        ctx.lineTo(11, 6);
        ctx.quadraticCurveTo(10, -10, 0, -26);
        ctx.closePath();
        ctx.fill();

        // Scalloped bottom ribs
        ctx.strokeStyle = '#991B1B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-32, 6);
        ctx.lineTo(32, 6);
        ctx.stroke();

        // Top finial tip
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(0, -30);
        ctx.stroke();

        ctx.restore();
      } else {
        // Normal swinging front arm
        ctx.save();
        ctx.translate(1, -46);
        ctx.rotate(armAngle);
        ctx.fillStyle = '#F07167';
        ctx.beginPath();
        ctx.roundRect(-4.5, 0, 9.5, 23, 4.5);
        ctx.fill();
        ctx.fillStyle = '#F7C9A6';
        ctx.beginPath();
        ctx.arc(0, 24, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore(); // end character transform
      ctx.restore(); // end dpr scale

      if (!reducedMotion && isVisible) {
        rafId = requestAnimationFrame(drawHockneyScene);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && rafId === 0 && !reducedMotion) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(drawHockneyScene);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    rafId = requestAnimationFrame(drawHockneyScene);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
    };
  }, [effectiveScene, isFoggy]);

  return (
    <section
      aria-label="Animated weather character scene"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden"
    >
      {/* Clean Header Strip */}
      <div className="px-5 sm:px-6 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
          <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {locationName} Promenade
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {sceneCaption}
          </span>
          {windSpeedKmh >= 28 && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="text-amber-600 dark:text-amber-400 hidden sm:inline">Breezy</span>
            </>
          )}
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
          Tap walker
        </span>
      </div>

      {/* Painterly Hockney x Samsung Weather Animated Canvas */}
      <div
        ref={containerRef}
        onClick={triggerCheerHop}
        title="Tap to say hi"
        className="relative w-full h-[270px] sm:h-[320px] cursor-pointer"
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          aria-label={`Animated character walking in ${effectiveScene} weather`}
        />
      </div>
    </section>
  );
};
