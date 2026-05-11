import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IntroSurvey } from './intro-survey.component';

describe('IntroSurvey', () => {
  let component: IntroSurvey;
  let fixture: ComponentFixture<IntroSurvey>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IntroSurvey]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IntroSurvey);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
