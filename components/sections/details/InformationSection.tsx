import { useIsFocused } from 'expo-router/react-navigation';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, StyleSheet, useWindowDimensions,View, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppBox from '@/components/ui/AppBox';
import ReadConfirmation from '@/components/ui/ReadConfirmation';
import ReferencedText from '@/components/ui/ReferencedText';
import { useStorage } from '@/src/context/StorageContext';
import type { ReferenceText } from '@/types/reference';

export type InformationSectionRef = { checkVisibility: () => void };
type Props = Readonly<{ tipId: string; description: ReferenceText; onFocusReference?: (target: ViewInstance) => void }>;

const InformationSection = forwardRef<InformationSectionRef, Props>(({ tipId, description, onFocusReference }, ref) => {
  const { t } = useTranslation();
  const { viewedTips, claimTipReadingXP } = useStorage();
  const isRead = viewedTips.find(view => view.tipId === tipId)?.informationRead === true;
  const footerRef = useRef<ViewInstance>(null);
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [visible, setVisible] = useState(false);

  const checkVisibility = useCallback(() => {
    footerRef.current?.measureInWindow((_x, y, _width, height) => {
      setVisible(height > 0 && y >= insets.top && y + height <= screenHeight - insets.bottom);
    });
  }, [insets.top, insets.bottom, screenHeight]);
  useImperativeHandle(ref, () => ({ checkVisibility }), [checkVisibility]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (focused && active) checkVisibility();
  }, [focused, active, checkVisibility]);

  return (
    <AppBox title={t('common:tipDetails.information')}>
      <View style={styles.description}>
        <ReferencedText
          text={t(`tips:${description.descriptionKey}`)}
          textType="explainer"
          references={description.references}
          referencesTitle={t('common:nutritionTargetSection.references')}
          onFocusReference={onFocusReference}
        />
      </View>
      <View ref={footerRef} collapsable={false} onLayout={checkVisibility}>
        <ReadConfirmation read={isRead} active={visible && focused && active} onConfirm={() => { claimTipReadingXP(tipId, 'information'); }} />
      </View>
    </AppBox>
  );
});
InformationSection.displayName = 'InformationSection';
export default InformationSection;

const styles = StyleSheet.create({
  description: { marginBottom: 8 },
});
