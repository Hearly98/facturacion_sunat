import { HttpResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  inject,
  Inject,
  OnInit,
  signal,
  ViewChild,
  computed,
  ViewContainerRef,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  ColComponent,
  ContainerComponent,
  RowComponent,
  TableDirective,
  TextColorDirective,
  FormCheckComponent,
  FormCheckInputDirective,
  FormCheckLabelDirective,
  SpinnerComponent,
} from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { BaseSearchComponent } from '@shared/base/search-base.component';
import { MODULES } from 'src/app/core/config/permissions/modules';
import { SelectOption } from '@shared/types';
import { TypedFormGroup } from '@shared/types/types-form';
import { SearchSelectComponent } from '@shared/components/search-select.component';
import { SaleDetailTableComponent } from 'src/app/sale-detail/components/sale-detail-table.component';
import { SaleDetailForm } from 'src/app/sale-detail/core/types';
import { PaginatorComponent } from 'src/app/shared/components/paginator/paginator.component';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { SaleService } from '../../core/services/sale.service';
import { SaleForm } from '../../core/types';
import { buildSaleForm } from '../../helpers/build-sale-form';
import { buildFilterForm, filterSort, mapParams } from '../../helpers';
import { PageParamsModel } from '@shared/models/query/page-params.model';
import { CurrencyService } from 'src/app/currency/core/services/currency.service';
import { DocumentService } from 'src/app/document/core/services/document.service';
import { CustomerService } from 'src/app/customer/core/services/customer.service';
import { SucursalService } from 'src/app/sucursal/core/services/sucursal.service';
import { ProductService } from 'src/app/products/core/services/product.service';
import { PaymentMethodService } from 'src/app/payment-method/core/services/payment-method.service';
import { PaymentMethod } from 'src/app/payment-method/core/models/payment-method.model';
import { DocumentTypeService } from 'src/app/document-type/core/services/document-type.service';
import { OrganizationService } from 'src/app/organization/core/services/organization.service';
import { DateRangePickerComponent } from '@shared/components/date-range-picker/date-range-picker.component';
import { AlmacenService } from 'src/app/almacen/core/services/almacen.service';
import { mapToSelectOption } from '@shared/functions';
import { mapSaleCreateDto } from '../../helpers/map-sale-create-dto';
import {
  SearchDocumentModalComponent,
  SearchDocumentType,
} from '@shared/components/search-document-modal/search-document-modal.component';
import { QuotationModel } from 'src/app/quotation/core/models/quotation.model';
import { GetShippingGuideModel } from 'src/app/shipping-guide/core/models/get-shipping-guide.model';
import { CustomerMapper } from 'src/app/customer/core/mappers';
import { CurrencyPipe } from '@shared/pipes/currency.pipe';
import { downloadBlobResponse, findMissingFields, focusFirstInvalid, precioConIgv } from '@shared/functions';
import { UserService } from 'src/app/user/core/services/user.service';
import { AuthService } from 'src/app/core/auth/services/auth.service';
import { shippingGuideFromApi } from 'src/app/shipping-guide/helpers';

/** Lo que el usuario ve cuando falta algo, en el orden de la pantalla. */
const SALE_LABELS: Record<string, string> = {
  doc_id: 'Tipo de documento',
  fecha_vencimiento: 'Fecha de vencimiento (venta al crédito)',
  suc_id: 'Sucursal',
  almacen_id: 'Almacén (la venta afecta stock)',
  mp_cod: 'Tipo de pago',
  mon_id: 'Moneda',
  vendedor_id: 'Vendedor',
};
const SALE_DETAIL_LABELS: Record<string, string> = {
  cantidad: 'cantidad mayor a 0',
  precio_unitario: 'precio',
};
import { SaleListItemModel, toSaleListItem } from '../../core/models/sale-list-item.model';

/** Estado de venta "Anulado con Nota de Crédito" (estado_ventas.id). */
const SALE_STATE_CANCELLED_BY_CREDIT_NOTE = 4;
import { CreditNoteModalComponent } from 'src/app/sunat/components/credit-note-modal.component';

