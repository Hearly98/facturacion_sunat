import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { BaseService } from '../../../shared/services/base.service';
import { ResponseDto } from '../../../shared/models/api/response.dto';
import { Currency } from '../models';
import { CurrencyDto } from '../dto/currency.dto';
import { CurrencyMapper } from '../mappers/currency.mapper';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CurrencyService extends BaseService {
  constructor(http: HttpClient) {
    super(http, `${environment.apiUrl}/monedas`);
  }

  getAll(): Observable<ResponseDto<Currency[]>> {
    return this.getRequest<ResponseDto<CurrencyDto[]>>('').pipe(
      map(response => ({
        ...response,
        data: response.data.map(dto => CurrencyMapper.fromApi(dto)),
      }))
    );
  }
}
