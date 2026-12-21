import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnChanges,
} from "@angular/core";
import { UntypedFormGroup } from "@angular/forms";

import { IncidentTypes } from "@data/incident";
import { createIncidentStatusFormValidator } from "./form-validator";
import { errorMessage } from "@app/helpers/validators/error-messages";
import { StatusTranslationKeys } from "@data/incident/incident.types";

@Component({
  selector: "map-incident-status-form",
  templateUrl: "./incident-status-form.component.html",
  styleUrls: ["./incident-status-form.component.scss"],
  standalone: false,
})
export class IncidentStatusFormComponent implements OnChanges {
  @Input() status: string;
  @Input() changeStatus: (status: string) => void;
  @Output() triggerShowLog = new EventEmitter();

  public formValidator: UntypedFormGroup;

  ngOnChanges() {
    this.formValidator = createIncidentStatusFormValidator(this.status);
  }

  save() {
    this.changeStatus(this.formValidator.value.status);
  }

  getStatusKeys() {
    return Object.keys(IncidentTypes.StatusTranslations);
  }

  getStatusText(status: string) {
    return IncidentTypes.StatusTranslations[status as StatusTranslationKeys];
  }

  getErrors(path: string[]) {
    const errors = this.formValidator.get(path)?.errors;
    return !errors ? [] : Object.keys(errors);
  }

  errorMessage(error: string) {
    return errorMessage(error);
  }
}