@Component({
  selector: 'app-sales-main',
  standalone: true,
  imports: [
    CommonModule,
    RowComponent,
    ColComponent,
    ContainerComponent,
    CardComponent,
    CardBodyComponent,
    IconDirective,
    ButtonDirective,
    ReactiveFormsModule,
    SearchSelectComponent,
    SaleDetailTableComponent,
    TableDirective,
    TextColorDirective,
    FormCheckComponent,
    FormCheckInputDirective,
    FormCheckLabelDirective,
    PaginatorComponent,
    DatePipe,
    CurrencyPipe,
    SpinnerComponent,
    DateRangePickerComponent,
    SearchDocumentModalComponent,
    CreditNoteModalComponent,
  ],
  templateUrl: './sales-main.page.html',
})
export class SalesMainPage extends BaseSearchComponent implements OnInit {
  public activeTab = signal<'create' | 'history'>('create');

  // Documentos vinculados
  public linkedCotizacion = signal<QuotationModel | null>(null);
  public linkedGuia = signal<GetShippingGuideModel | null>(null);
  public isClientReadonly = computed(() => !!(this.linkedCotizacion() || this.linkedGuia()));
  /** Cotización y guía son excluyentes: la guía ya trae su propia cotización. */
  public guiaCotizacionNumber = signal<string | null>(null);
  public vendedorOptions = signal<SelectOption[]>([]);

  // Modal state
  isSearchModalVisible = signal(false);
  searchDocumentType = signal<SearchDocumentType>('cotizacion');

  public isLoadingList = signal(false);
  public sales: SaleListItemModel[] = [];
  public creditNoteSale = signal<SaleListItemModel | null>(null);

  /** Facturas y boletas no anuladas con nota; la elegibilidad real (saldo, emisión) la decide el backend. */
  canIssueCreditNote(sale: SaleListItemModel): boolean {
    return ['01', '03'].includes(sale.documento_codigo ?? '') && sale.estado_id !== SALE_STATE_CANCELLED_BY_CREDIT_NOTE;
  }
  public totalList = 0;
  public pageList = new PageParamsModel(1, 10);

  public isLoadingForm = signal(false);
  public form!: FormGroup;
  public selectedProduct: any = null;
  public saleId = signal<number | null>(null);
  public showFechaVencimiento = signal(false);
  /** Métodos de pago completos: el combo guarda el id y el crédito se reconoce por su código. */
  public paymentMethods = signal<PaymentMethod[]>([]);

  public title = signal<string>('Historial de Ventas');

  // Opciones de combos
  public currencyOptions = signal<SelectOption[]>([]);
  public documentOptions = signal<SelectOption[]>([]);
  public paymentMethodOptions = signal<SelectOption[]>([]);
  public documentTypeOptions = signal<SelectOption[]>([]);
  public sucursalOptions = signal<SelectOption[]>([]);
  public companyOptions = signal<SelectOption[]>([]);
  public almacenOptions = signal<SelectOption[]>([]);

  availableStates = [
    { id: 2, nombre: 'Pagados', color: 'success' },
    { id: 1, nombre: 'Pendientes', color: 'warning' },
    { id: 3, nombre: 'Anulados', color: 'danger' },
  ];

  readonly #formBuilder = inject(FormBuilder);
  readonly #saleService = inject(SaleService);
  readonly #currencyService = inject(CurrencyService);
  readonly #documentService = inject(DocumentService);
  readonly #customerService = inject(CustomerService);
  readonly #sucursalService = inject(SucursalService);
  readonly #productService = inject(ProductService);
  readonly #paymentMethod = inject(PaymentMethodService);
  readonly #documentTypeService = inject(DocumentTypeService);
  readonly #organizationService = inject(OrganizationService);
  readonly #almacenService = inject(AlmacenService);
  readonly #globalNotification = inject(GlobalNotification);
  readonly #confirmService = inject(ConfirmService);
  readonly #route = inject(ActivatedRoute);
  readonly #userService = inject(UserService);
  readonly #authService = inject(AuthService);
  readonly #host = inject(ElementRef<HTMLElement>);

  constructor(@Inject(ViewContainerRef) viewContainerRef: ViewContainerRef) {
    super(MODULES.SALES, viewContainerRef);
  }

