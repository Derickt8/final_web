import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
    ApplicationConfig,
    importProvidersFrom,
    provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import {
    provideClientHydration,
    withIncrementalHydration,
} from '@angular/platform-browser';
import {
    provideRouter,
    withComponentInputBinding,
    withInMemoryScrolling,
} from '@angular/router';
import { NgxSpinnerModule } from 'ngx-spinner';
import { authInterceptor } from '@/app/core/auth/auth.interceptor';
import { provideIcons } from '@/app/core/icons/provider';
import { provideTheming } from '@/app/core/theming';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
    providers: [
        importProvidersFrom(
            NgxSpinnerModule.forRoot({ type: 'ball-spin-clockwise' }),
        ),
        provideBrowserGlobalErrorListeners(),
        provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
        provideClientHydration(withIncrementalHydration()),
        provideRouter(
            routes,
            withComponentInputBinding(),
            withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
        ),
        {
            provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
            useValue: {
                subscriptSizing: 'dynamic',
            },
        },
        provideNativeDateAdapter(),
        provideIcons(),
        provideTheming({
            scheme: 'system',
            primary: '#059669',
            error: '#dc2626',
        }),
    ],
};
