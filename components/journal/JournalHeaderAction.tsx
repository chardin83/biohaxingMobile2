import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';

export const JournalHeaderActionContext = createContext<{ setAction: (action: ReactNode) => void; revealContent?: () => void } | null>(null);

export function useJournalHeaderAction(action: ReactNode): ReactNode {
  const setHeaderAction = useContext(JournalHeaderActionContext)?.setAction;
  useLayoutEffect(() => {
    if (!setHeaderAction) return;
    setHeaderAction(action);
    return () => setHeaderAction(null);
  }, [action, setHeaderAction]);

  return setHeaderAction ? null : action;
}

export const useRevealJournalContent = () => useContext(JournalHeaderActionContext)?.revealContent;
