import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  action: () => void;
  description: string;
}

const useKeyboardShortcuts = (enabled: boolean = true) => {
  const navigate = useNavigate();

  const showHelp = useCallback(() => {
    toast({
      title: 'Shkurtimet e Tastierës',
      description: 'Alt+H: Kryefaqja | Alt+D: Dashboard | Alt+O: Orari | Alt+K: Kalendari | Alt+L: Leje | Alt+M: Mesazhet | Alt+P: Profili | Ctrl+/: Ndihmë',
    });
  }, []);

  const shortcuts: ShortcutConfig[] = [
    { key: 'h', alt: true, action: () => navigate('/'), description: 'Shko te Kryefaqja' },
    { key: 'd', alt: true, action: () => navigate('/dashboard'), description: 'Shko te Dashboard' },
    { key: 'o', alt: true, action: () => navigate('/my-schedule'), description: 'Shko te Orari Im' },
    { key: 'k', alt: true, action: () => navigate('/calendar'), description: 'Shko te Kalendari' },
    { key: 'l', alt: true, action: () => navigate('/leave-request'), description: 'Kërko Leje' },
    { key: 'm', alt: true, action: () => navigate('/messages'), description: 'Shko te Mesazhet' },
    { key: 'p', alt: true, action: () => navigate('/profile'), description: 'Shko te Profili' },
    { key: '/', ctrl: true, action: showHelp, description: 'Shfaq Shkurtimet' },
  ];

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;
    
    // Don't trigger shortcuts when typing in inputs
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    for (const shortcut of shortcuts) {
      const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();
      const ctrlMatch = shortcut.ctrl ? (event.ctrlKey || event.metaKey) : !event.ctrlKey && !event.metaKey;
      const altMatch = shortcut.alt ? event.altKey : !event.altKey;
      const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;

      if (keyMatch && ctrlMatch && altMatch && shiftMatch) {
        event.preventDefault();
        shortcut.action();
        return;
      }
    }
  }, [enabled, shortcuts]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return { shortcuts };
};

export default useKeyboardShortcuts;
