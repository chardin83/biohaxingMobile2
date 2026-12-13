import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { View, type ViewInstance, type ViewProps } from 'react-native';

export const JournalGoalFocusContext = createContext<{
  tipId?: string;
  trackingKey?: string;
  requestId?: string;
  onFocus: (target: ViewInstance) => void;
} | null>(null);

/** Measures the requested goal after layout so the journal can center it. */
export default function JournalGoalAnchor({ tipId, trackingKey, onLayout, ...props }: ViewProps & { tipId: string; trackingKey?: string }) {
  const focus = useContext(JournalGoalFocusContext);
  const viewRef = useRef<ViewInstance>(null);
  const [hasLayout, setHasLayout] = useState(false);

  useEffect(() => {
    if (!hasLayout || focus?.tipId !== tipId || (focus.trackingKey !== undefined && focus.trackingKey !== trackingKey)) return;
    const frame = requestAnimationFrame(() => {
      if (viewRef.current) focus.onFocus(viewRef.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [hasLayout, focus, tipId, trackingKey]);

  return <View {...props} ref={viewRef} collapsable={false} onLayout={event => {
    onLayout?.(event);
    setHasLayout(true);
  }} />;
}
