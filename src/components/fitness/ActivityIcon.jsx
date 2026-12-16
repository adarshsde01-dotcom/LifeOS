import {
  Bike,
  Dumbbell,
  Flame,
  Footprints,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

export function ActivityIcon({ activityType, className = 'w-4 h-4' }) {
  switch (activityType) {
    case 'walking':
      return <Footprints className={className} />;
    case 'running':
      return <Zap className={className} />;
    case 'strength':
      return <Dumbbell className={className} />;
    case 'yoga':
      return <Sparkles className={className} />;
    case 'cycling':
      return <Bike className={className} />;
    case 'hiit':
      return <Flame className={className} />;
    case 'sports':
      return <Trophy className={className} />;
    default:
      return <Footprints className={className} />;
  }
}
