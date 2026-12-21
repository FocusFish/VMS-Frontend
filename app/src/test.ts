import "@angular/compiler";
import "zone.js";
import "zone.js/plugins/zone-testing";
import "zone.js/plugins/vitest-patch";

import { getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";

// Initialize the Angular testing environment
const testBed = getTestBed();
if (!testBed.platform) {
  testBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
}
