import { DocumentTypeDto } from '../dto';
import { DocumentType } from '../models';

export class DocumentTypeMapper {
  static fromApi(dto: DocumentTypeDto): DocumentType {
    return {
      id: dto.id,
      name: dto.nombre,
      code: dto.codigo,
    };
  }

  static toApi(model: DocumentType): DocumentTypeDto {
    return {
      id: model.id,
      nombre: model.name,
      codigo: model.code,
    };
  }
}
