import { randomUUID } from 'expo-crypto';

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export type ChatMessage = Message & { id: string };

export function createChatMessage(message: Message): ChatMessage {
  return { ...message, id: randomUUID() };
}
