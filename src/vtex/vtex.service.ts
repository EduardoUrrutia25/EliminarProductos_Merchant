import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { SqlTokenService } from './sql-token.service';

@Injectable()
export class VtexService {
  private products: {
    formattedId: string;
    originalRef: string;
    eliminado: boolean;
  }[] = [];
  private readonly logger = new Logger(VtexService.name); // Logger NestJS

  constructor(
    private readonly configService: ConfigService,
    private readonly sqlTokenService: SqlTokenService,
  ) {}

  private readonly VTEX_BASE_URL =
    'https://aruma.vtexcommercestable.com.br/api/catalog/pvt/stockkeepingunit?RefId=';
  private readonly VTEX_APP_KEY = this.configService.get<string>('VTEX_KEY');
  private readonly VTEX_APP_TOKEN =
    this.configService.get<string>('VTEX_TOKEN');

  private readonly BASE_URL =
    'https://shoppingcontent.googleapis.com/content/v2.1/306535356/products';
  private readonly API_KEY = this.configService.get<string>('MC_API_KEY');

  private async fetchProductData(refId: string) {
    try {
      const response = await axios.get(`${this.VTEX_BASE_URL}${refId}`, {
        headers: {
          'X-VTEX-API-AppKey': this.VTEX_APP_KEY,
          'X-VTEX-API-AppToken': this.VTEX_APP_TOKEN,
        },
      });
      return response.data;
    } catch (error) {
      this.logger.error(
        `Error obteniendo información del producto ${refId}`,
        error.message,
      );
      return null;
    }
  }

  async recategorizeProducts(
    refIds: string[],
  ): Promise<{ refId: string; formattedId?: string; result: string }[]> {
    const responses = await Promise.all(
      refIds.map(async (refId) => {
        const productData = await this.fetchProductData(refId);

        if (productData) {
          // 🔹 Creamos el ID formateado
          const formattedId = `online:es:PE:${productData.ProductId}_${productData.Id}`;

          // 🔹 Guardamos tanto el formateado como el original
          this.products.push({
            formattedId,
            originalRef: refId,
            eliminado: false, // se puede actualizar después
          });

          this.logger.log(`Producto procesado: ${formattedId}`);

          return {
            refId, // código original
            formattedId, // código transformado
            result: 'Producto procesado correctamente',
          };
        } else {
          this.logger.warn(
            `No se encontró información para el producto ${refId}`,
          );

          return {
            refId,
            result: 'No se encontró información en la API externa',
          };
        }
      }),
    );

    return responses;
  }

  async deleteProducts(productIds: string[]): Promise<any[]> {
    const token = this.sqlTokenService.getAccessToken();

    if (!this.API_KEY) {
      this.logger.error(
        'La API_KEY no está configurada. Verifica las variables de entorno.',
      );
      throw new Error('La API_KEY no está configurada.');
    }

    if (token) {
      this.logger.log('Token obtenido correctamente');
    }

    if (!token) {
      this.logger.error('No se pudo obtener el token desde la base de datos.');
      throw new Error('Token no disponible.');
    }

    if (!productIds.length) {
      this.logger.warn('No se proporcionaron IDs de productos para eliminar.');
      return [];
    }

    const results = await Promise.all(
      productIds.map(async (productId) => {
        const url = `${this.BASE_URL}/${encodeURIComponent(productId)}?key=${this.API_KEY}`;
        this.logger.log(`Haciendo solicitud DELETE a: ${url}`);

        try {
          const response = await axios.delete(url, {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          });
          this.logger.log(`Producto ${productId} eliminado con éxito.`);
          return { productId, status: 'success', data: response.data };
        } catch (error: any) {
          const status = error.response?.status || 'desconocido';
          const data = error.response?.data || error.message;
          this.logger.error(
            `Error al eliminar producto ${productId} - Status: ${status}`,
            data,
          );
          return {
            productId,
            status: 'error',
            error: data,
            statusCode: status,
          };
        }
      }),
    );

    return results;
  }

  // async deleteStoredProducts(): Promise<boolean> {
  //   if (!this.products.length) {
  //     this.logger.warn('No hay productos almacenados para eliminar.');
  //     return false;
  //   }

  //   const productIdsToDelete = this.products.map((product) => product.id);
  //   const deletionResults = await this.deleteProducts(productIdsToDelete);

  //   const successes = deletionResults.filter(result => result.status === 'success');
  //   const errors = deletionResults.filter(result => result.status === 'error');

  //   this.logger.log(`Productos eliminados con éxito (${successes.length}): ${successes.map(r => r.productId).join(', ')}`);

  //   if (errors.length > 0) {
  //     this.logger.error(`Errores durante la eliminación (${errors.length})`);
  //     return false;
  //   }

  //   return true;
  // }

  getAllProducts(): any[] {
    this.logger.log(`Productos almacenados: ${JSON.stringify(this.products)}`);
    return this.products;
  }

  clearStoredProducts(): void {
    this.products = [];
    this.logger.log(
      'Todos los productos han sido eliminados del almacenamiento temporal.',
    );
  }

  async deleteStoredProducts(): Promise<{
  success: boolean;
  deleted: string[];
  failed: string[];
}> {
  if (!this.products.length) {
    this.logger.warn('No hay productos almacenados para eliminar.');
    return { success: false, deleted: [], failed: [] };
  }

  // Enviamos los IDs formateados a la API externa
  const formattedIds = this.products.map((p) => p.formattedId);
  const deletionResults = await this.deleteProducts(formattedIds);

  const deleted: string[] = [];
  const failed: string[] = [];

  // Mapear resultados a los originalRef
  deletionResults.forEach((result, index) => {
    const originalRef = this.products[index].originalRef; // usamos el original
    if (result.status === 'success') {
      deleted.push(originalRef);
    } else {
      failed.push(originalRef);
    }
  });

  if (failed.length > 0) {
    this.logger.error(
      `Errores durante la eliminación (${failed.length}): ${failed.join(', ')}`,
    );
  }

  return {
    success: failed.length === 0,
    deleted,
    failed,
  };
}

}
