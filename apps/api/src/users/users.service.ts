import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<UserEntity[]> {
    return this.prisma.user.findMany({
      select: { id: true, name: true, email: true, avatarColor: true },
      orderBy: { name: 'asc' },
    });
  }

  findOne(id: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, avatarColor: true },
    });
  }
}
