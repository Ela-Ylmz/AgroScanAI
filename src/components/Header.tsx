import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type ActiveTab = 'teshis' | 'rehber' | 'nasil' | 'gecmis';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewAnalysis: () => void;
}

export function Header({ activeTab, onSelectTab, onNewAnalysis }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'teshis', label: 'Ön Değerlendirme' },
    { id: 'rehber', label: 'Hastalık Rehberi' },
    { id: 'nasil', label: 'Nasıl Çalışır' },
    { id: 'gecmis', label: 'Analiz Geçmişi' },
  ];

  const handleNavClick = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const handleNewClick = () => {
    onNewAnalysis();
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-cream-canvas/95 backdrop-blur-sm border-b border-sage-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNavClick('teshis')}
          className="font-display text-xl font-bold tracking-tight text-forest hover:text-forest-mid transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          AgroScan AI
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted" aria-label="Ana menü">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-forest font-semibold after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[2px] after:bg-forest'
                    : 'hover:text-forest'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={handleNewClick}
            className="px-4 py-2 text-sm font-medium text-white bg-forest hover:bg-forest-mid rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yeni Analiz
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-forest hover:bg-sage-tint transition-colors cursor-pointer"
          aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sage-border bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sage-tint text-forest font-semibold'
                    : 'text-ink-muted hover:bg-cream-canvas hover:text-forest'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleNewClick}
            className="w-full mt-2 px-4 py-2.5 text-sm font-medium text-white bg-forest hover:bg-forest-mid rounded-lg transition-colors cursor-pointer"
          >
            Yeni Analiz
          </button>
        </div>
      )}
    </header>
  );
}
