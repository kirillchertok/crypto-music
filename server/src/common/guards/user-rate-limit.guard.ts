import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class UserRateLimitGuard implements CanActivate {
  private readonly maxRequests = 50;
  private readonly windowMs = 60 * 60 * 1000; // 1 час

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ user?: { id: string } }>();
    const user = request.user;

    if (!user) {
      return true;
    }

    const oneHourAgo = new Date(Date.now() - this.windowMs);

    const count = await this.prisma.listening.count({
      where: {
        userId: user.id,
        startedAt: {
          gte: oneHourAgo,
        },
      },
    });

    if (count >= this.maxRequests) {
      throw new ForbiddenException(
        'Превышен лимит прослушиваний (50 в час). Попробуйте позже.',
      );
    }

    return true;
  }
}
