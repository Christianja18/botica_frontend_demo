import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';

import { appSettings } from '../../config/app.settings';
import {
  AuthApiResponse,
  BackupType,
  BestSellingProduct,
  BoletaDTO,
  CategoriaDTO,
  ClienteDTO,
  CrudResourceKey,
  DatabaseBackupResult,
  DetallePedidoDTO,
  ExpiringProduct,
  InventarioDTO,
  InventoryAlert,
  MonthlyMetric,
  PageResponse,
  PedidoDTO,
  PedidoEstado,
  PeriodSummary,
  ProductoDTO,
  ProveedorDTO,
  ReporteDTO,
  ReportPeriodGrouping,
  RolDTO,
  UsuarioDTO,
} from '../../models';

type DemoPayload = Record<string, unknown>;

interface DemoUserRecord extends UsuarioDTO {
  passwordHash: string;
}

interface DemoPedidoRecord {
  idPedido: number;
  idCliente: number | null;
  idUsuario: number;
  fechaPedido: string;
  total: number;
  estado: PedidoEstado;
}

interface DemoDetallePedidoRecord {
  idDetalle: number;
  idPedido: number;
  idProducto: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

interface DemoBoletaRecord {
  idBoleta: number;
  numeroBoleta: string;
  idPedido: number;
  fechaEmision: string;
  total: number;
  igv: number;
  datosCliente: string | null;
  datosEmpleado: string | null;
  impresa: boolean;
}

interface DemoBackupRecord extends DatabaseBackupResult {
  createdAt: string;
}

interface DemoState {
  roles: RolDTO[];
  usuarios: DemoUserRecord[];
  clientes: ClienteDTO[];
  categorias: CategoriaDTO[];
  proveedores: ProveedorDTO[];
  productos: ProductoDTO[];
  inventario: InventarioDTO[];
  pedidos: DemoPedidoRecord[];
  detallesPedido: DemoDetallePedidoRecord[];
  boletas: DemoBoletaRecord[];
  reportes: ReporteDTO[];
  backups: DemoBackupRecord[];
}

const ID_KEYS: Record<CrudResourceKey, string> = {
  usuarios: 'idUsuario',
  roles: 'idRol',
  clientes: 'idCliente',
  categorias: 'idCategoria',
  proveedores: 'idProveedor',
  productos: 'idProducto',
  inventario: 'idInventario',
  pedidos: 'idPedido',
  'detalles-pedido': 'idDetalle',
  boletas: 'idBoleta',
  reportes: 'idReporte',
};

const RESOURCE_PATHS = new Set<CrudResourceKey>([
  'usuarios',
  'roles',
  'clientes',
  'categorias',
  'proveedores',
  'productos',
  'inventario',
  'pedidos',
  'detalles-pedido',
  'boletas',
  'reportes',
]);

@Injectable({
  providedIn: 'root',
})
export class DemoApiStore {
  private readonly document = inject(DOCUMENT);
  private readonly storage = this.document.defaultView?.sessionStorage ?? null;
  private state: DemoState | null = null;

  handle(request: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
    const normalizedBase = appSettings.apiBaseUrl.replace(/\/$/, '');
    const path = request.url.replace(normalizedBase, '').replace(/^\/+/, '');
    const [resource = '', action = '', extra = ''] = path.split('/');

    if (resource === 'auth' && action === 'login' && request.method === 'POST') {
      return this.handleLogin(request.body as DemoPayload | null);
    }

    if (resource === 'auth' && action === 'logout' && request.method === 'POST') {
      return this.ok({ success: true });
    }

    const authError = this.ensureAuthorized(request);
    if (authError) {
      return authError;
    }

    if (resource === 'backups' && request.method === 'POST') {
      return this.handleBackup(action as BackupType);
    }

    if (resource === 'pedidos' && action === 'estado' && request.method === 'GET') {
      return this.ok(this.listPedidosByEstado(extra as PedidoEstado));
    }

    if (resource === 'productos' && action === 'search' && request.method === 'GET') {
      return this.ok(this.searchProductos(request.params.get('nombre') ?? ''));
    }

    if (resource === 'productos' && action === 'codigo-barras' && request.method === 'GET') {
      return this.handleProductoByCodigo(extra);
    }

    if (resource === 'reportes') {
      if (action === 'generar' && extra === 'ventas' && request.method === 'POST') {
        return this.handleGenerateSalesReport(request);
      }

      if (action === 'generar' && extra === 'inventario' && request.method === 'POST') {
        return this.handleGenerateInventoryReport(request);
      }

      if (action === 'ventas-resumen' && request.method === 'GET') {
        return this.ok(this.buildVentasResumen(request));
      }

      if (action === 'ganancias-resumen' && request.method === 'GET') {
        return this.ok(this.buildGananciasResumen(request));
      }

      if (action === 'inventario-bajo' && request.method === 'GET') {
        return this.ok(this.buildInventarioBajo());
      }

      if (action === 'productos-por-vencer' && request.method === 'GET') {
        return this.ok(this.buildProductosPorVencer());
      }

      if (action === 'productos-vencidos' && request.method === 'GET') {
        return this.ok(this.buildProductosVencidos());
      }

      if (action === 'productos-mas-vendidos' && request.method === 'GET') {
        return this.ok(this.buildProductosMasVendidos());
      }
    }

    if (RESOURCE_PATHS.has(resource as CrudResourceKey)) {
      const resourceKey = resource as CrudResourceKey;

      if (action === 'exportar' && request.method === 'GET') {
        return this.handleExport(resourceKey, extra as 'csv' | 'excel');
      }

      if (action === 'importar' && request.method === 'POST') {
        return this.ok({
          recurso: resourceKey,
          formato: extra || 'excel',
          totalFilas: 0,
          insertados: 0,
          actualizados: 0,
          fallidos: 0,
          errores: [],
        });
      }

      if (action === 'paginado' && request.method === 'GET') {
        return this.ok(this.listPage(resourceKey, request));
      }

      if (!action && request.method === 'GET') {
        return this.ok(this.listResource(resourceKey));
      }

      if (!action && request.method === 'POST') {
        return this.ok(this.createResource(resourceKey, (request.body as DemoPayload | null) ?? {}), 201);
      }

      if (action && request.method === 'PUT') {
        return this.ok(this.updateResource(resourceKey, Number(action), (request.body as DemoPayload | null) ?? {}));
      }

      if (action && request.method === 'DELETE') {
        this.deleteResource(resourceKey, Number(action));
        return this.ok(null);
      }
    }

    return this.fail(404, 'El modo demo no reconoce la operacion solicitada.');
  }

  private handleLogin(body: DemoPayload | null): Observable<HttpResponse<unknown>> {
    const email = String(body?.['email'] ?? '').trim().toLowerCase();
    const password = String(body?.['password'] ?? '');
    const state = this.getState();
    const user = state.usuarios.find(
      (item) => item.email.trim().toLowerCase() === email && item.passwordHash === password && item.activo,
    );

    if (!user) {
      return this.fail(401, 'Credenciales demo no validas.');
    }

    const role = state.roles.find((item) => item.idRol === user.idRol);
    const expiresAt = this.formatSessionExpiration(new Date(Date.now() + 1000 * 60 * 60 * 8));
    const response: AuthApiResponse = {
      token: `demo-token-${user.idUsuario}-${Date.now()}`,
      tokenType: 'Bearer',
      expiresAt,
      usuario: {
        idUsuario: user.idUsuario ?? 0,
        nombre: user.nombre,
        apellido: user.apellido,
        nombreCompleto: `${user.nombre} ${user.apellido}`.trim(),
        email: user.email,
        activo: user.activo,
        idRol: user.idRol,
        rolNombre: role?.nombre ?? 'Rol demo',
        puedeVender: Boolean(role?.puedeVender),
        puedeAdministrarInventario: Boolean(role?.puedeAdministrarInventario),
        puedeVerReportes: Boolean(role?.puedeVerReportes),
        puedeAdministrarUsuarios: Boolean(role?.puedeAdministrarUsuarios),
      },
    };

    return this.ok(response);
  }

  private handleBackup(type: BackupType): Observable<HttpResponse<unknown>> {
    if (type !== 'completo' && type !== 'inserts') {
      return this.fail(400, 'Tipo de backup demo no valido.');
    }

    const time = new Date();
    const stamp = this.fileStamp(time);
    const fileName =
      type === 'completo'
        ? `botica_db-full-demo-${stamp}.sql`
        : `botica_db-inserts-demo-${stamp}.sql`;
    const result: DemoBackupRecord = {
      tipo: type,
      fileName,
      absolutePath: `C:\\copia\\${fileName}`,
      sizeBytes: type === 'completo' ? 28672 : 10496,
      message: 'Backup demo generado correctamente en C:\\copia',
      createdAt: time.toISOString(),
    };

    this.mutateState((state) => {
      state.backups.unshift(result);
      state.backups = state.backups.slice(0, 20);
    });

    return this.ok(result);
  }

  private handleProductoByCodigo(codigoBarras: string): Observable<HttpResponse<unknown>> {
    const producto = this.getState().productos.find((item) => item.codigoBarras === decodeURIComponent(codigoBarras));
    if (!producto) {
      return this.fail(404, 'Producto demo no encontrado.');
    }

    return this.ok(this.clone(producto));
  }

  private handleGenerateSalesReport(request: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
    const fechaInicio = String(request.params.get('fechaInicio') ?? '').trim();
    const fechaFin = String(request.params.get('fechaFin') ?? '').trim();
    const idUsuario = Number(request.params.get('idUsuario') ?? 0);

    if (!fechaInicio || !fechaFin || !idUsuario) {
      return this.fail(400, 'Completa el rango y el usuario para el reporte de ventas.');
    }

    const state = this.getState();
    const user = state.usuarios.find((item) => item.idUsuario === idUsuario);
    if (!user) {
      return this.fail(404, 'Usuario demo no encontrado.');
    }

    const from = this.parseApiDate(fechaInicio);
    const to = this.parseApiDate(fechaFin, true);
    if (!from || !to || from.getTime() > to.getTime()) {
      return this.fail(400, 'El rango de fechas demo no es valido.');
    }

    const orders = this.completedOrders()
      .map((pedido) => this.buildPedidoDto(pedido))
      .filter((pedido) => {
        const orderDate = pedido.fechaPedido ? new Date(pedido.fechaPedido) : null;
        if (!orderDate || Number.isNaN(orderDate.getTime())) {
          return false;
        }

        return orderDate.getTime() >= from.getTime() && orderDate.getTime() <= to.getTime();
      });

    const report = this.createReport({
      tipoReporte: 'ventas',
      generadoPor: idUsuario,
      fechaInicio: this.displayApiDate(fechaInicio),
      fechaFin: this.displayApiDate(fechaFin),
      datos: JSON.stringify({
        ventas: orders,
        total: orders.reduce((sum, item) => sum + Number(item.total ?? 0), 0),
      }),
    });

    return this.ok(report, 201);
  }

  private handleGenerateInventoryReport(request: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
    const idUsuario = Number(request.params.get('idUsuario') ?? 0);
    const user = this.getState().usuarios.find((item) => item.idUsuario === idUsuario);
    if (!user) {
      return this.fail(404, 'Usuario demo no encontrado.');
    }

    const inventoryAlerts = this.buildInventarioBajo();
    const report = this.createReport({
      tipoReporte: 'inventario',
      generadoPor: idUsuario,
      fechaInicio: null,
      fechaFin: null,
      datos: JSON.stringify({
        inventario_bajo: inventoryAlerts,
      }),
    });

    return this.ok(report, 201);
  }

  private handleExport(
    resource: CrudResourceKey,
    format: 'csv' | 'excel',
  ): Observable<HttpResponse<unknown>> {
    const items = this.listResource(resource);
    const fileStamp = this.fileStamp(new Date());
    const extension = format === 'csv' ? 'csv' : 'xlsx';
    const fileName = `${resource}-demo-${fileStamp}.${extension}`;
    const content = this.buildExportContent(items);
    const type =
      format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blob = new Blob([content], { type });
    const headers = new HttpHeaders({
      'content-disposition': `attachment; filename="${fileName}"`,
    });

    return this.ok(blob, 200, headers);
  }

  private buildVentasResumen(request: HttpRequest<unknown>): PeriodSummary[] {
    const agrupacion = (request.params.get('agrupacion') ?? 'mes') as ReportPeriodGrouping;
    const yearParam = request.params.get('year');
    const year = yearParam ? Number(yearParam) : undefined;
    return this.buildOrderSummaries(agrupacion, year, 'ventas');
  }

  private buildGananciasResumen(request: HttpRequest<unknown>): PeriodSummary[] {
    const agrupacion = (request.params.get('agrupacion') ?? 'mes') as ReportPeriodGrouping;
    const yearParam = request.params.get('year');
    const year = yearParam ? Number(yearParam) : undefined;
    return this.buildOrderSummaries(agrupacion, year, 'ganancias');
  }

  private buildInventarioBajo(): InventoryAlert[] {
    const state = this.getState();
    return state.inventario
      .filter((item) => Number(item.stockActual ?? 0) <= Number(item.stockMinimo ?? 0))
      .map((item) => {
        const product = state.productos.find((producto) => producto.idProducto === item.idProducto);
        return {
          nombre: product?.nombre ?? `Producto #${item.idProducto}`,
          stockActual: Number(item.stockActual ?? 0),
          stock_actual: Number(item.stockActual ?? 0),
          stockMinimo: Number(item.stockMinimo ?? 0),
          stock_minimo: Number(item.stockMinimo ?? 0),
        };
      })
      .sort((left, right) => Number(left.stockActual ?? 0) - Number(right.stockActual ?? 0));
  }

  private buildProductosPorVencer(): ExpiringProduct[] {
    const today = this.startOfDay(new Date());
    const limit = new Date(today);
    limit.setDate(limit.getDate() + 30);

    return this.getState().productos
      .filter((item) => {
        const expiration = this.parseProductDate(item.fechaVencimiento);
        if (!expiration) {
          return false;
        }

        return expiration.getTime() >= today.getTime() && expiration.getTime() <= limit.getTime();
      })
      .map((item) => {
        const expiration = this.parseProductDate(item.fechaVencimiento)!;
        const days = Math.ceil((expiration.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return {
          nombre: item.nombre,
          fechaVencimiento: item.fechaVencimiento ?? undefined,
          fecha_vencimiento: item.fechaVencimiento ?? undefined,
          diasParaVencer: days,
          dias_para_vencer: days,
        };
      })
      .sort((left, right) => Number(left.diasParaVencer ?? 0) - Number(right.diasParaVencer ?? 0));
  }

  private buildProductosVencidos(): ExpiringProduct[] {
    const today = this.startOfDay(new Date());
    return this.getState().productos
      .filter((item) => {
        const expiration = this.parseProductDate(item.fechaVencimiento);
        return Boolean(expiration && expiration.getTime() < today.getTime());
      })
      .map((item) => {
        const expiration = this.parseProductDate(item.fechaVencimiento)!;
        const days = Math.ceil((today.getTime() - expiration.getTime()) / (1000 * 60 * 60 * 24));
        return {
          nombre: item.nombre,
          fechaVencimiento: item.fechaVencimiento ?? undefined,
          fecha_vencimiento: item.fechaVencimiento ?? undefined,
          diasParaVencer: -days,
          dias_para_vencer: -days,
        };
      })
      .sort((left, right) => Number(left.diasParaVencer ?? 0) - Number(right.diasParaVencer ?? 0));
  }

  private buildProductosMasVendidos(): BestSellingProduct[] {
    const state = this.getState();
    const metrics = new Map<number, { quantity: number; total: number }>();

    for (const pedido of this.completedOrders()) {
      for (const detail of this.detailsForPedido(pedido.idPedido)) {
        const current = metrics.get(detail.idProducto) ?? { quantity: 0, total: 0 };
        current.quantity += Number(detail.cantidad ?? 0);
        current.total += Number(detail.subtotal ?? 0);
        metrics.set(detail.idProducto, current);
      }
    }

    return Array.from(metrics.entries())
      .map(([idProducto, values]) => {
        const product = state.productos.find((item) => item.idProducto === idProducto);
        return {
          idProducto,
          id_producto: idProducto,
          codigoBarras: product?.codigoBarras ?? '',
          codigo_barras: product?.codigoBarras ?? '',
          nombre: product?.nombre ?? `Producto #${idProducto}`,
          idCategoria: product?.idCategoria ?? undefined,
          id_categoria: product?.idCategoria ?? undefined,
          categoria: this.categoryName(product?.idCategoria),
          cantidadVendida: values.quantity,
          cantidad_vendida: values.quantity,
          totalVendido: this.roundCurrency(values.total),
          total_vendido: this.roundCurrency(values.total),
        } satisfies BestSellingProduct;
      })
      .sort((left, right) => Number(right.cantidadVendida ?? 0) - Number(left.cantidadVendida ?? 0))
      .slice(0, 8);
  }

  private listPedidosByEstado(estado: PedidoEstado): PedidoDTO[] {
    return this.listResource('pedidos')
      .filter((item) => (item as PedidoDTO).estado === estado)
      .map((item) => this.clone(item as PedidoDTO));
  }

  private searchProductos(term: string): ProductoDTO[] {
    const normalizedTerm = term.trim().toLowerCase();
    return this.getState().productos
      .filter((item) => {
        if (!normalizedTerm) {
          return true;
        }

        return [item.nombre, item.codigoBarras, item.descripcion]
          .some((value) => String(value ?? '').toLowerCase().includes(normalizedTerm));
      })
      .map((item) => this.clone(item));
  }

  private listPage(resource: CrudResourceKey, request: HttpRequest<unknown>): PageResponse<unknown> {
    const page = Math.max(0, Number(request.params.get('page') ?? 0));
    const size = Math.max(1, Number(request.params.get('size') ?? 5));
    const sortBy = request.params.get('sortBy') ?? ID_KEYS[resource];
    const direction = request.params.get('direction') === 'desc' ? 'desc' : 'asc';
    const items = this.sortItems(this.listResource(resource), sortBy, direction);
    const totalElements = items.length;
    const totalPages = Math.max(Math.ceil(totalElements / size), 1);
    const safePage = Math.min(page, totalPages - 1);
    const start = safePage * size;
    const content = items.slice(start, start + size);

    return {
      content,
      page: safePage,
      size,
      totalElements,
      totalPages,
      first: safePage === 0,
      last: safePage + 1 >= totalPages,
      empty: totalElements === 0,
    };
  }

  private listResource(resource: CrudResourceKey): unknown[] {
    const state = this.getState();

    switch (resource) {
      case 'roles':
        return state.roles.map((item) => this.clone(item));
      case 'usuarios':
        return state.usuarios.map(({ passwordHash, ...user }) => ({
          ...this.clone(user),
          passwordHash: '',
        }));
      case 'clientes':
        return state.clientes.map((item) => this.clone(item));
      case 'categorias':
        return state.categorias.map((item) => this.clone(item));
      case 'proveedores':
        return state.proveedores.map((item) => this.clone(item));
      case 'productos':
        return state.productos.map((item) => this.clone(item));
      case 'inventario':
        return state.inventario.map((item) => this.clone(item));
      case 'pedidos':
        return state.pedidos.map((item) => this.buildPedidoDto(item));
      case 'detalles-pedido':
        return state.detallesPedido.map((item) => this.buildDetalleDto(item));
      case 'boletas':
        return state.boletas.map((item) => this.buildBoletaDto(item));
      case 'reportes':
        return state.reportes.map((item) => this.clone(item));
      default:
        return [];
    }
  }

  private createResource(resource: CrudResourceKey, payload: DemoPayload): unknown {
    switch (resource) {
      case 'roles':
        return this.createRole(payload);
      case 'usuarios':
        return this.createUser(payload);
      case 'clientes':
        return this.createSimpleResource('clientes', payload);
      case 'categorias':
        return this.createSimpleResource('categorias', payload);
      case 'proveedores':
        return this.createSimpleResource('proveedores', payload);
      case 'productos':
        return this.createProducto(payload);
      case 'inventario':
        return this.createInventario(payload);
      case 'pedidos':
        return this.createPedido(payload);
      case 'detalles-pedido':
        return this.createDetallePedido(payload);
      case 'boletas':
        return this.createBoleta(payload);
      case 'reportes':
        return this.createReport({
          tipoReporte: String(payload['tipoReporte'] ?? 'demo'),
          generadoPor: Number(payload['generadoPor'] ?? 1),
          fechaInicio: this.stringOrNull(payload['fechaInicio']),
          fechaFin: this.stringOrNull(payload['fechaFin']),
          datos: this.stringOrNull(payload['datos']),
        });
      default:
        throw new Error('Recurso demo no soportado.');
    }
  }

  private updateResource(resource: CrudResourceKey, id: number, payload: DemoPayload): unknown {
    switch (resource) {
      case 'roles':
        return this.updateRole(id, payload);
      case 'usuarios':
        return this.updateUser(id, payload);
      case 'clientes':
        return this.updateSimpleResource('clientes', id, payload);
      case 'categorias':
        return this.updateSimpleResource('categorias', id, payload);
      case 'proveedores':
        return this.updateSimpleResource('proveedores', id, payload);
      case 'productos':
        return this.updateProducto(id, payload);
      case 'inventario':
        return this.updateInventario(id, payload);
      case 'pedidos':
        return this.updatePedido(id, payload);
      case 'detalles-pedido':
        return this.updateDetallePedido(id, payload);
      case 'boletas':
        return this.updateBoleta(id, payload);
      case 'reportes':
        return this.updateReporte(id, payload);
      default:
        throw new Error('Recurso demo no soportado.');
    }
  }

  private deleteResource(resource: CrudResourceKey, id: number): void {
    switch (resource) {
      case 'roles':
        this.deleteRole(id);
        return;
      case 'usuarios':
        this.deleteUser(id);
        return;
      case 'clientes':
        this.deleteSimpleResource('clientes', id);
        return;
      case 'categorias':
        this.deleteSimpleResource('categorias', id);
        return;
      case 'proveedores':
        this.deleteSimpleResource('proveedores', id);
        return;
      case 'productos':
        this.deleteProducto(id);
        return;
      case 'inventario':
        this.deleteInventario(id);
        return;
      case 'pedidos':
        this.deletePedido(id);
        return;
      case 'detalles-pedido':
        this.deleteDetallePedido(id);
        return;
      case 'boletas':
        this.deleteBoleta(id);
        return;
      case 'reportes':
        this.deleteReporte(id);
        return;
      default:
        return;
    }
  }

  private createRole(payload: DemoPayload): RolDTO {
    const role: RolDTO = {
      idRol: this.nextId('roles'),
      nombre: String(payload['nombre'] ?? 'Rol demo'),
      descripcion: this.stringOrNull(payload['descripcion']),
      activo: Boolean(payload['activo']),
      puedeVender: Boolean(payload['puedeVender']),
      puedeAdministrarInventario: Boolean(payload['puedeAdministrarInventario']),
      puedeVerReportes: Boolean(payload['puedeVerReportes']),
      puedeAdministrarUsuarios: Boolean(payload['puedeAdministrarUsuarios']),
      fechaCreacion: new Date().toISOString(),
    };

    this.mutateState((state) => {
      state.roles.push(role);
    });

    return this.clone(role);
  }

  private updateRole(id: number, payload: DemoPayload): RolDTO {
    return this.updateCollectionItem('roles', id, (role) => {
      role.nombre = String(payload['nombre'] ?? role.nombre);
      role.descripcion = this.stringOrNull(payload['descripcion']) ?? role.descripcion ?? null;
      role.activo = Boolean(payload['activo']);
      role.puedeVender = Boolean(payload['puedeVender']);
      role.puedeAdministrarInventario = Boolean(payload['puedeAdministrarInventario']);
      role.puedeVerReportes = Boolean(payload['puedeVerReportes']);
      role.puedeAdministrarUsuarios = Boolean(payload['puedeAdministrarUsuarios']);
      return this.clone(role);
    });
  }

  private deleteRole(id: number): void {
    const state = this.getState();
    if (state.usuarios.some((item) => item.idRol === id)) {
      throw this.httpError(409, 'El rol demo esta en uso por usuarios.');
    }

    this.removeCollectionItem('roles', id);
  }

  private createUser(payload: DemoPayload): UsuarioDTO {
    const email = String(payload['email'] ?? '').trim().toLowerCase();
    const state = this.getState();
    if (state.usuarios.some((item) => item.email.trim().toLowerCase() === email)) {
      throw this.httpError(409, 'Ya existe un usuario demo con ese correo.');
    }

    const roleId = Number(payload['idRol'] ?? 0);
    if (!state.roles.some((item) => item.idRol === roleId)) {
      throw this.httpError(404, 'El rol demo seleccionado no existe.');
    }

    const user: DemoUserRecord = {
      idUsuario: this.nextId('usuarios'),
      nombre: String(payload['nombre'] ?? ''),
      apellido: String(payload['apellido'] ?? ''),
      email,
      passwordHash: String(payload['passwordHash'] ?? 'Demo2026'),
      activo: payload['activo'] === undefined ? true : Boolean(payload['activo']),
      idRol: roleId,
      fechaCreacion: new Date().toISOString(),
    };

    this.mutateState((draft) => {
      draft.usuarios.push(user);
    });

    return this.publicUser(user);
  }

  private updateUser(id: number, payload: DemoPayload): UsuarioDTO {
    return this.updateCollectionItem('usuarios', id, (user) => {
      const state = this.getState();
      const email = String(payload['email'] ?? user.email).trim().toLowerCase();
      if (state.usuarios.some((item) => item.idUsuario !== id && item.email.trim().toLowerCase() === email)) {
        throw this.httpError(409, 'Ya existe un usuario demo con ese correo.');
      }

      const roleId = Number(payload['idRol'] ?? user.idRol);
      if (!state.roles.some((item) => item.idRol === roleId)) {
        throw this.httpError(404, 'El rol demo seleccionado no existe.');
      }

      user.nombre = String(payload['nombre'] ?? user.nombre);
      user.apellido = String(payload['apellido'] ?? user.apellido);
      user.email = email;
      user.idRol = roleId;
      user.activo = Boolean(payload['activo']);

      const password = String(payload['passwordHash'] ?? '').trim();
      if (password) {
        user.passwordHash = password;
      }

      return this.publicUser(user);
    });
  }

  private deleteUser(id: number): void {
    const state = this.getState();
    if (state.pedidos.some((item) => item.idUsuario === id) || state.reportes.some((item) => item.generadoPor === id)) {
      throw this.httpError(409, 'El usuario demo esta vinculado a pedidos o reportes.');
    }

    this.removeCollectionItem('usuarios', id);
  }

  private createSimpleResource<T extends 'clientes' | 'categorias' | 'proveedores'>(
    resource: T,
    payload: DemoPayload,
  ): DemoState[T][number] {
    const idKey = ID_KEYS[resource] as keyof DemoState[T][number];
    const item = {
      ...(payload as unknown as Record<string, unknown>),
      [idKey]: this.nextId(resource),
      fechaCreacion: new Date().toISOString(),
    } as unknown as DemoState[T][number];

    this.mutateState((state) => {
      (state[resource] as unknown as Array<DemoState[T][number]>).push(item);
    });

    return this.clone(item);
  }

  private updateSimpleResource<T extends 'clientes' | 'categorias' | 'proveedores'>(
    resource: T,
    id: number,
    payload: DemoPayload,
  ): DemoState[T][number] {
    return this.updateCollectionItem(resource, id, (item) => {
      Object.assign(item, payload);
      return this.clone(item);
    });
  }

  private deleteSimpleResource(resource: 'clientes' | 'categorias' | 'proveedores', id: number): void {
    const state = this.getState();

    if (resource === 'clientes' && state.pedidos.some((item) => item.idCliente === id)) {
      throw this.httpError(409, 'El cliente demo esta vinculado a pedidos.');
    }

    if (resource === 'categorias' && state.productos.some((item) => item.idCategoria === id)) {
      throw this.httpError(409, 'La categoria demo esta vinculada a productos.');
    }

    if (resource === 'proveedores' && state.productos.some((item) => item.idProveedor === id)) {
      throw this.httpError(409, 'El proveedor demo esta vinculado a productos.');
    }

    this.removeCollectionItem(resource, id);
  }

  private createProducto(payload: DemoPayload): ProductoDTO {
    const code = String(payload['codigoBarras'] ?? '').trim();
    const state = this.getState();
    if (state.productos.some((item) => item.codigoBarras === code)) {
      throw this.httpError(409, 'Ya existe un producto demo con ese codigo de barras.');
    }

    const categoryId = Number(payload['idCategoria'] ?? 0);
    const providerId = Number(payload['idProveedor'] ?? 0);
    if (!state.categorias.some((item) => item.idCategoria === categoryId)) {
      throw this.httpError(404, 'La categoria demo seleccionada no existe.');
    }
    if (!state.proveedores.some((item) => item.idProveedor === providerId)) {
      throw this.httpError(404, 'El proveedor demo seleccionado no existe.');
    }

    const product: ProductoDTO = {
      idProducto: this.nextId('productos'),
      nombre: String(payload['nombre'] ?? ''),
      codigoBarras: code,
      descripcion: this.stringOrNull(payload['descripcion']),
      precioVenta: Number(payload['precioVenta'] ?? 0),
      precioCompra: Number(payload['precioCompra'] ?? 0),
      idCategoria: categoryId,
      idProveedor: providerId,
      requiereReceta: Boolean(payload['requiereReceta']),
      fechaVencimiento: this.stringOrNull(payload['fechaVencimiento']),
      fechaCreacion: new Date().toISOString(),
    };

    this.mutateState((draft) => {
      draft.productos.push(product);
    });

    return this.clone(product);
  }

  private updateProducto(id: number, payload: DemoPayload): ProductoDTO {
    return this.updateCollectionItem('productos', id, (product) => {
      const state = this.getState();
      const nextCode = String(payload['codigoBarras'] ?? product.codigoBarras).trim();
      if (state.productos.some((item) => item.idProducto !== id && item.codigoBarras === nextCode)) {
        throw this.httpError(409, 'Ya existe un producto demo con ese codigo de barras.');
      }

      product.nombre = String(payload['nombre'] ?? product.nombre);
      product.codigoBarras = nextCode;
      product.descripcion = this.stringOrNull(payload['descripcion']) ?? product.descripcion ?? null;
      product.precioVenta = Number(payload['precioVenta'] ?? product.precioVenta);
      product.precioCompra = Number(payload['precioCompra'] ?? product.precioCompra);
      product.idCategoria = Number(payload['idCategoria'] ?? product.idCategoria);
      product.idProveedor = Number(payload['idProveedor'] ?? product.idProveedor);
      product.requiereReceta = Boolean(payload['requiereReceta']);
      product.fechaVencimiento = this.stringOrNull(payload['fechaVencimiento']) ?? product.fechaVencimiento ?? null;
      this.refreshDetailPricesForProduct(id, product.precioVenta);
      return this.clone(product);
    });
  }

  private deleteProducto(id: number): void {
    const state = this.getState();
    const inUse =
      state.inventario.some((item) => item.idProducto === id) ||
      state.detallesPedido.some((item) => item.idProducto === id);
    if (inUse) {
      throw this.httpError(409, 'El producto demo esta vinculado a inventario o pedidos.');
    }

    this.removeCollectionItem('productos', id);
  }

  private createInventario(payload: DemoPayload): InventarioDTO {
    const productId = Number(payload['idProducto'] ?? 0);
    const state = this.getState();
    if (!state.productos.some((item) => item.idProducto === productId)) {
      throw this.httpError(404, 'El producto demo seleccionado no existe.');
    }
    if (state.inventario.some((item) => item.idProducto === productId)) {
      throw this.httpError(409, 'Ese producto demo ya tiene inventario.');
    }

    const inventory: InventarioDTO = {
      idInventario: this.nextId('inventario'),
      idProducto: productId,
      stockActual: Number(payload['stockActual'] ?? 0),
      stockMinimo: Number(payload['stockMinimo'] ?? 0),
      fechaActualizacion: new Date().toISOString(),
    };

    this.mutateState((draft) => {
      draft.inventario.push(inventory);
    });

    return this.clone(inventory);
  }

  private updateInventario(id: number, payload: DemoPayload): InventarioDTO {
    return this.updateCollectionItem('inventario', id, (inventory) => {
      inventory.idProducto = Number(payload['idProducto'] ?? inventory.idProducto);
      inventory.stockActual = Number(payload['stockActual'] ?? inventory.stockActual);
      inventory.stockMinimo = Number(payload['stockMinimo'] ?? inventory.stockMinimo);
      inventory.fechaActualizacion = new Date().toISOString();
      return this.clone(inventory);
    });
  }

  private deleteInventario(id: number): void {
    this.removeCollectionItem('inventario', id);
  }

  private createPedido(payload: DemoPayload): PedidoDTO {
    const orderId = this.nextId('pedidos');
    const normalized = this.normalizeOrderInput(payload, orderId, null);
    this.applyOrderMutation(null, normalized.order, normalized.details);
    return this.buildPedidoDto(normalized.order);
  }

  private updatePedido(id: number, payload: DemoPayload): PedidoDTO {
    const state = this.getState();
    const existing = state.pedidos.find((item) => item.idPedido === id);
    if (!existing) {
      throw this.httpError(404, 'Pedido demo no encontrado.');
    }

    const normalized = this.normalizeOrderInput(payload, id, existing.fechaPedido);
    this.applyOrderMutation(existing, normalized.order, normalized.details);
    return this.buildPedidoDto(normalized.order);
  }

  private deletePedido(id: number): void {
    const state = this.getState();
    const existing = state.pedidos.find((item) => item.idPedido === id);
    if (!existing) {
      throw this.httpError(404, 'Pedido demo no encontrado.');
    }

    const previousDetails = this.detailsForPedido(id);
    const previousCommitted = existing.estado === 'completado' ? this.quantityMap(previousDetails) : new Map<number, number>();
    this.assertStockDelta(previousCommitted, new Map<number, number>(), previousDetails, false);

    this.mutateState((draft) => {
      draft.pedidos = draft.pedidos.filter((item) => item.idPedido !== id);
      draft.detallesPedido = draft.detallesPedido.filter((item) => item.idPedido !== id);
      draft.boletas = draft.boletas.filter((item) => item.idPedido !== id);
      this.applyStockMap(draft, previousCommitted, new Map<number, number>());
    });
  }

  private createDetallePedido(payload: DemoPayload): DetallePedidoDTO {
    const detail = this.normalizeStandaloneDetail(payload, this.nextId('detalles-pedido'));
    this.applyStandaloneDetailMutation(null, detail);
    return this.buildDetalleDto(detail);
  }

  private updateDetallePedido(id: number, payload: DemoPayload): DetallePedidoDTO {
    const existing = this.getState().detallesPedido.find((item) => item.idDetalle === id);
    if (!existing) {
      throw this.httpError(404, 'Detalle demo no encontrado.');
    }

    const detail = this.normalizeStandaloneDetail(payload, id);
    this.applyStandaloneDetailMutation(existing, detail);
    return this.buildDetalleDto(detail);
  }

  private deleteDetallePedido(id: number): void {
    const existing = this.getState().detallesPedido.find((item) => item.idDetalle === id);
    if (!existing) {
      throw this.httpError(404, 'Detalle demo no encontrado.');
    }

    this.applyStandaloneDetailDeletion(existing);
  }

  private createBoleta(payload: DemoPayload): BoletaDTO {
    const idPedido = Number(payload['idPedido'] ?? 0);
    if (!idPedido) {
      throw this.httpError(400, 'Selecciona un pedido demo para crear la boleta.');
    }

    if (this.getState().boletas.some((item) => item.idPedido === idPedido)) {
      throw this.httpError(409, 'Ese pedido demo ya tiene una boleta.');
    }

    const boleta = this.buildBoletaRecord({
      idBoleta: this.nextId('boletas'),
      numeroBoleta: String(payload['numeroBoleta'] ?? this.nextBoletaNumber()),
      idPedido,
      igv: Number(payload['igv'] ?? 0),
      impresa: Boolean(payload['impresa']),
      fechaEmision: new Date().toISOString(),
    });

    this.mutateState((draft) => {
      draft.boletas.push(boleta);
    });

    return this.buildBoletaDto(boleta);
  }

  private updateBoleta(id: number, payload: DemoPayload): BoletaDTO {
    return this.updateCollectionItem('boletas', id, (boleta) => {
      const idPedido = Number(payload['idPedido'] ?? boleta.idPedido);
      if (!this.getState().pedidos.some((item) => item.idPedido === idPedido)) {
        throw this.httpError(404, 'El pedido demo seleccionado no existe.');
      }

      if (this.getState().boletas.some((item) => item.idBoleta !== id && item.idPedido === idPedido)) {
        throw this.httpError(409, 'Ese pedido demo ya tiene una boleta.');
      }

      const rebuilt = this.buildBoletaRecord({
        idBoleta: id,
        numeroBoleta: String(payload['numeroBoleta'] ?? boleta.numeroBoleta),
        idPedido,
        igv: Number(payload['igv'] ?? boleta.igv),
        impresa: Boolean(payload['impresa']),
        fechaEmision: String(payload['fechaEmision'] ?? boleta.fechaEmision),
      });

      Object.assign(boleta, rebuilt);
      return this.buildBoletaDto(boleta);
    });
  }

  private deleteBoleta(id: number): void {
    this.removeCollectionItem('boletas', id);
  }

  private updateReporte(id: number, payload: DemoPayload): ReporteDTO {
    return this.updateCollectionItem('reportes', id, (report) => {
      report.tipoReporte = String(payload['tipoReporte'] ?? report.tipoReporte);
      report.generadoPor = Number(payload['generadoPor'] ?? report.generadoPor);
      report.fechaInicio = this.stringOrNull(payload['fechaInicio']) ?? report.fechaInicio ?? null;
      report.fechaFin = this.stringOrNull(payload['fechaFin']) ?? report.fechaFin ?? null;
      report.datos = this.stringOrNull(payload['datos']) ?? report.datos ?? null;
      return this.clone(report);
    });
  }

  private deleteReporte(id: number): void {
    this.removeCollectionItem('reportes', id);
  }

  private createReport(input: {
    tipoReporte: string;
    generadoPor: number;
    fechaInicio: string | null;
    fechaFin: string | null;
    datos: string | null;
  }): ReporteDTO {
    if (!this.getState().usuarios.some((item) => item.idUsuario === input.generadoPor)) {
      throw this.httpError(404, 'Usuario demo no encontrado.');
    }

    const report: ReporteDTO = {
      idReporte: this.nextId('reportes'),
      tipoReporte: input.tipoReporte,
      fechaGeneracion: new Date().toISOString(),
      fechaInicio: input.fechaInicio,
      fechaFin: input.fechaFin,
      generadoPor: input.generadoPor,
      datos: input.datos,
    };

    this.mutateState((draft) => {
      draft.reportes.unshift(report);
    });

    return this.clone(report);
  }

  private normalizeOrderInput(
    payload: DemoPayload,
    orderId: number,
    existingDate: string | null,
  ): { order: DemoPedidoRecord; details: DemoDetallePedidoRecord[] } {
    const state = this.getState();
    const idUsuario = Number(payload['idUsuario'] ?? 0);
    const idClienteValue = payload['idCliente'];
    const idCliente = idClienteValue === null || idClienteValue === undefined || idClienteValue === '' ? null : Number(idClienteValue);
    const estado = String(payload['estado'] ?? 'pendiente') as PedidoEstado;
    const detailPayloads = Array.isArray(payload['detalles']) ? (payload['detalles'] as DemoPayload[]) : [];

    if (!state.usuarios.some((item) => item.idUsuario === idUsuario)) {
      throw this.httpError(404, 'El usuario demo seleccionado no existe.');
    }

    if (idCliente !== null && !state.clientes.some((item) => item.idCliente === idCliente)) {
      throw this.httpError(404, 'El cliente demo seleccionado no existe.');
    }

    const existingDetails = this.detailsForPedido(orderId);
    const details = detailPayloads.map((detail, index) => {
      const requestedId = Number(detail['idDetalle'] ?? 0);
      const previous = existingDetails.find((item) => item.idDetalle === requestedId);
      return this.normalizeOrderDetail(detail, previous?.idDetalle ?? this.nextDetailId(orderId, index));
    });

    const total = this.roundCurrency(details.reduce((sum, detail) => sum + Number(detail.subtotal ?? 0), 0));
    const order: DemoPedidoRecord = {
      idPedido: orderId,
      idCliente,
      idUsuario,
      fechaPedido: existingDate ?? new Date().toISOString(),
      total,
      estado,
    };

    return { order, details };
  }

  private normalizeOrderDetail(payload: DemoPayload, idDetalle: number): DemoDetallePedidoRecord {
    const productId = Number(payload['idProducto'] ?? 0);
    const quantity = Math.max(1, Math.trunc(Number(payload['cantidad'] ?? 1)));
    const price = Number(payload['precioUnitario'] ?? 0);
    const product = this.getState().productos.find((item) => item.idProducto === productId);

    if (!product) {
      throw this.httpError(404, 'El producto demo seleccionado no existe.');
    }

    return {
      idDetalle,
      idPedido: 0,
      idProducto: productId,
      cantidad: quantity,
      precioUnitario: price > 0 ? price : Number(product.precioVenta ?? 0),
      subtotal: this.roundCurrency(quantity * (price > 0 ? price : Number(product.precioVenta ?? 0))),
    };
  }

  private normalizeStandaloneDetail(payload: DemoPayload, idDetalle: number): DemoDetallePedidoRecord {
    const pedidoId = Number(payload['idPedido'] ?? 0);
    const detail = this.normalizeOrderDetail(payload, idDetalle);
    if (!this.getState().pedidos.some((item) => item.idPedido === pedidoId)) {
      throw this.httpError(404, 'El pedido demo seleccionado no existe.');
    }
    return { ...detail, idPedido: pedidoId };
  }

  private applyOrderMutation(
    existingOrder: DemoPedidoRecord | null,
    nextOrder: DemoPedidoRecord,
    nextDetailsInput: DemoDetallePedidoRecord[],
  ): void {
    const previousDetails = existingOrder ? this.detailsForPedido(existingOrder.idPedido) : [];
    const previousCommitted = existingOrder?.estado === 'completado' ? this.quantityMap(previousDetails) : new Map<number, number>();
    const nextDetails = nextDetailsInput.map((detail) => ({
      ...detail,
      idPedido: nextOrder.idPedido,
    }));
    const nextCommitted = nextOrder.estado === 'completado' ? this.quantityMap(nextDetails) : new Map<number, number>();

    this.assertStockDelta(previousCommitted, nextCommitted, nextDetails, nextOrder.estado === 'completado');

    this.mutateState((draft) => {
      this.applyStockMap(draft, previousCommitted, nextCommitted);

      const orderIndex = draft.pedidos.findIndex((item) => item.idPedido === nextOrder.idPedido);
      if (orderIndex >= 0) {
        draft.pedidos[orderIndex] = this.clone(nextOrder);
      } else {
        draft.pedidos.push(this.clone(nextOrder));
      }

      draft.detallesPedido = draft.detallesPedido.filter((item) => item.idPedido !== nextOrder.idPedido);
      draft.detallesPedido.push(...nextDetails.map((detail) => this.clone(detail)));
      this.syncBoletasForOrder(draft, nextOrder.idPedido);
    });
  }

  private applyStandaloneDetailMutation(
    previousDetail: DemoDetallePedidoRecord | null,
    nextDetail: DemoDetallePedidoRecord,
  ): void {
    const state = this.getState();
    const previousOrder = previousDetail ? state.pedidos.find((item) => item.idPedido === previousDetail.idPedido) ?? null : null;
    const nextOrder = state.pedidos.find((item) => item.idPedido === nextDetail.idPedido) ?? null;

    if (!nextOrder) {
      throw this.httpError(404, 'El pedido demo seleccionado no existe.');
    }

    const previousCommitted =
      previousDetail && previousOrder?.estado === 'completado'
        ? this.quantityMap([previousDetail])
        : new Map<number, number>();
    const nextCommitted =
      nextOrder.estado === 'completado'
        ? this.quantityMap([nextDetail])
        : new Map<number, number>();

    this.assertStockDelta(previousCommitted, nextCommitted, [nextDetail], nextOrder.estado === 'completado');

    this.mutateState((draft) => {
      this.applyStockMap(draft, previousCommitted, nextCommitted);

      const detailIndex = draft.detallesPedido.findIndex((item) => item.idDetalle === nextDetail.idDetalle);
      if (detailIndex >= 0) {
        draft.detallesPedido[detailIndex] = this.clone(nextDetail);
      } else {
        draft.detallesPedido.push(this.clone(nextDetail));
      }

      if (previousDetail && previousDetail.idPedido !== nextDetail.idPedido) {
        this.recalculatePedidoTotal(draft, previousDetail.idPedido);
        this.syncBoletasForOrder(draft, previousDetail.idPedido);
      }

      this.recalculatePedidoTotal(draft, nextDetail.idPedido);
      this.syncBoletasForOrder(draft, nextDetail.idPedido);
    });
  }

  private applyStandaloneDetailDeletion(detail: DemoDetallePedidoRecord): void {
    const order = this.getState().pedidos.find((item) => item.idPedido === detail.idPedido) ?? null;
    const previousCommitted = order?.estado === 'completado' ? this.quantityMap([detail]) : new Map<number, number>();

    this.assertStockDelta(previousCommitted, new Map<number, number>(), [detail], false);

    this.mutateState((draft) => {
      this.applyStockMap(draft, previousCommitted, new Map<number, number>());
      draft.detallesPedido = draft.detallesPedido.filter((item) => item.idDetalle !== detail.idDetalle);
      this.recalculatePedidoTotal(draft, detail.idPedido);
      this.syncBoletasForOrder(draft, detail.idPedido);
    });
  }

  private assertStockDelta(
    previousCommitted: Map<number, number>,
    nextCommitted: Map<number, number>,
    nextDetails: DemoDetallePedidoRecord[],
    validateExpiration: boolean,
  ): void {
    const state = this.getState();

    if (validateExpiration) {
      for (const detail of nextDetails) {
        const product = state.productos.find((item) => item.idProducto === detail.idProducto);
        if (product && this.isProductExpired(product)) {
          throw this.httpError(409, `No se puede agregar un producto vencido: ${product.nombre}.`);
        }
      }
    }

    for (const [productId, nextQuantity] of nextCommitted.entries()) {
      const previousQuantity = previousCommitted.get(productId) ?? 0;
      const delta = nextQuantity - previousQuantity;
      if (delta <= 0) {
        continue;
      }

      const inventory = state.inventario.find((item) => item.idProducto === productId);
      const available = Number(inventory?.stockActual ?? 0);
      if (available < delta) {
        throw this.httpError(409, 'Stock insuficiente.');
      }
    }
  }

  private applyStockMap(
    state: DemoState,
    previousCommitted: Map<number, number>,
    nextCommitted: Map<number, number>,
  ): void {
    const productIds = new Set<number>([
      ...previousCommitted.keys(),
      ...nextCommitted.keys(),
    ]);

    for (const productId of productIds) {
      const previous = previousCommitted.get(productId) ?? 0;
      const next = nextCommitted.get(productId) ?? 0;
      const delta = next - previous;
      if (!delta) {
        continue;
      }

      const inventory = state.inventario.find((item) => item.idProducto === productId);
      if (!inventory) {
        continue;
      }

      inventory.stockActual = Number(inventory.stockActual ?? 0) - delta;
      inventory.fechaActualizacion = new Date().toISOString();
    }
  }

  private buildPedidoDto(order: DemoPedidoRecord): PedidoDTO {
    const state = this.getState();
    const cliente = order.idCliente
      ? state.clientes.find((item) => item.idCliente === order.idCliente) ?? null
      : null;
    const usuario = state.usuarios.find((item) => item.idUsuario === order.idUsuario) ?? null;
    const detalles = this.detailsForPedido(order.idPedido).map((detail) => this.buildDetalleDto(detail));

    return {
      idPedido: order.idPedido,
      idCliente: order.idCliente,
      cliente: cliente
        ? {
            idCliente: cliente.idCliente ?? null,
            nombre: cliente.nombre,
            apellido: cliente.apellido,
            dni: cliente.dni ?? null,
            telefono: cliente.telefono ?? null,
            email: cliente.email ?? null,
          }
        : null,
      idUsuario: order.idUsuario,
      usuario: usuario
        ? {
            idUsuario: usuario.idUsuario ?? null,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            email: usuario.email,
          }
        : null,
      fechaPedido: order.fechaPedido,
      total: order.total,
      estado: order.estado,
      detalles,
    };
  }

  private buildDetalleDto(detail: DemoDetallePedidoRecord): DetallePedidoDTO {
    const state = this.getState();
    const pedido = state.pedidos.find((item) => item.idPedido === detail.idPedido) ?? null;
    const product = state.productos.find((item) => item.idProducto === detail.idProducto) ?? null;
    const cliente = pedido?.idCliente
      ? state.clientes.find((item) => item.idCliente === pedido.idCliente) ?? null
      : null;
    const usuario = pedido
      ? state.usuarios.find((item) => item.idUsuario === pedido.idUsuario) ?? null
      : null;

    return {
      idDetalle: detail.idDetalle,
      idPedido: detail.idPedido,
      pedido: pedido
        ? {
            idPedido: pedido.idPedido,
            fechaPedido: pedido.fechaPedido,
            total: pedido.total,
            estado: pedido.estado,
            cliente: cliente
              ? {
                  idCliente: cliente.idCliente ?? null,
                  nombre: cliente.nombre,
                  apellido: cliente.apellido,
                  dni: cliente.dni ?? null,
                  telefono: cliente.telefono ?? null,
                  email: cliente.email ?? null,
                }
              : null,
            usuario: usuario
              ? {
                  idUsuario: usuario.idUsuario ?? null,
                  nombre: usuario.nombre,
                  apellido: usuario.apellido,
                  email: usuario.email,
                }
              : null,
          }
        : null,
      idProducto: detail.idProducto,
      producto: product
        ? {
            idProducto: product.idProducto ?? null,
            nombre: product.nombre,
            codigoBarras: product.codigoBarras,
            descripcion: product.descripcion ?? null,
            precioVenta: product.precioVenta,
            requiereReceta: product.requiereReceta,
            fechaVencimiento: product.fechaVencimiento ?? null,
          }
        : null,
      cantidad: detail.cantidad,
      precioUnitario: detail.precioUnitario,
      subtotal: detail.subtotal,
    };
  }

  private buildBoletaDto(boleta: DemoBoletaRecord): BoletaDTO {
    const pedido = this.getState().pedidos.find((item) => item.idPedido === boleta.idPedido) ?? null;
    return {
      idBoleta: boleta.idBoleta,
      numeroBoleta: boleta.numeroBoleta,
      idPedido: boleta.idPedido,
      pedido: pedido ? this.buildPedidoDto(pedido) : null,
      fechaEmision: boleta.fechaEmision,
      total: boleta.total,
      igv: boleta.igv,
      totalConIgv: this.roundCurrency(Number(boleta.total ?? 0) + Number(boleta.igv ?? 0)),
      datosCliente: boleta.datosCliente,
      datosEmpleado: boleta.datosEmpleado,
      impresa: boleta.impresa,
    };
  }

  private buildBoletaRecord(input: {
    idBoleta: number;
    numeroBoleta: string;
    idPedido: number;
    igv: number;
    impresa: boolean;
    fechaEmision: string;
  }): DemoBoletaRecord {
    const pedido = this.getState().pedidos.find((item) => item.idPedido === input.idPedido);
    if (!pedido) {
      throw this.httpError(404, 'El pedido demo seleccionado no existe.');
    }

    const pedidoDto = this.buildPedidoDto(pedido);
    return {
      idBoleta: input.idBoleta,
      numeroBoleta: input.numeroBoleta,
      idPedido: input.idPedido,
      fechaEmision: input.fechaEmision,
      total: Number(pedido.total ?? 0),
      igv: this.roundCurrency(input.igv),
      datosCliente: this.serializeEntity(pedidoDto.cliente),
      datosEmpleado: this.serializeEntity(pedidoDto.usuario),
      impresa: input.impresa,
    };
  }

  private buildOrderSummaries(
    grouping: ReportPeriodGrouping,
    year: number | undefined,
    kind: 'ventas' | 'ganancias',
  ): PeriodSummary[] {
    const items = new Map<string, PeriodSummary>();

    for (const pedido of this.completedOrders()) {
      const date = new Date(pedido.fechaPedido);
      if (Number.isNaN(date.getTime())) {
        continue;
      }

      if (year !== undefined && grouping !== 'anio' && date.getFullYear() !== year) {
        continue;
      }

      const summary = this.summaryBucket(date, grouping);
      const key = `${summary.anio}-${summary.periodo}-${summary.etiqueta}`;
      const current = items.get(key) ?? {
        anio: summary.anio,
        periodo: summary.periodo,
        etiqueta: summary.etiqueta,
        valor: 0,
      };

      current.valor = this.roundCurrency(Number(current.valor ?? 0) + this.summaryValue(pedido, kind));
      items.set(key, current);
    }

    return Array.from(items.values()).sort((left, right) => {
      const leftYear = Number(left.anio ?? 0);
      const rightYear = Number(right.anio ?? 0);
      if (leftYear !== rightYear) {
        return leftYear - rightYear;
      }
      return Number(left.periodo ?? 0) - Number(right.periodo ?? 0);
    });
  }

  private summaryValue(order: DemoPedidoRecord, kind: 'ventas' | 'ganancias'): number {
    if (kind === 'ventas') {
      return Number(order.total ?? 0);
    }

    return this.detailsForPedido(order.idPedido).reduce((sum, detail) => {
      const product = this.getState().productos.find((item) => item.idProducto === detail.idProducto);
      const purchase = Number(product?.precioCompra ?? 0);
      const unitGain = Number(detail.precioUnitario ?? 0) - purchase;
      return sum + unitGain * Number(detail.cantidad ?? 0);
    }, 0);
  }

  private summaryBucket(
    date: Date,
    grouping: ReportPeriodGrouping,
  ): { anio: number; periodo: number; etiqueta: string } {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const quarter = Math.ceil(month / 3);

    switch (grouping) {
      case 'dia':
        return {
          anio: year,
          periodo: Number(`${month}${date.getDate()}`),
          etiqueta: new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' }).format(date),
        };
      case 'anio':
      case 'anual_consolidado':
        return {
          anio: year,
          periodo: year,
          etiqueta: `Ano ${year}`,
        };
      case 'bimestral':
        return {
          anio: year,
          periodo: Math.ceil(month / 2),
          etiqueta: `Bimestre ${Math.ceil(month / 2)}`,
        };
      case 'trimestral':
        return {
          anio: year,
          periodo: quarter,
          etiqueta: `Trimestre ${quarter}`,
        };
      case 'semestral':
        return {
          anio: year,
          periodo: Math.ceil(month / 6),
          etiqueta: `Semestre ${Math.ceil(month / 6)}`,
        };
      case 'mes':
      default:
        return {
          anio: year,
          periodo: month,
          etiqueta: new Intl.DateTimeFormat('es-PE', { month: 'long' }).format(date),
        };
    }
  }

  private completedOrders(): DemoPedidoRecord[] {
    return this.getState().pedidos.filter((item) => item.estado === 'completado');
  }

  private detailsForPedido(idPedido: number): DemoDetallePedidoRecord[] {
    return this.getState().detallesPedido.filter((item) => item.idPedido === idPedido);
  }

  private quantityMap(details: DemoDetallePedidoRecord[]): Map<number, number> {
    const quantities = new Map<number, number>();
    for (const detail of details) {
      quantities.set(
        detail.idProducto,
        Number(quantities.get(detail.idProducto) ?? 0) + Number(detail.cantidad ?? 0),
      );
    }
    return quantities;
  }

  private categoryName(idCategoria: number | undefined): string {
    if (!idCategoria) {
      return 'Sin categoria';
    }

    return this.getState().categorias.find((item) => item.idCategoria === idCategoria)?.nombre ?? 'Sin categoria';
  }

  private publicUser(user: DemoUserRecord): UsuarioDTO {
    return {
      idUsuario: user.idUsuario,
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      passwordHash: '',
      activo: user.activo,
      idRol: user.idRol,
      fechaCreacion: user.fechaCreacion ?? null,
    };
  }

  private serializeEntity(value: unknown): string | null {
    if (!value) {
      return null;
    }

    return JSON.stringify(value);
  }

  private refreshDetailPricesForProduct(productId: number, precioVenta: number): void {
    this.mutateState((draft) => {
      draft.detallesPedido = draft.detallesPedido.map((detail) => {
        if (detail.idProducto !== productId) {
          return detail;
        }

        const updated = {
          ...detail,
          precioUnitario: this.roundCurrency(precioVenta),
          subtotal: this.roundCurrency(Number(detail.cantidad ?? 0) * Number(precioVenta ?? 0)),
        };
        return updated;
      });

      for (const pedido of draft.pedidos) {
        this.recalculatePedidoTotal(draft, pedido.idPedido);
        this.syncBoletasForOrder(draft, pedido.idPedido);
      }
    });
  }

  private recalculatePedidoTotal(state: DemoState, idPedido: number): void {
    const order = state.pedidos.find((item) => item.idPedido === idPedido);
    if (!order) {
      return;
    }

    const total = state.detallesPedido
      .filter((item) => item.idPedido === idPedido)
      .reduce((sum, detail) => sum + Number(detail.subtotal ?? 0), 0);
    order.total = this.roundCurrency(total);
  }

  private syncBoletasForOrder(state: DemoState, idPedido: number): void {
    state.boletas = state.boletas.map((boleta) =>
      boleta.idPedido === idPedido
        ? this.buildBoletaRecord({
            idBoleta: boleta.idBoleta,
            numeroBoleta: boleta.numeroBoleta,
            idPedido: boleta.idPedido,
            igv: boleta.igv,
            impresa: boleta.impresa,
            fechaEmision: boleta.fechaEmision,
          })
        : boleta,
    );
  }

  private parseApiDate(value: string, endOfDay = false): Date | null {
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) {
      return null;
    }

    const [, day, month, year] = match;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0,
    );
  }

  private displayApiDate(value: string): string {
    const parsed = this.parseApiDate(value);
    if (!parsed) {
      return value;
    }

    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(parsed);
  }

  private parseProductDate(value: string | null | undefined): Date | null {
    if (!value) {
      return null;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }

    return this.startOfDay(parsed);
  }

  private isProductExpired(product: ProductoDTO): boolean {
    const expiration = this.parseProductDate(product.fechaVencimiento);
    if (!expiration) {
      return false;
    }

    return expiration.getTime() < this.startOfDay(new Date()).getTime();
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  }

  private buildExportContent(items: unknown[]): string {
    if (!items.length) {
      return 'Sin datos demo';
    }

    const columns = Array.from(
      new Set(
        items.flatMap((item) =>
          Object.keys(item as Record<string, unknown>).filter((key) => {
            const value = (item as Record<string, unknown>)[key];
            return typeof value !== 'object' || value === null;
          }),
        ),
      ),
    );

    const rows = [
      columns.join(','),
      ...items.map((item) =>
        columns
          .map((column) => this.escapeCsvValue((item as Record<string, unknown>)[column]))
          .join(','),
      ),
    ];

    return rows.join('\n');
  }

  private escapeCsvValue(value: unknown): string {
    const content = String(value ?? '');
    return `"${content.replace(/"/g, '""')}"`;
  }

