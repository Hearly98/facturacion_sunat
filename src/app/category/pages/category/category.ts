import { Component, Inject, inject, OnInit, signal, ViewChild, ViewContainerRef } from '@angular/core';
import {
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  ColComponent,
  RowComponent,
  TableDirective,
} from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { CategoryService } from '../../core/services/category.service';
import { TypedFormGroup } from '../../../shared/types/types-form';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { buildCategoryFilterForm, categoryFilterSort, categoryMapFilterParams } from '../../helpers';
import { CategoryFilterForm } from '../../core/types';
import { BaseSearchComponent } from '../../../shared/base/search-base.component';
import { MODULES } from '../../../core/config/permissions/modules';
import { PageParamsModel } from '../../../shared/models/query/page-params.model';
import { CategoryNewEditModal } from '../../components/category-new-edit-modal/category-new-edit-modal';
import { PaginatorComponent } from '../../../shared/components/paginator/paginator.component';
import { Category } from '../../core/models';
import { ConfirmService } from '@shared/confirm-modal/core/services/confirm-modal.service';
import { GlobalNotification } from '@shared/alerts/global-notification/global-notification';
import { PageHeaderComponent } from '@shared/components/page-header';
import { ErrorStateComponent } from '@shared/components/error-state';
import { EmptyStateComponent } from '@shared/components/empty-state';

@Component({
  selector: 'app-category',
  imports: [
    RowComponent,
    ColComponent,
    CardComponent,
    CardBodyComponent,
    IconDirective,
    ButtonDirective,
    TableDirective,
    ReactiveFormsModule,
    CategoryNewEditModal,
    PaginatorComponent,
    PageHeaderComponent,
    ErrorStateComponent,
    EmptyStateComponent
  ],
  templateUrl: './category.html',
  styleUrl: './category.scss',
})
export class CategoryPage extends BaseSearchComponent implements OnInit {
  @ViewChild('categoryNewEditModal') categoryNewEditModal!: CategoryNewEditModal;
  public form!: TypedFormGroup<CategoryFilterForm>;
  readonly #confirmService = inject(ConfirmService);
  readonly #formBuilder = inject(FormBuilder);
  public title = 'Categorias';
  readonly #categoryService = inject(CategoryService);
  readonly #globalNotification = inject(GlobalNotification);
  public categories: Category[] = [];
  public hasError = signal(false);
  constructor(@Inject(ViewContainerRef) viewContainerRef: ViewContainerRef) {
    super(MODULES.MARCA, viewContainerRef);
  }

  ngOnInit(): void {
    this.createForm();
    this.onSearch();
  }

  createForm() {
    this.form = this.#formBuilder.group(buildCategoryFilterForm());
  }

  onSearch(filter = null, page = 1) {
    const sort = categoryFilterSort();
    const filterToUse = filter ?? categoryMapFilterParams(this.form.value);
    const pageSize = 10;
    const pageParams = new PageParamsModel(page, pageSize);
    this.updateFilter(filterToUse);
    this.updateSort(sort);
    this.updatePage(pageParams);
    const params = this.getPageParams();
    const subscription = this.#categoryService.search(params).subscribe({
      next: (response) => {
        if (response.isValid) {
          this.hasError.set(false);
          this.total = response.data.total;
          this.categories = response.data.items;
        } else {
          this.hasError.set(true);
          this.#globalNotification.openAlert(response);
        }
      },
      error: (response) => {
        this.hasError.set(true);
        this.#globalNotification.openToastAlert('Error al buscar', response, 'danger');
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
    if (this.categoryNewEditModal) {
      this.categoryNewEditModal.openModal(id, () => {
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
          this.#categoryService.delete(id).subscribe({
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
