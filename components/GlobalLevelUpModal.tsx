import { useTheme } from 'expo-router/react-navigation';
import { type RefObject, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import ThemedSwitch from '@/components/ui/inputs/ThemedSwitch';
import { useStorage } from '@/src/context/StorageContext';

import { LevelUpGoldLine } from './LevelUpGoldLine';
import { LevelUpShield } from './LevelUpShield';
import { useMusic } from './MusicContext';
import Sparks from './Sparks';
import { useSparks } from './SparksContext';
import { ThemedModal } from './ThemedModal';

export default function GlobalLevelUpModal({ androidBlurTarget }: Readonly<{ androidBlurTarget?: RefObject<ViewInstance | null> }>) {
  const { colors } = useTheme();
  const { t } = useTranslation(['levels']);
  const { levelUpModalVisible, setLevelUpModalVisible, newLevelReached, clearNewLevelReached } = useStorage();
  // Hämta och spara showMusic i StorageContext eller AsyncStorage för att minnas valet
  const { showMusic, setShowMusic } = useStorage();

  const { play, stop } = useMusic();
  const { triggerSparks } = useSparks();

  // Spela musik när modalen öppnas
  useEffect(() => {
    if (levelUpModalVisible && newLevelReached && showMusic) {
      play().catch(error => {
        console.warn('Failed to play level-up music:', error);
      });
    }
  }, [levelUpModalVisible, newLevelReached, play, showMusic]);

  // Spara användarens val
  const handleToggleMusic = async (value: boolean) => {
    setShowMusic(value);
    if (!value) await stop(); // Vänta på att musiken stängs av ordentligt
  };

  if (!levelUpModalVisible || !newLevelReached) return null;

  const handleClose = () => {
    setLevelUpModalVisible(false);
    clearNewLevelReached();
    triggerSparks();
  };

  return (
    <ThemedModal
      visible={levelUpModalVisible}
      androidBlurTarget={androidBlurTarget}
      backdropDecoration={<Sparks behindContent />}
      title={t('levelUp.title')}
      style={styles.modal}
      headerAccessory={
        <View style={styles.shield}>
          <LevelUpShield level={newLevelReached} label={t('levelUp.level').toLocaleUpperCase()} />
        </View>
      }
      okLabel={t('common:ok')}
      onSave={handleClose}
      onSaveGlow
      showCancelButton={false}
      onClose={() => {}}
    >
      <ThemedText type="title3" style={styles.levelText}>
        {t(`${newLevelReached}`)}
      </ThemedText>
      <LevelUpGoldLine />
      <View style={styles.musicRow}>
        <ThemedText style={styles.musicLabel}>Musik</ThemedText>
        <View style={[styles.musicSwitchBorder, { borderColor: colors.goldSwitchBorder }]}>
          <ThemedSwitch value={showMusic} onValueChange={handleToggleMusic} activeTrackColor={colors.goldSwitchTrack} />
        </View>
      </View>
    </ThemedModal>
  );
}

const styles = StyleSheet.create({
  modal: {
    marginTop: 108,
  },
  shield: {
    width: '100%',
    maxWidth: 267,
    marginTop: -158,
    marginBottom: 8,
  },
  levelText: {
    width: '100%',
    flexShrink: 0,
    lineHeight: 24,
    textAlign: 'center',
  },
  musicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingBottom: 10,
    justifyContent: 'center',
  },
  musicSwitchBorder: {
    borderWidth: 1,
    borderRadius: 24,
  },
  musicLabel: {
    marginRight: 8,
  },
});
