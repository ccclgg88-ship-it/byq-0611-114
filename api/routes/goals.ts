import { Router, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_GOALS, validateGoals } from '../../src/lib/goalUtils.js';
import type { HealthGoals } from '../../src/types/health';

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const GOALS_FILE = path.join(DATA_DIR, 'goals.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readGoals(): HealthGoals {
  ensureDataDir();
  try {
    if (fs.existsSync(GOALS_FILE)) {
      const raw = fs.readFileSync(GOALS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<HealthGoals>;
      return { ...DEFAULT_GOALS, ...parsed };
    }
  } catch {
    // fall through
  }
  return { ...DEFAULT_GOALS };
}

function writeGoals(goals: HealthGoals): void {
  ensureDataDir();
  fs.writeFileSync(GOALS_FILE, JSON.stringify(goals, null, 2), 'utf-8');
}

router.get('/goals', (_req: Request, res: Response): void => {
  const goals = readGoals();
  res.status(200).json({
    success: true,
    data: { goals, defaults: DEFAULT_GOALS },
  });
});

router.put('/goals', (req: Request, res: Response): void => {
  const body = req.body as { goals?: Partial<HealthGoals>; reset?: boolean };

  let next: HealthGoals;
  if (body?.reset) {
    next = { ...DEFAULT_GOALS };
  } else if (body?.goals && validateGoals(body.goals)) {
    next = { ...body.goals };
  } else {
    res.status(400).json({ success: false, error: 'Invalid goals payload' });
    return;
  }

  writeGoals(next);
  res.status(200).json({
    success: true,
    data: { goals: next, defaults: DEFAULT_GOALS },
  });
});

export default router;
