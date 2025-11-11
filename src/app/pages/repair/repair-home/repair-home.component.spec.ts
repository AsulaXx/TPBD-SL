import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RepairHomeComponent } from './repair-home.component';

describe('RepairHomeComponent', () => {
  let component: RepairHomeComponent;
  let fixture: ComponentFixture<RepairHomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepairHomeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RepairHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
