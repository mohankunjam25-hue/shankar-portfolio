import {
  Smartphone,
  Zap,
  Megaphone,
  Briefcase,
  Film,
  Clapperboard,
  Sparkles,
  Scissors,
  Video,
  Layers,
  Tv,
  Award,
  Eye,
  Clock,
  MessageSquare,
  TrendingUp,
} from 'lucide-react';
import { YouTubeIcon } from '../components/common/BrandIcons';

const ICON_MAP = {
  Smartphone,
  Zap,
  Youtube: YouTubeIcon,
  Megaphone,
  Briefcase,
  Film,
  Clapperboard,
  Sparkles,
  Scissors,
  Video,
  Layers,
  Tv,
  Award,
  Eye,
  Clock,
  MessageSquare,
  TrendingUp,
};

export const getIconComponent = (name) => ICON_MAP[name] || Film;
