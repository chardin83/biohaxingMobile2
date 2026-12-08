import AsyncStorage from '@react-native-async-storage/async-storage';

import { getPlans } from '../planStorage';
import { archiveSupplementPlan } from '../planStore';

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('preserves supplement slot IDs and archives only the selected slot', async () => {
  const breakfast = { name: 'Frukost', prefferedTime: '08:00', supplements: [], notify: false };
  await AsyncStorage.setItem('plans', JSON.stringify({ supplements: [{ ...breakfast, id: 'slot-1' }, { ...breakfast, id: 'slot-2' }] }));

  const [first, second] = await Promise.all([getPlans(), getPlans()]);
  const [retained, toArchive] = first.supplements;
  expect(retained.id).toBe('slot-1');
  expect(toArchive.id).toBe('slot-2');
  expect(retained.id).not.toBe(toArchive.id);
  expect(second.supplements).toEqual(first.supplements);

  await archiveSupplementPlan(toArchive.id);
  expect((await getPlans()).supplements).toEqual([retained]);
});
