import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { IDataResponse, IResponse } from '../interfaces/response.interface.js';

@Injectable()
export class ResponseTransformInterceptor<
  T = undefined,
> implements NestInterceptor<IDataResponse<T>, IResponse<T>> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<IDataResponse<T>>,
  ): Observable<IResponse<T>> {
    return next.handle().pipe(
      map(({ message, data }) => ({ success: true, message, data })),
      catchError((err) =>
        throwError(
          () =>
            new HttpException(
              { success: false, message: err.cause || err.message },
              err.status || 500,
            ),
        ),
      ),
    );
  }
}
