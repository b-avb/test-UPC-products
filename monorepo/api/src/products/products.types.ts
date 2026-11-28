import { Prisma } from '@prisma/client';

export type ProductWithSubCategory = Prisma.ProductGetPayload<{
  include: {
    subCategory: {
      select: {
        categoryCode: true;
      };
    };
  };
}>;

export interface ProductResponse {
  id: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

