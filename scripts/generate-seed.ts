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

function generate90DaysSeed(): SeedPoint[] {
  const data: SeedPoint[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 89; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    const isWeekend = date.getDay() === 0 || date.getDay() === 6;

    let steps: number | null = randomNull(0.03)
      ? null
      : isWeekend
      ? randomInt(2000, 8000)
      : randomInt(5000, 15000);

    let sleepHours: number | null = randomNull(0.05)
      ? null
      : randomFloat(5.0, 9.5, 1);

    let waterMl: number | null = randomNull(0.07)
      ? null
      : randomInt(1000, 3000);

    let heartRateResting: number | null = randomNull(0.04)
      ? null
      : randomInt(55, 80);

    let heartRateActive: number | null = randomNull(0.04)
      ? null
      : randomInt(100, 160);

    if (i % 7 === 3) {
      steps = null;
      waterMl = null;
    }

    data.push({
      timestamp: date.toISOString().split('T')[0],
      steps,
      sleepHours,
      waterMl,
      heartRateResting,
      heartRateActive,
    });
  }

  return data;
}

const seedData = generate90DaysSeed();

const outputPath = path.join(__dirname, '../../api/data/health-seed.json');
writeFileSync(outputPath, JSON.stringify(seedData, null, 2), 'utf-8');

console.log(`Generated ${seedData.length} days of health seed data -> ${outputPath}`);
