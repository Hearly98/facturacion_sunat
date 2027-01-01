import { Product, CreateProduct, UpdateProduct, GetProduct } from '../models';
import { ProductDto, CreateProductDto, UpdateProductDto } from '../dto/product.dto';

export class ProductMapper {
  static fromApi(dto: ProductDto): Product {
    return {
      id: dto.id,
      branchId: dto.sucursalId,
      categoryId: dto.categoriaId,
      name: dto.nombre,
      description: dto.descripcion,
      unitId: dto.unidadId,
      internalCode: dto.codigoInterno,
      manufacturerCode: dto.codigoFabricante,
      weight: dto.peso,
      image: dto.imagen,
      warehouses: dto.almacenes || [],
      currencyId: dto.monedaId,
      brandId: dto.marcaId,
      basePurchasePrice: dto.precioCompraBase,
      baseSalePrice: dto.precioVentaBase,
      igvAffectation: dto.tipoAfectacionIgv ?? '10',
      branches: dto.sucursales,
      active: dto.est,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
    };
  }

  static toApiCreate(model: CreateProduct): CreateProductDto {
    return {
      categoriaId: model.categoryId,
      marcaId: model.brandId,
      nombre: model.name,
      descripcion: model.description,
      unidadId: model.unitId,
      codigoInterno: model.internalCode,
      codigoFabricante: model.manufacturerCode,
      peso: model.weight,
      sucursalId: model.branchId,
      monedaId: model.currencyId,
      precioCompraBase: model.basePurchasePrice,
      precioVentaBase: model.baseSalePrice,
      tipoAfectacionIgv: model.igvAffectation,
      sucursales: model.branches || [],
    };
  }

  static toApiUpdate(model: UpdateProduct): UpdateProductDto {
    return {
      id: model.id,
      categoriaId: model.categoryId,
      marcaId: model.brandId,
      nombre: model.name,
      descripcion: model.description,
      unidadId: model.unitId,
      codigoInterno: model.internalCode,
      codigoFabricante: model.manufacturerCode,
      peso: model.weight,
      sucursalId: model.branchId,
      monedaId: model.currencyId,
      precioCompraBase: model.basePurchasePrice,
      precioVentaBase: model.baseSalePrice,
      tipoAfectacionIgv: model.igvAffectation,
      sucursales: model.branches || [],
    };
  }

  static toApi(model: Product): ProductDto {
    return {
      id: model.id,
      sucursalId: model.branchId,
      categoriaId: model.categoryId,
      marcaId: model.brandId,
      nombre: model.name,
      descripcion: model.description,
      unidadId: model.unitId,
      codigoInterno: model.internalCode,
      codigoFabricante: model.manufacturerCode,
      peso: model.weight,
      imagen: model.image,
      almacenes: model.warehouses || [],
      monedaId: model.currencyId,
      precioCompraBase: model.basePurchasePrice,
      precioVentaBase: model.baseSalePrice,
      tipoAfectacionIgv: model.igvAffectation,
      sucursales: model.branches || [],
      est: model.active,
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    };
  }

  /**
   * Convert CreateProduct model to FormData for multipart requests
   * Image file is handled separately and not included in the model
   */
  static toFormDataCreate(model: CreateProduct, imageFile?: File): FormData {
    const formData = new FormData();

    ProductMapper.appendIfPresent(formData, 'categoria_id', model.categoryId);
    ProductMapper.appendIfPresent(formData, 'marca_id', model.brandId);
    formData.append('nombre', model.name);
    ProductMapper.appendIfPresent(formData, 'descripcion', model.description);
    ProductMapper.appendIfPresent(formData, 'unidad_id', model.unitId);
    ProductMapper.appendIfPresent(formData, 'codigo_interno', model.internalCode);
    ProductMapper.appendIfPresent(formData, 'codigo_fabricante', model.manufacturerCode);
    ProductMapper.appendIfPresent(formData, 'peso', model.weight);
    ProductMapper.appendIfPresent(formData, 'sucursal_id', model.branchId);
    ProductMapper.appendIfPresent(formData, 'moneda_id', model.currencyId);
    ProductMapper.appendIfPresent(formData, 'precio_compra_base', model.basePurchasePrice);
    ProductMapper.appendIfPresent(formData, 'precio_venta_base', model.baseSalePrice);
    ProductMapper.appendIfPresent(formData, 'tipo_afectacion_igv', model.igvAffectation);

    if (model.branches && model.branches.length > 0) {
      model.branches.forEach((branch, index) => {
        formData.append(`sucursales[${index}]`, branch.toString());
      });
    }

    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    return formData;
  }

  /**
   * Convert UpdateProduct model to FormData for multipart requests
   * Image file is handled separately and not included in the model
   */
  static toFormDataUpdate(model: UpdateProduct, imageFile?: File): FormData {
    const formData = new FormData();

    formData.append('id', model.id.toString());
    ProductMapper.appendIfPresent(formData, 'categoria_id', model.categoryId);
    ProductMapper.appendIfPresent(formData, 'marca_id', model.brandId);
    formData.append('nombre', model.name);
    ProductMapper.appendIfPresent(formData, 'descripcion', model.description);
    ProductMapper.appendIfPresent(formData, 'unidad_id', model.unitId);
    ProductMapper.appendIfPresent(formData, 'codigo_interno', model.internalCode);
    ProductMapper.appendIfPresent(formData, 'codigo_fabricante', model.manufacturerCode);
    ProductMapper.appendIfPresent(formData, 'peso', model.weight);
    ProductMapper.appendIfPresent(formData, 'sucursal_id', model.branchId);
    ProductMapper.appendIfPresent(formData, 'moneda_id', model.currencyId);
    ProductMapper.appendIfPresent(formData, 'precio_compra_base', model.basePurchasePrice);
    ProductMapper.appendIfPresent(formData, 'precio_venta_base', model.baseSalePrice);
    ProductMapper.appendIfPresent(formData, 'tipo_afectacion_igv', model.igvAffectation);

    if (model.branches && model.branches.length > 0) {
      model.branches.forEach((branch, index) => {
        formData.append(`sucursales[${index}]`, branch.toString());
      });
    }

    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    return formData;
  }

  // categoryId/brandId/unitId/weight/branchId/currencyId/description/codes/prices are all
  // nullable per StoreProductoRequest/UpdateProductoRequest -- calling .toString() on them
  // unconditionally crashed with "can't access property toString, x is null" the moment a user
  // left any of them empty (e.g. no brand selected).
  private static appendIfPresent(formData: FormData, key: string, value: unknown): void {
    if (value === null || value === undefined || value === '') {
      return;
    }
    formData.append(key, String(value));
  }
}
