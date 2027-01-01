export interface ProductDto {
  id: number | null;
  categoriaId: number;
  marcaId: number;
  nombre: string;
  descripcion: string;
  unidadId: number;
  codigoInterno: string;
  codigoFabricante: string;
  peso: number;
  imagen: string;
  almacenes: number[];
  sucursalId: number;
  monedaId: number;
  precioCompraBase: number;
  precioVentaBase: number;
  // Catálogo SUNAT 07: 10 gravado, 20 exonerado, 30 inafecto
  tipoAfectacionIgv?: string;
  sucursales: number[];
  est: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  categoriaId: number;
  marcaId: number;
  nombre: string;
  descripcion: string;
  unidadId: number;
  codigoInterno: string;
  codigoFabricante: string;
  peso: number;
  sucursalId: number;
  monedaId: number;
  precioCompraBase: number;
  precioVentaBase: number;
  // Catálogo SUNAT 07: 10 gravado, 20 exonerado, 30 inafecto
  tipoAfectacionIgv?: string;
  sucursales: number[];
}

export interface UpdateProductDto {
  id: number;
  categoriaId: number;
  marcaId: number;
  nombre: string;
  descripcion: string;
  unidadId: number;
  codigoInterno: string;
  codigoFabricante: string;
  peso: number;
  sucursalId: number;
  monedaId: number;
  precioCompraBase: number;
  precioVentaBase: number;
  // Catálogo SUNAT 07: 10 gravado, 20 exonerado, 30 inafecto
  tipoAfectacionIgv?: string;
  sucursales: number[];
}
