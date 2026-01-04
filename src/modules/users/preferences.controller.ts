import { Controller, Get, Put, Body, UseGuards, Request, Delete } from '@nestjs/common';
import { PreferencesService } from './preferences.service';
import { UpdatePreferenceDto } from './dto/update-preference.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('preferences')
@UseGuards(JwtAuthGuard)
export class PreferencesController {
  constructor(private readonly preferencesService: PreferencesService) {}

  @Get()
  async getPreferences(@Request() req) {
    return this.preferencesService.getPreferences(req.user.userId);
  }

  @Put()
  async updatePreferences(@Request() req, @Body() updateDto: UpdatePreferenceDto) {
    return this.preferencesService.updatePreferences(req.user.userId, updateDto);
  }

  @Delete()
  async resetPreferences(@Request() req) {
    return this.preferencesService.resetPreferences(req.user.userId);
  }
}
