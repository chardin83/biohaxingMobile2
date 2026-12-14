import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { askGPT, buildSystemPrompt } from '../services/gptServices';
import { useStorage } from '../src/context/StorageContext';
import { Message } from '../src/domain/Message';
import { SupplementPlan } from '../src/domain/SupplementPlan';
import { AllProviders } from '../test-utils/Providers';

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => jest.requireActual('@/src/theme/AppTheme').MyLightTheme,
}));

// Mock fetch for testing service integration
global.fetch = jest.fn();

// Mock i18next
jest.mock('i18next', () => {
  const chain = {
    use: jest.fn().mockReturnThis(),
    init: jest.fn().mockResolvedValue(undefined),
    t: (key: string, options?: any) => {
      if (key === 'prompts:system.withPlanTemplate') {
        return `You are a health assistant. Current plan: ${options?.plan}`;
      }
      if (key === 'prompts:system.noPlan') {
        return 'You are a health assistant. No current plan.';
      }
      return key;
    },
  };
  return chain;
});

// Mock config
jest.mock('@/config', () => ({
  ENDPOINTS: {
    askAIv2: 'http://test-server:7071/api/askAIv2',
  },
}));

// Extracted TestComponent
const TestComponent = ({ setContextValues }: { setContextValues: (ctx: any) => void }) => {
  const ctx = useStorage();
  React.useEffect(() => {
    setContextValues(ctx);
  }, [ctx, setContextValues]);
  return null;
};

describe('Services Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetch as jest.Mock).mockClear();
  });

  describe('GPT Service Integration with Storage Context', () => {
    it('should build system prompt with real plan data from storage', async () => {
      let contextValues: any = {};

      await render(
        <AllProviders>
          <TestComponent setContextValues={(ctx) => (contextValues = ctx)} />
        </AllProviders>
      );

      await waitFor(() => {
        expect(contextValues.isInitialized).toBe(true);
      });

      // Create a realistic health plan
      const healthPlan: SupplementPlan = {
        id: 'test-plan',
        name: 'Morning Health Routine',
        prefferedTime: 'morning',
        notify: false,
        reason: '',
        supplements: [
          {
            supplement: { id: 'vitamin-d', name: 'Vitamin D3', quantity: '2000', unit: 'IU' },
            startedAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user',
            planName: 'Morning Health Routine',
            prefferedTime: 'morning',
            notify: false,
          },
          {
            supplement: { id: 'omega-3', name: 'Omega-3', quantity: '1000', unit: 'mg' },
            startedAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user',
            planName: 'Morning Health Routine',
            prefferedTime: 'morning',
            notify: false,
          },
        ],
      };
      // Set the plan in storage
      await act(() => {
        contextValues.setPlans({ supplements: [healthPlan], training: [], nutrition: [], other: [] });
        contextValues.setShareHealthPlan(true);
      });

      // Test system prompt building with real data
      const systemPrompt = buildSystemPrompt(contextValues.plans, contextValues.shareHealthPlan);

      expect(systemPrompt).toContain('You are a health assistant');
      expect(systemPrompt).toContain('morning: Vitamin D3 (2000IU), Omega-3 (1000mg)');
    });

    it('should build system prompt without plan when sharing is disabled', async () => {
      let contextValues: any = {};

      await render(
        <AllProviders>
          <TestComponent setContextValues={(ctx) => (contextValues = ctx)} />
        </AllProviders>
      );

      await waitFor(() => {
        expect(contextValues.isInitialized).toBe(true);
      });

      // Set plan but disable sharing
      const healthPlan: SupplementPlan = {
        id: 'test-plan',
        name: 'Test Plan',
        prefferedTime: 'morning',
        notify: false,
        supplements: [
          {
            supplement: { id: 'vitamin-c', name: 'Vitamin C', quantity: '500', unit: 'mg' },
            startedAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user',
            planName: 'Test Plan',
            prefferedTime: 'morning',
            notify: false,
          },
        ],
      };

      await act(() => {
        contextValues.setPlans({ supplements: [healthPlan], training: [], nutrition: [], other: [] });
        contextValues.setShareHealthPlan(false);
      });

      const systemPrompt = buildSystemPrompt(contextValues.plans, contextValues.shareHealthPlan);

      expect(systemPrompt).toBe('You are a health assistant. No current plan.');
      expect(systemPrompt).not.toContain('Vitamin C');
    });

    it('should handle GPT API integration with real message flow', async () => {
      const mockResponse = {
        content: 'This is a helpful response about your health plan.',
        usage: { prompt_tokens: 50, completion_tokens: 30, total_tokens: 80 },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(JSON.stringify(mockResponse)),
      });

      const messages: Message[] = [
        {
          role: 'system',
          content: 'You are a health assistant.',
        },
        {
          role: 'user',
          content: 'How should I take my vitamins?',
        },
      ];

      const response = await askGPT(messages);

      expect(fetch).toHaveBeenCalledWith('http://test-server:7071/api/askAIv2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });

      expect(response).toEqual(mockResponse);
    });

  });

  describe('Full Service Integration Workflow', () => {
    it('should handle complete chat workflow with storage integration', async () => {
      let contextValues: any = {};

      await render(
        <AllProviders>
          <TestComponent setContextValues={(ctx) => (contextValues = ctx)} />
        </AllProviders>
      );

      await waitFor(() => {
        expect(contextValues.isInitialized).toBe(true);
      });

      // Setup health plan
      const healthPlan: SupplementPlan = {
        id: 'test-plan',
        name: 'Comprehensive Health Plan',
        prefferedTime: 'evening',
        notify: false,
        supplements: [
          {
            supplement: { id: 'multivitamin', name: 'Multivitamin', quantity: '1', unit: 'tablet' },
            startedAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user',
            planName: 'Comprehensive Health Plan',
            prefferedTime: 'evening',
            notify: false,
          },
          {
            supplement: { id: 'fish-oil', name: 'Fish Oil', quantity: '2', unit: 'capsules' },
            startedAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user',
            planName: 'Comprehensive Health Plan',
            prefferedTime: 'evening',
            notify: false,
          },
        ],
      };

      await act(() => {
        contextValues.setPlans({ supplements: [healthPlan], training: [], nutrition: [], other: [] });
        contextValues.setShareHealthPlan(true);
        contextValues.setHasVisitedChat(false);
      });

      // Build system prompt with real plan data
      const systemPrompt = buildSystemPrompt(contextValues.plans, contextValues.shareHealthPlan);
      expect(systemPrompt).toContain('evening: Multivitamin (1tablet), Fish Oil (2capsules)');

      // Mock GPT response
      const mockGPTResponse = {
        content:
          'Based on your evening routine with Multivitamin and Fish Oil, I recommend taking them with a meal for better absorption.',
        usage: { prompt_tokens: 75, completion_tokens: 40, total_tokens: 115 },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(JSON.stringify(mockGPTResponse)),
      });

      // Simulate user asking about their plan
      const messages: Message[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'When is the best time to take my supplements?' },
      ];

      const response = await askGPT(messages);

      expect(response.content).toContain('evening routine');
      expect(response.content).toContain('better absorption');

      // Update chat visited status
      await act(() => {
        contextValues.setHasVisitedChat(true);
      });

      expect(contextValues.hasVisitedChat).toBe(true);
    });

  });
});
