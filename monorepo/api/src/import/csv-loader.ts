import * as fs from 'node:fs';
import * as bcrypt from 'bcrypt';
import { ImportStatus, Prisma, Role } from '@prisma/client';
import { evaluateCsvContent } from './csv-validator';
import { ADMIN_EMAIL, BCRYPT_COST, MANAGER_EMAIL } from './import.constants';
import {
  CatalogCounts,
  EvaluatedImportRow,
  LoadExecutionSummary,
  LoadOptions,
  SeedPasswordHashes,
  ValidatedProductCandidate,
} from './import.types';

export function assertValidLoadOptions(options: LoadOptions): void {
  if (options.adminPassword.trim().length === 0) {
    throw new Error(
      'Missing required environment variable SEED_ADMIN_PASSWORD.',
    );
  }

  if (options.managerPassword.trim().length === 0) {
    throw new Error(
      'Missing required environment variable SEED_MANAGER_PASSWORD.',
    );
  }

  if (!fs.existsSync(options.csvPath)) {
    throw new Error(`CSV file not found at path: ${options.csvPath}`);
  }
}

async function hashSeedPasswords(
  adminPassword: string,
  managerPassword: string,
): Promise<SeedPasswordHashes> {
  const [adminPasswordHash, managerPasswordHash] = await Promise.all([
    bcrypt.hash(adminPassword, BCRYPT_COST),
    bcrypt.hash(managerPassword, BCRYPT_COST),
  ]);

  return { adminPasswordHash, managerPasswordHash };
}

export function extractUniqueCategories(
  products: ReadonlyArray<ValidatedProductCandidate>,
): Array<{ code: string }> {
  const uniqueCodes = new Set(products.map((product) => product.categoryCode));
  return Array.from(uniqueCodes).map((code) => ({ code }));
}

export function extractUniqueSubCategories(
  products: ReadonlyArray<ValidatedProductCandidate>,
): Array<{ code: string; categoryCode: string }> {
  const categoryBySubCategory = new Map<string, string>();
  for (const product of products) {
    categoryBySubCategory.set(product.subCategoryCode, product.categoryCode);
  }

  return Array.from(categoryBySubCategory.entries()).map(
    ([code, categoryCode]) => ({
      code,
      categoryCode,
    }),
  );
}

async function ensureCategories(
  tx: Prisma.TransactionClient,
  categories: ReadonlyArray<{ code: string }>,
): Promise<void> {
  if (categories.length === 0) {
    return;
  }

  await tx.category.createMany({
    data: [...categories],
    skipDuplicates: true,
  });
}

async function ensureSubCategories(
  tx: Prisma.TransactionClient,
  subCategories: ReadonlyArray<{ code: string; categoryCode: string }>,
): Promise<void> {
  if (subCategories.length === 0) {
    return;
  }

  await tx.subCategory.createMany({
    data: [...subCategories],
    skipDuplicates: true,
  });
}

function toPrismaProductInput(
  product: ValidatedProductCandidate,
): Prisma.ProductCreateManyInput {
  return {
    upcCode: product.upcCode,
    upcDescription: product.upcDescription,
    subCategoryCode: product.subCategoryCode,
    dateAdded: product.dateAdded,
    updatedDate: product.updatedDate,
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
    sourceId: product.sourceId,
  };
}

async function insertMissingProducts(
  tx: Prisma.TransactionClient,
  products: ReadonlyArray<ValidatedProductCandidate>,
): Promise<{ productsInserted: number; productsAlreadyExisted: number }> {
  if (products.length === 0) {
    return { productsInserted: 0, productsAlreadyExisted: 0 };
  }

  const candidateUpcs = products.map((product) => product.upcCode);
  const existingProducts = await tx.product.findMany({
    where: { upcCode: { in: candidateUpcs } },
    select: { upcCode: true },
  });

  const existingUpcSet = new Set(
    existingProducts.map((product) => product.upcCode),
  );
  const missingProducts = products.filter(
    (product) => !existingUpcSet.has(product.upcCode),
  );

  if (missingProducts.length === 0) {
    return {
      productsInserted: 0,
      productsAlreadyExisted: existingUpcSet.size,
    };
  }

  await tx.product.createMany({
    data: missingProducts.map(toPrismaProductInput),
  });

  return {
    productsInserted: missingProducts.length,
    productsAlreadyExisted: existingUpcSet.size,
  };
}

function toPrismaImportRowInput(
  row: EvaluatedImportRow,
): Prisma.ImportRowCreateManyInput {
  return {
    lineNumber: row.lineNumber,
    rawLine: row.rawLine,
    sourceId: row.sourceId,
    status: row.status,
    messages: row.messages,
    upcCode: row.upcCode,
  };
}

async function replaceImportRows(
  tx: Prisma.TransactionClient,
  importRows: ReadonlyArray<EvaluatedImportRow>,
): Promise<void> {
  await tx.importRow.deleteMany();

  if (importRows.length === 0) {
    return;
  }

  await tx.importRow.createMany({
    data: importRows.map(toPrismaImportRowInput),
  });
}

async function upsertSeedUser(
  tx: Prisma.TransactionClient,
  email: string,
  passwordHash: string,
  role: Role,
): Promise<void> {
  await tx.user.upsert({
    where: { email },
    update: { passwordHash, role },
    create: { email, passwordHash, role },
  });
}

async function seedDefaultUsers(
  tx: Prisma.TransactionClient,
  hashes: SeedPasswordHashes,
): Promise<void> {
  await upsertSeedUser(tx, ADMIN_EMAIL, hashes.adminPasswordHash, Role.admin);
  await upsertSeedUser(
    tx,
    MANAGER_EMAIL,
    hashes.managerPasswordHash,
    Role.manager,
  );
}

async function fetchCatalogCounts(
  tx: Prisma.TransactionClient,
): Promise<CatalogCounts> {
  const [categoriesInDb, subCategoriesInDb, productsInDb] = await Promise.all([
    tx.category.count(),
    tx.subCategory.count(),
    tx.product.count(),
  ]);

  return { categoriesInDb, subCategoriesInDb, productsInDb };
}

export async function executeInitialLoad(
  options: LoadOptions,
): Promise<LoadExecutionSummary> {
  assertValidLoadOptions(options);

  const csvContent = fs.readFileSync(options.csvPath, 'utf8');
  const evaluation = evaluateCsvContent(csvContent);
  const passwordHashes = await hashSeedPasswords(
    options.adminPassword,
    options.managerPassword,
  );

  const categories = extractUniqueCategories(evaluation.validProducts);
  const subCategories = extractUniqueSubCategories(evaluation.validProducts);

  const dbResult = await options.prisma.$transaction(async (tx) => {
    await ensureCategories(tx, categories);
    await ensureSubCategories(tx, subCategories);
    const productStats = await insertMissingProducts(
      tx,
      evaluation.validProducts,
    );
    await replaceImportRows(tx, evaluation.importRows);
    await seedDefaultUsers(tx, passwordHashes);
    const counts = await fetchCatalogCounts(tx);

    return {
      ...productStats,
      ...counts,
    };
  });

  const issueRows = evaluation.importRows.filter(
    (row) => row.status !== ImportStatus.LOADED,
  );

  return {
    totalRowsRead: evaluation.totalRowsRead,
    validRowsInCsv: evaluation.validProducts.length,
    productsInserted: dbResult.productsInserted,
    productsAlreadyExisted: dbResult.productsAlreadyExisted,
    categoriesInDb: dbResult.categoriesInDb,
    subCategoriesInDb: dbResult.subCategoriesInDb,
    productsInDb: dbResult.productsInDb,
    issueRows,
  };
}
