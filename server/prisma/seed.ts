import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:123kirill123@localhost:5000/music_platform',
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Начинаю сидирование базы данных...');

  // Создаём пользователей
  const hashedPassword = await bcrypt.hash('123456', 10);

  // Админ
  const admin = await prisma.user.upsert({
    where: { email: 'admin@music.ru' },
    update: {},
    create: {
      email: 'admin@music.ru',
      username: 'admin',
      passwordHash: hashedPassword,
      role: 'ADMIN',
    },
  });

  // Артист 1
  const artist1 = await prisma.user.upsert({
    where: { email: 'artist1@music.ru' },
    update: {},
    create: {
      email: 'artist1@music.ru',
      username: 'lunabeat',
      passwordHash: hashedPassword,
      isArtist: true,
    },
  });

  // Артист 2
  const artist2 = await prisma.user.upsert({
    where: { email: 'artist2@music.ru' },
    update: {},
    create: {
      email: 'artist2@music.ru',
      username: 'neonwave',
      passwordHash: hashedPassword,
      isArtist: true,
    },
  });

  // Артист 3
  const artist3 = await prisma.user.upsert({
      where: { email: 'artist3@music.ru' },
      update: {},
      create: {
        email: 'artist3@music.ru',
        username: 'echostrings',
        passwordHash: hashedPassword,
        isArtist: true,
      },
    });

  // Обычный пользователь
  const user = await prisma.user.upsert({
    where: { email: 'user@test.ru' },
    update: {},
    create: {
      email: 'user@test.ru',
      username: 'musicfan',
      passwordHash: hashedPassword,
    },
  });

  console.log('✅ Пользователи созданы');

  // Создаём ArtistProfile
  const artistProfile1 = await prisma.artistProfile.upsert({
    where: { userId: artist1.id },
    update: {},
    create: {
      userId: artist1.id,
      artistName: 'Luna Beat',
      bio: 'Электронная музыка из глубин космоса',
      isVerified: true,
    },
  });

  const artistProfile2 = await prisma.artistProfile.upsert({
    where: { userId: artist2.id },
    update: {},
    create: {
      userId: artist2.id,
      artistName: 'Neon Wave',
      bio: 'Синтвейв и ретро-футуризм',
      isVerified: false,
    },
  });

  const artistProfile3 = await prisma.artistProfile.upsert({
    where: { userId: artist3.id },
    update: {},
    create: {
      userId: artist3.id,
      artistName: 'Echo Strings',
      bio: 'Инди-рок с элементами постпанка',
      isVerified: true,
    },
  });

  console.log('✅ ArtistProfiles созданы');

  // Балансы пользователей
  await prisma.userBalance.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      totalEarned: 12,
      totalPaid: 0,
      availableBalance: 12,
    },
  });

  await prisma.userBalance.upsert({
    where: { userId: artist1.id },
    update: {},
    create: {
      userId: artist1.id,
      totalEarned: 89,
      totalPaid: 0,
      availableBalance: 89,
    },
  });

  await prisma.userBalance.upsert({
    where: { userId: artist2.id },
    update: {},
    create: {
      userId: artist2.id,
      totalEarned: 312,
      totalPaid: 200,
      availableBalance: 112,
    },
  });

  await prisma.userBalance.upsert({
    where: { userId: artist3.id },
    update: {},
    create: {
      userId: artist3.id,
      totalEarned: 24,
      totalPaid: 10,
      availableBalance: 14,
    },
  });

  await prisma.userBalance.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      totalEarned: 145,
      totalPaid: 100,
      availableBalance: 45,
    },
  });

  // Альбомы
  const album1 = await prisma.album.create({
    data: {
      title: 'Cosmic Dreams',
      artistId: artistProfile1.id,
      releaseDate: new Date('2025-12-01'),
    },
  });

  const album2 = await prisma.album.create({
    data: {
      title: 'Retro Future',
      artistId: artistProfile2.id,
      releaseDate: new Date('2026-01-15'),
    },
  });

  console.log('✅ Альбомы созданы');

  // Треки (с заглушками для файлов)
  const tracks = [
    {
      title: 'Закат на Марсе',
      artistId: artistProfile1.id,
      albumId: album1.id,
      trackOrder: 0,
      duration: 234,
      playsCount: 15420,
    },
    {
      title: 'Неоновые огни',
      artistId: artistProfile2.id,
      albumId: album2.id,
      trackOrder: 0,
      duration: 198,
      playsCount: 8930,
    },
    {
      title: 'Полночный драйв',
      artistId: artistProfile2.id,
      albumId: null,
      trackOrder: 0,
      duration: 267,
      playsCount: 12100,
    },
    {
      title: 'Эхо в пустоте',
      artistId: artistProfile3.id,
      albumId: null,
      trackOrder: 0,
      duration: 312,
      playsCount: 22340,
    },
    {
      title: 'Рассвет',
      artistId: artistProfile1.id,
      albumId: album1.id,
      trackOrder: 1,
      duration: 189,
      playsCount: 6750,
    },
    {
      title: 'Городские ритмы',
      artistId: artistProfile3.id,
      albumId: null,
      trackOrder: 0,
      duration: 245,
      playsCount: 18900,
    },
    {
      title: 'Цифровые сны',
      artistId: artistProfile1.id,
      albumId: null,
      trackOrder: 0,
      duration: 420,
      playsCount: 3200,
    },
    {
      title: 'Аналоговое сердце',
      artistId: artistProfile2.id,
      albumId: album2.id,
      trackOrder: 1,
      duration: 210,
      playsCount: 11500,
    },
    {
      title: 'Танцуй пока горит',
      artistId: artistProfile3.id,
      albumId: null,
      trackOrder: 0,
      duration: 195,
      playsCount: 9800,
    },
    {
      title: 'Орбита',
      artistId: artistProfile1.id,
      albumId: album1.id,
      trackOrder: 2,
      duration: 276,
      playsCount: 7400,
    },
  ];

  for (const track of tracks) {
    await prisma.track.create({
      data: {
        ...track,
        filePath: 'tracks/placeholder.mp3',
        coverPath: 'covers/placeholder_300.jpg',
        fileSize: 5 * 1024 * 1024,
      },
    });
  }

  console.log('✅ Треки созданы');

  // Подписка (активная)
  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      status: 'ACTIVE',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      fixedSolRate: 150.5,
      amountSol: 0.066,
    },
  });

  console.log('✅ Подписка создана');

  // Курс SOL/USD
  await prisma.systemSettings.upsert({
    where: { key: 'sol_usd_rate' },
    update: { value: '150.5' },
    create: {
      key: 'sol_usd_rate',
      value: '150.5',
    },
  });

  console.log('✅ Курс SOL/USD установлен');

  // Плейлист «Любимые треки» для обычного пользователя
  await prisma.playlist.create({
    data: {
      title: 'Любимые треки',
      userId: user.id,
      isDefault: true,
      isPublic: false,
    },
  });

  console.log('✅ Плейлист «Любимые треки» создан');

  // Создаём прослушивания
  const allUsers = [user, artist1, artist2, artist3];
  const allTracks = await prisma.track.findMany();

  for (const u of allUsers) {
    const randomTracks = allTracks.sort(() => Math.random() - 0.5).slice(0, 3);
    for (const track of randomTracks) {
      await prisma.listening.create({
        data: {
          userId: u.id,
          trackId: track.id,
          status: 'COMPLETED',
          heartbeats: 3,
          startedAt: new Date(Date.now() - Math.random() * 86400000),
          lastHeartbeatAt: new Date(Date.now() - Math.random() * 3600000),
          completedAt: new Date(Date.now() - Math.random() * 3600000),
        },
      });
    }
  }

  console.log('✅ Прослушивания созданы');

  console.log('🎉 Сидирование завершено!');
  console.log('');
  console.log('📋 Тестовые аккаунты:');
  console.log('  Админ:    admin@music.ru / 123456');
  console.log('  Артист 1: artist1@music.ru / 123456');
  console.log('  Артист 2: artist2@music.ru / 123456');
  console.log('  Артист 3: artist3@music.ru / 123456');
  console.log('  Юзер:     user@test.ru / 123456');
}

main()
  .catch((e) => {
    console.error('❌ Ошибка сидирования:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
