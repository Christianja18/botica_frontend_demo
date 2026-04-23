import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { appSettings } from '../../config/app.settings';
import { DemoApiStore } from './demo-api.store';

export const demoApiInterceptor: HttpInterceptorFn = (request, next) => {
  const normalizedBase = appSettings.apiBaseUrl.replace(/\/$/, '');

  if (!appSettings.demoMode || !request.url.startsWith(normalizedBase)) {
    return next(request);
  }

  return inject(DemoApiStore).handle(request);
};
