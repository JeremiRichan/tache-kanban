import { ApiProperty } from '@nestjs/swagger';

export class UserEntity {
  @ApiProperty({ example: 'clx1a2b3c4d5e6f7g8h9i0j' })
  id: string;

  @ApiProperty({ example: 'Alice Martin' })
  name: string;

  @ApiProperty({ example: 'alice@kanban.dev' })
  email: string;

  @ApiProperty({ example: '#6366f1', description: 'Couleur hexadécimale utilisée pour l’avatar' })
  avatarColor: string;
}
