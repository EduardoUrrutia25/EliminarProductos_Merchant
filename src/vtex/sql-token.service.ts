import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import axios from 'axios';

@Injectable()
export class SqlTokenService implements OnModuleInit {
  private accessToken: string | null = null;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    console.log('🚀 Inicializando y obteniendo token...');
    await this.fetchTokenFromAPI();
  }

  async fetchTokenFromAPI(): Promise<string | null> {
    const apiUrl = this.configService.get<string>('TOKEN_API_URL');  

    try {
      const response = await axios.get(apiUrl);
      const token = response.data?.token;
      if (!token) {
        console.warn('⚠️ Token no encontrado en la respuesta.');
        return null;
      }

      this.accessToken = token;
      console.log('✔️ Token obtenido desde API externa');
      return token;
    } catch (error) {
      console.error('❌ Error al obtener token desde la API:', error.message);
      return null;
    }
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  @Cron('0 */25 * * * *') // Cada 25 minutos
  async refreshToken() {
    console.log('🔄 Refrescando token desde API externa...');
    await this.fetchTokenFromAPI();
  }
}
