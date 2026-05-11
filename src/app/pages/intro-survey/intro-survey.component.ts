import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-intro-survey',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './intro-survey.component.html',
  styleUrls: ['./intro-survey.component.css']
})
export class IntroSurveyComponent {
  selectedIcon: number | null = null;

  icons = [
    { src: 'assets/icons/vote_0.svg', label: 'Very Low' },
    { src: 'assets/icons/vote_1.svg', label: 'Low' },
    { src: 'assets/icons/vote_2.svg', label: 'Neutral' },
    { src: 'assets/icons/vote_3.svg', label: 'High' },
    { src: 'assets/icons/vote_4.svg', label: 'Very High' },
  ];

  constructor(private router: Router) {}

  selectIcon(index: number) {
    this.selectedIcon = index;
  }

  startSurvey() {
    if (this.selectedIcon !== null) {
      this.router.navigate(['/survey', 1]); // redirige al primer cuestionario
    } else {
      alert('Please select an option before continuing.');
    }
  }
}
