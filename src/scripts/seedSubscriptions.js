// Now import modules that depend on environment variables
import { connectDB } from '../lib/mongodb.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

const subscriptionPlans = [
  {
    planId: 'free',
    name: 'Free',
    displayName: 'Free Plan',
    description: 'Perfect for getting started with basic features',
    price: {
      inr: 0
    },
    duration: {
      value: 1,
      unit: 'lifetime'
    },
    features: {
      quizGenerationCredits: 5,
      dailyQuizLimit: 3,
      adFree: false,
      ganitgyaAccess: false,
      prioritySupport: false
    },
    benefits: [
      '5 quiz generation credits',
      '3 quizzes per day',
      'Basic quiz features',
      'Standard support',
      'Community access'
    ],
    stripedOut: [
      'No ad-free experience',
      'No Ganitgya AI access',
      'No priority support'
    ],
    popular: false,
    recommended: false,
    color: '#4CAF50',
    icon: 'card-giftcard',
    isActive: true,
    order: 0
  },
  {
    planId: 'basic',
    name: 'Basic',
    displayName: 'Basic Plan',
    description: 'Great for regular learners who want more',
    price: {
      inr: 99
    },
    duration: {
      value: 1,
      unit: 'month'
    },
    features: {
      quizGenerationCredits: 50,
      dailyQuizLimit: 10,
      adFree: true,
      ganitgyaAccess: true,
      prioritySupport: false
    },
    benefits: [
      '50 quiz generation credits per month',
      '10 quizzes per day',
      'Ad-free experience',
      'Ganitgya AI access',
      'Email support'
    ],
    stripedOut: [
      'No priority support'
    ],
    popular: false,
    recommended: false,
    color: '#2196F3',
    icon: 'workspace-premium',
    isActive: true,
    order: 1
  },
  {
    planId: 'premium',
    name: 'Premium',
    displayName: 'Premium Plan',
    description: 'Best for serious students and competitive exam prep',
    price: {
      inr: 199
    },
    duration: {
      value: 1,
      unit: 'month'
    },
    features: {
      quizGenerationCredits: 0, // Unlimited
      dailyQuizLimit: 0, // Unlimited
      adFree: true,
      ganitgyaAccess: true,
      prioritySupport: true
    },
    benefits: [
      'Unlimited quiz generation',
      'Unlimited daily quizzes',
      'Ad-free experience',
      'Full Ganitgya AI access',
      'Priority support (24/7)',
      'Advanced study tools'
    ],
    stripedOut: [],
    popular: true,
    recommended: true,
    color: '#FFD700',
    icon: 'diamond',
    isActive: true,
    order: 2
  },
  {
    planId: 'pro',
    name: 'Pro',
    displayName: 'Pro Plan',
    description: 'Ultimate experience for power users and educators',
    price: {
      inr: 499
    },
    duration: {
      value: 1,
      unit: 'month'
    },
    features: {
      quizGenerationCredits: 0, // Unlimited
      dailyQuizLimit: 0, // Unlimited
      adFree: true,
      ganitgyaAccess: true,
      prioritySupport: true
    },
    benefits: [
      'Everything in Premium',
      'Priority AI processing',
      'API access for integrations',
      '1-on-1 mentorship sessions',
      'Bulk quiz generation',
      'Team collaboration features',
      'Early access to new features'
    ],
    stripedOut: [],
    popular: false,
    recommended: false,
    color: '#9C27B0',
    icon: 'verified',
    isActive: true,
    order: 3
  }
];

async function seedSubscriptionPlans() {
  try {
    console.log('🌱 Seeding subscription plans...');
    
    await connectDB();
    
    // Clear existing plans
    await SubscriptionPlan.deleteMany({});
    console.log('✅ Cleared existing plans');
    
    // Insert new plans
    const result = await SubscriptionPlan.insertMany(subscriptionPlans);
    console.log(`✅ Successfully seeded ${result.length} subscription plans`);
    
    // Display created plans
    console.log('\n📦 Created Plans:');
    result.forEach(plan => {
      console.log(`  - ${plan.displayName} (${plan.planId}): ₹${plan.price.inr}/${plan.duration.unit}`);
    });
    
    console.log('\n🎉 Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding subscription plans:', error);
    process.exit(1);
  }
}

// Run the seeder
seedSubscriptionPlans();

