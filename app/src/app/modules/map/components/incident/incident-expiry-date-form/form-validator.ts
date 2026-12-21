import {
  UntypedFormGroup,
  UntypedFormControl,
  Validators,
  ValidatorFn,
} from "@angular/forms";
import CustomValidators from "@validators/.";

export const createIncidentExpiryDateFormValidator = () => {
  return new UntypedFormGroup({
    expiryDate: new UntypedFormControl(null, [
      CustomValidators.momentValid as ValidatorFn,
    ]),
    note: new UntypedFormControl("", [Validators.required]),
  });
};
