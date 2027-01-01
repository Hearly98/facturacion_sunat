import { ProductMapper } from './product.mapper';
import { ProductDto } from '../dto/product.dto';
import { CreateProduct } from '../models';

describe('ProductMapper · afectación IGV', () => {
  it('lee tipoAfectacionIgv (camelCase del API) y asume gravado si no viene', () => {
    expect(ProductMapper.fromApi({ tipoAfectacionIgv: '20' } as ProductDto).igvAffectation).toBe('20');
    expect(ProductMapper.fromApi({} as ProductDto).igvAffectation).toBe('10');
  });

  it('envía tipoAfectacionIgv en el alta JSON y tipo_afectacion_igv en multipart', () => {
    const model = { name: 'Libro', igvAffectation: '20' } as CreateProduct;

    expect(ProductMapper.toApiCreate(model).tipoAfectacionIgv).toBe('20');
    expect(ProductMapper.toFormDataCreate(model).get('tipo_afectacion_igv')).toBe('20');
  });
});
