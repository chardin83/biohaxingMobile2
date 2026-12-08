import BottomSheet from '@gorhom/bottom-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useTheme } from '@react-navigation/native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { Portal } from 'react-native-paper';

import { useStorage } from '@/src/context/StorageContext';
import { type Supplement } from '@/src/domain/Supplement';
import { SupplementPlanEntry } from '@/src/domain/SupplementPlanEntry';
import { Collapsible } from '@/components/Collapsible';
import CreateTimeSlotBottomSheet from '@/components/CreateTimeSlotBottomSheet';
import PlanCategoryIcon from '@/components/plan/PlanCategoryIcon';
import SaveMultivitaminBottomSheet from '@/components/SaveMultivitaminBottomSheet';
import { NutritionPlanSection } from '@/components/sections/plan/NutritionPlanSection';
import { OtherPlanSection } from '@/components/sections/plan/OtherPlanSection';
import PlanActionsBottomSheet from '@/components/sections/plan/PlanActionsBottomSheet';
import { PlanMeta } from '@/components/sections/plan/PlanMeta';
import PlanQuestions from '@/components/sections/plan/PlanQuestions';
import SupplementActionsBottomSheet from '@/components/sections/plan/SupplementActionsBottomSheet';
import { TrainingPlanSection } from '@/components/sections/plan/TrainingPlanSection';
import ShowAllButton from '@/components/ShowAllButton';
import SupplementForm from '@/components/SupplementForm';
import SupplementItem from '@/components/SupplementItem';
import { ThemedText } from '@/components/ThemedText';
import AIShortcut from '@/components/ui/AIShortcut';
import AppBox from '@/components/ui/AppBox';
import AppButton from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import Container, { type ContainerScrollRef } from '@/components/ui/Container';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import PlanEditActions from '@/components/ui/PlanEditActions';
import { PressableCard } from '@/components/ui/PressableCard';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';
import { formatDate } from '@/utils/dateUtils';
import { getSupplementTimeIcon } from '@/utils/supplementTimeIcon';

import { SupplementPlan } from '../../../src/domain/SupplementPlan';

// Helper: Request notification permissions
async function requestNotificationPermission() {
  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  }
  return false;
}

// Helper: Cancel a notification by id
async function cancelNotificationById(notificationId?: string) {
  if (notificationId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch {}
  }
}

