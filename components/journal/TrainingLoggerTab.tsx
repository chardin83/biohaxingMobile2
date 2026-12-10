import { useTheme } from 'expo-router/react-navigation';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { isIntenseTraining } from '@/src/context/storage/lifeStyle/trainingLifeStyle';
import { isImportedTraining } from '@/src/context/storage/training/trainingImport';
import { useStorage } from '@/src/context/StorageContext';
import { type TrainingActivityType, type TrainingIntensity } from '@/types/training';
import { DEFAULT_TRAINING_ACTIVITY, TRAINING_ACTIVITY_OPTIONS } from '@/types/trainingActivityOptions';
import { TRAINING_INTENSITY_OPTIONS } from '@/types/trainingIntensityOptions';
import { isExerciseWithinFourHoursOfBedtime } from '@/utils/sleepTimeUtils';

import { LoggedTrainingSection } from '../LoggedTrainingSection';
import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { IconSymbol } from '../ui/IconSymbol';
import { ChoiceInput } from '../ui/inputs/ChoiceInput';
import { DateTimeInput } from '../ui/inputs/DateTimeInput';
import { InputLabel } from '../ui/inputs/InputLabel';
import StepperInput from '../ui/inputs/StepperInput';
import TextInput from '../ui/inputs/TextInput';
import { SaveCancelButtons } from '../ui/SaveCancelButtons';
import { DailyTrainingSummary } from './DailyTrainingSummary';
import { useJournalHeaderAction, useRevealJournalContent } from './JournalHeaderAction';
import LifeStyleLoggingInfoModal from './LifeStyleLoggingInfoModal';
import { TrainingPlanTargetsSection } from './TrainingPlanTargetsSection';

type TrainingLoggerTabProps = {
  selectedDate: string;
};

