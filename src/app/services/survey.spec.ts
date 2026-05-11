import { TestBed } from '@angular/core/testing';

import { Srvey } from './survey.service';

describe('Srvey', () => {
  let service: Srvey;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Srvey);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
