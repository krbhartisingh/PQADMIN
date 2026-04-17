// Script to add 100 coins to each user's wallet
import { connectDB } from '../lib/mongodb.js';
import { User, Wallet, Transaction } from '../models/index.js';

const COINS_TO_ADD = 100;

async function addCoinsToAllUsers() {
  try {
    console.log('🔄 Starting to add coins to all users...');
    
    // Connect to database
    await connectDB();
    console.log('✅ Connected to database');
    
    // Get all active users
    const users = await User.find({ 
      isActive: true,
      accountStatus: 'active'
    }).select('_id name phone');
    
    console.log(`📊 Found ${users.length} active users`);
    
    if (users.length === 0) {
      console.log('⚠️  No active users found. Exiting...');
      process.exit(0);
    }
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    // Process each user
    for (const user of users) {
      try {
        // Find or create wallet
        let wallet = await Wallet.findOne({ userId: user._id });
        
        if (!wallet) {
          // Create wallet if it doesn't exist
          wallet = new Wallet({
            userId: user._id,
            coins: 0,
            quizGenerationCredits: 5,
            totalEarned: { coins: 0 },
            totalSpent: { coins: 0 },
            isActive: true
          });
          await wallet.save();
          console.log(`  ✅ Created wallet for user: ${user.name || user.phone}`);
        }
        
        // Add coins
        const oldCoins = wallet.coins;
        wallet.coins += COINS_TO_ADD;
        wallet.totalEarned.coins += COINS_TO_ADD;
        
        // Save wallet
        await wallet.save();
        
        // Create transaction record
        const transaction = new Transaction({
          userId: user._id,
          type: 'admin_adjustment',
          direction: 'credit',
          amount: {
            coins: COINS_TO_ADD,
            quizCredits: 0
          },
          description: `Admin adjustment: Added ${COINS_TO_ADD} coins`,
          balanceAfter: {
            coins: wallet.coins,
            quizCredits: wallet.quizGenerationCredits || 0
          },
          status: 'completed',
          metadata: {
            reason: 'bulk_coins_addition',
            addedBy: 'admin_script'
          }
        });
        
        await transaction.save();
        
        successCount++;
        console.log(`  ✅ Added ${COINS_TO_ADD} coins to ${user.name || user.phone} (${oldCoins} → ${wallet.coins})`);
        
      } catch (error) {
        errorCount++;
        const errorMsg = `Error processing user ${user.name || user.phone} (${user._id}): ${error.message}`;
        errors.push(errorMsg);
        console.error(`  ❌ ${errorMsg}`);
      }
    }
    
    // Summary
    console.log('\n📈 Summary:');
    console.log(`  ✅ Successfully processed: ${successCount} users`);
    console.log(`  ❌ Errors: ${errorCount} users`);
    console.log(`  💰 Coins added per user: ${COINS_TO_ADD}`);
    console.log(`  💵 Total coins distributed: ${successCount * COINS_TO_ADD}`);
    
    if (errors.length > 0) {
      console.log('\n⚠️  Errors encountered:');
      errors.forEach(err => console.log(`  - ${err}`));
    }
    
    console.log('\n🎉 Script completed!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run the script
addCoinsToAllUsers();

