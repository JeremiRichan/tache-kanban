import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskEntity } from './entities/task.entity';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({ summary: 'Liste les tâches (filtre par statut / assigné, recherche par titre)' })
  @ApiOkResponse({ type: [TaskEntity] })
  @ApiBadRequestResponse({ description: 'Filtres contradictoires (assigneeId + unassigned)' })
  findAll(@Query() query: QueryTasksDto) {
    return this.tasksService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupère une tâche' })
  @ApiOkResponse({ type: TaskEntity })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crée une tâche' })
  @ApiCreatedResponse({ type: TaskEntity })
  @ApiBadRequestResponse({ description: 'Payload invalide ou assigné inconnu' })
  create(@Body() dto: CreateTaskDto) {
    return this.tasksService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Met à jour une tâche (partiel, utilisé aussi pour changer de colonne)',
  })
  @ApiOkResponse({ type: TaskEntity })
  @ApiBadRequestResponse({ description: 'Payload invalide ou assigné inconnu' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprime une tâche' })
  @ApiNoContentResponse({ description: 'Tâche supprimée' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  remove(@Param('id') id: string) {
    return this.tasksService.remove(id);
  }
}
