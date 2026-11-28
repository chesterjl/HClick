// server/scripts/seedOwner.js
// Creates the first owner account (public /register only creates staff).
// Usage: set OWNER_NAME, OWNER_EMAIL, OWNER_PASSWORD in .env, run `npm run seed:owner`,
// then REMOVE OWNER_PASSWORD from .env.
require('dotenv').config();
const mongoose = require('mongoose');
const dbConnect = require('../app/config/database');
const User = require('../app/models/User');
const { ROLES } = require('../app/config/constants');

(async () => {
  const { OWNER_NAME, OWNER_EMAIL, OWNER_PASSWORD } = process.env;
  if (!OWNER_NAME || !OWNER_EMAIL || !OWNER_PASSWORD) {
    throw new Error('Set OWNER_NAME, OWNER_EMAIL and OWNER_PASSWORD first.');
  }
  await dbConnect();
  if (await User.exists({ email: OWNER_EMAIL.toLowerCase() })) {
    console.log('Owner already exists. Nothing to do.');
  } else {
    await User.create({ name: OWNER_NAME, email: OWNER_EMAIL, password: OWNER_PASSWORD, role: ROLES.OWNER });
    console.log('Owner created.');
  }
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
