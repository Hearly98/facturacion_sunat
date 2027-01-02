import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { ResponseDto } from '@shared/models/api/response.dto';
import { BaseService } from '@shared/services/base.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { DocumentTypeDto } from '../dto';
import { DocumentType } from '../models';
import { DocumentTypeMapper } from '../mappers';

@Injectable({
  providedIn: 'root',
})
export class DocumentTypeService extends BaseService {
  constructor(http: HttpClient) {
    super(http, `${environment.apiUrl}/tipo_documentos`);
  }

  getAll(): Observable<ResponseDto<DocumentType[]>> {
    return this.getRequest<ResponseDto<DocumentTypeDto[]>>('').pipe(
      map(response => ({
        ...response,
        data: response.data.map(dto => DocumentTypeMapper.fromApi(dto)),
      }))
    );
  }
}