// Helper: Schedule notification for a supplement plan and return notificationId
async function scheduleSupplementNotification(plan: SupplementPlan): Promise<string | undefined> {
  if (!plan.notify) return undefined;
  const [hours, minutes] = plan.prefferedTime.split(':').map(Number);
  const supplementList = plan.supplements && plan.supplements.length > 0 ? plan.supplements.map(s => s.supplement.name).join(', ') : 'Inga tillskott';
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Dags för tillskott ${plan.name}:`,
        body: `${supplementList}`,
        sound: true,
      },
      trigger: {
        hour: hours,
        minute: minutes,
        repeats: true,
        type: 'daily',
      } as Notifications.DailyTriggerInput,
    });
    return id;
  } catch {
    return undefined;
  }
}

// SupplementPlan category mapping not currently used; remove to avoid unused warnings

export default function Plans() {
  // Request notification permissions on mount
  useEffect(() => {
    requestNotificationPermission().catch(error => {
      console.error('Failed to request notification permission:', error);
    });
  }, []);
  const params = useLocalSearchParams<{ openCreate?: string; openSection?: string }>();
  const containerRef = React.useRef<ContainerScrollRef>(null);
  const planQuestionsRef = React.useRef<View>(null);
  const tabBarHeight = useBottomTabBarHeight();
  const shortcutBottomInset = Platform.OS === 'ios' || supportsAndroidBackdropBlur ? tabBarHeight : 0;
  const scrollToPlanQuestions = () => {
    if (planQuestionsRef.current) containerRef.current?.scrollToElement(planQuestionsRef.current);
  };
  const supplementSectionRef = React.useRef<View>(null);
  const [supplementSectionOpen, setSupplementSectionOpen] = useState(false);

  useEffect(() => {
    if (params.openSection !== 'supplements') return;
    if (!supplementSectionOpen) {
      setSupplementSectionOpen(true);
      return;
    }
    const frame = requestAnimationFrame(() => {
      if (supplementSectionRef.current) containerRef.current?.scrollToElement(supplementSectionRef.current);
      router.setParams({ openSection: undefined });
    });
    return () => cancelAnimationFrame(frame);
  }, [params.openSection, supplementSectionOpen]);
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    sectionCountBadge: {
      minWidth: 28,
      height: 28,
      borderRadius: 999,
      paddingHorizontal: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.planSectionBadgeBackground,
      borderWidth: 1,
      borderColor: colors.planSectionBadgeBorder,
      marginRight: 6,
    },
    sectionCountBadgeText: {
      color: colors.planSectionBadgeText,
      fontWeight: '800',
      fontSize: 12,
    },
    sectionsContainer: {
      paddingTop: 20,
      paddingHorizontal: 20,
      paddingBottom: 24,
    },
    collapsibleContentFlush: {
      marginLeft: 0,
    },
    planHeaderActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    planHeaderButton: {
      marginLeft: 12,
      padding: 4,
    },
    sectionBlock: {
      marginBottom: 18,
    },
    scrollContent: {
      paddingBottom: 80,
    },
    planAddButtonWrapper: {
      alignSelf: 'center',
      borderWidth: 1,
      borderRadius: 8,
      borderColor: colors.textWeak,
      height: 50,
      justifyContent: 'center',
      alignItems: 'center',
      width: '100%',
    },
    planCreateMultiButtonWrapper: {
      marginTop: 10,
      marginLeft: -10,
      alignSelf: 'center',
    },
    addTimeSlotButtonWrapper: {
      marginTop: 20,
      marginBottom: 50,
      width: '80%',
      alignSelf: 'center',
    },
    archivedPlansButtonWrapper: {
      marginHorizontal: 20,
      marginBottom: 24,
    },
    recommendedDose: {
      marginBottom: 8,
    },
    reasonText: {
      marginBottom: 6,
    },
    aiCard: {
      marginTop: 60,
    },
    aiCardText: {
      textAlign: 'center',
      paddingHorizontal: 16,
    },
    aiCardDescription: {
      textAlign: 'center',
      opacity: 0.7,
      marginTop: 4,
    },
    reasonSummaryText: {
      opacity: 0.75,
      marginTop: 4,
    },
    showAllButton: {
      alignSelf: 'flex-end',
      marginBottom: 8,
    },
    noSupplementsText: {
      textAlign: 'center',
      marginBottom: 18,
    },
    supplementGoalCard: {
      borderWidth: 0,
      borderLeftWidth: 6,
      borderRadius: 16,
      paddingLeft: 12,
    },
    supplementCardHeaderMain: {
      alignItems: 'center',
      gap: 8,
      paddingVertical: 2,
      paddingEnd: 68,
    },
    supplementCardTitle: {
      textTransform: 'uppercase',
      flex: 0,
      flexShrink: 1,
    },
    supplementCardHeaderRight: {
      position: 'absolute',
      top: 0,
      end: 0,
    },
    supplementCardContent: { marginLeft: 0 },
  });

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SupplementPlan | null>(null);
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [isEditingSupplement, setIsEditingSupplement] = useState(false);
  const [planForSupplementEdit, setPlanForSupplementEdit] = useState<SupplementPlan | null>(null);
  const [expandedPlans, setExpandedPlans] = useState<Record<string, boolean>>({});
  const [showAllReason, setShowAllReason] = useState(false);
  const [planActionsTarget, setPlanActionsTarget] = useState<SupplementPlan | null>(null);
  const [supplementActionsTarget, setSupplementActionsTarget] = useState<(SupplementPlanEntry & { planId: string }) | null>(null);
  const [planForMultivitamin, setPlanForMultivitamin] = useState<SupplementPlan | null>(null);
  const planActionsBottomSheetRef = React.useRef<BottomSheet>(null);
  const supplementActionsBottomSheetRef = React.useRef<BottomSheet>(null);

  const [supplement, setSupplement] = useState<SupplementPlanEntry | null>(null);

  const { archiveSupplementPlan, archiveSupplement, saveSupplementToPlan, addSupplementPlan, customSupplements, plans, setCustomSupplements, setPlans, errorMessage } =
    useStorage();

  const handleGoToCreatePlan = () => {
    router.push('/plan/create');
  };

  const { t } = useTranslation(['common', 'areas', 'tips']);

  const supplementPlans = plans.supplements;

  // Öppna skapamodal om efterfrågat via route-param
  useEffect(() => {
    if (params.openCreate === '1') {
      setIsEditingPlan(false);
      setSelectedPlan(null);
      setModalVisible(true);
    }
  }, [params.openCreate]);

  const savePlans = (updatedPlans: SupplementPlan[]) => {
    setPlans(prev => ({ ...prev, supplements: updatedPlans }));
  };

  // Removed unused handleSavePlan; CreateTimeSlotBottomSheet handles creation flow

  const deleteSelectedSupplement = () => {
    if (!supplementActionsTarget) return;
    const updatedPlans = supplementPlans.map(plan =>
      plan.id === supplementActionsTarget.planId
        ? {
            ...plan,
            supplements: plan.supplements.filter(sup => sup.supplement.name !== supplementActionsTarget.supplement.name),
          }
        : plan
    );
    setSupplementActionsTarget(null);
    savePlans(updatedPlans);
  };

  const handleEditSupplement = (plan: SupplementPlan, supplementTitle: string) => {
    setPlanForSupplementEdit(plan);
    const sup = plan.supplements.find(s => s.supplement.name === supplementTitle) || null;
    setSupplement(sup || null);
    setIsEditingSupplement(true);
  };

  const savePlanAsMultivitamin = (plan: SupplementPlan, name: string, components: Supplement[]) => {
    const existingMultivitamin = plan.supplements.find(entry => entry.supplement.components)?.supplement;
    const multivitamin = {
      id: existingMultivitamin?.id ?? `custom-multivitamin-${Date.now()}`,
      name,
      quantity: '1',
      unit: 'tablet',
      description: components.map(item => item.name).join(', '),
      components,
    };
    setCustomSupplements(
      existingMultivitamin ? customSupplements.map(item => (item.id === multivitamin.id ? multivitamin : item)) : [...customSupplements, multivitamin]
    );
    savePlans(
      supplementPlans.map(candidate =>
        candidate === plan
          ? {
              ...candidate,
              supplements: [
                ...candidate.supplements.filter(
                  entry => entry.supplement.id !== existingMultivitamin?.id && !components.some(component => component.id === entry.supplement.id)
                ),
                existingMultivitamin
                  ? {
                      ...candidate.supplements.find(entry => entry.supplement.id === existingMultivitamin.id)!,
                      supplement: multivitamin,
                    }
                  : {
                      supplement: multivitamin,
                      startedAt: new Date().toISOString(),
                      createdBy: 'you',
                      planName: candidate.name,
                      prefferedTime: candidate.prefferedTime,
                      notify: candidate.notify,
                    },
              ],
            }
          : candidate
      )
    );
    setPlanForMultivitamin(null);
  };

  const timeStringToDate = (timeString: string): Date => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const now = new Date();
    now.setHours(hours, minutes, 0, 0);
    return now;
  };

  const handleEditPlan = (plan: SupplementPlan) => {
    setSelectedPlan(plan);
    setIsEditingPlan(true); // Enter edit mode
    setModalVisible(true); // Open the modal
  };

  // Toggle notification for a plan (and handle time changes)
  const handleNotify = async (plan: SupplementPlan) => {
    const updatedPlans = await Promise.all(
      supplementPlans.map(async p => {
        if (p.id === plan.id) {
          // Avboka ev. gammal notis
          await cancelNotificationById(p.notificationId);
          const newNotify = !p.notify;
          let notificationId: string | undefined;
          if (newNotify) {
            notificationId = await scheduleSupplementNotification({ ...p, notify: true });
          }
          return { ...p, notify: newNotify, notificationId };
        }
        return p;
      })
    );
    savePlans(updatedPlans);
  };

  const setPlanExpanded = (planKey: string, isOpen: boolean) => {
    setExpandedPlans(prev => ({
      ...prev,
      [planKey]: isOpen,
    }));
  };

  const openPlanActions = (plan: SupplementPlan) => {
    setPlanActionsTarget(plan);
  };

  const closePlanActions = () => {
    planActionsBottomSheetRef.current?.close();
    setPlanActionsTarget(null);
    setIsEditingPlan(false);
    setSelectedPlan(null);
  };

  const closeSupplementActions = () => {
    supplementActionsBottomSheetRef.current?.close();
    setSupplementActionsTarget(null);
  };

  useEffect(() => {
    if (!planActionsTarget) return;

    const frame = requestAnimationFrame(() => {
      planActionsBottomSheetRef.current?.snapToIndex(1);
    });

    return () => cancelAnimationFrame(frame);
  }, [planActionsTarget]);

  /*useEffect(() => {
    if (!isPlanActionsSheetMounted) return;
    const frame = requestAnimationFrame(() => planActionsBottomSheetRef.current?.expand());
    return () => cancelAnimationFrame(frame);
  }, [isPlanActionsSheetMounted]);*/

  const archiveSelectedPlan = async () => {
    if (!planActionsTarget) return;
    try {
      await archiveSupplementPlan(planActionsTarget.id);
      closePlanActions();
    } catch (error) {
      console.error('Failed to archive supplement plan:', error);
    }
  };

  const deleteSelectedPlan = () => {
    if (!planActionsTarget) return;
    const planKey = planActionsTarget.id;
    setPlans(prev => ({
      ...prev,
      supplements: prev.supplements.filter(plan => plan.id !== planKey),
    }));
    closePlanActions();
  };

  const archiveSelectedSupplement = async () => {
    if (!supplementActionsTarget) return;
    try {
      await archiveSupplement(supplementActionsTarget.supplement.name, supplementActionsTarget.planId);
      closeSupplementActions();
    } catch (error) {
      console.error('Failed to archive supplement:', error);
    }
  };

  const renderPlanRow = (plan: SupplementPlan) => {
    const planKey = plan.id;
    const isExpanded = !!expandedPlans[planKey];
    const supplements = plan.supplements ?? [];
    const supplementCount = supplements.length;
    const baseTitle = `${plan.name} ${plan.prefferedTime}`;
    const displayTitle = isExpanded ? baseTitle : `${baseTitle} (${supplementCount})`;
    const supplementTimeIcon = getSupplementTimeIcon(plan.prefferedTime);
    const multivitamin = supplements.find(entry => entry.supplement.components)?.supplement;

    const editLabel = t('plan.editTimeSlot');
    const headerActions = (
      <PlanEditActions
        onEdit={() => handleEditPlan(plan)}
        editLabel={editLabel}
        onNotifyToggle={() => handleNotify(plan)}
        notifyActive={plan.notify}
        notifyLabel={t('plan.toggleNotifications')}
        style={styles.planHeaderActions}
      />
    );

    return (
      <Card style={[styles.supplementGoalCard, { borderLeftColor: colors.planSectionSupplementIcon }]}>
        <View>
          <Collapsible
            title={displayTitle}
            titleType="title3"
            titleStyle={[styles.supplementCardTitle, { color: colors.planSectionSupplementIcon }]}
            headingStyle={styles.supplementCardHeaderMain}
            leftContent={<IconSymbol name={supplementTimeIcon} size={18} color={colors.planSectionSupplementIcon} />}
            chevronStyle={{ transform: [{ rotate: isExpanded ? '90deg' : '0deg' }] }}
            contentStyle={styles.supplementCardContent}
            accessibilityLabel={`${t('plan.toggleSupplements')}, ${displayTitle}`}
            isOpen={isExpanded}
            onOpenChange={isOpen => setPlanExpanded(planKey, isOpen)}
          >
            {plan.supplements.length > 0 ? (
              plan.supplements.map(entry => (
                <SupplementItem
                  key={`${plan.name}-${entry.supplement.id ?? entry.supplement.name}`}
                  planName={plan.name}
                  supplement={entry.supplement} // <-- skicka hela SupplementPlanEntry
                  onRemoveSupplement={() => setSupplementActionsTarget({ ...entry, planId: plan.id, planName: plan.name, prefferedTime: plan.prefferedTime })}
                  onEditSupplement={(_, title) => handleEditSupplement(plan, title)}
                />
              ))
            ) : (
              <ThemedText type="explainer" style={styles.noSupplementsText}>
                {t('plan.noSupplementsInPlan', { plan: plan.name.toLowerCase() })}
              </ThemedText>
            )}
            {errorMessage && (
              <ThemedText type="caption" style={{ color: colors.error }}>
                {errorMessage}
              </ThemedText>
            )}
            <View style={styles.planAddButtonWrapper}>
              <DiscreetButton
                title={`+ ${t('plan.addSupplement')}`}
                onPress={() => {
                  setIsEditingSupplement(false);
                  setPlanForSupplementEdit(plan);
                }}
              />
            </View>
            <View style={styles.planCreateMultiButtonWrapper}>
              <DiscreetButton
                title={t(multivitamin ? 'plan.editMultivitamin' : 'plan.saveAsMultivitamin')}
                onPress={() => setPlanForMultivitamin(plan)}
                disabled={plan.supplements.length === 0}
              />
            </View>
          </Collapsible>
          <View style={styles.supplementCardHeaderRight}>{headerActions}</View>
        </View>
      </Card>
    );
  };

  const renderSupplementPlans = () => {
    if (!supplementPlans.length) {
      return <ThemedText type="default">{t('plan.noSupplementSlots')}</ThemedText>;
    }

    return supplementPlans.map(plan => <View key={plan.id}>{renderPlanRow(plan)}</View>);
  };

  const reasonSummary = plans.reasonSummary?.text ?? '';
  const reasonTooLong = reasonSummary.length > 300;

  // PlanMeta moved outside of Plans component below

  return (
    <>
      <Container ref={containerRef} background="gradient">
        <PressableCard style={styles.aiCard} onPress={handleGoToCreatePlan}>
          <ThemedText type="title3" style={styles.aiCardText}>
            ✨ {t('plan.aiCreateTitle')}
          </ThemedText>
          <ThemedText type="default" style={styles.aiCardDescription}>
            {t('plan.aiCreateDescription')}
          </ThemedText>
        </PressableCard>
        {!!plans.reasonSummary?.text && (
          <AppBox title={`${t('plan.latestAiCommentTitle')}`}>
            <>
              <ThemedText type="explainer">{formatDate(plans.reasonSummary.createdAt)}</ThemedText>
              <ThemedText type="caption" style={styles.reasonSummaryText} numberOfLines={showAllReason ? undefined : 5}>
                {plans.reasonSummary.text}
              </ThemedText>
              {reasonTooLong && (
                <ShowAllButton
                  showAll={showAllReason}
                  onPress={() => setShowAllReason(v => !v)}
                  accentColor={colors.showAllAccent}
                  style={styles.showAllButton}
                  showAllText={t('createPlan.showAll')}
                />
              )}
            </>
          </AppBox>
        )}
        <View style={styles.sectionsContainer}>
          <View style={styles.sectionBlock}>
            <Collapsible
              title={`${t('plan.trainingHeader')}`}
              leftContent={<PlanCategoryIcon category="training" />}
              rightContent={
                <View style={styles.sectionCountBadge}>
                  <ThemedText type="caption">{plans.training?.length ?? 0}</ThemedText>
                </View>
              }
              chevronPosition="right"
              contentStyle={styles.collapsibleContentFlush}
              titleType="title3"
              initialCollapsed={true}
            >
              <TrainingPlanSection colors={colors} />
            </Collapsible>
          </View>
          <View style={styles.sectionBlock}>
            <Collapsible
              title={`${t('plan.nutritionHeader')}`}
              leftContent={<PlanCategoryIcon category="nutrition" />}
              rightContent={
                <View style={styles.sectionCountBadge}>
                  <ThemedText type="caption">{plans.nutrition?.length ?? 0}</ThemedText>
                </View>
              }
              chevronPosition="right"
              contentStyle={styles.collapsibleContentFlush}
              titleType="title3"
              initialCollapsed={true}
            >
              <NutritionPlanSection colors={colors} />
            </Collapsible>
          </View>
          <View ref={supplementSectionRef} collapsable={false} style={styles.sectionBlock}>
            <Collapsible
              title={`${t('plan.supplementSectionTitle')}`}
              leftContent={<PlanCategoryIcon category="supplement" />}
              rightContent={
                <View style={styles.sectionCountBadge}>
                  <ThemedText type="caption">{plans.supplements?.length ?? 0}</ThemedText>
                </View>
              }
              chevronPosition="right"
              contentStyle={styles.collapsibleContentFlush}
              titleType="title3"
              isOpen={supplementSectionOpen}
              onOpenChange={setSupplementSectionOpen}
            >
              <View>{renderSupplementPlans()}</View>
              <View style={styles.addTimeSlotButtonWrapper}>
                <AppButton
                  title={t('plan.addTimeSlot')}
                  onPress={() => {
                    setIsEditingPlan(false);
                    setSelectedPlan(null);
                    setPlanForSupplementEdit(null);
                    setSupplement(null);
                    setModalVisible(true);
                  }}
                  variant="primary"
                />
              </View>
            </Collapsible>
          </View>
          <View style={styles.sectionBlock}>
            <Collapsible
              title={`${t('plan.otherHeader')}`}
              leftContent={<PlanCategoryIcon category="other" />}
              rightContent={
                <View style={styles.sectionCountBadge}>
                  <ThemedText type="caption">{plans.other?.length ?? 0}</ThemedText>
                </View>
              }
              chevronPosition="right"
              contentStyle={styles.collapsibleContentFlush}
              titleType="title3"
              initialCollapsed={true}
            >
              <OtherPlanSection />
            </Collapsible>
          </View>
        </View>
        <View style={styles.archivedPlansButtonWrapper}>
          <AppButton title={t('plan.previousPlans')} icon="archive" variant="secondary" onPress={() => router.push('/plan/archive')} />
        </View>
        <View ref={planQuestionsRef} collapsable={false}>
          <PlanQuestions scrollRef={containerRef} />
        </View>

        <Portal>
          {planActionsTarget && (
            <PlanActionsBottomSheet
              bottomSheetRef={planActionsBottomSheetRef}
              snapPoints={['44%', '60%']}
              onArchivePlan={archiveSelectedPlan}
              onDeletePlan={deleteSelectedPlan}
              onCancel={closePlanActions}
            />
          )}
          {supplementActionsTarget && (
            <SupplementActionsBottomSheet
              bottomSheetRef={supplementActionsBottomSheetRef}
              snapPoints={['44%', '60%']}
              onArchiveSupplement={archiveSelectedSupplement}
              onDeleteSupplement={deleteSelectedSupplement}
              onCancel={closeSupplementActions}
            />
          )}
        </Portal>

        <CreateTimeSlotBottomSheet
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          initialName={isEditingPlan && selectedPlan ? selectedPlan.name : ''}
          initialTime={isEditingPlan && selectedPlan ? timeStringToDate(selectedPlan.prefferedTime) : new Date()}
          onCreate={async planData => {
            if (isEditingPlan && selectedPlan) {
              // Uppdatera befintlig plan
              const updatedPlans = await Promise.all(
                supplementPlans.map(async plan => {
                  if (plan.id === selectedPlan.id) {
                    // Avboka ev. gammal notis
                    await cancelNotificationById(plan.notificationId);
                    let notificationId = plan.notificationId;
                    if (plan.notify) {
                      notificationId = await scheduleSupplementNotification({
                        ...plan,
                        name: planData.name,
                        prefferedTime: planData.prefferedTime,
                      });
                    }
                    return { ...plan, name: planData.name, prefferedTime: planData.prefferedTime, notificationId };
                  }
                  return plan;
                })
              );
              savePlans(updatedPlans);
            } else {
              // Skapa ny plan
              const newPlan = {
                name: planData.name,
                supplements: [],
                prefferedTime: planData.prefferedTime,
                notify: planData.notify,
              };
              const savedPlan = addSupplementPlan(newPlan);
              if (savedPlan.notify) {
                const notificationId = await scheduleSupplementNotification(savedPlan);
                setPlans(prev => ({
                  ...prev,
                  supplements: prev.supplements.map(plan => plan.id === savedPlan.id ? { ...plan, notificationId } : plan),
                }));
              }
            }
            setModalVisible(false);
            setIsEditingPlan(false);
            setSelectedPlan(null);
          }}
          onDelete={
            isEditingPlan && selectedPlan
              ? () => {
                  setModalVisible(false);
                  openPlanActions(selectedPlan);
                }
              : undefined
          }
        />

        {/* Lägg till eller redigera supplement */}
        {planForSupplementEdit && (
          <SupplementForm
            selectedTime={timeStringToDate(planForSupplementEdit.prefferedTime || '00:00')}
            isEditing={isEditingSupplement}
            preselectedSupplement={supplement?.supplement ?? null}
            footer={isEditingSupplement ? <PlanMeta startedAt={supplement?.startedAt ?? ''} createdBy={supplement?.createdBy} /> : null}
            onSave={async savedSupplement => {
              // Skapa SupplementPlanEntry här
              const entry: SupplementPlanEntry = {
                supplement: savedSupplement,
                startedAt: isEditingSupplement ? (supplement?.startedAt ?? new Date().toISOString()) : new Date().toISOString(),
                createdBy: isEditingSupplement ? (supplement?.createdBy ?? 'you') : 'you',
                editedAt: isEditingSupplement ? new Date().toISOString() : '',
                editedBy: isEditingSupplement ? 'you' : '',
                planName: planForSupplementEdit.name,
                prefferedTime: planForSupplementEdit.prefferedTime,
                notify: planForSupplementEdit.notify,
                reason: planForSupplementEdit.reason,
              };
              try {
                await saveSupplementToPlan(planForSupplementEdit, entry, isEditingSupplement);
                setSupplement(null);
                setPlanForSupplementEdit(null);
              } catch (error) {
                console.error('Failed to save supplement to plan:', error);
              }
            }}
            onCancel={() => {
              setPlanForSupplementEdit(null);
              setSupplement(null);
            }}
          />
        )}
        {planForMultivitamin && (
          <SaveMultivitaminBottomSheet
            supplements={Array.from(
              new Map(
                [
                  ...(planForMultivitamin.supplements.find(entry => entry.supplement.components)?.supplement.components ?? []),
                  ...planForMultivitamin.supplements.map(entry => entry.supplement).filter(item => !item.components),
                ].map(item => [item.id, item])
              ).values()
            )}
            multivitamin={planForMultivitamin.supplements.find(entry => entry.supplement.components)?.supplement}
            onSave={(name, components) => savePlanAsMultivitamin(planForMultivitamin, name, components)}
            onCancel={() => setPlanForMultivitamin(null)}
          />
        )}
      </Container>
      <AIShortcut label={t('common:aiChatBox.title')} bottomInset={shortcutBottomInset} onPress={scrollToPlanQuestions} />
    </>
  );
}
