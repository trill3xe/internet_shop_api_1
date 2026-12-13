import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await argon2.hash('Admin123!');
  const userPassword = await argon2.hash('User123!');

  await prisma.user.upsert({
    where: { email: 'admin@shop.local' },
    update: {},
    create: {
      email: 'admin@shop.local',
      name: 'Admin',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@shop.local' },
    update: {},
    create: {
      email: 'user@shop.local',
      name: 'Customer',
      password: userPassword,
      role: 'USER',
    },
  });

  const hardwareProducts = [
    {
      title: 'Kingston Fury Beast DDR5 32GB',
      description: 'Комплект DDR5-6000, 2×16 ГБ, CL36, без RGB.',
      price: 124995,
      stock: 14,
      category: 'Оперативная память',
      imageUrl: '/images/hardware/kingston-1.jpg',
      gallery: [
        '/images/hardware/kingston-1.jpg',
        '/images/hardware/kingston-2.jpg',
        '/images/hardware/kingston-3.jpg',
      ],
    },
    {
      title: 'Corsair Vengeance RGB DDR5 64GB',
      description: 'Комплект DDR5-6400, 2×32 ГБ, CL32, RGB-подсветка.',
      price: 209995,
      stock: 8,
      category: 'Оперативная память',
      imageUrl: '/images/hardware/corsair-1.jpg',
      gallery: [
        '/images/hardware/corsair-1.jpg',
        '/images/hardware/corsair-2.jpg',
        '/images/hardware/corsair-3.jpg',
      ],
    },
    {
      title: 'NVIDIA GeForce RTX 4070 SUPER',
      description: '12 ГБ GDDR6X, DLSS 3, PCIe 4.0, 3 вентилятора.',
      price: 349995,
      stock: 6,
      category: 'Видеокарты',
      imageUrl: '/images/hardware/rtx4070-1.jpg',
      gallery: [
        '/images/hardware/rtx4070-1.jpg',
        '/images/hardware/rtx4070-2.jpg',
        '/images/hardware/rtx4070-3.jpg',
      ],
    },
    {
      title: 'NVIDIA GeForce GTX 1050 Ti 4GB',
      description: '4 ГБ GDDR5, 128-битная шина, PCIe 3.0, 1 кулер.',
      price: 89995,
      stock: 11,
      category: 'Видеокарты',
      imageUrl: '/images/hardware/gtx1050ti-1.jpg',
      gallery: [
        '/images/hardware/gtx1050ti-1.jpg',
        '/images/hardware/gtx1050ti-2.jpg',
        '/images/hardware/gtx1050ti-3.jpg',
      ],
    },
    {
      title: 'AMD Ryzen 7 7800X3D',
      description: '8 ядер / 16 потоков, до 5.0 ГГц, сокет AM5.',
      price: 184995,
      stock: 11,
      category: 'Процессоры',
      imageUrl: '/images/hardware/ryzen-1.jpg',
      gallery: [
        '/images/hardware/ryzen-1.jpg',
        '/images/hardware/ryzen-2.jpg',
        '/images/hardware/ryzen-3.jpg',
      ],
    },
    {
      title: 'Intel Core i7-14700K',
      description: '20 ядер / 28 потоков, до 5.6 ГГц, сокет LGA 1700.',
      price: 214995,
      stock: 7,
      category: 'Процессоры',
      imageUrl: '/images/hardware/intel-1.jpg',
      gallery: [
        '/images/hardware/intel-1.jpg',
        '/images/hardware/intel-2.jpg',
        '/images/hardware/intel-3.jpg',
      ],
    },
    {
      title: 'Samsung 990 PRO 2TB',
      description: 'NVMe SSD M.2, PCIe 4.0, до 7450 МБ/с чтения.',
      price: 89995,
      stock: 18,
      category: 'SSD',
      imageUrl: '/images/hardware/samsung-1.jpg',
      gallery: [
        '/images/hardware/samsung-1.jpg',
        '/images/hardware/samsung-2.jpg',
        '/images/hardware/samsung-3.jpg',
      ],
    },
    {
      title: 'Crucial P3 Plus 1TB',
      description: 'NVMe SSD M.2, PCIe 4.0, до 5000 МБ/с чтения.',
      price: 39995,
      stock: 25,
      category: 'SSD',
      imageUrl: '/images/hardware/crucial-1.jpg',
      gallery: [
        '/images/hardware/crucial-1.jpg',
        '/images/hardware/crucial-2.jpg',
        '/images/hardware/crucial-3.jpg',
      ],
    },
    {
      title: 'ASUS ROG Strix B650E-F',
      description: 'Материнская плата AM5, DDR5, PCIe 5.0, Wi-Fi 6E.',
      price: 144995,
      stock: 10,
      category: 'Материнские платы',
      imageUrl: '/images/hardware/asus-1.jpg',
      gallery: [
        '/images/hardware/asus-1.jpg',
        '/images/hardware/asus-2.jpg',
        '/images/hardware/asus-3.jpg',
      ],
    },
    {
      title: 'MSI MAG B760 Tomahawk WiFi',
      description: 'Материнская плата LGA 1700, DDR5, PCIe 4.0, Wi-Fi 6E.',
      price: 109995,
      stock: 12,
      category: 'Материнские платы',
      imageUrl: '/images/hardware/msi-1.jpg',
      gallery: [
        '/images/hardware/msi-1.jpg',
        '/images/hardware/msi-2.jpg',
        '/images/hardware/msi-3.jpg',
      ],
    },
    {
      title: 'Seagate Barracuda 2TB',
      description: 'HDD 3.5", SATA III, 7200 об/мин, кеш 256 МБ.',
      price: 44995,
      stock: 15,
      category: 'Жесткие диски',
      imageUrl: '/images/hardware/hdd.jpg',
      gallery: ['/images/hardware/hdd.jpg', '/images/hardware/hdd-2.jpg'],
    },
    {
      title: 'WD Blue 4TB',
      description: 'HDD 3.5", SATA III, 5400 об/мин, для систем и архивов.',
      price: 64995,
      stock: 9,
      category: 'Жесткие диски',
      imageUrl: '/images/hardware/hdd-2.jpg',
      gallery: ['/images/hardware/hdd-2.jpg', '/images/hardware/hdd.jpg'],
    },
    {
      title: 'Corsair RM850e 850W',
      description: 'Полностью модульный блок питания ATX 3.0, 80+ Gold.',
      price: 84995,
      stock: 10,
      category: 'Блоки питания',
      imageUrl: '/images/hardware/power-supply.jpg',
      gallery: ['/images/hardware/power-supply.jpg', '/images/hardware/power-supply-2.jpg'],
    },
    {
      title: 'be quiet! Pure Power 12 M 750W',
      description: 'Модульный блок питания ATX 3.0, 80+ Gold, тихий вентилятор.',
      price: 74995,
      stock: 8,
      category: 'Блоки питания',
      imageUrl: '/images/hardware/power-supply-2.jpg',
      gallery: ['/images/hardware/power-supply-2.jpg', '/images/hardware/power-supply.jpg'],
    },
    {
      title: 'NZXT H5 Flow',
      description: 'Компактный корпус ATX с отличной вентиляцией и стеклянной панелью.',
      price: 79995,
      stock: 7,
      category: 'Корпуса',
      imageUrl: '/images/hardware/case.jpg',
      gallery: ['/images/hardware/case.jpg', '/images/hardware/case-2.jpg'],
    },
    {
      title: 'Fractal Design Meshify 2',
      description: 'Большой корпус ATX с сетчатыми панелями и простором для охлаждения.',
      price: 109995,
      stock: 5,
      category: 'Корпуса',
      imageUrl: '/images/hardware/case-2.jpg',
      gallery: ['/images/hardware/case-2.jpg', '/images/hardware/case.jpg'],
    },
    {
      title: 'be quiet! Dark Rock 5',
      description: 'Башенный кулер для процессора, 2 вентилятора, низкий уровень шума.',
      price: 46995,
      stock: 12,
      category: 'Кулеры для процессора',
      imageUrl: '/images/hardware/cpu-cooler.jpg',
      gallery: [
        '/images/hardware/cpu-cooler.jpg',
        '/images/hardware/cpu-cooler-2.jpg',
        '/images/hardware/cpu-cooler-3.jpg',
      ],
    },
    {
      title: 'DeepCool AK620',
      description: 'Двухбашенный кулер с двумя 120-мм вентиляторами и PWM-управлением.',
      price: 39995,
      stock: 14,
      category: 'Кулеры для процессора',
      imageUrl: '/images/hardware/cpu-cooler-2.jpg',
      gallery: ['/images/hardware/cpu-cooler-2.jpg', '/images/hardware/cpu-cooler.jpg'],
    },
    {
      title: 'Corsair iCUE H150i Elite',
      description: 'СВО 360 мм, три вентилятора 120 мм и подсветка RGB.',
      price: 119995,
      stock: 6,
      category: 'Системы водяного охлаждения',
      imageUrl: '/images/hardware/liquid-cooling.jpg',
      gallery: ['/images/hardware/liquid-cooling.jpg', '/images/hardware/liquid-cooling-2.jpg'],
    },
    {
      title: 'NZXT Kraken 240',
      description: 'СВО 240 мм с двумя вентиляторами и дисплеем на помпе.',
      price: 94995,
      stock: 8,
      category: 'Системы водяного охлаждения',
      imageUrl: '/images/hardware/liquid-cooling-2.jpg',
      gallery: ['/images/hardware/liquid-cooling-2.jpg', '/images/hardware/liquid-cooling.jpg'],
    },
  ];

  for (const product of hardwareProducts) {
    const existing = await prisma.product.findFirst({
      where: { title: product.title },
    });

    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: product,
      });
    } else {
      await prisma.product.create({ data: product });
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });