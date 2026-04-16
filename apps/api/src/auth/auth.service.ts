import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as path from 'path';

@Injectable()
export class AuthService {
  private privateKey: string;
  private publicKey: string;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    const privateKeyPath = this.configService.get<string>('JWT_PRIVATE_KEY_PATH') || 'keys/private.pem';
    const publicKeyPath = this.configService.get<string>('JWT_PUBLIC_KEY_PATH') || 'keys/public.pem';
    const absolutePrivatePath = path.join(process.cwd(), privateKeyPath);
    const absolutePublicPath = path.join(process.cwd(), publicKeyPath);

    try {
      this.privateKey = readFileSync(absolutePrivatePath, 'utf8');
      this.publicKey = readFileSync(absolutePublicPath, 'utf8');
    } catch (error) {
      console.error('Error loading keys:', error);
      throw new Error('Failed to load JWT keys');
    }
  }

  async validateUser(email: string, password: string) {
    // Usar any para evitar errores de tipos mientras se actualizan
    const user = await (this.prisma as any).user.findUnique({
      where: { email },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return user;
  }

  async login(user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Usuario no válido');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    const accessToken = this.jwtService.sign(payload, {
      privateKey: this.privateKey,
      algorithm: 'RS256',
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES') || '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      privateKey: this.privateKey,
      algorithm: 'RS256',
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES') || '7d',
    });

    await (this.prisma as any).user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        tenantSlug: user.tenant?.slug,
      },
    };
  }

  async register(data: {
    email: string;
    password: string;
    name?: string;
    companyName: string;
    tenantId: string;
  }) {
    const existingUser = await (this.prisma as any).user.findFirst({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('El email ya está registrado');
    }

    const tenant = await (this.prisma as any).tenant.create({
      data: {
        name: data.companyName,
        slug: data.tenantId,
        plan: 'FREE',
      },
    });

    const saltRounds = parseInt(this.configService.get('BCRYPT_SALT_ROUNDS') || '12', 10);
    const hashedPassword = await bcrypt.hash(data.password, saltRounds);

    const user = await (this.prisma as any).user.create({
      data: {
        email: data.email,
        name: data.name || null,
        passwordHash: hashedPassword,
        role: 'SUPER_ADMIN',
        tenantId: tenant.id,
      },
      include: { tenant: true },
    });

    return this.login(user);
  }

  async refreshTokens(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        publicKey: this.publicKey,
        algorithms: ['RS256'],
      });

      const user = await (this.prisma as any).user.findUnique({
        where: { id: payload.sub },
        include: { tenant: true },
      });

      if (!user || user.refreshToken !== refreshToken) {
        throw new UnauthorizedException('Refresh token inválido');
      }

      const newPayload = {
        sub: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      };

      const newAccessToken = this.jwtService.sign(newPayload, {
        privateKey: this.privateKey,
        algorithm: 'RS256',
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRES') || '15m',
      });

      const newRefreshToken = this.jwtService.sign(newPayload, {
        privateKey: this.privateKey,
        algorithm: 'RS256',
        expiresIn: this.configService.get('JWT_REFRESH_EXPIRES') || '7d',
      });

      await (this.prisma as any).user.update({
        where: { id: user.id },
        data: { refreshToken: newRefreshToken },
      });

      return {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
      };
    } catch (error) {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
  }

  async logout(userId: string) {
    await (this.prisma as any).user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    return { message: 'Sesión cerrada exitosamente' };
  }
}