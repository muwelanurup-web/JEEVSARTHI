const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

// Load environment variables
dotenv.config();

const createRetailer = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/jeevsarthi');
    console.log('✅ Connected to MongoDB');

    // Check if retailer already exists
    const existingRetailer = await User.findOne({ email: 'retailer@gmail.com' });
    
    if (existingRetailer) {
      console.log('ℹ️  Retailer already exists with email: retailer@gmail.com');
      console.log('   Updating password...');
      existingRetailer.password = '123456';
      existingRetailer.role = 'retailer';
      await existingRetailer.save();
      console.log('✅ Retailer password updated successfully');
      console.log('   Email: retailer@gmail.com');
      console.log('   Password: 123456');
    } else {
      // Create new retailer
      const retailer = new User({
        name: 'Retailer',
        email: 'retailer@gmail.com',
        password: '123456',
        role: 'retailer',
        phone: '9876543210',
        isActive: true,
      });

      await retailer.save();
      console.log('✅ Retailer created successfully');
      console.log('   Email: retailer@gmail.com');
      console.log('   Password: 123456');
    }

    // Close connection
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating retailer:', error);
    process.exit(1);
  }
};

// Run the script
createRetailer();

