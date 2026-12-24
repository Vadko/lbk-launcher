import {
  BookOpenTextIcon,
  HomeIcon,
  MedalIcon,
  NewspaperIcon,
  TrophyIcon,
  TvIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { useFestiveMode } from '../../hooks/useFestiveMode';
import { useOpenNewsPage } from '../../hooks/useOpenNewsPage';
import { SnowCap } from '../Festive/SnowCap';
import { SnowmanButton } from '../Snowman/SnowmanButton';
import { SidebarLogo } from './SidebarLogo';

interface SidebarHeaderProps {
  isCompact?: boolean;
}

export function SidebarHeader({ isCompact = false }: SidebarHeaderProps) {
  const navigate = useNavigate();
  const openNewsPage = useOpenNewsPage();
  const festive = useFestiveMode();
  return (
    <div
      className={`relative flex items-center justify-between gap-3 select-none overflow-visible ${
        isCompact ? '' : 'border-b p-3 pl-4 border-border'
      }`}
    >
      {festive && !isCompact && (
        <SnowCap seed={7} className="left-4 right-4 w-[calc(100%-2rem)]" />
      )}
      <SidebarLogo
        className={`shrink-0 cursor-pointer pointer-events-auto ${isCompact ? 'w-16 h-8' : 'w-20 h-14'}`}
        onClick={() => navigate('/')}
      />
      {!isCompact && (
        // Seven buttons outgrow a narrow sidebar, so they shrink before the logo moves
        <div className="flex min-w-0 items-center">
          {festive && <SnowmanButton />}
          <button
            onClick={() => navigate('/site/guides&tools')}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.guides')}
          >
            <BookOpenTextIcon size={20} />
          </button>
          <button
            onClick={() => navigate('/site/donaters')}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.donators')}
          >
            <MedalIcon size={20} />
          </button>
          <button
            onClick={() => navigate('/ratings')}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.ratings')}
          >
            <TrophyIcon size={20} />
          </button>
          <button
            onClick={() => navigate('/streams')}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.streams')}
          >
            <TvIcon size={20} />
          </button>
          <button
            onClick={openNewsPage}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.news')}
          >
            <NewspaperIcon size={20} />
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all"
            title={t('sidebarNav.home')}
          >
            <HomeIcon size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
