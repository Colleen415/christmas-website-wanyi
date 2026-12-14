import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CRYSTAL_GLOBE_IMAGE_SRC,
  LIVING_ROOM_IMAGE_SRC,
} from '../types/scene';
import { HotspotLayer } from './HotspotLayer';
import { LivingRoomOverlays } from './LivingRoomOverlays';
import { RoomEditsCanvas } from './RoomEditsCanvas';

interface LivingRoomSceneProps {
  onOpenSnowGlobe: () => void;
  isEnteringGlobe: boolean;
}

export function LivingRoomScene({
  onOpenSnowGlobe,
  isEnteringGlobe,
}: LivingRoomSceneProps) {
  const roomImgRef = useRef<HTMLImageElement | null>(null);
  const globeImgRef = useRef<HTMLImageElement | null>(null);
  const [roomLoaded, setRoomLoaded] = useState(false);
  const [globeLoaded, setGlobeLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const [fireLit, setFireLit] = useState(true);
  const [treeEnchanted, setTreeEnchanted] = useState(false);
  const [activePresents, setActivePresents] = useState<Record<string, boolean>>({});
  const [stockingTriggerSeq, setStockingTriggerSeq] = useState<Record<string, number>>({});

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const img = roomImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setRoomLoaded(true);
    }

    const globeImg = new Image();
    globeImg.referrerPolicy = 'no-referrer';
    globeImg.onload = () => {
      globeImgRef.current = globeImg;
      setGlobeLoaded(true);
    };
    globeImg.src = CRYSTAL_GLOBE_IMAGE_SRC;
  }, []);

  const handleSwingStocking = useCallback((id: string) => {
    setStockingTriggerSeq((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + 1,
    }));
  }, []);

  const handleToggleFireplace = useCallback(() => {
    setFireLit((prev) => !prev);
  }, []);

  const handleTogglePresent = useCallback((id: string) => {
    setActivePresents((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleToggleTree = useCallback(() => {
    setTreeEnchanted((prev) => !prev);
  }, []);

  return (
    <main className="relative flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#070605]">
      <div
        className={`living-room-stage ${
          isEnteringGlobe ? 'living-room-stage--entering-globe' : ''
        }`}
      >
        {imageFailed ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#15120f] to-[#0a0806] text-sm text-amber-100/70">
            Christmas living room scene unavailable
          </div>
        ) : (
          <img
            ref={roomImgRef}
            src={LIVING_ROOM_IMAGE_SRC}
            alt="Christmas living room with decorated tree, mantel stockings, glowing fireplace, wrapped presents, and crystal snow globe"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => setRoomLoaded(true)}
            onError={() => setImageFailed(true)}
            className="block h-full w-full select-none object-contain"
          />
        )}

        {!imageFailed && (
          <>
            <RoomEditsCanvas
              roomImage={roomImgRef.current}
              roomLoaded={roomLoaded}
              globeImage={globeImgRef.current}
              globeLoaded={globeLoaded}
            />
            <LivingRoomOverlays
              imageElement={roomImgRef.current}
              imageLoaded={roomLoaded}
              fireLit={fireLit}
              activePresents={activePresents}
              treeEnchanted={treeEnchanted}
              stockingTriggerSeq={stockingTriggerSeq}
              reducedMotion={reducedMotion}
            />
            <HotspotLayer
              onSwingStocking={handleSwingStocking}
              onToggleFireplace={handleToggleFireplace}
              onTogglePresent={handleTogglePresent}
              onToggleTree={handleToggleTree}
              onOpenSnowGlobe={onOpenSnowGlobe}
              fireLit={fireLit}
              activePresents={activePresents}
              treeEnchanted={treeEnchanted}
            />
          </>
        )}
      </div>
    </main>
  );
}
