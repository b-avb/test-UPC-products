import { Controller, Get, Param } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoryResponse, SubCategoryResponse } from './categories.types';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) { }

  @Get()
  async findAll(): Promise<CategoryResponse[]> {
    return this.categoriesService.findAllCategories();
  }

  @Get(':categoryCode/subcategories')
  async findSubCategories(
    @Param('categoryCode') categoryCode: string,
  ): Promise<SubCategoryResponse[]> {
    return this.categoriesService.findSubCategoriesByCategoryCode(categoryCode);
  }
}

