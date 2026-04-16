import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) { }

  @Get()
  @UseGuards(JwtAuthGuard)
  async getUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        tenantId: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createUser(
    @Body() data: { email: string; passwordHash: string; tenantId: string; role?: UserRole },
  ) {
    return this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role ?? UserRole.VIEWER,
        tenant: {
          connect: { id: data.tenantId },
        },
      },
    });
  }
}