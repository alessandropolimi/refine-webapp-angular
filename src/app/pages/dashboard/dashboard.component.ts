import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SurveyService } from '../../services/survey.service';

/**
 * DashboardComponent
 * ------------------
 * This component is the main dashboard after login.
 * It shows the list of surveys for the logged user and
 * allows creating, resuming or viewing surveys.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  /** Logged username (read from localStorage) */
  username = '';

  /** List of surveys returned from backend */
  surveys: any[] = [];

  /** Controls the intro / new survey screen */
  showIntro = false;

  /**
   * Dummy arrays to avoid template errors.
   * They are not fully used yet but ensure the template compiles.
   */
  users: { username: string }[] = [];
  graphs: { name: string; id?: any }[] = [];

  /** Selected icon index when creating a new survey */
  selectedIcon: number | null = null;

  /** Rating icons shown in the UI */
  icons = [
    'assets/icons/vote_0.svg',
    'assets/icons/vote_1.svg',
    'assets/icons/vote_2.svg',
    'assets/icons/vote_3.svg',
    'assets/icons/vote_4.svg'
  ];

  /**
   * Constructor
   * @param router Angular router for navigation
   * @param surveyService Service to communicate with the backend
   */
  constructor(
    private router: Router,
    private surveyService: SurveyService
  ) { }

  /**
   * ngOnInit
   * --------
   * - Checks if a user is logged in
   * - Redirects to login if not
   * - Loads surveys for the logged user
   */
  ngOnInit(): void {
    const u = localStorage.getItem('loggedUser');
    if (!u) {
      // If no user is logged, redirect to login
      this.router.navigate(['/login']);
      return;
    }

    this.username = u;

    /**
     * IMPORTANT:
     * Do NOT clear currentSurveyId or surveyMode here.
     * They are needed to resume surveys correctly.
     */
    // localStorage.removeItem('surveyMode');
    // localStorage.removeItem('currentSurveyId');

    this.loadSurveys();
  }

  /**
   * Loads surveys of the current user from the backend.
   * It also normalizes the "completed" field to boolean.
   */
  private loadSurveys() {
    this.surveyService.getSurveys(this.username).subscribe({
      next: (rows: any[]) => {
        this.surveys = (rows ?? []).map(s => ({
          ...s,
          completed: s.completed === 1 || s.completed === true || s.completed === '1'
        }));
      },
      error: err => console.error(err)
    });
  }

  /**
   * Dummy method to avoid compilation errors.
   * Can be connected later if needed.
   */
  viewUserSurveys(username: string) {
    console.log('view surveys of', username);
  }

  /**
   * Dummy method to avoid compilation errors.
   * Can be connected later if needed.
   */
  downloadGraph(g: any) {
    console.log('download graph', g);
  }

  /**
   * openSurvey
   * ----------
   * Single button behavior in the survey list:
   * - If completed -> open in "view" mode
   * - If not completed -> open in "resume" mode
   */
  openSurvey(survey: any) {
    // 1️⃣ Decide mode based on completion status
    const mode = survey.completed ? 'view' : 'resume';

    // 2️⃣ Store only the survey mode
    localStorage.setItem('surveyMode', mode);

    // 3️⃣ Navigate using the survey ID in the URL
    this.router.navigate(['/survey', survey.id]);
  }

  /**
   * Selects a rating icon when starting a new survey.
   */
  selectIcon(index: number) {
    this.selectedIcon = index;
  }

  /**
   * Prepares the UI to create a new survey.
   * Resets previous survey state.
   */
  createNewSurvey() {
    // Reset only when starting a completely new survey
    localStorage.removeItem('currentSurveyId');
    localStorage.setItem('surveyMode', 'resume');

    this.selectedIcon = null;
    this.showIntro = true;
  }

  /**
   * Creates a new survey in the backend and navigates to it.
   */
  startSurvey() {
    const username = localStorage.getItem('loggedUser');
    if (!username) {
      this.router.navigate(['/login']);
      return;
    }

    // Do nothing if no icon was selected
    if (this.selectedIcon === null) return;

    this.surveyService.createSurvey(username).subscribe({
      next: (resp: any) => {
        // Store only the survey mode
        localStorage.setItem('surveyMode', 'resume');

        this.showIntro = false;

        // Navigate to the new survey using its ID
        this.router.navigate(['/survey', resp.id]);
      },
      error: (err: any) => console.error('❌ createSurvey error:', err)
    });
  }

  /**
   * Logs out the user and clears session data.
   */
  logout() {
    localStorage.removeItem('loggedUser');
    localStorage.removeItem('currentSurveyId');
    localStorage.removeItem('surveyMode');
    this.router.navigate(['/login']);
  }
}
