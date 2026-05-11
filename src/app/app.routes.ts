import { Routes } from '@angular/router';

import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { IntroSurveyComponent } from './pages/intro-survey/intro-survey.component';
import { SurveyComponent } from './pages/survey/survey.component';
import { FinalComponent } from './pages/final/final.component';

/**
 * Application routes configuration.
 * Defines navigation paths and their associated components.
 */
export const routes: Routes = [
  /**
   * Default route:
   * Redirects the root path to the login page.
   */
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  /**
   * Login page.
   */
  { path: 'login', component: LoginComponent },

  /**
   * Register page.
   * Lazy-loaded to reduce initial bundle size.
   */
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.component')
        .then(m => m.RegisterComponent)
  }, // IMPORTANT: trailing comma is required

  /**
   * Dashboard page.
   * Main entry point after successful login.
   */
  { path: 'dashboard', component: DashboardComponent },

  /**
   * Intro survey page (optional introduction step).
   */
  { path: 'intro', component: IntroSurveyComponent },

  /**
   * Survey page.
   * The survey ID is passed as a route parameter.
   */
  { path: 'survey/:id', component: SurveyComponent },

  /**
   * Safety redirect to avoid accessing /survey without an ID.
   */
  { path: 'survey', redirectTo: 'dashboard', pathMatch: 'full' },

  /**
   * Final page shown after completing the survey.
   */
  { path: 'final', component: FinalComponent },

  /**
   * Wildcard route:
   * Redirects any unknown path to login.
   */
  { path: '**', redirectTo: 'login' }
];
