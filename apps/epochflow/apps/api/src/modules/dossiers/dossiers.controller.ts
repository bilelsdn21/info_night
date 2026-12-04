import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  DossierEvent,
  Role,
  type DossierDetail,
  type DossierSummary,
  type PersonRef,
} from '@epochflow/shared';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { validationError } from './dossier.validation.js';
import { DossiersService } from './dossiers.service.js';

const EVENTS = new Set<string>(Object.values(DossierEvent));

/** Dossiers du cycle de vie. L'administrateur technique n'y a pas accès (aucun droit métier). */
@Roles(Role.RH, Role.IT, Role.MANAGER, Role.COLLABORATEUR)
@Controller('dossiers')
export class DossiersController {
  constructor(private readonly dossiers: DossiersService) {}

  /** Liste des dossiers visibles ; `?mine=true` : seulement les demandes de l'utilisateur. */
  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('mine') mine?: string,
  ): Promise<DossierSummary[]> {
    return this.dossiers.list(user, { mine: mine === 'true' });
  }

  /** Managers sélectionnables dans une demande d'arrivée. */
  @Roles(Role.RH)
  @Get('managers')
  managers(): Promise<PersonRef[]> {
    return this.dossiers.managers();
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<DossierDetail> {
    return this.dossiers.get(user, id);
  }

  /** Demande d'arrivée (F1, étape 1) : réservée aux RH. */
  @Roles(Role.RH)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown): Promise<DossierDetail> {
    return this.dossiers.create(user, body);
  }

  /**
   * Déclenche un événement de la machine (prise en charge, décision, reprise...).
   * 400 saisie invalide, 403 rôle ou séparation des rôles, 404 dossier invisible,
   * 409 transition interdite depuis l'état courant.
   */
  @Post(':id/transitions')
  @HttpCode(200)
  transition(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ): Promise<DossierDetail> {
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    if (typeof raw.event !== 'string' || !EVENTS.has(raw.event)) {
      throw validationError({ event: 'invalid' });
    }
    return this.dossiers.transition(user, id, raw.event as DossierEvent, raw);
  }

  /** Prise en main guidée (élément 3) : `{ "done": true | false }`. Réservé au collaborateur. */
  @Put(':id/onboarding/:step')
  onboarding(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('step') step: string,
    @Body() body: unknown,
  ): Promise<DossierDetail> {
    const done = body && typeof body === 'object' ? (body as { done?: unknown }).done : undefined;
    return this.dossiers.setOnboarding(user, id, step, done);
  }
}
