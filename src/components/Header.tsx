import React from 'react';
import { BookOpen, LayoutDashboard, Layers, Megaphone, Moon, Sparkles, Sun, Video } from 'lucide-react';
import { StudioTab } from '../types';
import { VigiaLogo } from './VigiaLogo';

interface HeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  totalPages: number;
  projectTitle: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
}

const NAV_ITEMS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Tableau', icon: LayoutDashboard },
  { id: 'editor', label: 'Rédaction 70p+', icon: BookOpen },
  { id: 'visuals', label: 'Studio 3D & Kits', icon: Layers },
  { id: 'marketing', label: 'Marketing & Plateformes', icon: Megaphone },
  { id: 'export', label: 'Vidéos & Export', icon: Video },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  totalPages,
  projectTitle,
  isDark,
  onToggleTheme,
  onOpenAssistant,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 h-16 border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F6]/95 dark:bg-[#0D0F12]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1 : Marque + Contexte livre */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="focus:outline-none cursor-pointer"
          >
            <VigiaLogo size="md" />
          </button>
          <div className="hidden xl:flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 border-l border-stone-200 dark:border-stone-800 pl-4 truncate max-w-[220px]">
            <span className="truncate font-medium text-stone-700 dark:text-stone-300">{projectTitle}</span>
            <span>·</span>
            <span className="font-mono tabular-nums shrink-0">{totalPages}p</span>
          </div>
        </div>

        {/* Zone 2 : Navigation 5 onglets sur une seule ligne */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#141414] text-[#FAF9F6] dark:bg-[#F4F3EE] dark:text-[#141414]'
                    : 'text-stone-600 dark:text-stone-400 hover:text-[#141414] dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-stone-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3 : Actions rapides (Assistant universel + Thème + CTA Exporter) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAssistant}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
            <span className="hidden sm:inline">Assistant IA</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
            className="p-2 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('export')}
            className="px-3.5 py-2 rounded-lg text-sm font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Exporter
          </button>
        </div>
      </div>

      {/* Navigation mobile compacte */}
      <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#0D0F12] px-3 py-1.5 flex items-center gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414]'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
