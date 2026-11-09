import { BottomSheetModal, BottomSheetScrollView, type BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import { useTheme } from '@react-navigation/native';
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Keyboard, Pressable, StyleSheet, View } from 'react-native';

import type { NutritionData } from '@/app/context/storage/nutrition/nutritionTypes';
import { PREMIUM } from '@/constants/Premium';
import { getDrinkImage, getDrinkProduct } from '@/locales/drinkCatalog';
import { getFreePhotoAnalysesRemaining } from '@/services/nutrition/photoAnalysisQuota';
import type { BarcodeProduct, BarcodeProductType } from '@/services/openFoodFacts';
import { getDefaultProductAmount, getProductQuantityLabel } from '@/utils/barcodeQuantity';
import { getAlcoholPercent, withAlcoholPercent } from '@/utils/drinkAlcohol';
import { getBarcodeFoodImage } from '@/utils/foodProduct';
import { scaleBarcodeLabelNutrition, scaleNutritionComposition } from '@/utils/nutritionComposition';
import { hasEnergyConflict } from '@/utils/openFoodFactsEnergy';
import { scaleBarcodeMicronutrients } from '@/utils/openFoodFactsMicronutrients';

import { Collapsible } from '../Collapsible';
import NumberStepper from '../NumberStepper';
import NutritionBreakdown from '../NutritionBreakdown';
import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { useBottomSheetDesign } from '../ui/BottomSheetDesign';
import { DateTimeInput } from '../ui/inputs/DateTimeInput';
import OptionSelector from '../ui/inputs/OptionSelector';
import Notice from '../ui/Notice';

export interface ProductAmountBottomSheetRef {
  present: (product: BarcodeProduct, details?: string) => void;
  dismiss: () => void;
}

interface ProductAmountBottomSheetProps {
  focusedNutrient?: string;
  onDiscoverPremium?: () => void;
  onAnalyzePremium?: (product: BarcodeProduct, amount: number, productType: BarcodeProductType, time: Date) => void;
  onSave: (product: BarcodeProduct, grams: number, productType: BarcodeProductType, time?: Date) => void;
}

const getProductImage = (product: BarcodeProduct | null, productType?: BarcodeProductType) => {
  if (product?.imageUrl) return { uri: product.imageUrl };
  if (productType === 'drink' && product?.drinkType) return getDrinkImage(product.drinkType);
  if (product?.image) return product.image;
  return product?.barcode && productType !== 'drink' ? getBarcodeFoodImage(product) : undefined;
};

const getCalculationNoteKey = (product: BarcodeProduct | null, productType?: BarcodeProductType): string => {
  if (product?.sourceMealId) return 'nutritionCalculatedPerMeal';
  if (productType === 'drink') return 'nutritionCalculatedPer100ml';
  return 'nutritionCalculatedPer100g';
};

type ProductEnergyWarningProps = {
  product: BarcodeProduct;
  productType?: BarcodeProductType;
  calorieOverride?: number;
  onChange: (value: number) => void;
};

const ProductEnergyWarning = ({ product, productType, calorieOverride, onChange }: ProductEnergyWarningProps) => {
  const { t } = useTranslation();
  const { caloriesPer100g, energyKjPer100g } = product.nutrition;
  if (!hasEnergyConflict(caloriesPer100g, energyKjPer100g)) return null;
  const unit = productType === 'drink' ? 'ml' : 'g';
  const label = t('journal:nutritionLogger.barcodeProduct.editCalories', { unit });
  return (
    <View style={styles.energyWarning}>
      <Notice variant="warning" message={t('journal:nutritionLogger.barcodeProduct.energyConflict', { kcal: caloriesPer100g, kj: energyKjPer100g, unit })} />
      <ThemedText type="caption">{label}</ThemedText>
      <NumberStepper value={calorieOverride ?? caloriesPer100g} onChange={onChange} min={0} inBottomSheet accessibilityLabel={label} />
    </View>
  );
};