  ngOnInit(): void {
    this.formList = this.#formBuilder.group(buildFilterForm());

    const id = this.#route.snapshot.params['id'];
    if (id) {
      this.saleId.set(Number(id));
      this.activeTab.set('create');
    }

    this.loadForm();
    this.loadListData();
  }

  loadForm() {
    this.form = this.#formBuilder.group(buildSaleForm());
    for (const name of ['doc_id', 'suc_id', 'mp_cod', 'mon_id', 'vendedor_id']) {
      this.form.get(name)!.addValidators(Validators.required);
    }
    this.applyAlmacenRequired(this.form.get('afecta_stock')!.value);
    this.form.get('afecta_stock')!.valueChanges.subscribe((afecta) => this.applyAlmacenRequired(afecta));
    this.form.patchValue({ vendedor_id: this.#authService.user()?.id ?? null });
    this.loadSelectCombos();

    this.form.get('mp_cod')?.valueChanges.subscribe((value) => this.onPaymentMethodChange(value));

    this.form.get('suc_id')?.valueChanges.subscribe((value) => {
      if (value) {
        this.loadAlmacenesBySucursal(value);
      }
    });

    if (this.saleId()) {
      // TODO: Load existing sale for edit
    }
  }

  loadListData() {
    this.onSearch();
  }

  get detailsArray(): FormArray<TypedFormGroup<SaleDetailForm>> {
    return this.form.get('detalles') as FormArray<TypedFormGroup<SaleDetailForm>>;
  }

  serviceMap: Record<string, (term: string) => any> = {
    customerSearch: (term: string) => this.#customerService.searchQuick(term),
    productSearch: (term: string) =>
      this.#productService.searchQuick({
        term,
        almacen_id: this.form.get('almacen_id')?.value ?? 0,
      }),
  };

  patchCustomer(item: any) {
    this.form.patchValue({
      cli_documento: item.document,
      tip_id: item.documentTypeId,
      cli_direcc: item.address,
      cli_correo: item.email,
      cli_telf: item.phone,
    });
  }

  isControlDisabled(formControlName: string): boolean {
    if (formControlName === 'prod_id') {
      return !this.form.get('suc_id')?.value;
    }
    return false;
  }

  openDocumentSearch(type: SearchDocumentType) {
    this.searchDocumentType.set(type);
    this.isSearchModalVisible.set(true);
  }

  onSelectDocument(doc: QuotationModel | GetShippingGuideModel | any) {
    if (this.searchDocumentType() === 'cotizacion') {
      this.onSelectCotizacion(doc as QuotationModel);
    } else {
      this.onSelectGuia(doc as GetShippingGuideModel);
    }
  }

