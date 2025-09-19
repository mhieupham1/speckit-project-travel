import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@travelgo.com' },
    update: {},
    create: {
      email: 'admin@travelgo.com',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  console.log('Admin user created:', adminUser.email);

  // Create locations
  const vietnam = await prisma.location.upsert({
    where: { slug: 'vietnam' },
    update: {},
    create: {
      name: 'Vietnam',
      country: 'Vietnam',
      slug: 'vietnam',
    },
  });

  const thailand = await prisma.location.upsert({
    where: { slug: 'thailand' },
    update: {},
    create: {
      name: 'Thailand',
      country: 'Thailand',
      slug: 'thailand',
    },
  });

  const cambodia = await prisma.location.upsert({
    where: { slug: 'cambodia' },
    update: {},
    create: {
      name: 'Cambodia',
      country: 'Cambodia',
      slug: 'cambodia',
    },
  });

  console.log('Locations created:', [vietnam.name, thailand.name, cambodia.name]);

  // Create sample tours
  const tour1 = await prisma.tour.upsert({
    where: { slug: 'vietnam-adventure' },
    update: {},
    create: {
      slug: 'vietnam-adventure',
      title: 'Vietnam Adventure Tour',
      summary: 'Explore the beautiful landscapes and rich culture of Vietnam on this amazing 7-day adventure.',
      descriptionMd: `# Vietnam Adventure Tour

## Overview
Experience the beauty and culture of Vietnam on this comprehensive 7-day tour. From bustling Hanoi to the serene Ha Long Bay, this adventure covers the highlights of northern Vietnam.

## Highlights
- Ha Long Bay UNESCO World Heritage cruise
- Hanoi Old Quarter walking tour
- Traditional Vietnamese cooking class
- Sapa rice terraces trekking
- Local homestay experience

## Inclusions
- Accommodation (6 nights)
- All meals as specified
- English-speaking guide
- Transportation
- Entrance fees
- Airport transfers`,
      basePrice: 899.00,
      currency: 'USD',
      durationDays: 7,
      isActive: true,
      locations: {
        create: [
          { locationId: vietnam.id },
        ],
      },
    },
  });

  const tour2 = await prisma.tour.upsert({
    where: { slug: 'thailand-temples' },
    update: {},
    create: {
      slug: 'thailand-temples',
      title: 'Thailand Temple Discovery',
      summary: 'Discover ancient temples and vibrant culture in this 5-day journey through Thailand.',
      descriptionMd: `# Thailand Temple Discovery

## Overview
Immerse yourself in Thailand's spiritual heritage with visits to magnificent temples and cultural sites across Bangkok and Ayutthaya.

## Highlights
- Grand Palace and Wat Pho Temple
- Ayutthaya Historical Park
- Floating market experience
- Traditional Thai massage
- Local street food tour

## Inclusions
- Accommodation (4 nights)
- Daily breakfast
- English-speaking guide
- Transportation
- Temple entrance fees`,
      basePrice: 649.00,
      currency: 'USD',
      durationDays: 5,
      isActive: true,
      locations: {
        create: [
          { locationId: thailand.id },
        ],
      },
    },
  });

  console.log('Tours created:', [tour1.title, tour2.title]);

  // Create departures for tours
  const now = new Date();
  const futureDate1 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
  const futureDate2 = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000); // 45 days from now
  const futureDate3 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days from now

  await prisma.departure.createMany({
    data: [
      {
        tourId: tour1.id,
        departDate: futureDate1,
        seatsTotal: 16,
        seatsLeft: 16,
      },
      {
        tourId: tour1.id,
        departDate: futureDate2,
        seatsTotal: 16,
        seatsLeft: 12,
        priceOverride: 999.00,
      },
      {
        tourId: tour2.id,
        departDate: futureDate1,
        seatsTotal: 20,
        seatsLeft: 20,
      },
      {
        tourId: tour2.id,
        departDate: futureDate3,
        seatsTotal: 20,
        seatsLeft: 18,
      },
    ],
  });

  console.log('Departures created');

  console.log('Database seed completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });