import { prisma } from '../config/prisma';

async function seed() {
  const achievements = [
    { key: 'first_win', title: 'First Blood', description: 'Win your first battle', points: 50 },
    { key: 'streak_3', title: 'On Fire', description: '3-day win streak', points: 100 },
    { key: 'streak_7', title: 'Unstoppable', description: '7-day win streak', points: 250 },
    { key: 'wins_10', title: 'Veteran', description: 'Win 10 battles', points: 100 },
    { key: 'wins_50', title: 'Champion', description: 'Win 50 battles', points: 300 },
    { key: 'wins_100', title: 'Legend', description: 'Win 100 battles', points: 750 },
    { key: 'reach_silver', title: 'Silver Tongue', description: 'Reach Silver tier', points: 100 },
    { key: 'reach_gold', title: 'Gold Standard', description: 'Reach Gold tier', points: 250 },
    { key: 'reach_diamond', title: 'Diamond Mind', description: 'Reach Diamond tier', points: 500 },
    { key: 'reach_elite', title: 'UC Elite', description: 'Reach Elite tier — top 1%', points: 1000 },
    { key: 'perfect_game', title: 'Perfect Score', description: 'Answer all 10 questions correctly', points: 200 },
    { key: 'speed_demon', title: 'Speed Demon', description: 'Answer 5 questions in under 3 seconds each', points: 150 },
    { key: 'campus_warrior', title: 'Campus Warrior', description: 'Beat opponents from all 9 UC campuses', points: 500 },
  ];

  for (const achievement of achievements) {
    await prisma.achievement.upsert({
      where: { key: achievement.key },
      update: achievement,
      create: achievement,
    });
  }

  console.log('Seeded achievements');
  await prisma.$disconnect();
}

seed().catch(console.error);
