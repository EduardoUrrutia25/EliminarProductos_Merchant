import { Controller, Post, Body, UseGuards, Logger } from '@nestjs/common';
import { VtexService } from './vtex.service';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@Controller('mcenter')
export class VtexController {
  private readonly logger = new Logger(VtexController.name); // 👈 aquí declaras el logger

  constructor(private readonly vtexService: VtexService) {}

  @UseGuards(JwtAuthGuard)
  @Post('delete-products')
  async deleteProducts(
    @Body('products') products: string[],
  ): Promise<{ success: boolean; message: string; deleted: string[]; failed: string[] }> {
    try {
      // Validaciones en el back (extra por seguridad)
      if (!products || !products.length) {
        return {
          success: false,
          message: 'No se recibieron productos para eliminar.',
          deleted: [],
          failed: [],
        };
      }

      if (products.length > 250) {
        this.logger.warn(`Intento de eliminación con ${products.length} productos (máximo 250).`);
        return {
          success: false,
          message: 'No se pueden eliminar más de 250 productos a la vez.',
          deleted: [],
          failed: [],
        };
      }

      this.logger.log(`Eliminando ${products.length} productos...`);

      await this.vtexService.recategorizeProducts(products);
      const deletionResult = await this.vtexService.deleteStoredProducts();
      this.vtexService.clearStoredProducts();

      return {
        success: deletionResult.success,
        message: deletionResult.success
          ? `Se eliminaron ${deletionResult.deleted.length} productos correctamente.`
          : `Se eliminaron ${deletionResult.deleted.length} productos, pero ${deletionResult.failed.length} fallaron.`,
        deleted: deletionResult.deleted,
        failed: deletionResult.failed,
      };
    } catch (error) {
      this.logger.error('Error en delete-products', error);

      return {
        success: false,
        message: 'Error en el servidor al procesar la eliminación',
        deleted: [],
        failed: [],
      };
    }
  }
}










  // @Delete('delete-products')
  // async deleteStoredProducts(): Promise<void> {
  //   await this.vtexService.deleteStoredProducts();
  // }

  // @UseGuards(JwtAuthGuard)
  // @Post('delete-products')
  // async recategorizeProducts(
  //   @Body('products') products: string[],
  // ): Promise<{ success: boolean; message: string }> {
  //   try {
  //     await this.vtexService.recategorizeProducts(products);

  //     const deletionResult = await this.vtexService.deleteStoredProducts(); // Ahora devuelve `boolean`

  //     if (deletionResult) {
  //       this.vtexService.clearStoredProducts();
  //       return { success: true, message: 'Productos eliminados correctamente' };
  //     } else {
  //       this.vtexService.clearStoredProducts();
  //       return { success: false, message: 'Error al eliminar productos' };
  //     }
  //   } catch (error) {
  //     return {
  //       success: false,
  //       message: 'Error en el servidor al procesar la eliminación',
  //     };
  //   }
  // }




  // @Get('list-products')
  // async getAllProducts() {
  //   try {
  //     return await this.vtexService.getAllProducts();
  //   } catch (error) {
  //     console.error('Error al obtener productos', error);
  //     throw new Error('Error al obtener productos desde VTEX');
  //   }
  // }

