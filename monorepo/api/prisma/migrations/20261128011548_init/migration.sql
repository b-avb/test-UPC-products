-- CreateEnum
CREATE TYPE "role" AS ENUM ('admin', 'manager');

-- CreateEnum
CREATE TYPE "import_status" AS ENUM ('LOADED', 'LOADED_WITH_WARNING', 'REJECTED', 'DUPLICATE_LINE');

-- CreateTable
CREATE TABLE "categories" (
    "code" VARCHAR(20) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "sub_categories" (
    "code" VARCHAR(30) NOT NULL,
    "category_code" VARCHAR(20) NOT NULL,

    CONSTRAINT "sub_categories_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "upc_code" VARCHAR(12) NOT NULL,
    "upc_description" VARCHAR(200),
    "sub_category_code" VARCHAR(30) NOT NULL,
    "date_added" TIMESTAMPTZ(6) NOT NULL,
    "updated_date" TIMESTAMPTZ(6) NOT NULL,
    "added_by" VARCHAR(100) NOT NULL,
    "modified_by" VARCHAR(100) NOT NULL,
    "source_id" INTEGER,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "role" NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_rows" (
    "line_number" INTEGER NOT NULL,
    "raw_line" TEXT NOT NULL,
    "source_id" VARCHAR(20),
    "status" "import_status" NOT NULL,
    "messages" TEXT[],
    "upc_code" VARCHAR(12),
    "imported_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_rows_pkey" PRIMARY KEY ("line_number")
);

-- CreateIndex
CREATE INDEX "sub_categories_category_code_idx" ON "sub_categories"("category_code");

-- CreateIndex
CREATE UNIQUE INDEX "products_upc_code_key" ON "products"("upc_code");

-- CreateIndex
CREATE INDEX "products_sub_category_code_idx" ON "products"("sub_category_code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "sub_categories" ADD CONSTRAINT "sub_categories_category_code_fkey" FOREIGN KEY ("category_code") REFERENCES "categories"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_sub_category_code_fkey" FOREIGN KEY ("sub_category_code") REFERENCES "sub_categories"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "products"
ADD CONSTRAINT "products_upc_code_check"
CHECK (char_length("upc_code") = 12 AND "upc_code" ~ '^[0-9]{12}$');

