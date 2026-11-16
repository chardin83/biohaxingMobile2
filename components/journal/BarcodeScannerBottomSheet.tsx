import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { useTheme } from '@react-navigation/native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import React, { forwardRef, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Keyboard, StyleSheet, View } from 'react-native';

import { BarcodeProduct, getProductByBarcode } from '@/services/openFoodFacts';

import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { useBottomSheetDesign } from '../ui/BottomSheetDesign';

interface BarcodeScannerBottomSheetProps {
  onProductFound: (product: BarcodeProduct) => void;
}

const BarcodeScannerBottomSheet = forwardRef<BottomSheetModal, BarcodeScannerBottomSheetProps>(({ onProductFound }, ref) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const sheetDesign = useBottomSheetDesign(colors);
  const [manualBarcode, setManualBarcode] = useState('');

  const [permission, requestPermission] = useCameraPermissions();

  const [hasScanned, setHasScanned] = useState(false);

  const scanningRef = useRef(false);

  const submitBarcode = useCallback(
    async (barcode: string) => {
      const normalizedBarcode = barcode.trim();

      if (!normalizedBarcode || scanningRef.current) {
        return;
      }

      Keyboard.dismiss();
      scanningRef.current = true;
      setHasScanned(true);

      try {
        const product = await getProductByBarcode(normalizedBarcode);

        if (!product) {
          Alert.alert(t('journal:nutritionLogger.barcodeScanner.productNotFoundTitle'), t('journal:nutritionLogger.barcodeScanner.productNotFoundMessage'));

          scanningRef.current = false;
          setHasScanned(false);
          return;
        }

        onProductFound(product);
      } catch (error) {
        console.error('Barcode lookup failed:', error);

        Alert.alert(t('journal:nutritionLogger.barcodeScanner.lookupFailedTitle'), t('journal:nutritionLogger.barcodeScanner.lookupFailedMessage'));

        scanningRef.current = false;
        setHasScanned(false);
      }
    },
    [onProductFound, t]
  );

  const handleBarcodeScanned = useCallback(
    async (result: BarcodeScanningResult) => {
      await submitBarcode(result.data);
    },
    [submitBarcode]
  );

  const renderBackdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="none" onPress={Keyboard.dismiss} />
    ),
    []
  );

  const handleDismiss = () => {
    Keyboard.dismiss();
    scanningRef.current = false;
    setHasScanned(false);
    setManualBarcode('');
  };

  const handleManualBarcode = () => {
    submitBarcode(manualBarcode).catch(error => {
      console.error('Manual barcode submission failed:', error);
    });
  };

  if (!permission) {
    return null;
  }

  return (
    <BottomSheetModal
      ref={ref}
      enablePanDownToClose
      snapPoints={['85%']}
      enableDynamicSizing={false}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      enableBlurKeyboardOnGesture
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetDesign.backgroundStyle}
      handleComponent={sheetDesign.handleComponent}
      onDismiss={handleDismiss}
    >
      <BottomSheetScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.header}>
          <ThemedText type="title2">{t('journal:nutritionLogger.barcodeScanner.title')}</ThemedText>

          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.barcodeScanner.description')}
          </ThemedText>
        </View>

        {!permission.granted ? (
          <View style={styles.permission}>
            <ThemedText type="default" style={styles.permissionText}>
              {t('journal:nutritionLogger.barcodeScanner.cameraPermission')}
            </ThemedText>

            <AppButton
              title={t('journal:nutritionLogger.barcodeScanner.allowCamera')}
              onPress={() => {
                requestPermission().catch(console.error);
              }}
            />
          </View>
        ) : (
          <>
            <View style={styles.cameraContainer} onTouchStart={Keyboard.dismiss}>
              <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                autofocus="on"
                barcodeScannerSettings={{
                  barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'],
                }}
                onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
              />

              <View pointerEvents="none" style={styles.scannerOverlay}>
                <View
                  style={[
                    styles.scannerFrame,
                    {
                      borderColor: colors.accentStrong,
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.manualSection}>
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {t('journal:nutritionLogger.barcodeScanner.manualDescription')}
              </ThemedText>

              <ThemedText type="label">{t('journal:nutritionLogger.barcodeScanner.barcode')}</ThemedText>
              <BottomSheetTextInput
                accessibilityLabel={t('journal:nutritionLogger.barcodeScanner.barcode')}
                style={[styles.barcodeInput, { color: colors.text, borderColor: colors.border }]}
                placeholderTextColor={colors.textMuted}
                value={manualBarcode}
                onChangeText={setManualBarcode}
                keyboardType="number-pad"
                returnKeyType="search"
                onSubmitEditing={handleManualBarcode}
                placeholder={t('journal:nutritionLogger.barcodeScanner.barcodePlaceholder')}
              />

              <AppButton
                title={t('journal:nutritionLogger.barcodeScanner.search')}
                onPress={handleManualBarcode}
                disabled={!manualBarcode.trim() || hasScanned}
                variant="secondary"
              />
            </View>
          </>
        )}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

BarcodeScannerBottomSheet.displayName = 'BarcodeScannerBottomSheet';

const styles = StyleSheet.create({
  barcodeInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 20,
  },
  header: {
    alignItems: 'center',
    gap: 4,
  },
  cameraContainer: {
    width: '100%',
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerFrame: {
    width: '82%',
    height: 120,
    borderWidth: 2,
    borderRadius: 12,
  },
  permission: {
    gap: 16,
    paddingVertical: 24,
  },
  permissionText: {
    textAlign: 'center',
  },
  manualSection: {
    gap: 12,
  },
});

export default BarcodeScannerBottomSheet;
