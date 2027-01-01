import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { OrganizationPage } from './organization.page';
import { OrganizationService } from '../core/services/organization.service';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';

describe('OrganizationPage', () => {
  let component: OrganizationPage;
  let fixture: ComponentFixture<OrganizationPage>;
  let organizationServiceMock: jasmine.SpyObj<OrganizationService>;
  let globalNotificationMock: jasmine.SpyObj<GlobalNotification>;

  const mockSearchResponse = {
    isValid: true,
    data: {
      items: [{ id: 1, name: 'Empresa Demo', ruc: '20123456789' }],
      total: 1,
    },
    messages: [],
  } as any;

  beforeEach(async () => {
    organizationServiceMock = jasmine.createSpyObj('OrganizationService', ['search', 'delete']);
    organizationServiceMock.search.and.returnValue(of(mockSearchResponse));

    globalNotificationMock = jasmine.createSpyObj('GlobalNotification', [
      'openAlert',
      'openToastAlert',
    ]);

    await TestBed.configureTestingModule({
      imports: [OrganizationPage],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: OrganizationService, useValue: organizationServiceMock },
        { provide: ConfirmService, useValue: jasmine.createSpyObj('ConfirmService', ['open']) },
        { provide: GlobalNotification, useValue: globalNotificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OrganizationPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onSearch', () => {
    it('should populate organizations from the search response', () => {
      fixture.detectChanges();

      expect(component.organizations.length).toBe(1);
      expect(component.hasError()).toBeFalse();
    });

    it('should flag hasError, clear the list and show the alert when the response is invalid', () => {
      const invalidResponse = { isValid: false, messages: ['Error en búsqueda'] } as any;
      organizationServiceMock.search.and.returnValue(of(invalidResponse));

      fixture.detectChanges();

      expect(component.hasError()).toBeTrue();
      expect(component.organizations.length).toBe(0);
      expect(globalNotificationMock.openAlert).toHaveBeenCalledWith(invalidResponse);
    });

    it('should flag hasError when the request itself fails', () => {
      organizationServiceMock.search.and.returnValue(throwError(() => 'network error'));

      fixture.detectChanges();

      expect(component.hasError()).toBeTrue();
      expect(globalNotificationMock.openToastAlert).toHaveBeenCalledWith(
        'Error al buscar',
        'network error',
        'danger'
      );
    });

    it('should clear hasError when a later search succeeds', () => {
      organizationServiceMock.search.and.returnValue(throwError(() => 'network error'));
      fixture.detectChanges();

      organizationServiceMock.search.and.returnValue(of(mockSearchResponse));
      component.onSearch();

      expect(component.hasError()).toBeFalse();
      expect(component.organizations.length).toBe(1);
    });

    it('should render app-error-state instead of rows when the search fails', () => {
      organizationServiceMock.search.and.returnValue(throwError(() => 'network error'));

      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-error-state')).not.toBeNull();
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });
});
