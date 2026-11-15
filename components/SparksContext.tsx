import React, { createContext, useContext, useState } from 'react';

const SparksContext = createContext<{ showSparks: boolean; triggerSparks: () => void }>({
  showSparks: false,
  triggerSparks: () => {},
});

export const SparksProvider = ({ children }: { children: React.ReactNode }) => {
  const [showSparks, setShowSparks] = useState(false);

  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(hideTimer.current), []);

  const triggerSparks = React.useCallback(() => {
    setShowSparks(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowSparks(false), 154000); // 2 min 34 sek = 154 000 ms
  }, []);

  const contextValue = React.useMemo(
    () => ({ showSparks, triggerSparks }),
    [showSparks, triggerSparks]
  );

  return (
    <SparksContext.Provider value={contextValue}>
      {children}
    </SparksContext.Provider>
  );
};

export const useSparks = () => useContext(SparksContext);