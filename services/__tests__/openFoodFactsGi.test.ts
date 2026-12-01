import { getProductByBarcode } from '../openFoodFacts';

jest.mock('../gptServices', () => ({}));
jest.mock('../../config', () => ({ OPEN_FOOD_FACTS_BASE_URL: 'https://example.test/product' }));

it.each([45, 0, undefined, -1])('imports valid barcode GI and leaves missing or invalid GI unknown: %s', async gi => {
  const mock = jest
    .spyOn(global, 'fetch')
    .mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ product: { code: 'gi-test', product_name: 'Food', nutriments: { 'glycemic-index_100g': gi } } }),
    } as Response);
  try {
    expect((await getProductByBarcode(`gi-test-${gi}`))?.nutrition.glycemicIndex).toBe(gi === undefined || gi < 0 ? undefined : gi);
  } finally {
    mock.mockRestore();
  }
});

it.each([40, undefined])('uses a declared milk percentage for a scanned drink: %s', async percent => {
  const mock = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({
      product: {
        product_quantity: 25,
        product_quantity_unit: 'cl',
        categories_tags: ['en:beverages', 'en:coffee-drinks'],
        ingredients: [{ id: 'en:milk', percent, percent_estimate: 45 }],
        nutriments: { sugars_100g: 8 },
      },
    }),
  } as Response);
  try {
    const product = await getProductByBarcode(`milk-test-${percent}`);
    expect(product?.milkAmountMl).toBe(percent === undefined ? undefined : 100);
    expect(product?.nutrition.sugarsPer100g).toBe(8);
  } finally {
    mock.mockRestore();
  }
});
