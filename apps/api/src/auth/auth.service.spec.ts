jest.mock('bcrypt', () => ({
    compare: jest.fn(),
    hash: jest.fn(),
}));

// ✅ Solo mockear readFileSync, mantener el resto de fs intacto
jest.mock('fs', () => ({
    ...jest.requireActual('fs'),  // conserva existsSync y todo lo demás
    readFileSync: jest.fn((filePath: string) => {
        if (String(filePath).includes('.pem')) return 'mock-key';
        return jest.requireActual('fs').readFileSync(filePath);
    }),
}));

// Ahora sí los imports
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';




const mockPrisma = {
    user: {
        findUnique: jest.fn(),
        update: jest.fn(),
    },
};

const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-token'),
    verify: jest.fn(),
};

const mockConfigService = {
    get: jest.fn().mockReturnValue(null),
};

const mockUser = {
    id: 'user-123',
    email: 'postman@test.com',
    password: '$2b$12$hashedpassword',
    name: 'Usuario Test',
    role: 'SUPER_ADMIN',
    companyId: 'company-123',
    refreshToken: 'valid-refresh-token',
    company: {
        id: 'company-123',
        tenantId: 'tenant_001',
    },
};

describe('AuthService', () => {
    let service: AuthService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                { provide: PrismaService, useValue: mockPrisma },
                { provide: JwtService, useValue: mockJwtService },
                { provide: ConfigService, useValue: mockConfigService },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
        jest.clearAllMocks();
    });

    // ─── TEST 1: Login correcto ───────────────────────────────────────────
    describe('validateUser', () => {
        it('debe retornar el usuario si las credenciales son correctas', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(mockUser);
            (bcrypt.compare as jest.Mock).mockResolvedValue(true); // ← así

            const result = await service.validateUser('postman@test.com', '123456');
            expect(result).toEqual(mockUser);
        });

        // ─── TEST 2: Password incorrecto ──────────────────────────────────
        it('debe lanzar UnauthorizedException si el password es incorrecto', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(mockUser);
            (bcrypt.compare as jest.Mock).mockResolvedValue(false); // ← así

            await expect(
                service.validateUser('postman@test.com', 'password-malo'),
            ).rejects.toThrow(UnauthorizedException);
        });

        it('debe lanzar UnauthorizedException si el usuario no existe', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            await expect(
                service.validateUser('noexiste@test.com', '123456'),
            ).rejects.toThrow(UnauthorizedException);
        });
    });

    // ─── TEST 3: Token expirado en refreshTokens ──────────────────────────
    describe('refreshTokens', () => {
        it('debe lanzar UnauthorizedException si el refresh token está expirado', async () => {
            mockJwtService.verify.mockImplementation(() => {
                throw new Error('jwt expired');
            });

            await expect(
                service.refreshTokens('token-expirado'),
            ).rejects.toThrow(UnauthorizedException);
        });

        // ─── TEST 4: Refresh token rotado ─────────────────────────────────
        it('debe lanzar UnauthorizedException si el refresh token no coincide (ya fue rotado)', async () => {
            mockJwtService.verify.mockReturnValue({ sub: 'user-123' });
            mockPrisma.user.findUnique.mockResolvedValue({
                ...mockUser,
                refreshToken: 'token-diferente', // el guardado en BD es distinto
            });

            await expect(
                service.refreshTokens('token-viejo-rotado'),
            ).rejects.toThrow(UnauthorizedException);
        });

        it('debe retornar nuevos tokens si el refresh token es válido', async () => {
            mockJwtService.verify.mockReturnValue({ sub: 'user-123' });
            mockPrisma.user.findUnique.mockResolvedValue({
                ...mockUser,
                refreshToken: 'valid-refresh-token',
            });
            mockJwtService.sign.mockReturnValue('nuevo-token');
            mockPrisma.user.update.mockResolvedValue({});

            const result = await service.refreshTokens('valid-refresh-token');

            expect(result).toHaveProperty('access_token');
            expect(result).toHaveProperty('refresh_token');
        });
    });
});