import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  BookOpen,
  Check,
  Coins,
  Eye,
  Flag,
  Flame,
  Globe,
  Hand,
  Info,
  Lock,
  Menu,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ART } from '../assets/art';

export type IconName =
  | 'play'
  | 'book'
  | 'gear'
  | 'sound'
  | 'mute'
  | 'globe'
  | 'arrow'
  | 'pause'
  | 'close'
  | 'menu'
  | 'check'
  | 'spark'
  | 'flag'
  | 'restart'
  | 'info'
  | 'take'
  | 'sort'
  | 'trophy'
  | 'award'
  | 'target'
  | 'palette'
  | 'flame'
  | 'lock'
  | 'eye'
  | 'coins';

export const UiIcon = React.memo(function UiIcon({
  name,
  size = 19,
}: {
  name: IconName;
  size?: number;
}) {
  const props = { size, strokeWidth: 2, 'aria-hidden': true as const };
  switch (name) {
    case 'play':
      return <Play {...props} fill="currentColor" />;
    case 'book':
      return <BookOpen {...props} />;
    case 'gear':
      return <Settings {...props} />;
    case 'sound':
      return <Volume2 {...props} />;
    case 'mute':
      return <VolumeX {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'arrow':
      return <ArrowRight {...props} />;
    case 'pause':
      return <Pause {...props} />;
    case 'close':
      return <X {...props} />;
    case 'menu':
      return <Menu {...props} />;
    case 'check':
      return <Check {...props} />;
    case 'spark':
      return <Shield {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'restart':
      return <RotateCcw {...props} />;
    case 'info':
      return <Info {...props} />;
    case 'take':
      return <Hand {...props} />;
    case 'sort':
      return <ArrowUpDown {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'palette':
      return <Palette {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'lock':
      return <Lock {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'coins':
      return <Coins {...props} />;
  }
});

export const BrandEmblem = React.memo(function BrandEmblem() {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="brand-crest-fallback" aria-hidden="true">
        ♠
      </span>
    );
  }

  return (
    <span className="brand-crest" aria-hidden="true">
      <img
        src={ART.brandCrest}
        alt=""
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </span>
  );
});
