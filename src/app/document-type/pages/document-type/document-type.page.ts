import {
  Component,
  Inject,
  inject,
  OnInit,
  signal,
  ViewChild,
  ViewContainerRef,
} from '@angular/core';
import {
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  ColComponent,
  RowComponent,
  TableDirective,
} from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { TypedFormGroup } from '../../../shared/types/types-form';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  buildDocumentTypeFilterForm,
  documentTypeFilterSort,
  documentTypeMapFilterParams,
} from '../../helpers';
import { DocumentTypeFilterForm } from '../../core/types/filter-form';
import { BaseSearchComponent } from '../../../shared/base/search-base.component';
import { MODULES } from '../../../core/config/permissions/modules';
import { PageParamsModel } from '../../../shared/models/query/page-params.model';
import { PaginatorComponent } from '../../../shared/components/paginator/paginator.component';
import { DocumentTypeNewEditModalComponent } from '../../components/document-type-new-edit/document-type-new-edit-modal.component';
import { DocumentType } from '../../core/models';
import { DocumentTypeService } from '../../core/services/document-type.service';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state';
import { ErrorStateComponent } from '@shared/components/error-state';

@Component({
  selector: 'app-document-type',
  standalone: true,
  imports: [
    RowComponent,
    ColComponent,
    CardComponent,
    CardBodyComponent,
    IconDirective,
    ButtonDirective,
    TableDirective,
    ReactiveFormsModule,
    PaginatorComponent,
    DocumentTypeNewEditModalComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <app-page-header [title]="title" actionLabel="Nuevo Registro" (action)="openModal()">
      <svg icon cIcon name="cilPlus"></svg>
    </app-page-header>

    <c-card class="mt-3">
      <c-card-body>
        <c-row class="g-3 align-items-end" [formGroup]="form">
          <c-col sm="12" md="6" lg="4">
            <label for="">Nombre</label>
            <input formControlName="name" type="text" class="form-control" />
          </c-col>
          <c-col>
            <button cButton color="primary" (click)="onSearch()" class="me-2">
              <svg cIcon name="cilSearch"></svg>
              Buscar
            </button>
            <button cButton color="secondary" (click)="onClean()">
              <svg cIcon name="cilX"></svg>
              Limpiar
            </button>
          </c-col>
        </c-row>
      </c-card-body>
    </c-card>

    <c-card class="mt-3">
      <c-card-body>
        <c-row>
          <c-col sm="12" md="12" lg="12">
            <table cTable striped="true">
              <thead>
                <tr>
                  <th>Acciones</th>
                  <th>Nombre</th>
                </tr>
              </thead>
              <tbody>
                @if (hasError()) {
                  <tr>
                    <td colspan="3">
                      <app-error-state (retry)="onSearch()"></app-error-state>
                    </td>
                  </tr>
                } @else if (documentTypes.length > 0) {
                  @for (type of documentTypes; track $index) {
                    <tr>
                      <td>
                        <button
                          (click)="openModal(type.id)"
                          size="sm"
                          class="me-2"
                          cButton
                          color="info"
                        >
                          <svg cIcon name="cilPencil"></svg>
                        </button>
                        <button (click)="onDelete(type.id)" size="sm" cButton color="danger">
                          <svg cIcon name="cilTrash"></svg>
                        </button>
                      </td>
                      <td>{{ type.name }}</td>
                    </tr>
                  }
                } @else {
                  <tr>
                    <td colspan="2">
                      <app-empty-state message="No hay Tipo Documento registrados"></app-empty-state>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            <app-paginator
              [(page)]="page.page"
              [pageSize]="page.pageSize"
              [total]="total"
              (pageChange)="onPageChange($event)"
            ></app-paginator>
          </c-col>
        </c-row>
      </c-card-body>
    </c-card>
    <app-document-type-new-edit-modal #documentTypeNewEditModal></app-document-type-new-edit-modal>
  `,
  styles: ``,
})
export class DocumentTypeComponent extends BaseSearchComponent implements OnInit {
  @ViewChild('documentTypeNewEditModal')
  documentTypeNewEditModal!: DocumentTypeNewEditModalComponent;
  public form!: TypedFormGroup<DocumentTypeFilterForm>;
  readonly #formBuilder = inject(FormBuilder);
  public title = 'Tipo Documentos';
  readonly #documentTypeService = inject(DocumentTypeService);
  public documentTypes: DocumentType[] = [];
  readonly #confirmService = inject(ConfirmService);
  readonly #globalNotification = inject(GlobalNotification);
  public hasError = signal(false);

  constructor(@Inject(ViewContainerRef) viewContainerRef: ViewContainerRef) {
    super(MODULES.ADMINISTRATION, viewContainerRef);
  }

  ngOnInit(): void {
    this.createForm();
    this.onSearch();
  }

  createForm() {
    this.form = this.#formBuilder.group(buildDocumentTypeFilterForm());
  }

  onSearch(filter = null, page = 1) {
    const sort = documentTypeFilterSort(this.form.value);
    const filterToUse = filter ?? documentTypeMapFilterParams(this.form.value);
    const pageSize = 10;
    const pageParams = new PageParamsModel(page, pageSize);
    this.updateFilter(filterToUse);
    this.updateSort(sort);
    this.updatePage(pageParams);
    const params = this.getPageParams();
    const subscription = this.#documentTypeService.search(params).subscribe({
      next: (response) => {
        if (response.isValid) {
          this.hasError.set(false);
          this.total = response.data.total;
          this.documentTypes = response.data.items;
        } else {
          this.hasError.set(true);
          console.error(response);
        }
      },
      error: (response) => {
        this.hasError.set(true);
        console.error(response.messages);
      },
    });
    this.subscriptions.push(subscription);
  }

  onPageChange(page: number): void {
    this.onSearch(this.filter, page);
  }

  onClean() {
    this.form.reset();
    this.onSearch();
  }

  openModal(id?: number) {
    if (this.documentTypeNewEditModal) {
      this.documentTypeNewEditModal.openModal(id, () => {
        this.onSearch();
      });
    }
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
          this.#documentTypeService.delete(id).subscribe({
            next: (response) => {
              if (response.isValid) {
                this.#globalNotification.openAlert(response);
                this.onSearch();
              } else {
                this.#globalNotification.openAlert(response);
              }
            },
            error: (response) => {
              this.#globalNotification.openToastAlert('Error al eliminar', response, 'danger');
            },
          });
        }
      });
  }
}
