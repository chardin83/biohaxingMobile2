import { t } from 'i18next';
import { useCallback } from 'react';

import { useSession } from '@/app/context/SessionStorage';
import { useStorage } from '@/app/context/StorageContext';
import { type ChatMessage, createChatMessage } from '@/app/domain/Message';
import { Supplement } from '@/app/domain/Supplement';
import { SupplementPlan, SupplementPlanInput } from '@/app/domain/SupplementPlan';
import { SupplementPlanEntry } from '@/app/domain/SupplementPlanEntry';
import { useSupplements } from '@/locales/supplements';

export function useGPTFunctionHandler() {
  const { plans, shareHealthPlan, saveSupplementToPlan } = useStorage();
  const { setForceOpenPopup } = useSession();
  const supplementPlans = plans.supplements;
  const supplementCatalog = useSupplements();

  const handleGPTFunctionCall = useCallback(
    async (
      gptArguments: {
        supplement: string;
        time: string;
        name: string;
        quantity: string;
        unit: string;
      },
      setMessages?: React.Dispatch<React.SetStateAction<ChatMessage[]>>
    ) => {
      const { supplement, time, name, quantity, unit } = gptArguments;

      if (!shareHealthPlan) {
        setMessages?.(prev => [
          ...prev,
          createChatMessage({
            role: 'assistant',
            content: t('chat.sharePlanWarning', '⚠️ Du har inte delat din plan, så jag kan inte lägga till kosttillskottet. Vill du dela din plan först?'),
          }),
        ]);
        setForceOpenPopup(true);
        return;
      }

      let matchingPlan: SupplementPlan | SupplementPlanInput | undefined = supplementPlans.find(plan => plan.prefferedTime === time);

      matchingPlan ??= {
        name,
        prefferedTime: time,
        supplements: [],
        notify: false,
      };

      const alreadyExists = matchingPlan.supplements.some(s => s.supplement.name.toLowerCase() === supplement.toLowerCase());

      if (alreadyExists) {
        setMessages?.(prev => [
          ...prev,
          createChatMessage({
            role: 'assistant',
            content: t('chat.supplementAlreadyExists', `⚠️ ${supplement} finns redan i planen för kl. ${time}.`),
          }),
        ]);
        return;
      }

      const catalogMatch = supplementCatalog.find(s => s.name.toLowerCase() === supplement.toLowerCase());

      if (!catalogMatch) {
        setMessages?.(prev => [
          ...prev,
          createChatMessage({
            role: 'assistant',
            content: t('chat.supplementNotFound', { supplement }),
          }),
        ]);
        return;
      }

      const newSupplement: Supplement = {
        id: catalogMatch.id,
        name: supplement,
        quantity,
        unit,
      };

      const newEntry: SupplementPlanEntry = {
        supplement: newSupplement,
        startedAt: new Date().toISOString(),
        createdBy: 'you',
        planName: matchingPlan.name,
        prefferedTime: matchingPlan.prefferedTime,
        notify: matchingPlan.notify,
      };

      const savedPlan = await saveSupplementToPlan(matchingPlan, newEntry, false);
      if (!savedPlan) return;

      setMessages?.(prev => [
        ...prev,
        createChatMessage({
          role: 'assistant',
          content: t('chat.supplementAdded', `✅ Jag har lagt till ${supplement} ${quantity}${unit} kl. ${time} i ditt schema.`),
        }),
      ]);
    },
    [shareHealthPlan, setForceOpenPopup, supplementPlans, supplementCatalog, saveSupplementToPlan]
  );

  return { handleGPTFunctionCall };
}
