import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { CurrencyService } from './currency.service';
import { environment } from '../../../../environments/environment';
import { CurrencyDto } from '../dto/currency.dto';
import { ResponseDto } from '../../../shared/models/api/response.dto';

describe('CurrencyService', () => {
  let service: CurrencyService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/monedas`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CurrencyService],
    });
    service = TestBed.inject(CurrencyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getAll', () => {
    it('should fetch all currencies', () => {
      const mockResponse: ResponseDto<CurrencyDto[]> = {
        isValid: true,
        data: [
          { id: 1, nombre: 'Dólar', codigo: 'USD', simbolo: '$', activo: true } as CurrencyDto,
          { id: 2, nombre: 'Sol', codigo: 'PEN', simbolo: 'S/', activo: true } as CurrencyDto,
        ],
        messages: [],
      } as any;

      service.getAll().subscribe((response) => {
        expect(response.data.length).toBe(2);
        expect(response.data[0].code).toBe('USD');
      });

      const req = httpMock.expectOne(`${baseUrl}`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });
  });
});
