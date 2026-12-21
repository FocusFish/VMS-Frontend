import { waitForAsync, TestBed } from "@angular/core/testing";

import { DistanceBetweenPointsComponent } from "./distance-between-points.component";
import Map from "ol/Map";

describe("DistanceBetweenPointsComponent", () => {
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [DistanceBetweenPointsComponent],
    }).compileComponents();
  }));

  const setup = () => {
    const fixture = TestBed.createComponent(DistanceBetweenPointsComponent);
    const component = fixture.componentInstance;
    component.map = vi.mockObject(new Map());
    return { fixture, component };
  };

  it("should create", () => {
    const { component } = setup();
    expect(component).toBeTruthy();
  });
});
