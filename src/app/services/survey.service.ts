import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * SurveyService
 * -------------
 * Central service used to communicate with the backend API.
 * It handles all survey-related HTTP requests.
 */
@Injectable({ providedIn: 'root' })
export class SurveyService {

  /** Base URL of the backend API */
  private apiUrl = 'http://localhost:3001/api';

  /**
   * Constructor
   * @param http Angular HttpClient used for REST calls
   */
  constructor(private http: HttpClient) { }

  /**
   * DASHBOARD
   * ---------
   * Retrieves the list of surveys associated with a given user.
   * @param username Logged username
   */
  getSurveys(username: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/survey/${username}`);
  }

  /**
   * SURVEY
   * ------
   * Creates a new survey for a given user.
   * @param username Logged username
   */
  createSurvey(
    username: string
  ): Observable<{ id: number; username: string; date: string }> {
    return this.http.post<{ id: number; username: string; date: string }>(
      `${this.apiUrl}/survey`,
      { username }
    );
  }

  /**
   * SURVEY STEP
   * -----------
   * Saves a single step (page answers) of the survey.
   * @param payload Object containing all answers for the current step
   */
  saveStep(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/survey-step`, payload);
  }

  /**
   * SURVEY STEP
   * -----------
   * Retrieves all saved steps for a given survey.
   * @param surveyId Survey identifier
   */
  getSteps(surveyId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/survey-steps/${surveyId}`);
  }

  /**
   * SURVEY
   * ------
   * Marks a survey as completed in the backend.
   * @param id Survey identifier
   */
  markSurveyCompleted(id: number) {
    return this.http.put(
      `http://localhost:3001/api/survey/${id}/complete`,
      {}
    );
  }
}