const ProductAmountBottomSheet = forwardRef<ProductAmountBottomSheetRef, ProductAmountBottomSheetProps>(
  ({ onSave, onAnalyzePremium, onDiscoverPremium, focusedNutrient }, ref) => {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const sheetDesign = useBottomSheetDesign(colors);

    const bottomSheetRef = useRef<BottomSheetModal>(null);
    const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
    const typePosition = useRef(0);
    const amountPosition = useRef(0);
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const savingRef = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const pendingSaveRef = useRef<(() => void) | null>(null);

    useEffect(() => {
      if (!isSaving) return;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      // Paint the disabled button before saving triggers storage updates and navigation.
      const frame = requestAnimationFrame(() => {
        timeout = setTimeout(() => pendingSaveRef.current?.(), 0);
      });
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timeout);
      };
    }, [isSaving]);

    const [product, setProduct] = useState<BarcodeProduct | null>(null);
    const [productDetails, setProductDetails] = useState<string>();
    const [gramsText, setGramsText] = useState('100');
    const [calorieOverride, setCalorieOverride] = useState<number>();
    const [sugarsOverride, setSugarsOverride] = useState<number>();
    const [carbohydratesOverride, setCarbohydratesOverride] = useState<number>();
    const [productType, setProductType] = useState<'food' | 'drink'>();
    const [alcoholPercent, setAlcoholPercent] = useState<number>();
    const [milkAmountMl, setMilkAmountMl] = useState<number>();
    const [time, setTime] = useState(() => new Date());

    const snapPoints = useMemo(() => ['75%'], []);

    useImperativeHandle(
      ref,
      () => ({
        present: (nextProduct, details) => {
          savingRef.current = false;
          setIsSaving(false);
          setHasSubmitted(false);
          setProduct(nextProduct);
          setProductDetails(details?.trim());
          setCalorieOverride(undefined);
          setSugarsOverride(undefined);
          setCarbohydratesOverride(undefined);
          setAlcoholPercent(getAlcoholPercent(nextProduct));
          setMilkAmountMl(nextProduct.milkAmountMl);
          setGramsText(String(getDefaultProductAmount(nextProduct)));
          setProductType(nextProduct.productType);
          setTime(new Date());

          requestAnimationFrame(() => {
            bottomSheetRef.current?.present();
          });
        },

        dismiss: () => {
          Keyboard.dismiss();
          bottomSheetRef.current?.dismiss();
        },
      }),
      []
    );

    useEffect(() => {
      if (!product) {
        setGramsText('100');
      }
    }, [product]);

    const amountUnit = productType === 'drink' ? 'ml' : (product?.quantityUnit ?? 'g');
    const productImage = getProductImage(product, productType);

    const grams = useMemo(() => {
      const normalized = gramsText.replace(',', '.').trim();

      const value = Number(normalized);

      if (!Number.isFinite(value) || value <= 0) {
        return 0;
      }

      return value;
    }, [gramsText]);

    const typeError = hasSubmitted && !productType;
    const amountError = hasSubmitted && grams <= 0;
    const validateForm = () => {
      setHasSubmitted(true);
      Keyboard.dismiss();
      if (!productType || grams <= 0) {
        const position = !productType ? typePosition.current : amountPosition.current;
        scrollRef.current?.scrollTo({ y: Math.max(0, position - 16), animated: true });
        return false;
      }
      return true;
    };

    const factor = grams / 100;
    const showMilkAmount = productType === 'drink' && milkAmountMl !== undefined;
    const showAlcohol = productType === 'drink' && alcoholPercent !== undefined;
    const amountLabel = t(showMilkAmount || showAlcohol ? 'journal:nutritionLogger.totalDrinkAmount' : 'journal:nutritionLogger.barcodeProduct.amount');
    const barcodeMilkAmountMl = showMilkAmount && product && !product.fromCatalog
      ? milkAmountMl * grams / getDefaultProductAmount(product)
      : undefined;
    const quantityAdjustedProduct = useMemo(() => {
      if (productType !== 'drink' || !product) return product;
      if (product.fromCatalog && product.drinkType && milkAmountMl !== undefined && grams > 0) {
        return getDrinkProduct(product.drinkType, product.name, grams, milkAmountMl);
      }
      const adjusted = alcoholPercent === undefined ? product : withAlcoholPercent(product, alcoholPercent);
      return barcodeMilkAmountMl === undefined ? adjusted : { ...adjusted, milkAmountMl: barcodeMilkAmountMl };
    }, [product, alcoholPercent, productType, grams, milkAmountMl, barcodeMilkAmountMl]);
    const showCarbohydrateEditor = productType !== undefined && !product?.sourceMealId;
    const carbohydratesLabel = t(productType === 'drink' ? 'journal:nutritionLogger.carbohydratesPer100ml' : 'journal:nutritionLogger.carbohydratesPer100g');
    const sugarsLabel = t(productType === 'drink' ? 'journal:nutritionLogger.sugarsPer100ml' : 'journal:nutritionLogger.sugarsPer100g');
    const sugarsPer100 = sugarsOverride ?? quantityAdjustedProduct?.composition?.sugarsGrams ?? quantityAdjustedProduct?.nutrition.sugarsPer100g;
    const sourceCarbohydrates = quantityAdjustedProduct?.composition?.carbohydrates ?? quantityAdjustedProduct?.nutrition.carbohydratesPer100g;
    const requestedCarbohydrates = carbohydratesOverride ?? sourceCarbohydrates;
    const carbohydratesPer100 = sugarsPer100 === undefined
      ? requestedCarbohydrates
      : Math.max(requestedCarbohydrates ?? 0, sugarsPer100);
    const adjustedProduct = useMemo(() => {
      if (!quantityAdjustedProduct) return null;

      const calorieValues = calorieOverride === undefined ? {} : { caloriesPer100g: calorieOverride, energyKjPer100g: calorieOverride * 4.184 };
      const sugarValues = showCarbohydrateEditor && sugarsOverride !== undefined ? { sugarsPer100g: sugarsOverride } : {};
      const carbohydrateValues = showCarbohydrateEditor && carbohydratesPer100 !== sourceCarbohydrates
        ? { carbohydratesPer100g: carbohydratesPer100 }
        : {};
      if (calorieOverride === undefined && sugarValues.sugarsPer100g === undefined && carbohydrateValues.carbohydratesPer100g === undefined) {
        return quantityAdjustedProduct;
      }

      const { composition } = quantityAdjustedProduct;
      return {
        ...quantityAdjustedProduct,
        nutrition: { ...quantityAdjustedProduct.nutrition, ...calorieValues, ...carbohydrateValues, ...sugarValues },
        ...(composition && {
          composition: {
            ...composition,
            calories: calorieOverride ?? composition.calories,
            sugarsGrams: sugarValues.sugarsPer100g ?? composition.sugarsGrams,
            carbohydrates: carbohydrateValues.carbohydratesPer100g ?? composition.carbohydrates,
          },
        }),
      };
    }, [quantityAdjustedProduct, calorieOverride, carbohydratesPer100, showCarbohydrateEditor, sourceCarbohydrates, sugarsOverride]);

    const scaledNutrition = useMemo<NutritionData | null>(() => {
      const nutritionProduct = adjustedProduct;
      if (!nutritionProduct) return null;

      if (nutritionProduct.composition) {
        return { name: nutritionProduct.name, ...scaleNutritionComposition(nutritionProduct.composition, factor) };
      }

      const per100 = nutritionProduct.nutrition;
      const round1 = (value: number) => Math.round(value * 10) / 10;

      return {
        ...scaleBarcodeMicronutrients(per100, factor),
        glycemicIndex: per100.glycemicIndex,
        glycemicIndexIsEstimate: per100.glycemicIndexIsEstimate,
        name: nutritionProduct.name,
        calories: Math.round((per100.caloriesPer100g ?? 0) * factor),
        protein: round1((per100.proteinPer100g ?? 0) * factor),
        carbohydrates: round1((per100.carbohydratesPer100g ?? 0) * factor),
        ...scaleBarcodeLabelNutrition(per100, factor),
        fat: round1((per100.fatPer100g ?? 0) * factor),
        fiber: round1((per100.fiberPer100g ?? 0) * factor),
        alcoholGrams: per100.alcoholGramsPer100g === undefined ? undefined : per100.alcoholGramsPer100g * factor,
        caffeineMg: per100.caffeineMgPer100g === undefined ? undefined : Math.round(per100.caffeineMgPer100g * factor),
        ...(per100.polyphenolsMgPer100g && {
          polyphenolByType: Object.fromEntries(Object.entries(per100.polyphenolsMgPer100g).map(([key, value]) => [key, value * factor])),
        }),
      };
    }, [adjustedProduct, factor]);

    const alcoholFormatter = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language, { maximumFractionDigits: 1 });

    const calculationNoteKey = getCalculationNoteKey(product, productType);

    const handleSave = () => {
      if (savingRef.current || !product || !validateForm() || !productType) return;

      savingRef.current = true;
      Keyboard.dismiss();
      pendingSaveRef.current = () => {
        try {
          onSave(adjustedProduct ?? product, grams, productType, productType === 'drink' ? time : undefined);
          bottomSheetRef.current?.dismiss();
        } catch (error) {
          savingRef.current = false;
          setIsSaving(false);
          throw error;
        }
      };
      setIsSaving(true);
    };

    return (
      <BottomSheetModal
        ref={bottomSheetRef}
        snapPoints={snapPoints}
        enablePanDownToClose={!isSaving}
        backgroundStyle={sheetDesign.backgroundStyle}
        handleComponent={sheetDesign.handleComponent}
        onDismiss={() => {
          setHasSubmitted(false);
          setProduct(null);
          setProductType(undefined);
        }}
      >
        <BottomSheetScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {product ? (
            <>
              <View style={styles.productHeader}>
                {productImage ? <Image source={productImage} style={styles.productImage} resizeMode="contain" /> : null}

                <View style={styles.productInfo}>
                  <ThemedText type="title2">{product.name}</ThemedText>
                  {!!productDetails && (
                    <ThemedText type="caption" style={{ color: colors.textMuted }}>
                      {productDetails}
                    </ThemedText>
                  )}
                  {productType === 'drink' && (
                    <View style={styles.timeSection}>
                      <DateTimeInput value={time} onChange={setTime} showTime showDate={false} />
                    </View>
                  )}

                  {product.brand ? (
                    <ThemedText
                      type="caption"
                      style={{
                        color: colors.textMuted,
                      }}
                    >
                      {product.brand}
                    </ThemedText>
                  ) : null}

                  {getProductQuantityLabel(product) ? (
                    <ThemedText
                      type="caption"
                      style={{
                        color: colors.textMuted,
                      }}
                    >
                      {getProductQuantityLabel(product)}
                    </ThemedText>
                  ) : null}
                  {!getProductQuantityLabel(product) && product.servingSize && (
                    <ThemedText type="caption" style={{ color: colors.textMuted }}>
                      {t('journal:nutritionLogger.barcodeProduct.servingSize', { value: product.servingSize })}
                    </ThemedText>
                  )}
                </View>
              </View>

              {!product.fromCatalog && (
                <View
                  style={styles.typeSection}
                  onLayout={event => {
                    typePosition.current = event.nativeEvent.layout.y;
                  }}
                >
                  <ThemedText type="defaultSemiBold" style={typeError ? { color: colors.error } : undefined}>
                    {t('journal:nutritionLogger.barcodeProduct.type')}
                  </ThemedText>

                  <View style={styles.typeOptions}>
                    <OptionSelector
                      value={productType}
                      error={typeError}
                      onChange={setProductType}
                      options={[
                        { value: 'food', label: t('journal:nutritionLogger.barcodeProduct.meal'), icon: 'meal' },
                        { value: 'drink', label: t('journal:nutritionLogger.barcodeProduct.drink'), icon: 'drink' },
                      ]}
                    />
                  </View>
                  {typeError && (
                    <ThemedText type="caption" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
                      {t('labeledInput.requiredError')}
                    </ThemedText>
                  )}
                </View>
              )}

              <View
                style={styles.amountSection}
                onLayout={event => {
                  amountPosition.current = event.nativeEvent.layout.y;
                }}
              >
                <View style={[styles.quantityCard, styles.quantityFields, { borderColor: amountError ? colors.error : colors.border }]}>
                  {showAlcohol && (
                    <View style={styles.quantityField}>
                      <ThemedText type="caption">{t('journal:nutritionLogger.alcoholStrength')} (%)</ThemedText>
                      <NumberStepper
                        value={alcoholPercent}
                        onChange={setAlcoholPercent}
                        min={0}
                        max={100}
                        step={0.5}
                        compact
                        inBottomSheet
                        accessibilityLabel={t('journal:nutritionLogger.alcoholStrength')}
                      />
                    </View>
                  )}
                  {showAlcohol && (
                    <View style={[styles.quantityDivider, { backgroundColor: colors.border }]} />
                  )}
                  <View style={styles.quantityField}>
                    <ThemedText type="caption">
                      {amountLabel} ({amountUnit})
                    </ThemedText>
                    <NumberStepper
                      value={grams}
                      onChange={value => setGramsText(String(value))}
                      min={0}
                      step={10}
                      compact
                      inBottomSheet
                      accessibilityLabel={amountLabel}
                    />
                  </View>
                  {showMilkAmount && (
                    <>
                      <View style={[styles.quantityDivider, { backgroundColor: colors.border }]} />
                      <View style={styles.quantityField}>
                        <ThemedText type="caption">{t('journal:nutritionLogger.drinkMilkAmount')} (ml)</ThemedText>
                        {barcodeMilkAmountMl === undefined ? (
                          <NumberStepper
                            value={Math.min(grams, milkAmountMl)}
                            onChange={setMilkAmountMl}
                            min={0}
                            max={grams}
                            disabled={grams === 0}
                            step={5}
                            compact
                            inBottomSheet
                            accessibilityLabel={t('journal:nutritionLogger.drinkMilkAmount')}
                          />
                        ) : (
                          <ThemedText>≈ {Math.round(barcodeMilkAmountMl * 10) / 10}</ThemedText>
                        )}
                      </View>
                    </>
                  )}
                </View>
                {showCarbohydrateEditor && (
                  <View style={[styles.quantityCard, { borderColor: colors.border }]}>
                    <Collapsible
                      title={t('journal:nutritionLogger.carbohydratesAndSugars')}
                      titleType="defaultSemiBold"
                      chevronPosition="right"
                      initialCollapsed
                      contentStyle={styles.carbohydratesAndSugarsContent}
                    >
                      <View style={styles.quantityFields}>
                        <View style={styles.quantityField}>
                          <ThemedText type="caption">{carbohydratesLabel}</ThemedText>
                          <NumberStepper
                            value={carbohydratesPer100}
                            onChange={value => setCarbohydratesOverride(Math.max(sugarsPer100 ?? 0, Math.round(value * 100) / 100))}
                            min={sugarsPer100 ?? 0}
                            max={100}
                            step={0.1}
                            compact
                            inBottomSheet
                            accessibilityLabel={carbohydratesLabel}
                          />
                        </View>
                        <View style={[styles.quantityDivider, { backgroundColor: colors.border }]} />
                        <View style={styles.quantityField}>
                          <ThemedText type="caption">{sugarsLabel}</ThemedText>
                          <NumberStepper
                            value={sugarsPer100}
                            onChange={value => setSugarsOverride(Math.round(value * 100) / 100)}
                            min={0}
                            max={100}
                            step={0.1}
                            compact
                            inBottomSheet
                            accessibilityLabel={sugarsLabel}
                          />
                        </View>
                      </View>
                    </Collapsible>
                  </View>
                )}

                {amountError && (
                  <ThemedText type="caption" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
                    {t('journal:nutritionLogger.barcodeProduct.enterPositiveAmount')}
                  </ThemedText>
                )}

                {showAlcohol && scaledNutrition && (
                  <Notice
                    variant="info"
                    iconName="alcohol"
                    message={t('journal:nutritionLogger.alcoholPortionInfo', {
                      grams: alcoholFormatter.format(scaledNutrition.alcoholGrams ?? 0),
                      glasses: alcoholFormatter.format((scaledNutrition.alcoholGrams ?? 0) / 12),
                    })}
                  />
                )}

                {product.servings && product.servings.length > 0 && (
                  <View style={styles.servings}>
                    {product.servings.map(serving => {
                      const selected = serving.grams === grams;
                      const gramsLabel = `${serving.grams} g`;
                      const servingName = serving.labelKey ? t(`food:servingSizes.${serving.labelKey}`, { defaultValue: gramsLabel }) : null;
                      const servingLabel = servingName === null ? gramsLabel : `${servingName} · ${gramsLabel}`;

                      return (
                        <Pressable
                          key={`${serving.labelKey ?? 'grams'}-${serving.grams}`}
                          onPress={() => setGramsText(String(serving.grams))}
                          style={[styles.servingChip, { borderColor: selected ? colors.primary : colors.border }]}
                        >
                          <ThemedText type="caption" style={selected ? { color: colors.primary } : undefined}>
                            {servingLabel}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <ProductEnergyWarning product={product} productType={productType} calorieOverride={calorieOverride} onChange={setCalorieOverride} />

              {scaledNutrition && (
                <View style={[styles.nutrition, { borderColor: colors.border }]}>
                  <NutritionBreakdown nutrition={scaledNutrition} keyPrefix="product" focusedNutrient={focusedNutrient} existingDataOnly={product.fromCatalog === true} />
                </View>
              )}

              <ThemedText
                type="caption"
                style={[
                  styles.per100g,
                  {
                    color: colors.textMuted,
                  },
                ]}
              >
                {t('journal:nutritionLogger.barcodeProduct.nutritionForAmount')}
              </ThemedText>

              {!product.fromCatalog && product.barcode && onAnalyzePremium ? (
                <View style={styles.premiumAnalysis}>
                  <ThemedText type="caption" style={{ color: colors.textMuted }}>
                    {t('journal:nutritionLogger.barcodeProduct.premiumAnalysisHint')}
                  </ThemedText>
                  <AppButton
                    title={t('journal:nutritionLogger.barcodeProduct.analyzePremium')}
                    variant="premium"
                    icon="crown"
                    rightIcon="chevron.right"
                    onPress={async () => {
                      if (!validateForm() || !productType) return;
                      Keyboard.dismiss();
                      if (!PREMIUM && (await getFreePhotoAnalysesRemaining()) === 0) {
                        onDiscoverPremium?.();
                        return;
                      }
                      onAnalyzePremium(adjustedProduct ?? product, grams, productType, time);
                      bottomSheetRef.current?.dismiss();
                    }}
                  />
                </View>
              ) : null}

              {isSaving ? (
                <View
                  testID="nutrition-product-save-locked"
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={t('journal:nutritionLogger.barcodeProduct.add')}
                  accessibilityState={{ disabled: true, busy: true }}
                  style={[styles.saveButton, styles.savingButton, { borderColor: colors.primary }]}
                >
                  <ActivityIndicator testID="nutrition-product-saving" color={colors.primary} />
                </View>
              ) : (
                <AppButton
                  title={t('journal:nutritionLogger.barcodeProduct.add')}
                  onPress={handleSave}
                  variant="primary"
                  style={styles.saveButton}
                />
              )}

              <ThemedText
                type="caption"
                style={[
                  styles.per100g,
                  {
                    color: colors.textMuted,
                  },
                ]}
              >
                {t(`journal:nutritionLogger.barcodeProduct.${calculationNoteKey}`)}
              </ThemedText>
            </>
          ) : null}
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  }
);

ProductAmountBottomSheet.displayName = 'ProductAmountBottomSheet';

const styles = StyleSheet.create({
  savingButton: {
    minHeight: 54,
    borderWidth: 1.5,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.5,
  },
  energyWarning: { gap: 8, marginBottom: 16 },
  premiumAnalysis: { marginTop: 16, gap: 10 },
  timeSection: { marginTop: 6, alignItems: 'flex-start' },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },

  productHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 24,
  },

  productImage: {
    width: 72,
    height: 72,
    borderRadius: 10,
  },

  productInfo: {
    flex: 1,
    gap: 3,
  },
  typeSection: {
    gap: 8,
    marginBottom: 20,
  },

  typeOptions: {
    flexDirection: 'row',
    gap: 12,
  },

  typeButton: {
    flex: 1,
  },

  amountSection: {
    gap: 8,
    marginBottom: 20,
  },

  carbohydratesAndSugarsContent: { marginLeft: 0, marginTop: 12 },
  quantityCard: { borderWidth: 1, borderRadius: 8, padding: 12 },
  quantityFields: { flexDirection: 'row', gap: 10 },
  quantityField: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 8 },
  quantityDivider: { width: StyleSheet.hairlineWidth, marginVertical: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },

  servings: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  servingChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  nutrition: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },

  per100g: {
    marginTop: 8,
    textAlign: 'center',
  },

  saveButton: {
    marginTop: 20,
  },
});

export default ProductAmountBottomSheet;
