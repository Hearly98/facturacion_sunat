import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { SucursalPage } from './sucursal';
import { SucursalService } from '../../core/services/sucursal.service';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';

describe('SucursalPage', () => {
  let component: SucursalPage;
  let fixture: ComponentFixture<SucursalPage>;
  let sucursalServiceMock: jasmine.SpyObj<SucursalService>;
  let globalNotificationMock: jasmine.SpyObj<GlobalNotification>;

  const mockSearchResponse = {
    isValid: true,
    data: {
      items: [{ id: 1, name: 'Sede Central' }],
      total: 1,
    },
    messages: [],
  } as any;

  beforeEach(async () => {
    sucursalServiceMock = jasmine.createSpyObj('SucursalService', ['search']);
    sucursalServiceMock.search.and.returnValue(of(mockSearchResponse));

    globalNotificationMock = jasmine.createSpyObj('GlobalNotification', [
      'openAlert',
      'openToastAlert',
    ]);

    await TestBed.configureTestingModule({
      imports: [SucursalPage],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SucursalService, useValue: sucursalServiceMock },
        { provide: ConfirmService, useValue: jasmine.createSpyObj('ConfirmService', ['open']) },
        { provide: GlobalNotification, useValue: globalNotificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SucursalPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onSearch', () => {
    it('should flag hasError, clear the list and show the alert when the response is invalid', () => {
      const invalidResponse = { isValid: false, messages: ['Error en búsqueda'] } as any;
      sucursalServiceMock.search.and.returnValue(of(invalidResponse));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(component.sucursals.length).toBe(0);
      expect(globalNotificationMock.openAlert).toHaveBeenCalledWith(invalidResponse);
    });

    it('should flag hasError when the request itself fails', () => {
      sucursalServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(globalNotificationMock.openToastAlert).toHaveBeenCalledWith(
        'Error al buscar',
        'network error',
        'danger'
      );
    });

    it('should clear hasError when a later search succeeds', () => {
      sucursalServiceMock.search.and.returnValue(throwError(() => 'network error'));
      component.onSearch();

      sucursalServiceMock.search.and.returnValue(of(mockSearchResponse));
      component.onSearch();

      expect(component.hasError()).toBeFalse();
      expect(component.sucursals.length).toBe(1);
    });

    it('should render app-error-state instead of rows when the search fails', () => {
      sucursalServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-error-state')).not.toBeNull();
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });
});