  onSelectCotizacion(cotizacion: QuotationModel) {
    this.linkedCotizacion.set(cotizacion);
    this.form.patchValue({ cot_id: cotizacion.id });
    if (cotizacion.customer) {
      this.form.patchValue({ cli_id: cotizacion.customer.id });
      this.patchCustomer(cotizacion.customer);
    }

    this.detailsArray.clear();
    (cotizacion.details ?? []).forEach((detalle) => {
      const detailForm = this.#formBuilder.group({
        prod_id: [detalle.productId],
        cantidad: [detalle.quantity],
        prod_nom: [{ value: detalle.productName, disabled: true }],
        prod_cod_interno: [detalle.productCode],
        unidad: [detalle.productUnit],
        // La cotización guarda el precio sin IGV y la venta lo espera con IGV.
        precio_unitario: [{ value: precioConIgv(detalle.unitPrice, detalle.productTaxAffectation), disabled: true }],
        precio_venta: [{ value: null, disabled: true }],
        dscto: [detalle.discount ?? 0],
      });
      this.detailsArray.push(detailForm as any);
    });
  }

  onSelectGuia(guia: GetShippingGuideModel) {
    // GET /guias-remision/{id} devuelve el modelo crudo (id, cotizacion_id, producto_id...):
    // se traduce con el mismo mapper que usa la pantalla de guías.
    const { header, details } = shippingGuideFromApi(guia);
    this.linkedGuia.set(guia);
    this.guiaCotizacionNumber.set(header.nro_cotizacion);
    this.form.patchValue({ guia_id: (guia as any).id, cot_id: header.cot_id });
    if (header.suc_id && !this.form.get('suc_id')!.value) {
      this.form.patchValue({ suc_id: header.suc_id });
    }
    if (guia.cliente) {
      const customer = CustomerMapper.fromApi(guia.cliente);
      this.form.patchValue({ cli_id: customer.id });
      this.patchCustomer(customer);
    }

    this.detailsArray.clear();
    details.forEach((detalle) => {
      const detailForm = this.#formBuilder.group({
        prod_id: [detalle.prod_id],
        // Se factura lo que se despachó: producto y cantidad quedan fijos.
        cantidad: [{ value: detalle.cantidad, disabled: true }, [Validators.required, Validators.min(1)]],
        prod_nom: [{ value: detalle.prod_nom, disabled: true }],
        prod_cod_interno: [detalle.prod_cod],
        unidad: [detalle.und_nom],
        // El precio viene de la cotización de la que nació la guía (snapshot en la línea);
        // si la guía no nació de una cotización, el vendedor lo completa a mano.
        precio_unitario: [
          {
            value: detalle.precio_unitario === null ? null : precioConIgv(detalle.precio_unitario, detalle.afectacion_igv),
            disabled: detalle.precio_unitario !== null,
          },
          [Validators.required, Validators.min(0)],
        ],
        precio_venta: [{ value: null, disabled: true }],
        dscto: [detalle.descuento ?? 0],
      });
      this.detailsArray.push(detailForm as any);
    });
  }

  /**
   * Al crédito, la venta necesita fecha de vencimiento: es la fecha de la cuota que se declara
   * en la factura. Antes se comparaba el id del combo con 'CRDT' y el campo nunca aparecía.
   */
  onPaymentMethodChange(value: unknown) {
    const metodo = this.paymentMethods().find((m) => m.id === Number(value));
    const credito = metodo?.code === 'CRDT';
    this.showFechaVencimiento.set(credito);

    const vencimiento = this.form.get('fecha_vencimiento')!;
    vencimiento.setValidators(credito ? [Validators.required] : []);
    if (!credito) vencimiento.setValue(null, { emitEvent: false });
    vencimiento.updateValueAndValidity({ emitEvent: false });
  }

  private applyAlmacenRequired(afectaStock: boolean | null) {
    const almacen = this.form.get('almacen_id')!;
    almacen.setValidators(afectaStock ? [Validators.required] : []);
    almacen.updateValueAndValidity({ emitEvent: false });
  }

  unlinkCotizacion() {
    this.linkedCotizacion.set(null);
    this.form.patchValue({ cot_id: null });
    this.detailsArray.clear();
    if (!this.linkedGuia()) {
      this.clearClientFields();
    }
  }

  unlinkGuia() {
    this.linkedGuia.set(null);
    this.guiaCotizacionNumber.set(null);
    this.form.patchValue({ guia_id: null, cot_id: null });
    this.detailsArray.clear();
    if (!this.linkedCotizacion()) {
      this.clearClientFields();
    }
  }

  getClientInitialValue(formControlName: string): string {
    if (formControlName !== 'cli_id') return '';
    const cot = this.linkedCotizacion();
    if (cot?.customer) return cot.customer.name;
    const guia = this.linkedGuia();
    if (guia?.cliente) return CustomerMapper.fromApi(guia.cliente).businessName;
    return '';
  }

  private clearClientFields() {
    this.form.patchValue({
      cli_id: null,
      cli_documento: null,
      tip_id: null,
      cli_direcc: null,
      cli_correo: null,
      cli_telf: null,
    });
  }

  onSelectItem(formControlName: keyof SaleForm, item: any) {
    if (!item) return;

    if (formControlName === 'prod_id') {
      this.form.patchValue({
        prod_id: item.id,
      });
      this.selectedProduct = item;
      return;
    }

    if (formControlName === 'cli_id') {
      this.form.get('cli_id')?.setValue(item.id);
      this.patchCustomer(item);
      return;
    }

    const control = this.form.get(formControlName);
    if (control) {
      control.setValue(item[formControlName]);
    }
  }

  addProductToDetail() {
    if (!this.selectedProduct) return;

    const exists = this.detailsArray.controls.some(
      (control) => control.value.prod_id === this.selectedProduct.id,
    );

    if (exists) {
      this.#globalNotification.openToastAlert(
        'Aviso',
        'Este producto ya ha sido agregado',
        'warning',
      );
      return;
    }

    const detailForm = this.#formBuilder.group({
      prod_id: [this.selectedProduct.id],
      cantidad: [1],
      prod_nom: [{ value: this.selectedProduct.nombre, disabled: true }],
      prod_cod_interno: [this.selectedProduct.codigo],
      unidad: [this.selectedProduct.unidad],
      // Valor plano: FormBuilder solo desenvuelve { value, disabled }; con { value } solo,
      // el control guardaba el objeto y el backend lo rechazaba.
      precio_unitario: [this.selectedProduct.pventa != null ? Number(this.selectedProduct.pventa) : null],
      precio_venta: [{ value: null, disabled: true }],
      dscto: [null],
    });

    this.detailsArray.push(detailForm as any);

    this.form.get('prod_id')?.setValue(null);
    this.selectedProduct = null;
  }

  onDetailRemoved(index: number) {
    console.log('Producto eliminado en índice:', index);
  }

  loadSelectCombos() {
    this.#userService.getAll().subscribe({
      next: (response) =>
        this.vendedorOptions.set(
          response.data.map((u: any) => ({ value: u.id, label: `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.email })),
        ),
    });

    this.#currencyService.getAll().subscribe({
      next: (response) => {
        this.currencyOptions.set(
          response.data.map((item) => ({ value: item.id!, label: item.name }))
        );
      },
    });

    this.#documentService.getAll().subscribe({
      next: (response) => {
        this.documentOptions.set(
          response.data.map((item) => ({ value: item.id, label: item.name }))
        );
      },
    });

    this.#documentTypeService.getAll().subscribe({
      next: (response) => {
        this.documentTypeOptions.set(
          response.data.map((item) => ({ value: item.id, label: item.name }))
        );
      },
    });

    this.#sucursalService.getAll().subscribe({
      next: (response) => {
        this.sucursalOptions.set(
          response.data.map((item) => ({ value: item.id!, label: item.name }))
        );
      },
    });

    this.#paymentMethod.getAll().subscribe({
      next: (response) => {
        this.paymentMethods.set(response.data);
        this.paymentMethodOptions.set(
          response.data.map((item) => ({ value: item.id, label: item.name }))
        );
      },
    });

    this.#organizationService.getAll().subscribe({
      next: (response) => {
        this.companyOptions.set(
          response.data.map((item) => ({ value: item.id, label: item.name }))
        );
      },
    });
  }

  loadAlmacenesBySucursal(sucId: number) {
    this.#almacenService.getBySucursal(sucId).subscribe({
      next: (response) => {
        this.almacenOptions.set(mapToSelectOption(response.data, 'id', 'nombre'));
        this.form.patchValue({ almacen_id: null });
      },
    });
  }

  onDateRangeChange(range: { start: Date | null; end: Date | null }) {
    const formatDateForApi = (date: Date | null): string => {
      if (!date) return '';
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    this.formList.patchValue({
      fecha_inicio: formatDateForApi(range.start) ?? null,
      fecha_fin: formatDateForApi(range.end) ?? null,
    });
  }

  save() {
    const missing = findMissingFields(this.form, SALE_LABELS, {
      arrayName: 'detalles',
      rowLabel: (i, row) => row.get('prod_nom')?.value || `Producto ${i + 1}`,
      labels: SALE_DETAIL_LABELS,
    });
    if (this.detailsArray.length === 0) {
      missing.push('Productos (agrega al menos uno)');
    }

    if (missing.length > 0) {
      this.form.markAllAsTouched();
      this.#confirmService.open({
        title: 'Faltan datos obligatorios',
        message: `Completa lo siguiente antes de guardar:<br>${missing.map((label) => `• ${label}`).join('<br>')}`,
        color: 'danger',
        confirmText: 'Entendido',
        cancelText: '',
      })
        // Al cerrar el aviso, llevar al usuario al primer campo que falta (antes de cerrar, el
        // modal se queda con el foco).
        .then(() => setTimeout(() => focusFirstInvalid(this.#host.nativeElement)));
      return;
    }

    const saleData = mapSaleCreateDto(this.form.getRawValue());

    this.isLoadingForm.set(true);

    this.#saleService.create(saleData).subscribe({
      next: (response: any) => {
        this.isLoadingForm.set(false);
        if (response.isValid) {
          this.#globalNotification.openAlert(response);
          this.resetForm();
          this.activeTab.set('history');
          this.onSearch();
        } else {
          this.#globalNotification.openAlert(response);
        }
      },
      error: (error: any) => {
        this.isLoadingForm.set(false);
        this.#globalNotification.openToastAlert('Error', error.message, 'danger');
      },
    });
  }

  resetForm() {
    this.detailsArray.clear();
    // reset() sin valores dejaba la fecha de emisión y "afecta stock" vacíos.
    this.form.reset({
      fecha_emision: new Date().toISOString().split('T')[0],
      afecta_stock: true,
      vendedor_id: this.#authService.user()?.id ?? null,
    });
    this.saleId.set(null);
    this.selectedProduct = null;
    this.linkedCotizacion.set(null);
    this.linkedGuia.set(null);
    this.guiaCotizacionNumber.set(null);
  }

  toggleEstado(id: number) {
    const currentEstados = this.formList.get('estados')?.value || [];
    const index = currentEstados.indexOf(id);
    if (index > -1) {
      currentEstados.splice(index, 1);
    } else {
      currentEstados.push(id);
    }
    this.formList.get('estados')?.setValue([...currentEstados]);
  }

  isEstadoChecked(id: number): boolean {
    return (this.formList.get('estados')?.value || []).includes(id);
  }

  formList!: FormGroup;

  onSearch(filter = null, page: number = 1) {
    if (!this.formList) {
      this.formList = this.#formBuilder.group(buildFilterForm());
    }

    const sort = filterSort(this.formList.value) as { property: string; direction: string }[];
    const filterToUse = filter ?? mapParams(this.formList.value);
    const pageSize = 10;
    const pageParams = new PageParamsModel(page, pageSize);

    this.pageList = pageParams;

    const params = {
      filter: filterToUse,
      page: { page, pageSize },
      sort,
    };

    this.isLoadingList.set(true);
    this.#saleService.search(params).subscribe({
      next: (response) => {
        this.isLoadingList.set(false);
        if (response.isValid) {
          this.totalList = response.data.total;
          this.sales = response.data.items.map(toSaleListItem);
        }
      },
      error: () => {
        this.isLoadingList.set(false);
      },
    });
  }

  onPageChange(page: number): void {
    this.onSearch(null, page);
  }

  onClean() {
    if (this.formList) {
      this.formList.reset();
      this.formList.patchValue({
        order: 'desc',
        estados: [2, 1],
      });
    }
    this.onSearch();
  }

  onDelete(id: number) {
    this.#confirmService
      .open({
        title: 'Eliminar',
        message: '¿Estás seguro de eliminar este registro?',
        color: 'danger',
        confirmText: 'Si, eliminar',
        cancelText: 'Cancelar',
      })
      .then((confirmed) => {
        if (confirmed) {
          this.#saleService.delete(id).subscribe({
            next: (response) => {
              if (response.isValid) {
                this.#globalNotification.openAlert(response);
                this.onSearch();
              } else {
                this.#globalNotification.openAlert(response);
              }
            },
            error: (error) => {
              this.#globalNotification.openToastAlert('Error', error.messages, 'danger');
            },
          });
        }
      });
  }

  onPrint(id: number, number_serie: string) {
    this.#saleService.print(id).subscribe({
      next: (response) => downloadBlobResponse(response as HttpResponse<Blob>, `${number_serie}.pdf`),
      error: (error) => {
        this.#globalNotification.openToastAlert('Error', error.message, 'danger');
      },
    });
  }

  onEdit(id: number) {
    this.activeTab.set('create');
    this.saleId.set(id);
  }

  onCreditNoteClosed(created: boolean): void {
    this.creditNoteSale.set(null);
    if (created) {
      this.onSearch(null, this.pageList.page);
    }
  }
}
