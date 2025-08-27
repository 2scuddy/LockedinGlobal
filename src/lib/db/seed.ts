import { db } from './index'
import { 
  seasons, 
  badges, 
  users, 
  userProfiles, 
  userStats,
  challenges,
  goalCategoryEnum 
} from './schema'

async function seed() {
  console.log('🌱 Seeding database...')

  try {
    // Create initial season
    console.log('📅 Creating initial season...')
    const [currentSeason] = await db.insert(seasons).values({
      name: 'Spring 2024 Goals Challenge',
      description: 'Join the community for a 90-day spring transformation journey!',
      startDate: new Date('2024-03-01'),
      endDate: new Date('2024-05-30'),
      status: 'ACTIVE',
    }).returning()

    // Create initial badges
    console.log('🏆 Creating badges...')
    const badgeData = [
      {
        name: 'First Step',
        description: 'Complete your first goal',
        icon: 'target',
        rarity: 'COMMON' as const,
        criteria: {
          type: 'GOALS_COMPLETED' as const,
          threshold: 1,
        },
      },
      {
        name: 'Week Warrior',
        description: 'Maintain a 7-day streak',
        icon: 'calendar',
        rarity: 'COMMON' as const,
        criteria: {
          type: 'STREAK' as const,
          threshold: 7,
        },
      },
      {
        name: 'Monthly Master',
        description: 'Maintain a 30-day streak',
        icon: 'flame',
        rarity: 'UNCOMMON' as const,
        criteria: {
          type: 'STREAK' as const,
          threshold: 30,
        },
      },
      {
        name: 'Quarterly Champion',
        description: 'Maintain a 90-day streak',
        icon: 'crown',
        rarity: 'RARE' as const,
        criteria: {
          type: 'STREAK' as const,
          threshold: 90,
        },
      },
      {
        name: 'Goal Getter',
        description: 'Complete 5 goals',
        icon: 'trophy',
        rarity: 'UNCOMMON' as const,
        criteria: {
          type: 'GOALS_COMPLETED' as const,
          threshold: 5,
        },
      },
      {
        name: 'Achievement Unlocked',
        description: 'Complete 10 goals',
        icon: 'star',
        rarity: 'RARE' as const,
        criteria: {
          type: 'GOALS_COMPLETED' as const,
          threshold: 10,
        },
      },
      {
        name: 'Point Starter',
        description: 'Earn your first 100 points',
        icon: 'zap',
        rarity: 'COMMON' as const,
        criteria: {
          type: 'POINTS' as const,
          threshold: 100,
        },
      },
      {
        name: 'Point Collector',
        description: 'Earn 500 points',
        icon: 'gem',
        rarity: 'UNCOMMON' as const,
        criteria: {
          type: 'POINTS' as const,
          threshold: 500,
        },
      },
      {
        name: 'Community Helper',
        description: 'Help other members achieve their goals',
        icon: 'heart',
        rarity: 'UNCOMMON' as const,
        criteria: {
          type: 'COMMUNITY_HELP' as const,
          threshold: 10,
        },
      },
      {
        name: 'Fitness Fanatic',
        description: 'Complete 5 fitness goals',
        icon: 'dumbbell',
        rarity: 'RARE' as const,
        criteria: {
          type: 'GOALS_COMPLETED' as const,
          threshold: 5,
          category: 'FITNESS_HEALTH',
        },
      },
    ]

    await db.insert(badges).values(badgeData)

    // Create sample global challenges
    console.log('🎯 Creating sample challenges...')
    const challengeData = [
      {
        title: '30-Day Consistency Challenge',
        description: 'Check in every day for 30 days straight',
        type: 'GLOBAL' as const,
        category: 'PERSONAL_DEVELOPMENT' as const,
        targetValue: 30,
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-03-31'),
        status: 'ACTIVE' as const,
      },
      {
        title: 'Fitness February',
        description: 'Complete 20 workouts in February',
        type: 'GLOBAL' as const,
        category: 'FITNESS_HEALTH' as const,
        targetValue: 20,
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-02-29'),
        status: 'COMPLETED' as const,
      },
      {
        title: 'Learning Sprint',
        description: 'Dedicate 1 hour daily to learning a new skill',
        type: 'GLOBAL' as const,
        category: 'EDUCATION' as const,
        targetValue: 30,
        startDate: new Date('2024-03-15'),
        endDate: new Date('2024-04-15'),
        status: 'UPCOMING' as const,
      },
    ]

    await db.insert(challenges).values(challengeData)

    // Create demo user for testing
    console.log('👤 Creating demo user...')
    const [demoUser] = await db.insert(users).values({
      email: 'demo@communitygoals.com',
      username: 'demo_user',
      displayName: 'Demo User',
      emailVerified: new Date(),
    }).returning()

    // Create demo user profile
    await db.insert(userProfiles).values({
      userId: demoUser.id,
      bio: 'This is a demo account for testing the Community Goals platform.',
      locationCity: 'San Francisco',
      locationCountry: 'United States',
      theme: 'system',
    })

    // Create demo user stats
    await db.insert(userStats).values({
      userId: demoUser.id,
      totalPoints: 150,
      currentStreak: 7,
      bestStreak: 15,
      goalsCompleted: 2,
      tasksCompleted: 12,
      checkInsTotal: 25,
      helpfulVotes: 8,
    })

    console.log('✅ Database seeded successfully!')
    console.log(`📊 Created:`)
    console.log(`   - 1 season`)
    console.log(`   - ${badgeData.length} badges`)
    console.log(`   - ${challengeData.length} challenges`)
    console.log(`   - 1 demo user`)
    
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    throw error
  }
}

// Run the seed function
if (require.main === module) {
  seed()
    .then(() => {
      console.log('🎉 Seeding completed!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error)
      process.exit(1)
    })
}

export { seed }