  private fileStamp(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}-${hours}${minutes}${seconds}`;
  }

  private formatSessionExpiration(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear());
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  private nextBoletaNumber(): string {
    const last = this.getState().boletas.reduce((max, item) => {
      const match = item.numeroBoleta.match(/^B001-(\d{1,6})$/i);
      return Math.max(max, Number(match?.[1] ?? 0));
    }, 0);

    return `B001-${String(last + 1).padStart(6, '0')}`;
  }

  private nextId(resource: CrudResourceKey): number {
    const list = this.listResource(resource) as Array<Record<string, unknown>>;
    const idKey = ID_KEYS[resource];
    return list.reduce((max, item) => Math.max(max, Number(item[idKey] ?? 0)), 0) + 1;
  }

  private nextDetailId(orderId: number, offset: number): number {
    const max = this.getState().detallesPedido.reduce((current, item) => Math.max(current, item.idDetalle), 0);
    return max + offset + 1;
  }

  private sortItems(items: unknown[], sortBy: string, direction: 'asc' | 'desc'): unknown[] {
    const factor = direction === 'desc' ? -1 : 1;
    return [...items].sort((left, right) => {
      const leftValue = this.sortableValue((left as Record<string, unknown>)[sortBy]);
      const rightValue = this.sortableValue((right as Record<string, unknown>)[sortBy]);

      if (leftValue < rightValue) {
        return -1 * factor;
      }
      if (leftValue > rightValue) {
        return 1 * factor;
      }
      return 0;
    });
  }

  private sortableValue(value: unknown): string | number {
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'boolean') {
      return value ? 1 : 0;
    }

    if (typeof value === 'string') {
      const asDate = Date.parse(value);
      if (!Number.isNaN(asDate) && value.includes('-')) {
        return asDate;
      }
      const asNumber = Number(value);
      return Number.isFinite(asNumber) && value.trim() !== '' ? asNumber : value.toLowerCase();
    }

    return String(value ?? '').toLowerCase();
  }

  private ensureAuthorized(request: HttpRequest<unknown>): Observable<HttpResponse<unknown>> | null {
    const authHeader = request.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return this.fail(401, 'Tu sesion demo expiro o no es valida.');
    }

    return null;
  }

  private ok(body: unknown, status = 200, headers?: HttpHeaders): Observable<HttpResponse<unknown>> {
    return of(new HttpResponse({ status, body, headers })).pipe(delay(appSettings.demoNetworkDelayMs));
  }

  private fail(status: number, message: string): Observable<HttpResponse<unknown>> {
    return throwError(() => this.httpError(status, message));
  }

  private httpError(status: number, message: string): HttpErrorResponse {
    return new HttpErrorResponse({
      status,
      error: { message },
    });
  }

  private getState(): DemoState {
    if (this.state) {
      return this.state;
    }

    const raw = this.storage?.getItem(appSettings.demoStorageKey);
    if (raw) {
      try {
        this.state = JSON.parse(raw) as DemoState;
        return this.state;
      } catch {
        this.storage?.removeItem(appSettings.demoStorageKey);
      }
    }

    this.state = this.seedState();
    this.persistState();
    return this.state;
  }

  private mutateState(mutator: (state: DemoState) => void): void {
    const state = this.getState();
    mutator(state);
    this.persistState();
  }

  private persistState(): void {
    if (!this.storage || !this.state) {
      return;
    }

    this.storage.setItem(appSettings.demoStorageKey, JSON.stringify(this.state));
  }

  private updateCollectionItem<T extends keyof DemoState, TResult = DemoState[T][number]>(
    collectionKey: T,
    id: number,
    updater: (item: DemoState[T][number]) => TResult,
  ): TResult {
    let updated: TResult | null = null;

    this.mutateState((state) => {
      const idKey = ID_KEYS[collectionKey as CrudResourceKey];
      const collection = state[collectionKey] as unknown as Array<Record<string, unknown>>;
      const index = collection.findIndex(
        (item) => Number(item[idKey] ?? 0) === id,
      );

      if (index < 0) {
        throw this.httpError(404, 'Registro demo no encontrado.');
      }

      updated = updater((state[collectionKey] as unknown as Array<DemoState[T][number]>)[index]);
    });

    return this.clone(updated!) as TResult;
  }

  private removeCollectionItem<T extends keyof DemoState>(collectionKey: T, id: number): void {
    this.mutateState((state) => {
      const idKey = ID_KEYS[collectionKey as CrudResourceKey];
      const before = state[collectionKey].length;
      const collection = state[collectionKey] as unknown as Array<Record<string, unknown>>;
      state[collectionKey] = collection.filter((item) => Number(item[idKey] ?? 0) !== id) as unknown as DemoState[T];

      if (state[collectionKey].length === before) {
        throw this.httpError(404, 'Registro demo no encontrado.');
      }
    });
  }

  private stringOrNull(value: unknown): string | null {
    const text = String(value ?? '').trim();
    return text ? text : null;
  }

  private roundCurrency(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }

  private seedState(): DemoState {
    const roles: RolDTO[] = [
      {
        idRol: 1,
        nombre: 'Administrador',
        descripcion: 'Control total del sistema demo.',
        activo: true,
        puedeVender: true,
        puedeAdministrarInventario: true,
        puedeVerReportes: true,
        puedeAdministrarUsuarios: true,
        fechaCreacion: '2026-01-05T09:00:00.000Z',
      },
      {
        idRol: 2,
        nombre: 'Vendedor',
        descripcion: 'Atencion comercial y pedidos.',
        activo: true,
        puedeVender: true,
        puedeAdministrarInventario: false,
        puedeVerReportes: false,
        puedeAdministrarUsuarios: false,
        fechaCreacion: '2026-01-05T09:05:00.000Z',
      },
      {
        idRol: 3,
        nombre: 'Inventario',
        descripcion: 'Control de catalogo y stock.',
        activo: true,
        puedeVender: false,
        puedeAdministrarInventario: true,
        puedeVerReportes: false,
        puedeAdministrarUsuarios: false,
        fechaCreacion: '2026-01-05T09:10:00.000Z',
      },
      {
        idRol: 4,
        nombre: 'Reportes',
        descripcion: 'Consulta de indicadores y analitica.',
        activo: true,
        puedeVender: false,
        puedeAdministrarInventario: false,
        puedeVerReportes: true,
        puedeAdministrarUsuarios: false,
        fechaCreacion: '2026-01-05T09:15:00.000Z',
      },
    ];

    const usuarios: DemoUserRecord[] = [
      {
        idUsuario: 1,
        nombre: 'Maria',
        apellido: 'Perez',
        email: 'maria.perez@botica.com',
        passwordHash: 'Botica2026!',
        activo: true,
        idRol: 1,
        fechaCreacion: '2026-01-06T10:00:00.000Z',
      },
      {
        idUsuario: 2,
        nombre: 'Juan',
        apellido: 'Lopez',
        email: 'juan.lopez@botica.com',
        passwordHash: 'Botica2026!',
        activo: true,
        idRol: 2,
        fechaCreacion: '2026-01-06T10:05:00.000Z',
      },
      {
        idUsuario: 3,
        nombre: 'Ana',
        apellido: 'Suarez',
        email: 'ana.suarez@botica.com',
        passwordHash: 'Botica2026!',
        activo: true,
        idRol: 3,
        fechaCreacion: '2026-01-06T10:10:00.000Z',
      },
      {
        idUsuario: 4,
        nombre: 'Luis',
        apellido: 'Castro',
        email: 'luis.castro@botica.com',
        passwordHash: 'Botica2026!',
        activo: true,
        idRol: 4,
        fechaCreacion: '2026-01-06T10:15:00.000Z',
      },
    ];

    const clientes: ClienteDTO[] = [
      { idCliente: 1, nombre: 'Rosa', apellido: 'Quispe', dni: '73015482', telefono: '987654321', email: 'rosa.quispe@email.com', fechaCreacion: '2026-01-10T11:00:00.000Z' },
      { idCliente: 2, nombre: 'Diego', apellido: 'Salas', dni: '71549876', telefono: '956221134', email: 'diego.salas@email.com', fechaCreacion: '2026-01-11T11:30:00.000Z' },
      { idCliente: 3, nombre: 'Elena', apellido: 'Rojas', dni: '70216745', telefono: '945870231', email: 'elena.rojas@email.com', fechaCreacion: '2026-01-12T10:10:00.000Z' },
      { idCliente: 4, nombre: 'Miguel', apellido: 'Torres', dni: '76890214', telefono: '944120567', email: 'miguel.torres@email.com', fechaCreacion: '2026-01-12T12:45:00.000Z' },
      { idCliente: 5, nombre: 'Lucia', apellido: 'Paredes', dni: '71450896', telefono: '951337774', email: 'lucia.paredes@email.com', fechaCreacion: '2026-01-13T09:20:00.000Z' },
    ];

    const categorias: CategoriaDTO[] = [
      { idCategoria: 1, nombre: 'Medicamentos', descripcion: 'Medicamentos de uso general y controlados' },
      { idCategoria: 2, nombre: 'Cuidado Personal', descripcion: 'Productos de higiene y cuidado diario' },
      { idCategoria: 3, nombre: 'Vitaminas', descripcion: 'Suplementos vitaminicos y minerales' },
      { idCategoria: 4, nombre: 'Higiene', descripcion: 'Productos de limpieza personal' },
    ];

    const proveedores: ProveedorDTO[] = [
      { idProveedor: 1, nombre: 'Laboratorios Horizonte', ruc: '20123456781', telefono: '014510001', email: 'ventas@horizonte.pe', direccion: 'Av. Industrial 245, Lima', fechaCreacion: '2026-01-08T09:10:00.000Z' },
      { idProveedor: 2, nombre: 'Distribuidora Medisur', ruc: '20567890124', telefono: '014510002', email: 'contacto@medisur.pe', direccion: 'Jr. Salud 120, Arequipa', fechaCreacion: '2026-01-08T09:20:00.000Z' },
      { idProveedor: 3, nombre: 'Botica Care Supply', ruc: '20456789013', telefono: '014510003', email: 'soporte@care.pe', direccion: 'Av. Libertad 650, Trujillo', fechaCreacion: '2026-01-08T09:30:00.000Z' },
      { idProveedor: 4, nombre: 'Natural Plus SAC', ruc: '20678901235', telefono: '014510004', email: 'comercial@naturalplus.pe', direccion: 'Av. Los Olivos 220, Lima', fechaCreacion: '2026-01-08T09:40:00.000Z' },
    ];

    const productos: ProductoDTO[] = [
      { idProducto: 1, nombre: 'Paracetamol 500mg', codigoBarras: '7751234567890', descripcion: 'Alivio de dolor y fiebre', precioVenta: 5.9, precioCompra: 3.25, idCategoria: 1, idProveedor: 1, requiereReceta: false, fechaVencimiento: '2026-11-30', fechaCreacion: '2026-01-15T08:00:00.000Z' },
      { idProducto: 2, nombre: 'Ibuprofeno 400mg', codigoBarras: '7751234567891', descripcion: 'Antiinflamatorio y analgesico', precioVenta: 8.4, precioCompra: 4.7, idCategoria: 1, idProveedor: 1, requiereReceta: false, fechaVencimiento: '2026-09-20', fechaCreacion: '2026-01-15T08:10:00.000Z' },
      { idProducto: 3, nombre: 'Jarabe para tos', codigoBarras: '7751234567892', descripcion: 'Formula pediatrica sabor cereza', precioVenta: 18.5, precioCompra: 11.25, idCategoria: 1, idProveedor: 2, requiereReceta: false, fechaVencimiento: '2026-05-10', fechaCreacion: '2026-01-15T08:20:00.000Z' },
      { idProducto: 4, nombre: 'Vitamina C 1g', codigoBarras: '7751234567893', descripcion: 'Tabletas efervescentes x 20', precioVenta: 24.9, precioCompra: 15.4, idCategoria: 3, idProveedor: 4, requiereReceta: false, fechaVencimiento: '2026-07-18', fechaCreacion: '2026-01-15T08:30:00.000Z' },
      { idProducto: 5, nombre: 'Protector solar FPS 50', codigoBarras: '7751234567894', descripcion: 'Uso diario para piel sensible', precioVenta: 39.9, precioCompra: 24.8, idCategoria: 2, idProveedor: 3, requiereReceta: false, fechaVencimiento: '2027-02-15', fechaCreacion: '2026-01-15T08:40:00.000Z' },
      { idProducto: 6, nombre: 'Alcohol antiseptico 1L', codigoBarras: '7751234567895', descripcion: 'Desinfeccion de superficies', precioVenta: 14.3, precioCompra: 8.1, idCategoria: 4, idProveedor: 3, requiereReceta: false, fechaVencimiento: '2026-04-18', fechaCreacion: '2026-01-15T08:50:00.000Z' },
      { idProducto: 7, nombre: 'Omeprazol 20mg', codigoBarras: '7751234567896', descripcion: 'Capsulas para gastritis', precioVenta: 12.7, precioCompra: 7.2, idCategoria: 1, idProveedor: 2, requiereReceta: true, fechaVencimiento: '2026-08-25', fechaCreacion: '2026-01-15T09:00:00.000Z' },
      { idProducto: 8, nombre: 'Multivitaminico Senior', codigoBarras: '7751234567897', descripcion: 'Suplemento diario x 30 capsulas', precioVenta: 32.5, precioCompra: 19.4, idCategoria: 3, idProveedor: 4, requiereReceta: false, fechaVencimiento: '2026-06-12', fechaCreacion: '2026-01-15T09:10:00.000Z' },
      { idProducto: 9, nombre: 'Toallas humedas', codigoBarras: '7751234567898', descripcion: 'Paquete x 80 unidades', precioVenta: 11.9, precioCompra: 6.6, idCategoria: 2, idProveedor: 3, requiereReceta: false, fechaVencimiento: '2026-12-01', fechaCreacion: '2026-01-15T09:20:00.000Z' },
    ];

    const inventario: InventarioDTO[] = [
      { idInventario: 1, idProducto: 1, stockActual: 42, stockMinimo: 18, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 2, idProducto: 2, stockActual: 26, stockMinimo: 12, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 3, idProducto: 3, stockActual: 9, stockMinimo: 10, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 4, idProducto: 4, stockActual: 15, stockMinimo: 10, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 5, idProducto: 5, stockActual: 11, stockMinimo: 6, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 6, idProducto: 6, stockActual: 3, stockMinimo: 8, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 7, idProducto: 7, stockActual: 19, stockMinimo: 10, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 8, idProducto: 8, stockActual: 8, stockMinimo: 6, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
      { idInventario: 9, idProducto: 9, stockActual: 28, stockMinimo: 14, fechaActualizacion: '2026-04-20T13:00:00.000Z' },
    ];

    const pedidos: DemoPedidoRecord[] = [
      { idPedido: 1, idCliente: 1, idUsuario: 2, fechaPedido: '2026-04-02T10:12:00.000Z', total: 20.2, estado: 'completado' },
      { idPedido: 2, idCliente: 2, idUsuario: 2, fechaPedido: '2026-04-05T16:30:00.000Z', total: 24.9, estado: 'pendiente' },
      { idPedido: 3, idCliente: 3, idUsuario: 2, fechaPedido: '2026-04-09T09:18:00.000Z', total: 57.5, estado: 'completado' },
      { idPedido: 4, idCliente: null, idUsuario: 2, fechaPedido: '2026-04-12T18:45:00.000Z', total: 12.7, estado: 'cancelado' },
      { idPedido: 5, idCliente: 4, idUsuario: 2, fechaPedido: '2026-04-18T11:05:00.000Z', total: 56.8, estado: 'completado' },
      { idPedido: 6, idCliente: 5, idUsuario: 2, fechaPedido: '2026-04-21T14:22:00.000Z', total: 44.2, estado: 'pendiente' },
    ];

    const detallesPedido: DemoDetallePedidoRecord[] = [
      { idDetalle: 1, idPedido: 1, idProducto: 1, cantidad: 2, precioUnitario: 5.9, subtotal: 11.8 },
      { idDetalle: 2, idPedido: 1, idProducto: 2, cantidad: 1, precioUnitario: 8.4, subtotal: 8.4 },
      { idDetalle: 3, idPedido: 2, idProducto: 4, cantidad: 1, precioUnitario: 24.9, subtotal: 24.9 },
      { idDetalle: 4, idPedido: 3, idProducto: 3, cantidad: 1, precioUnitario: 18.5, subtotal: 18.5 },
      { idDetalle: 5, idPedido: 3, idProducto: 8, cantidad: 1, precioUnitario: 32.5, subtotal: 32.5 },
      { idDetalle: 6, idPedido: 3, idProducto: 1, cantidad: 1, precioUnitario: 6.5, subtotal: 6.5 },
      { idDetalle: 7, idPedido: 4, idProducto: 7, cantidad: 1, precioUnitario: 12.7, subtotal: 12.7 },
      { idDetalle: 8, idPedido: 5, idProducto: 5, cantidad: 1, precioUnitario: 39.9, subtotal: 39.9 },
      { idDetalle: 9, idPedido: 5, idProducto: 9, cantidad: 1, precioUnitario: 11.9, subtotal: 11.9 },
      { idDetalle: 10, idPedido: 5, idProducto: 6, cantidad: 1, precioUnitario: 5.0, subtotal: 5.0 },
      { idDetalle: 11, idPedido: 6, idProducto: 2, cantidad: 2, precioUnitario: 8.4, subtotal: 16.8 },
      { idDetalle: 12, idPedido: 6, idProducto: 4, cantidad: 1, precioUnitario: 27.4, subtotal: 27.4 },
    ];

    const boletas: DemoBoletaRecord[] = [
      {
        idBoleta: 1,
        numeroBoleta: 'B001-000001',
        idPedido: 1,
        fechaEmision: '2026-04-02T10:30:00.000Z',
        total: 20.2,
        igv: 3.64,
        datosCliente: JSON.stringify({ nombre: 'Rosa', apellido: 'Quispe', dni: '73015482', telefono: '987654321' }),
        datosEmpleado: JSON.stringify({ nombre: 'Juan', apellido: 'Lopez', email: 'juan.lopez@botica.com' }),
        impresa: true,
      },
      {
        idBoleta: 2,
        numeroBoleta: 'B001-000002',
        idPedido: 3,
        fechaEmision: '2026-04-09T09:35:00.000Z',
        total: 57.5,
        igv: 10.35,
        datosCliente: JSON.stringify({ nombre: 'Elena', apellido: 'Rojas', dni: '70216745', telefono: '945870231' }),
        datosEmpleado: JSON.stringify({ nombre: 'Juan', apellido: 'Lopez', email: 'juan.lopez@botica.com' }),
        impresa: false,
      },
    ];

    const reportes: ReporteDTO[] = [
      {
        idReporte: 1,
        tipoReporte: 'ventas',
        fechaGeneracion: '2026-04-10T10:00:00.000Z',
        fechaInicio: '01/04/2026',
        fechaFin: '10/04/2026',
        generadoPor: 4,
        datos: JSON.stringify({ ventas: [{ idPedido: 1 }, { idPedido: 3 }], total: 77.7 }),
      },
      {
        idReporte: 2,
        tipoReporte: 'inventario',
        fechaGeneracion: '2026-04-18T16:00:00.000Z',
        fechaInicio: null,
        fechaFin: null,
        generadoPor: 4,
        datos: JSON.stringify({ inventario_bajo: [{ nombre: 'Alcohol antiseptico 1L' }, { nombre: 'Jarabe para tos' }] }),
      },
    ];

    return {
      roles,
      usuarios,
      clientes,
      categorias,
      proveedores,
      productos,
      inventario,
      pedidos,
      detallesPedido,
      boletas,
      reportes,
      backups: [],
    };
  }
}
