import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class AuthService {
  private google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

  constructor(private jwt: JwtService) {}

  private readonly ALLOWED_EMAILS = [
   
    'urrutiaveduardo@gmail.com',
  ];

  async loginWithGoogle(idToken: string) {
    if (!idToken) throw new UnauthorizedException('Token requerido');

    const ticket = await this.google.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) throw new UnauthorizedException('Token inválido');
    if (!payload.email || payload.email_verified === false) {
      throw new UnauthorizedException('Email no verificado');
    }

    // 🚨 Validar que esté en la lista permitida
    if (!this.ALLOWED_EMAILS.includes(payload.email)) {
      throw new UnauthorizedException('Tu correo no tiene acceso autorizado');
    }

    // Aquí podrías upsert a tu BD y cargar roles reales
    const userPayload = {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      roles: ['user'], // por defecto; ajusta según tu BD
      perms: [], // permisos si usas esquema granular
    };

    const access_token = this.jwt.sign(userPayload);
    return { access_token, user: userPayload };
  }
}
