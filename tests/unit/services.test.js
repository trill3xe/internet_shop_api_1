import { buildProductFilter } from '../../src/services/product.service.js';
import { calculateOrderTotal } from '../../src/services/order.service.js';

describe('Unit tests: services', () => {
  test('1. buildProductFilter возвращает пустой фильтр без параметров', () => {
    expect(buildProductFilter({})).toEqual({});
  });

  test('2. buildProductFilter фильтрует по категории', () => {
    expect(buildProductFilter({ category: 'jeans' })).toEqual({ category: 'jeans' });
  });

  test('3. buildProductFilter добавляет поиск по title, description и category', () => {
    const filter = buildProductFilter({ search: 'boots' });
    expect(filter.AND[0].OR).toHaveLength(3);
  });

  test('3a. buildProductFilter ищет также по категории', () => {
    expect(buildProductFilter({ search: 'процессор' })).toEqual({
      AND: [
        {
          OR: [
            { title: { contains: 'Процессоры', mode: 'insensitive' } },
            { description: { contains: 'Процессоры', mode: 'insensitive' } },
            { category: { contains: 'Процессоры', mode: 'insensitive' } },
          ],
        },
      ],
    });
  });

  test('3b. buildProductFilter ищет по отдельным словам и слитным моделям', () => {
    expect(buildProductFilter({ search: 'gtx1050ti' }).AND).toHaveLength(3);
    expect(buildProductFilter({ search: 'gtx1050ti' }).AND.map((item) => item.OR[0].title.contains))
      .toEqual(['gtx', '1050', 'ti']);
  });

  test('4. buildProductFilter задает minPrice', () => {
    expect(buildProductFilter({ minPrice: '100' })).toEqual({ price: { gte: 100 } });
  });

  test('5. buildProductFilter задает maxPrice', () => {
    expect(buildProductFilter({ maxPrice: '500' })).toEqual({ price: { lte: 500 } });
  });

  test('6. buildProductFilter задает диапазон minPrice и maxPrice', () => {
    expect(buildProductFilter({ minPrice: 50, maxPrice: 200 })).toEqual({
      price: { gte: 50, lte: 200 },
    });
  });

  test('7. calculateOrderTotal корректно считает сумму заказа', () => {
    expect(
      calculateOrderTotal([
        { price: 100, quantity: 2 },
        { price: 50, quantity: 1 },
      ])
    ).toBe(250);
  });

  test('8. calculateOrderTotal выбрасывает 400 при пустом массиве', () => {
    expect(() => calculateOrderTotal([])).toThrow('Корзина пуста');
  });

  test('9. calculateOrderTotal выбрасывает 400 при нулевом количестве', () => {
    expect(() => calculateOrderTotal([{ price: 100, quantity: 0 }])).toThrow();
  });

  test('10. calculateOrderTotal выбрасывает 400 при отрицательной цене', () => {
    expect(() => calculateOrderTotal([{ price: -10, quantity: 1 }])).toThrow();
  });
});