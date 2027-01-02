import { Injectable } from '@angular/core';
import { DocumentDto } from '../dtos/document.dto';
import { Document } from '../models/document.model';

@Injectable({
  providedIn: 'root',
})
export class DocumentMapper {
  fromApi(dto: DocumentDto): Document {
    return {
      id: dto.id,
      code: dto.codigo,
      name: dto.nombre,
    };
  }

  toApi(model: Document): DocumentDto {
    return {
      id: model.id,
      codigo: model.code,
      nombre: model.name,
    };
  }
}
