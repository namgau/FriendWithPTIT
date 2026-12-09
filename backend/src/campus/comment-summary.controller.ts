import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../common/request-user';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RateLimit, RateLimitGuard } from '../common/rate-limit';
import { CommentSummaryService } from './comment-summary.service';

@Controller('campus')
@UseGuards(JwtAuthGuard, RateLimitGuard)
export class CommentSummaryController {
  constructor(private readonly summaries: CommentSummaryService) {}

  /** Cheap to poll: reads one cached row; the model runs in the background at most once per post. */
  @Get('posts/:id/comment-summary')
  @RateLimit({ key: 'campus-summary', limit: 30, windowMs: 60_000 })
  get(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 404 })) id: string) {
    return this.summaries.get(user.userId, id);
  }
}