export const TrainingLoggerTab: React.FC<TrainingLoggerTabProps> = ({ selectedDate }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { dailyTrainingTracking, addTrainingEntry, updateTrainingEntry, removeTrainingEntry, lifeStyleLog, userProfile } = useStorage();
  const bedtime = userProfile.bedtime;
  const exerciseAnswer = lifeStyleLog[selectedDate]?.intenseExerciseBeforeSleep;
  const manuallyAnswered = exerciseAnswer !== undefined && exerciseAnswer.source === undefined;

  const [selectedTrainingType, setSelectedTrainingType] = useState<TrainingActivityType>(DEFAULT_TRAINING_ACTIVITY);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [startTime, setStartTime] = useState<Date | undefined>();
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const [distanceKm, setDistanceKm] = useState('');
  const [intensity, setIntensity] = useState<TrainingIntensity>('moderate');
  const [trainingNotes, setTrainingNotes] = useState('');
  const [trainingFormError, setTrainingFormError] = useState<string | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [exerciseInfoRequest, setExerciseInfoRequest] = useState(0);

  const trainingOptions = useMemo(
    () =>
      TRAINING_ACTIVITY_OPTIONS.map(option => ({
        ...option,
        label: t(option.labelKey),
      })),
    [t]
  );

  const intensityOptions = useMemo(() => TRAINING_INTENSITY_OPTIONS.map(option => ({ value: option.key, label: t(option.labelKey) })), [t]);
  const intensityIsValid = intensityOptions.some(option => option.value === intensity);

  const selectedChipStyle = useMemo(
    () => ({
      borderColor: colors.primary,
      backgroundColor: colors.primaryVeryWeak,
    }),
    [colors.primary, colors.primaryVeryWeak]
  );

  const defaultChipStyle = useMemo(
    () => ({
      borderColor: colors.border,
      backgroundColor: 'transparent',
    }),
    [colors.border]
  );

  const dayTrainingEntries = useMemo(() => dailyTrainingTracking[selectedDate] ?? [], [dailyTrainingTracking, selectedDate]);

  const parsedDuration = Number(durationMinutes.trim());
  const durationIsValid = durationMinutes.trim() !== '' && Number.isInteger(parsedDuration) && parsedDuration > 0;
  const timeIsValid = startTime !== undefined && Number.isFinite(startTime.getTime());
  const durationError = showRequiredErrors && !durationIsValid ? t('training:trainingDurationError') : undefined;
  const timeError = showRequiredErrors && !timeIsValid ? t('training:trainingTimeError') : undefined;

  const resetForm = useCallback(() => {
    setSelectedTrainingType(DEFAULT_TRAINING_ACTIVITY);
    setDurationMinutes('');
    setStartTime(undefined);
    setShowRequiredErrors(false);
    setDistanceKm('');
    setTrainingNotes('');
    setIntensity('moderate');
    setTrainingFormError(null);
    setEditingEntryId(null);
    setIsFormOpen(false);
  }, []);

  const handleSaveTraining = useCallback(() => {
    setShowRequiredErrors(true);
    setTrainingFormError(null);
    if (!durationIsValid || !timeIsValid || !intensityIsValid || !startTime) return;

    let parsedDistance: number | undefined;
    const normalizedDistance = distanceKm.replace(',', '.').trim();

    if (normalizedDistance) {
      const distanceValue = Number.parseFloat(normalizedDistance);

      if (!Number.isFinite(distanceValue) || distanceValue < 0) {
        setTrainingFormError(t('training:trainingDistanceError'));
        return;
      }

      parsedDistance = distanceValue;
    }

    const startedAt = new Date(`${selectedDate}T00:00:00`);
    startedAt.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
    const endedAt = new Date(startedAt.getTime() + parsedDuration * 60000);
    const values = {
      startTime: startedAt.toISOString(),
      endTime: endedAt.toISOString(),
      activityType: selectedTrainingType,
      durationMinutes: parsedDuration,
      distanceKm: parsedDistance,
      intensity,
      notes: trainingNotes.trim() || undefined,
    };

    if (editingEntryId) {
      updateTrainingEntry(selectedDate, editingEntryId, values);
    } else {
      addTrainingEntry({
        date: selectedDate,
        ...values,
      });
    }

    resetForm();
    if (bedtime && !manuallyAnswered && isIntenseTraining(intensity) && isExerciseWithinFourHoursOfBedtime(values.endTime, bedtime)) {
      setExerciseInfoRequest(current => current + 1);
    }
  }, [
    addTrainingEntry,
    bedtime,
    distanceKm,
    durationIsValid,
    intensityIsValid,
    timeIsValid,
    startTime,
    parsedDuration,
    editingEntryId,
    intensity,
    manuallyAnswered,
    resetForm,
    selectedDate,
    selectedTrainingType,
    t,
    trainingNotes,
    updateTrainingEntry,
  ]);

  const handleEditTraining = useCallback(
    (entryId: string) => {
      const entry = dayTrainingEntries.find(item => item.id === entryId);

      if (!entry || isImportedTraining(entry)) {
        return;
      }

      setSelectedTrainingType(entry.activityType);
      setDurationMinutes(String(entry.durationMinutes));
      setStartTime(entry.startTime ? new Date(entry.startTime) : undefined);
      setShowRequiredErrors(false);
      setDistanceKm(typeof entry.distanceKm === 'number' ? String(entry.distanceKm) : '');
      setIntensity(entry.intensity ?? 'moderate');
      setTrainingNotes(entry.notes ?? '');
      setTrainingFormError(null);
      setEditingEntryId(entry.id);
      setIsFormOpen(true);
    },
    [dayTrainingEntries]
  );

  const handleDeleteTraining = useCallback(
    (entryId: string) => {
      removeTrainingEntry(selectedDate, entryId);

      if (editingEntryId === entryId) {
        resetForm();
      }
    },
    [editingEntryId, removeTrainingEntry, resetForm, selectedDate]
  );

  const revealContent = useRevealJournalContent();
  const openFormAction = useMemo(
    () =>
      isFormOpen ? null : (
        <AppButton
          title={t('training:trainingOpenFormButton')}
          onPress={() => {
            setIsFormOpen(true);
            revealContent?.();
          }}
          icon="trainingRunning"
          style={styles.openFormButton}
        />
      ),
    [isFormOpen, revealContent, t]
  );
  const inlineOpenFormAction = useJournalHeaderAction(openFormAction);

  return (
    <View style={styles.trainingContainer}>
      {isFormOpen ? (
        <View style={styles.formContent}>
          <ThemedText type="label" style={styles.sectionLabel}>
            {t('training:trainingTypeLabel')}
          </ThemedText>

          <View style={styles.activityRow}>
            {trainingOptions.map(option => (
              <TouchableOpacity
                key={option.key}
                style={styles.activityOption}
                onPress={() => setSelectedTrainingType(option.key)}
                accessibilityRole="button"
                accessibilityLabel={option.label}
              >
                <View style={[styles.activityCircle, selectedTrainingType === option.key ? selectedChipStyle : defaultChipStyle]}>
                  <IconSymbol name={option.icon} size={24} color={selectedTrainingType === option.key ? colors.primary : colors.text} />
                </View>

                <ThemedText type="explainer" style={styles.activityLabel}>
                  {option.label}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          <View>
            <InputLabel label={t('training:trainingTimeLabel')} isOptional={false} hasError={Boolean(timeError)} />
            <DateTimeInput
              hasError={Boolean(timeError)}
              value={startTime ?? new Date()}
              onChange={setStartTime}
              showDate={false}
              showTime
              timeLabel={t('training:trainingTimeLabel')}
              buttonLabel={startTime ? undefined : t('training:trainingTimePlaceholder')}
              onPickerOpenChange={open => {
                if (open && !startTime) setStartTime(new Date());
              }}
            />
          </View>

          <StepperInput
            label={t('training:trainingDurationLabel')}
            value={durationMinutes}
            onChangeText={setDurationMinutes}
            icon="clock"
            unit={t('training:trainingMinutesUnit')}
            placeholder={t('training:trainingDurationPlaceholder')}
            keyboardType="number-pad"
            step={5}
            decimals={0}
            min={0}
            isOptional={false}
            errorText={durationError}
          />

          <StepperInput
            label={t('training:trainingDistanceLabel')}
            value={distanceKm}
            onChangeText={setDistanceKm}
            icon="locationPin"
            unit="km"
            placeholder={t('training:trainingDistancePlaceholder')}
            keyboardType="decimal-pad"
            step={0.5}
            decimals={1}
            min={0}
          />

          <ChoiceInput
            label={t('training:trainingIntensityLabel')}
            options={intensityOptions}
            value={intensity}
            onChange={setIntensity}
            isOptional={false}
            showValidation={showRequiredErrors}
          />

          <TextInput
            label={t('training:trainingNotesLabel')}
            inputStyle={[styles.input, styles.notesInput]}
            value={trainingNotes}
            onChangeText={setTrainingNotes}
            placeholder={t('training:trainingNotesPlaceholder')}
            multilineInput
          />

          {trainingFormError && (
            <ThemedText
              style={[
                styles.errorText,
                {
                  color: colors.notification,
                },
              ]}
            >
              {trainingFormError}
            </ThemedText>
          )}

          <SaveCancelButtons onSave={handleSaveTraining} onCancel={resetForm} saveTitle={t('training:trainingSaveButton')} layout="column" />
        </View>
      ) : (
        inlineOpenFormAction
      )}

      <DailyTrainingSummary entries={dayTrainingEntries} />

      {dayTrainingEntries.length === 0 ? (
        <ThemedText
          style={{
            color: colors.textTertiary,
          }}
        >
          {t('training:trainingEmpty')}
        </ThemedText>
      ) : (
        <LoggedTrainingSection entries={dayTrainingEntries} onEdit={handleEditTraining} onDelete={handleDeleteTraining} />
      )}

      <TrainingPlanTargetsSection selectedDate={selectedDate} />
      <LifeStyleLoggingInfoModal requestKey={exerciseInfoRequest} kind="intenseExercise" />
    </View>
  );
};

const styles = StyleSheet.create({
  trainingContainer: {
    gap: 10,
  },
  formContent: {
    gap: 10,
  },
  sectionLabel: {
    marginTop: 4,
  },
  activityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 12,
  },
  activityOption: {
    width: 76,
    alignItems: 'center',
    gap: 6,
  },
  activityCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityLabel: {
    textAlign: 'center',
  },
  input: {
    marginTop: 8,
  },
  notesInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  errorText: {
    marginTop: 2,
  },
  openFormButton: {
    marginTop: 6,
    marginBottom: 8,
  },
});
