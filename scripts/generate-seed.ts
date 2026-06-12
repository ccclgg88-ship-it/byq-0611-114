import { writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SeedPoint {
  timestamp: string;
  steps: number | null;
  sleepHours: number | null;
  waterMl: number | null;
  heartRateResting: number | null;
  heartRateActive: number | null;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round((Math.random() * (max - min) + min) * factor) / factor;
}

function randomNull(nullChance: number = 0.05): boolean {
  return Math.random() < nullChance;
}

const SEED_DAYS = 540;

function generateSeed(): SeedPoint[] {
  const data: SeedPoint[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = SEED_DAYS - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    const isWeekend = date.getDay() === 0 || date.getDay() === 6;

    const steps: number | null = randomNull(0.03)
      ? null
      : isWeekend
      ? randomInt(2000, 8000)
      : randomInt(5000, 15000);

    const sleepHours: number | null = randomNull(0.05)
      ? null
      : randomFloat(5.0, 9.5, 1);

    const waterMl: number | null = randomNull(0.07)
      ? null
      : randomInt(1000, 3000);

    const heartRateResting: number | null = randomNull(0.04)
      ? null
      : randomInt(55, 80);

    const heartRateActive: number | null = randomNull(0.04)
      ? null
      : randomInt(100, 160);

    let finalSteps = steps;
    let finalWater = waterMl;

    if (i % 7 === 3) {
      finalSteps = null;
      finalWater = null;
    }

    data.push({
      timestamp: date.toISOString().split('T')[0],
      steps: finalSteps,
      sleepHours,
      waterMl: finalWater,
      heartRateResting,
      heartRateActive,
    });
  }

  return data;
}

const seedData = generateSeed();

const outputPath = path.join(__dirname, '../../api/data/health-seed.json');
writeFileSync(outputPath, JSON.stringify(seedData, null, 2), 'utf-8');

console.log(`Generated ${seedData.length} days of health seed data -> ${outputPath}`);
