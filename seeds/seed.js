import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import { config } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

function readSeedData() {
  const dataPath = path.join(__dirname, '..', 'public', 'seed', 'seed_data.json');
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function toItem(record, type, owner) {
  const { title, category, description, location, imageUrl, daysAgo: age } = record;

  return {
    title,
    category,
    description,
    location,
    imageUrl,
    date: daysAgo(age ?? 1),
    type,
    owner
  };
}

async function seed() {
  await mongoose.connect(config.mongoUri);

  try {
    await Promise.all([Claim.deleteMany({}), Item.deleteMany({}), User.deleteMany({})]);

    const studentHash = await bcrypt.hash('Student@123', 12);
    const adminHash = await bcrypt.hash('Admin@12345', 12);

    const [admin, aarav, meera, rohan, sneha] = await User.create([
      { name: 'Campus Admin', email: 'admin@saiuniversity.edu.in', password: adminHash, role: 'admin' },
      { name: 'Aarav Sharma', email: 'aarav@scds.saiuniversity.edu.in', password: studentHash },
      { name: 'Meera Iyer', email: 'meera@scds.saiuniversity.edu.in', password: studentHash },
      { name: 'Rohan Das', email: 'rohan@scds.saiuniversity.edu.in', password: studentHash },
      { name: 'Sneha Kulkarni', email: 'sneha@scds.saiuniversity.edu.in', password: studentHash }
    ]);

    const students = [aarav, meera, rohan, sneha];
    const seedData = readSeedData();

    const records = [
      ...seedData.found.map((record, index) => toItem(record, 'found', admin._id)),
      ...seedData.lost.map((record, index) => toItem(record, 'lost', students[index % students.length]._id))
    ];

    const items = await Item.create(records);

    console.log('Seed complete.');
    console.log('Admin:   admin@campus.edu / Admin@12345');
    console.log('Users:   aarav@campus.edu, meera@campus.edu, rohan@campus.edu, sneha@campus.edu / Student@123');
    console.log(`${items.length} items seeded from public/seed/seed_data.json.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
