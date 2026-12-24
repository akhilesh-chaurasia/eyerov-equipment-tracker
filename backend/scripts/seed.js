const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const db = require('../src/config/db');
const User = require('../src/modules/auth/user.model');
const Equipment = require('../src/modules/equipment/equipment.model');

const SAMPLE_EQUIPMENT = [
  { name: 'EyeROV Tuna-01', type: 'ROV', status: 'in_use' },
  { name: 'EyeROV Tuna-02', type: 'ROV', status: 'available' },
  { name: 'IroV Pro-01', type: 'Inspection ROV', status: 'available' },
  { name: 'Side-Scan Sonar S2', type: 'Sonar', status: 'in_use' },
  { name: 'DVL Navigation Sensor', type: 'Sensor', status: 'available' },
  { name: 'Tether Cable Reel 150m', type: 'Tether', status: 'maintenance' },
  { name: 'Topside Control Console', type: 'Controller', status: 'in_use' },
  { name: 'Thruster Module T4', type: 'Thruster', status: 'offline' },
];

async function seed() {
  const { DEMO_EMAIL, DEMO_PASSWORD } = process.env;
  if (!DEMO_EMAIL || !DEMO_PASSWORD) throw new Error('Set DEMO_EMAIL and DEMO_PASSWORD');
  await db.connect(env.MONGODB_URI);
  await User.updateOne(
    { email: DEMO_EMAIL.toLowerCase() },
    { name: 'Demo Operator', passwordHash: await bcrypt.hash(DEMO_PASSWORD, 12) },
    { upsert: true },
  );
  console.log(`Seeded user ${DEMO_EMAIL}`);

  const existing = await Equipment.countDocuments();
  if (existing === 0) {
    await Equipment.insertMany(SAMPLE_EQUIPMENT);
    console.log(`Seeded ${SAMPLE_EQUIPMENT.length} sample equipment items`);
  } else {
    console.log(`Skipped sample equipment (${existing} items already exist)`);
  }
  await db.disconnect();
}

seed().catch((err) => { console.error(err.message); process.exit(1); });
