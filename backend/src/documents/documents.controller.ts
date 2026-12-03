import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { AuthGuard } from '../auth/guards/auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { resolveOrganizationId } from '../organizations/utils/resolve-organization-id.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type.js';

import { DocumentsService } from './documents.service.js';
import type { FindAllDocumentsInput, UpdateDocumentInput } from './documents.service.js';

import { CreateDocumentDto } from './dto/create-document.dto.js';
import { UpdateDocumentDto } from './dto/update-document.dto.js';
import { FindAllDocumentsDto } from './dto/find-all-documents.dto.js';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

@Controller('documents')
@UseGuards(AuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('info')
  getModuleInfo(): { name: string; status: string } {
    return this.documentsService.getModuleInfo();
  }

  @Get()
  findAll(
    @Query() query: FindAllDocumentsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-organization-id') requestedOrganizationId?: string,
  ) {
    const organizationId = resolveOrganizationId(user, requestedOrganizationId);

    const input: FindAllDocumentsInput = query;

    return this.documentsService.findAll(organizationId, input);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-organization-id') requestedOrganizationId?: string,
  ) {
    const organizationId = resolveOrganizationId(user, requestedOrganizationId);

    return this.documentsService.findOne(id, organizationId);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 4,
        parts: 5,
      },
    }),
  )
  createDocument(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: CreateDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-organization-id') requestedOrganizationId?: string,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: 'FILE_REQUIRED',
        message: 'A file must be uploaded',
      });
    }

    const organizationId = resolveOrganizationId(user, requestedOrganizationId);

    return this.documentsService.createDocument({
      title: dto.title,
      category: dto.category,
      file,
      organizationId,
      uploadedById: user.id,
    });
  }

  @Patch(':id')
  updateDocument(
    @Param('id') id: string,
    @Body() dto: UpdateDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-organization-id') requestedOrganizationId?: string,
  ) {
    const organizationId = resolveOrganizationId(user, requestedOrganizationId);

    const input: UpdateDocumentInput = {
      title: dto.title,
    };

    return this.documentsService.updateDocument(id, organizationId, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteDocument(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-organization-id') requestedOrganizationId?: string,
  ) {
    const organizationId = resolveOrganizationId(user, requestedOrganizationId);

    return this.documentsService.deleteDocument(id, organizationId);
  }
}
