import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { executeInitialLoad } from '../import/csv-loader';
import { formatLoadSummary } from '../import/load-summary.formatter';

async function main(): Promise<void> {
  const apiRoot = path.resolve(__dirname, '../..');
  const envFilePath = path.join(apiRoot, '.env');

  if (fs.existsSync(envFilePath)) {
    process.loadEnvFile(envFilePath);
  }

  const csvPath = path.resolve(apiRoot, '../../data/productos.csv');
  const prisma = new PrismaClient();

  try {
    const summary = await executeInitialLoad({
      csvPath,
      adminPassword: process.env.SEED_ADMIN_PASSWORD ?? '',
      managerPassword: process.env.SEED_MANAGER_PASSWORD ?? '',
      prisma,
    });

    console.log(formatLoadSummary(summary));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Load failed: ${message}`);
  process.exitCode = 1;
});
