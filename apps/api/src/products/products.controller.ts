// apps/api/src/products/products.controller.ts
import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // Tu nuevo guard

@Controller('products')
@UseGuards(JwtAuthGuard) // Usar este en lugar de AuthGuard('jwt')
export class ProductsController {
    // ... tus endpoints
}