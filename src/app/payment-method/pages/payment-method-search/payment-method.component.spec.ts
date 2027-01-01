import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { PaymentMethodComponent } from './payment-method.component';
import { PaymentMethodService } from '../../core/services/payment-method.service';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';

describe('PaymentMethodComponent', () => {
  let component: PaymentMethodComponent;
  let fixture: ComponentFixture<PaymentMethodComponent>;
  let paymentMethodServiceMock: jasmine.SpyObj<PaymentMethodService>;
  let globalNotificationMock: jasmine.SpyObj<GlobalNotification>;

  const mockSearchResponse = {
    isValid: true,
    data: {
      items: [{ id: 1, name: 'Efectivo' }],
      total: 1,
    },
    messages: [],
  } as any;

  beforeEach(async () => {
    paymentMethodServiceMock = jasmine.createSpyObj('PaymentMethodService', ['search']);
    paymentMethodServiceMock.search.and.returnValue(of(mockSearchResponse));

    globalNotificationMock = jasmine.createSpyObj('GlobalNotification', [
      'openAlert',
      'openToastAlert',
    ]);

    await TestBed.configureTestingModule({
      imports: [PaymentMethodComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PaymentMethodService, useValue: paymentMethodServiceMock },
        { provide: ConfirmService, useValue: jasmine.createSpyObj('ConfirmService', ['open']) },
        { provide: GlobalNotification, useValue: globalNotificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentMethodComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onSearch', () => {
    it('should flag hasError, clear the list and show the alert when the response is invalid', () => {
      const invalidResponse = { isValid: false, messages: ['Error en búsqueda'] } as any;
      paymentMethodServiceMock.search.and.returnValue(of(invalidResponse));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(component.paymentMethods.length).toBe(0);
      expect(globalNotificationMock.openAlert).toHaveBeenCalledWith(invalidResponse);
    });

    it('should flag hasError when the request itself fails', () => {
      paymentMethodServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();

      expect(component.hasError()).toBeTrue();
      expect(globalNotificationMock.openToastAlert).toHaveBeenCalledWith(
        'Error al buscar',
        'network error',
        'danger'
      );
    });

    it('should clear hasError when a later search succeeds', () => {
      paymentMethodServiceMock.search.and.returnValue(throwError(() => 'network error'));
      component.onSearch();

      paymentMethodServiceMock.search.and.returnValue(of(mockSearchResponse));
      component.onSearch();

      expect(component.hasError()).toBeFalse();
      expect(component.paymentMethods.length).toBe(1);
    });

    it('should render app-error-state instead of rows when the search fails', () => {
      paymentMethodServiceMock.search.and.returnValue(throwError(() => 'network error'));

      component.onSearch();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-error-state')).not.toBeNull();
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });
});
