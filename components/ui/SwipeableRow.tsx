import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated';

import { IconSymbol } from '@/components/ui/IconSymbol';

interface SwipeableRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

const ACTION_BUTTON_WIDTH = 80;

interface RightActionsProps {
  drag: any;
  onEdit?: () => void;
  onDelete?: () => void;
}

const RightActions = ({ drag, onEdit, onDelete }: RightActionsProps) => {
  const { colors } = useTheme();
  const actionCount = Number(Boolean(onEdit)) + Number(Boolean(onDelete));
  const actionWidth = Math.max(actionCount, 1) * ACTION_BUTTON_WIDTH;
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drag.value + actionWidth }],
  }));

  return (
    <Reanimated.View style={[styles.rightActionContainer, { width: actionWidth }, animatedStyle]}>
      {onEdit && (
        <Pressable
          style={[
            styles.actionButton,
            { backgroundColor: colors.secondaryBackground },
          ]}
          onPress={onEdit}
        >
          <IconSymbol name="pencil" color={colors.text} size={24} />
        </Pressable>
      )}
      {onDelete && (
        <TouchableOpacity
          style={[
            styles.actionButton,
            { backgroundColor: colors.delete },
          ]}
          onPress={onDelete}
        >
          <IconSymbol name="trash" color="white" size={24} />
        </TouchableOpacity>
      )}
    </Reanimated.View>
  );
};

export const SwipeableRow = ({ children, onEdit, onDelete, containerStyle }: SwipeableRowProps) => {
  const renderRightActions = (_progress: unknown, drag: RightActionsProps['drag'], methods: SwipeableMethods) => {
    const closeThen = (action: () => void) => () => {
      methods.close();
      action();
    };
    return <RightActions drag={drag} onEdit={onEdit && closeThen(onEdit)} onDelete={onDelete && closeThen(onDelete)} />;
  };

  return (
    <ReanimatedSwipeable
      renderRightActions={renderRightActions}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
    >
      <View style={[styles.rowContent, containerStyle]}>{children}</View>
    </ReanimatedSwipeable>
  );
};

const styles = StyleSheet.create({
  rowContent: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 64,
    justifyContent: 'center',
  },
  rightActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  actionButton: {
    width: ACTION_BUTTON_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    padding: 10,
  },
});
