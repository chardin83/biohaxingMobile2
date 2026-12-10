import { useTheme } from 'expo-router/react-navigation';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';

import { useStorage } from '@/src/context/StorageContext';
import { Supplement } from '@/src/domain/Supplement';
import { globalStyles } from '@/src/theme/globalStyles';
import { ThemedText } from '@/components/ThemedText';
import { InputLabel } from '@/components/ui/inputs/InputLabel';
import { useSupplements } from '@/locales/supplements';

interface SupplementDropdownProps {
  selectedTime: Date;
  preselectedSupplement: string | null;
  onSupplementSelect: (supplement: Supplement) => void;
  disabled: boolean;
  errorText?: string;
}

const SupplementDropdown: React.FC<SupplementDropdownProps> = ({
  selectedTime,
  onSupplementSelect,
  preselectedSupplement,
  disabled,
  errorText,
}) => {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string | null>(preselectedSupplement);
  const [lastSelectedValue, setLastSelectedValue] = useState<string | null>(preselectedSupplement);

  const supplements = useSupplements();
  const { customSupplements } = useStorage();
  const selectedSupplement = items.find(item => item.value === value)?.supplement as Supplement | undefined;

  useEffect(() => {
    const catalog = Array.isArray(supplements) ? [...supplements, ...customSupplements] : customSupplements;
    const formattedItems = catalog
      .map((item: Supplement) => ({
          label: `${item.name} (${item.quantity} ${item.unit}) / ${t('supplementDropdown.day')}`,
          value: item.name,
          supplement: item,
        }))
    setItems(formattedItems);
  }, [customSupplements, i18n.language, supplements, t]);

  useEffect(() => {
    setValue(preselectedSupplement);
    setLastSelectedValue(preselectedSupplement);
  }, [preselectedSupplement]);

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoidingContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        {selectedTime && (
          <>
            <InputLabel label={t('supplementDropdown.chooseSupplement')} isOptional={false} hasError={Boolean(errorText)} />
            <DropDownPicker
              props={{ accessibilityLabel: t('supplementDropdown.chooseSupplement'), accessibilityHint: errorText }}
              open={open}
              value={value}
              items={items}
              setOpen={setOpen}
              setValue={setValue}
              setItems={setItems}
              placeholder={t('supplementDropdown.searchAndAdd')}
              searchable
              searchPlaceholder={t('supplementDropdown.search')}
              disabled={disabled}
              onChangeValue={newValue => {
                if (newValue && newValue !== lastSelectedValue) {
                  setLastSelectedValue(newValue);
                  const selected = items.find(item => item.value === newValue)?.supplement;
                  if (selected) {
                    onSupplementSelect(selected);
                  }
                }
              }}
              style={[
                styles.dropdown,
                {
                  borderColor: errorText ? colors.error : colors.border
                },
              ]}
              dropDownContainerStyle={[
                styles.dropdownContainer,
                {
                  backgroundColor: colors.modalBackground,
                  borderColor: colors.borderLight,
                },
              ]}
              textStyle={{ color: colors.text }}
              placeholderStyle={[styles.placeholder, { color: colors.textLight }]}
              listItemLabelStyle={{ color: colors.text }}
              searchContainerStyle={{ borderBottomColor: colors.border }}
              searchTextInputStyle={[
                { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border},
              ]}
              zIndex={3000}
              listMode="SCROLLVIEW"
              autoScroll
            />
            {selectedSupplement?.description ? (
              <ThemedText type="caption" style={[styles.description, { color: colors.textLight }]}>
                {selectedSupplement.description}
              </ThemedText>
            ) : null}
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardAvoidingContainer: {
    flex: 1,
    width: '100%',
  },
  container: {
    paddingBottom: 20,
    zIndex: 1000,
  },
  dropdown: {
    borderWidth: 1.5,
    borderRadius: globalStyles.borders.borderRadius,
    backgroundColor: 'transparent'
  },
  dropdownContainer: {
    borderRadius: globalStyles.borders.borderRadius,
    maxHeight: 200,
  },
  placeholder: {
    fontStyle: 'italic',
  },
  description: {
    marginTop: 8,
  },
});

export default SupplementDropdown;
