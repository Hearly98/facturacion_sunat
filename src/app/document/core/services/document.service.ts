import { Injectable, inject } from '@angular/core';
import { BaseService } from '../../../shared/services/base.service';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ResponseDto } from '../../../shared/models/api/response.dto';
import { Document } from '../models/document.model';
import { DocumentDto } from '../dtos/document.dto';
import { DocumentMapper } from '../mappers/document.mapper';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DocumentService extends BaseService {
  readonly #mapper = inject(DocumentMapper);

  constructor(http: HttpClient) {
    super(http, `${environment.apiUrl}/documentos`);
  }

  getAll(): Observable<ResponseDto<Document[]>> {
    return this.getRequest<ResponseDto<DocumentDto[]>>('').pipe(
      map((response) => ({
        ...response,
        data: response.data.map((dto) => this.#mapper.fromApi(dto)),
      }))
    );
  }
}
