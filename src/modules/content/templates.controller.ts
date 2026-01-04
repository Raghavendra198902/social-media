import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto, UpdateTemplateDto, RenderTemplateDto } from './dto/template.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('templates')
@UseGuards(JwtAuthGuard)
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Post()
  async createTemplate(@Request() req, @Body() createDto: CreateTemplateDto) {
    return this.templatesService.createTemplate(req.user.userId, createDto);
  }

  @Get()
  async getTemplates(@Request() req) {
    return this.templatesService.getTemplates(req.user.userId);
  }

  @Get('popular')
  async getPopularTemplates(@Query('limit') limit?: number) {
    return this.templatesService.getPopularTemplates(limit ? parseInt(limit.toString()) : 10);
  }

  @Get('category/:category')
  async getTemplatesByCategory(@Param('category') category: string) {
    return this.templatesService.getTemplatesByCategory(category);
  }

  @Get(':id')
  async getTemplate(@Param('id') id: string, @Request() req) {
    return this.templatesService.getTemplate(id, req.user.userId);
  }

  @Put(':id')
  async updateTemplate(
    @Param('id') id: string,
    @Request() req,
    @Body() updateDto: UpdateTemplateDto,
  ) {
    return this.templatesService.updateTemplate(id, req.user.userId, updateDto);
  }

  @Delete(':id')
  async deleteTemplate(@Param('id') id: string, @Request() req) {
    await this.templatesService.deleteTemplate(id, req.user.userId);
    return { message: 'Template deleted successfully' };
  }

  @Post('render')
  async renderTemplate(@Request() req, @Body() renderDto: RenderTemplateDto) {
    const content = await this.templatesService.renderTemplate(
      renderDto.templateId,
      renderDto.variables || {},
      req.user.userId,
    );
    return { content };
  }
}
