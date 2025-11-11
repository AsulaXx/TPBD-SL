import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RepairAdminComponent } from './repair-admin.component';

describe('RepairAdminComponent', () => {
  let component: RepairAdminComponent;
  let fixture: ComponentFixture<RepairAdminComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepairAdminComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RepairAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
