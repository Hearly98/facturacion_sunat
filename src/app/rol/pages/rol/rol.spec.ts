import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { RolPage } from './rol';
import { RolService } from '../../core/services/rol.service';
import { SucursalService } from '../../../sucursal/core/services/sucursal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';

describe('RolPage', () => {
  let component: RolPage;
  let fixture: ComponentFixture<RolPage>;
  let rolServiceMock: jasmine.SpyObj<RolService>;
  let sucursalServiceMock: jasmine.SpyObj<SucursalService>;
  let globalNotificationMock: jasmine.SpyObj<GlobalNotification>;

  const mockSearchResponse = {
    isValid: true,
    data: {
      items: [{ id: 1, name: 'Administrador' }],
      total: 1,
    },
    messages: [],
  } as any;

  beforeEach(async () => {
    rolServiceMock = jasmine.createSpyObj('RolService', ['search', 'delete']);
    rolServiceMock.search.and.returnValue(of(mockSearchResponse));

    sucursalServiceMock = jasmine.createSpyObj('SucursalService', ['getAll']);
    sucursalServiceMock.getAll.and.returnValue(of({ isValid: true, data: [] } as any));

    globalNotificationMock = jasmine.createSpyObj('GlobalNotification', [
      'openAlert',
      'openToastAlert',
    ]);

    await TestBed.configureTestingModule({
      imports: [RolPage],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: RolService, useValue: rolServiceMock },
        { provide: SucursalService, useValue: sucursalServiceMock },
        { provide: ConfirmService, useValue: jasmine.createSpyObj('ConfirmService', ['open']) },
        { provide: GlobalNotification, useValue: globalNotificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RolPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onSearch', () => {
    it('should flag hasError, clear the list and show the alert when the response is invalid', () => {
      const invalidResponse = { isValid: false, messages: ['Error en búsqueda'] } as any;
      rolServiceMock.search.and.returnValue(of(invalidResponse));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(component.roles.length).toBe(0);
      expect(globalNotificationMock.openAlert).toHaveBeenCalledWith(invalidResponse);
    });

    it('should flag hasError when the request itself fails', () => {
      rolServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(globalNotificationMock.openToastAlert).toHaveBeenCalledWith(
        'Error al buscar',
        'network error',
        'danger'
      );
    });

    it('should clear hasError when a later search succeeds', () => {
      rolServiceMock.search.and.returnValue(throwError(() => 'network error'));
      component.onSearch();

      rolServiceMock.search.and.returnValue(of(mockSearchResponse));
      component.onSearch();

      expect(component.hasError()).toBeFalse();
      expect(component.roles.length).toBe(1);
    });

    it('should render app-error-state instead of rows when the search fails', () => {
      rolServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-error-state')).not.toBeNull();
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });
});
