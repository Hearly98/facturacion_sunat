import { Currency } from '../models';
import { CurrencyDto } from '../dto/currency.dto';

export class CurrencyMapper {
  static fromApi(dto: CurrencyDto): Currency {
    return {
      id: dto.id,
      name: dto.nombre,
      code: dto.codigo,
      symbol: dto.simbolo,
      active: dto.activo,
    };
  }

  static toApi(model: Currency): CurrencyDto {
    return {
      id: model.id,
      nombre: model.name,
      codigo: model.code,
      simbolo: model.symbol,
      activo: model.active,
    };
  }
}
