import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AlmacenComponent } from './almacen';
import { AlmacenService } from '../../core/services/almacen.service';
import { SucursalService } from '../../../sucursal/core/services/sucursal.service';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';

describe('AlmacenComponent', () => {
  let component: AlmacenComponent;
  let fixture: ComponentFixture<AlmacenComponent>;
  let almacenServiceMock: jasmine.SpyObj<AlmacenService>;
  let sucursalServiceMock: jasmine.SpyObj<SucursalService>;
  let globalNotificationMock: jasmine.SpyObj<GlobalNotification>;

  const mockSearchResponse = {
    isValid: true,
    data: {
      items: [
        { id: 1, nombre: 'Principal', activo: true, sucursal: { name: 'Lima' } },
        { id: 2, nombre: 'Secundario', activo: false, sucursal: { name: 'Arequipa' } },
      ],
      total: 2,
    },
    messages: [],
  } as any;

  beforeEach(async () => {
    almacenServiceMock = jasmine.createSpyObj('AlmacenService', ['search', 'getAll']);
    almacenServiceMock.search.and.returnValue(of(mockSearchResponse));

    sucursalServiceMock = jasmine.createSpyObj('SucursalService', ['getAll']);
    sucursalServiceMock.getAll.and.returnValue(of({ isValid: true, data: [] } as any));

    globalNotificationMock = jasmine.createSpyObj('GlobalNotification', [
      'openAlert',
      'openToastAlert',
    ]);

    await TestBed.configureTestingModule({
      imports: [AlmacenComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AlmacenService, useValue: almacenServiceMock },
        { provide: SucursalService, useValue: sucursalServiceMock },
        { provide: ConfirmService, useValue: jasmine.createSpyObj('ConfirmService', ['open']) },
        { provide: GlobalNotification, useValue: globalNotificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AlmacenComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onSearch', () => {
    it('should populate almacenes and total from the search response', () => {
      fixture.detectChanges();

      expect(component.almacenes.length).toBe(2);
      expect(component.total).toBe(2);
      expect(component.hasError()).toBeFalse();
    });

    it('should flag hasError, clear the list and show the alert when the response is invalid', () => {
      const invalidResponse = { isValid: false, messages: ['Error en búsqueda'] } as any;
      almacenServiceMock.search.and.returnValue(of(invalidResponse));

      fixture.detectChanges();

      expect(component.hasError()).toBeTrue();
      expect(component.almacenes.length).toBe(0);
      expect(globalNotificationMock.openAlert).toHaveBeenCalledWith(invalidResponse);
    });

    it('should flag hasError when the request itself fails', () => {
      almacenServiceMock.search.and.returnValue(throwError(() => 'network error'));

      fixture.detectChanges();

      expect(component.hasError()).toBeTrue();
      expect(globalNotificationMock.openToastAlert).toHaveBeenCalledWith(
        'Error al buscar',
        'network error',
        'danger'
      );
    });

    it('should clear hasError when a later search succeeds', () => {
      almacenServiceMock.search.and.returnValue(throwError(() => 'network error'));
      fixture.detectChanges();

      almacenServiceMock.search.and.returnValue(of(mockSearchResponse));
      component.onSearch();

      expect(component.hasError()).toBeFalse();
      expect(component.almacenes.length).toBe(2);
    });

    it('should render app-error-state in the cards view when the search fails', () => {
      almacenServiceMock.search.and.returnValue(throwError(() => 'network error'));

      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-error-state')).not.toBeNull();
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });
});
