import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

/**
 * FinalComponent
 * --------------
 * This component represents the final screen of the survey.
 * It allows the user to select a final trust level and
 * then finishes the survey flow.
 */
@Component({
  selector: 'app-final',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './final.component.html',
  styleUrls: ['./final.component.css']
})
export class FinalComponent {

  /**
   * Index of the selected icon (0–4).
   * Null means no option has been selected yet.
   */
  selectedIcon: number | null = null;

  /**
   * Set of rating icons with descriptive labels.
   * Each icon represents a trust level.
   */
  icons = [
    { src: 'assets/icons/vote_0.svg', label: 'Very Low' },
    { src: 'assets/icons/vote_1.svg', label: 'Low' },
    { src: 'assets/icons/vote_2.svg', label: 'Neutral' },
    { src: 'assets/icons/vote_3.svg', label: 'High' },
    { src: 'assets/icons/vote_4.svg', label: 'Very High' },
  ];

  /**
   * Constructor
   * @param router Angular router used for navigation
   */
  constructor(private router: Router) {}

  /**
   * Called when the user clicks on an icon.
   * Stores the selected icon index.
   */
  selectIcon(i: number) {
    this.selectedIcon = i;
  }

  /**
   * Navigates back to the last survey page.
   * (In this case, survey with ID 7)
   */
  back() {
    this.router.navigate(['/survey', 7]);
  }

  /**
   * Finishes the survey flow.
   * - Stores the final trust value (if selected)
   * - Clears active survey data from localStorage
   * - Redirects the user to the dashboard
   */
  finish() {
    if (this.selectedIcon !== null) {
      localStorage.setItem('finalTrust', this.selectedIcon.toString());
    }

    // Survey finished => clear active survey state
    localStorage.removeItem('currentSurveyId');
    localStorage.removeItem('tempSurvey');

    this.router.navigate(['/dashboard']);
  }
}
