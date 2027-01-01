---
name: search-page-states
description: >
  Migra una pantalla de búsqueda/listado (extends BaseSearchComponent) al header
  compartido (app-page-header) y a los estados de tabla (app-error-state con hasError
  signal, app-empty-state). Trigger: al migrar un módulo CRUD de factulink-front a
  page-header/error-state/empty-state, al revisar un PR que toca esos templates, o cuando
  alguien pregunte qué módulos faltan por migrar.
license: Apache-2.0
metadata:
  author: hearly
  version: "1.0"
---

## When to Use

- La pantalla extiende `BaseSearchComponent` y tiene una tabla con paginador.
- Tiene UN solo botón de acción en el header ("Nuevo ...").
- Quieres que un error de carga muestre un estado con "Reintentar", no una tabla vacía engañosa.

## Cuándo NO migrar

- **Headers con DOS botones** (ej. `products`): `app-page-header` solo soporta un
  `actionLabel`. Ahí se conserva el `<h4>` y la fila de botones propia. Migrar solo los
  estados de tabla sí es válido (products ya lo hace), pero no el header.
- Header con toggle de vista (Cards/Tabla) + acción, como `almacen`: el header queda igual,
  pero los estados de error/vacío sí se migran en CADA vista.
- Páginas de flujo con PESTAÑAS ("Nueva Compra", "Nuevo Movimiento", "Nueva Venta", "Nueva
  Guía"): la acción es una pestaña, no un botón de cabecera. Ejemplos: `purchase-main`,
  `movimiento-main`, `sales-main`, `shipping-guide-main`. No encajan en `app-page-header`.
- Reportes con filtros obligatorios y sin acción CRUD, como `kardex-report`.
- Pantallas sin tabla (formularios, dashboards).
- Pantallas cuyo `.ts` o `.html` aún no se ha revisado: leer antes de migrar.

## Critical Patterns

### 1. Header: el icono se proyecta con el atributo `icon`

```html
<app-page-header [title]="title" actionLabel="Nuevo Registro" (action)="openModal()">
  <svg icon cIcon name="cilPlus"></svg>
</app-page-header>
```

El `<h4>` y el `<c-row>` anteriores se BORRAN. El `icon` sin el atributo `icon` no se renderiza.

**La etiqueta es SIEMPRE genérica: `actionLabel="Nuevo Registro"`.** No usar nombres por
entidad ("Nueva Marca", "Nuevo Cliente"). Es la convención del proyecto: el título de la
página ya dice de qué entidad se trata. Si al migrar encuentras otra etiqueta, cámbiala.

### 2. TS: tres imports, una señal, y la rama de error en `onSearch`

```ts
import { signal } from '@angular/core';
import { PageHeaderComponent } from '@shared/components/page-header';
import { ErrorStateComponent } from '@shared/components/error-state';
import { EmptyStateComponent } from '@shared/components/empty-state';

// en imports: [] del @Component
PageHeaderComponent, ErrorStateComponent, EmptyStateComponent,

// en la clase
public hasError = signal(false);

// en onSearch
next: (response) => {
  if (response.isValid) {
    this.hasError.set(false);
    this.items = response.data.items || [];
    this.total = response.data.total;
  } else {
    this.hasError.set(true);
    this.#globalNotification.openAlert(response);
  }
},
error: (response) => {
  this.hasError.set(true);
  this.#globalNotification.openToastAlert('Error al buscar', response, 'danger');
},
```

Ojo: si el módulo no tenía rama `else`, agregarla cambia el comportamiento (antes el
error de validación era silencioso). Es intencional: el usuario debe enterarse. Dilo en
el commit.

### 3. Tabla: `hasError` > filas > vacío, en ese orden

```html
<tbody>
  @if (hasError()) {
    <tr>
      <td colspan="3">
        <app-error-state (retry)="onSearch()"></app-error-state>
      </td>
    </tr>
  } @else if (items.length > 0) {
    @for (item of items; track $index) {
      <!-- filas existentes, sin cambios -->
    }
  } @else {
    <tr>
      <td colspan="3">
        <app-empty-state message="No se encontraron ..."></app-empty-state>
      </td>
    </tr>
  }
</tbody>
```

- `colspan` = número de `<th>` de esa tabla. No lo copies de otro módulo: brand tiene 3,
  no 4 (el original tenía 4 y estaba mal).
- El `message` del empty-state se conserva del texto que ya tenía el módulo.

### 4. NO reindentar el archivo

El commit `4e3a1ea` (category) cambió 164 líneas porque pasó el HTML de 2 a 4 espacios.
Eso esconde el cambio real. Regla: **edita solo el bloque del header y el `<tbody>`**,
con la indentación que ya tiene el archivo. Si el archivo usa 2 espacios, se queda en 2.

### 5. Verificación de que el diff es mínimo

`git diff --stat` debe mostrar solo las líneas del header, los imports, la señal, el
`onSearch` y el `<tbody>`. Si el diff toca el resto del template, paraste.

## Checklist

- [ ] El módulo tiene UN solo botón de acción en el header (si tiene dos, no migrar el header).
- [ ] `actionLabel="Nuevo Registro"` (genérico, nunca el nombre de la entidad).
- [ ] Imports agregados (page-header, error-state, empty-state) en `imports: []`.
- [ ] `hasError = signal(false)` y activado en `else` y en `error`.
- [ ] `<tbody>` con la cadena `@if hasError / @else if rows / @else empty`.
- [ ] `colspan` igual al número de columnas.
- [ ] Indentación del archivo sin cambios fuera del bloque migrado.
- [ ] Spec: casos de respuesta inválida, error de red, recuperación y DOM (ver abajo).
- [ ] `colspan` = número de `<th>` del `thead` (cuéntalos en el archivo; no asumas). Varias
      filas vacías venían mal: rol (3 vs 2), sucursal (4 vs 3), series (6 vs 7).
- [ ] Antes de crear un spec, lista el DIRECTORIO del módulo (`ls <dir>`). No derives el nombre
      del spec con `${archivo%.*}`: en `organization.page.ts` eso da `organization.spec.ts`
      y el spec real (`organization.page.spec.ts`) quedó oculto. Si existe, EXTIÉNDELO con
      Edit; no lo reemplaces con Write sin leerlo.
- [ ] Antes de usar `this.#globalNotification` en la rama de error, confirma con
      `grep -n "#globalNotification = inject" <archivo>` que ya esté inyectada. Si no está,
      agrégala UNA vez. En `document` la inyección ya existía más abajo en la clase y al
      agregarla de nuevo el build falló con "has already been declared": lee el archivo
      completo (o con `grep`) antes de insertar.
- [ ] Al cambiar un bloque de template, revisa que no quede un cierre huérfano (`</c-row>`
      del header viejo). Pasó en `payment-method` y el build lo marcó como NG5002.

## Spec: casos mínimos

Usa `angular-testing` para escribir los casos. Los cuatro que todo módulo migrado debe tener:

```ts
it('should flag hasError when the response is invalid', () => { /* of({ isValid: false }) */ });
it('should flag hasError when the request fails', () => { /* throwError */ });
it('should clear hasError when a later search succeeds', () => { /* error -> ok */ });
it('should render app-error-state instead of rows', () => {
  // fixture.detectChanges(); el.querySelector('app-error-state') not null
});
```

## Commands

```bash
# build: valida templates con strictTemplates
npx ng build

# lint (ver nota)
npx eslint src/app/<modulo> --ext .ts,.html

# tests de UN spec (ver nota)
npx ng test --watch=false --include='src/app/<modulo>/pages/<modulo>/<archivo>.spec.ts'
```

**Notas sobre verificación (estado actual del repo, 2027-01-01):**

- `ng test --include` NO aísla el spec: el compilador de Karma revisa todo `src/`. Hoy
  falla por specs ajenos: `currency.page.spec.ts`, `products/core/mappers/product.mapper.spec.ts`
  y `document-type.page.spec.ts` (imports a archivos que no existen o tipos desactualizados).
  Antes de culpar tu cambio, corre `git status` y confirma que esos archivos no los tocaste.
- Si el test global no corre, verifica con `npx tsc -p <tsconfig temporal>` apuntando al
  spec del módulo (con `typeRoots` hacia `node_modules/@types`) y con `npx ng build`.
- `eslint` con `parserOptions.project` falla si el archivo no está en el tsconfig de la
  config de lint; un error de "file was not found in any of the provided project(s)" es
  de configuración, no de tu código.

## Resources

- **Referencia (módulos ya migrados)**: `src/app/brand/pages/brand/` (canónico, indentación 2),
  `src/app/customer/pages/customer.page.ts` (template inline), `src/app/supplier/pages/supplier.page.ts`.
- **Componentes compartidos**: `src/app/shared/components/page-header/`,
  `src/app/shared/components/error-state/`, `src/app/shared/components/empty-state/`.
- **Módulo con dos botones (excluido)**: `src/app/products/pages/products/`.
- **Commit de referencia con lecciones**: `4e3a1ea` (category) — el churn de indentación.
