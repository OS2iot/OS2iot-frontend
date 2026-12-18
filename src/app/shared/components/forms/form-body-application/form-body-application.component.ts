import { HttpErrorResponse } from "@angular/common/http";
import { Component, Input, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { PermissionResponse, PermissionType } from "@app/admin/permission/permission.model";
import { PermissionService } from "@app/admin/permission/permission.service";
import { ControlledPropertyTypes } from "@app/device-model/Enums/controlled-propperty.enum";
import { Application, ApplicationRequest } from "@applications/application.model";
import { ApplicationService } from "@applications/application.service";
import { ApplicationStatus, ApplicationStatusEntries } from "@applications/enums/status.enum";
import { TranslateService } from "@ngx-translate/core";
import { ApplicationDeviceTypeEntries, ApplicationDeviceTypes } from "@shared/enums/device-type";
import { MeService } from "@shared/services/me.service";
import { RestService } from "@shared/services/rest.service";
import { SharedVariableService } from "@shared/shared-variable/shared-variable.service";
import { isPhoneNumberValid } from "@shared/validators/phone-number.validator";
import { ReplaySubject, Subject, Subscription } from "rxjs";
import { takeUntil } from "rxjs/operators";
import { keyValueListToMetadata, metadataToKeyValueList } from "@shared/helpers/metadata.helper";
import { TranslatableError } from "@shared/translatable-error";
import { addWarning } from "@angular-devkit/build-angular/src/utils/webpack-diagnostics";

export class User {
  public name: string;
  public email: string;
  public password: string;
  public hobbies: string;
}

interface DropdownOption {
  label: string;
  value: string | number;
}

@Component({
  selector: "app-form-body-application",
  templateUrl: "./form-body-application.component.html",
  styleUrls: ["./form-body-application.component.scss"],
  standalone: false,
})
export class FormBodyApplicationComponent implements OnInit, OnDestroy {
  @Input() submitButton: string;
  public payLoad = "";
  public applicationsSubscription: Subscription;
  public errorMessages: string[];
  public errorFields: string[];
  /**
   * External error messages, e.g.
   *
   * {
   *   "name": [
   *     "name must be longer than or equal to 1 characters"
   *   ],
   *   "contactPersons": {
   *     "1": {
   *       "name": [
   *         "name should not be empty"
   *       ],
   *       "email": [
   *         "email must be an email"
   *       ],
   *       "phone": [
   *         "phone must be a valid phone number"
   *       ]
   *     }
   *   }
   * }
   */
  public externalErrorMessages: object;
  public formFailedSubmit = false;
  application = new ApplicationRequest();
  model = new User();
  statuses: DropdownOption[] = [];
  serializedStartDate = new UntypedFormControl();
  serializedEndDate = new UntypedFormControl();
  phoneCtrl: UntypedFormControl;
  controlledProperties = Object.values(ControlledPropertyTypes);
  deviceTypes: DropdownOption[] = [];
  permissionsSubscription: Subscription;
  public permissions: PermissionResponse[];
  public permissionMultiCtrl: UntypedFormControl = new UntypedFormControl();
  public permissionMultiFilterCtrl: UntypedFormControl = new UntypedFormControl();
  public filteredPermissionsMulti: ReplaySubject<PermissionResponse[]> = new ReplaySubject<PermissionResponse[]>(1);
  private id: number;
  private _onDestroy = new Subject<void>();
  metadataTags: { key?: string; value?: string }[] = [];
  errorMetadataFieldId: string | undefined;

  constructor(
    private restService: RestService,
    private applicationService: ApplicationService,
    private route: ActivatedRoute,
    public translate: TranslateService,
    private router: Router,
    private permissionService: PermissionService,
    private sharedVariableService: SharedVariableService,
    private meService: MeService
  ) {
    this.fillDefaultMetadata();
    this.phoneCtrl = new UntypedFormControl(this.application.contactPhone, [isPhoneNumberValid()]);
  }

  ngOnInit(): void {
    this.translate.use("da");
    this.id = +this.route.snapshot.paramMap.get("id");
    if (this.id) {
      this.getApplication(this.id);
    }
    this.getPermissions(this.sharedVariableService.getUserInfo().user.id);

    const statusTranslationPrefix = "APPLICATION.STATUS.";
    const statusTranslationKeys = ApplicationStatusEntries.map(x => `${statusTranslationPrefix}${x.key}`);
    const deviceTypeTranslationPrefix = "IOT-DEVICE-TYPES.";
    const deviceTypeTranslationKeys = ApplicationDeviceTypeEntries.map(x => `${deviceTypeTranslationPrefix}${x.key}`);
    this.translate
      .get([...statusTranslationKeys, ...deviceTypeTranslationKeys, deviceTypeTranslationPrefix + "OTHER"])
      .subscribe(translations => {
        // Populate the dropdown options with a translated label and the enum value
        const statusOptions: DropdownOption[] = ApplicationStatusEntries.map(entry => ({
          label: translations[statusTranslationPrefix + entry.key],
          value: ApplicationStatus[entry.key],
        }));
        this.statuses.push(...statusOptions);

        const deviceTypeOptions: DropdownOption[] = ApplicationDeviceTypeEntries.filter(
          e => !["MQTT"].includes(e.key)
        ).map(entry => ({
          label: translations[deviceTypeTranslationPrefix + entry.key],
          value: ApplicationDeviceTypes[entry.key],
        }));
        this.deviceTypes.push(...deviceTypeOptions);
      });

    this.permissionMultiFilterCtrl.valueChanges.pipe(takeUntil(this._onDestroy)).subscribe(() => {
      this.filterPermissionsMulti();
    });
  }

  filterPermissionsMulti() {
    if (!this.permissions) {
      return;
    }
    let search = this.permissionMultiFilterCtrl.value;
    if (!search) {
      this.filteredPermissionsMulti.next(this.permissions.slice());
      return;
    }

    search = search.toLowerCase();
    this.filteredPermissionsMulti.next(this.permissions.filter(p => p.name.toLowerCase().indexOf(search) > -1));
  }

  fillDefaultMetadata() {
    this.application.status = this.application.status ?? ApplicationStatus["NONE"];
  }

  getApplication(id: number): void {
    this.applicationsSubscription = this.restService
      .get("application", {}, id)
      .subscribe((application: Application) => {
        this.application = new ApplicationRequest();
        this.application.name = application.name;
        this.application.description = application.description;
        this.application.organizationId = application.belongsTo.id;
        this.application.status = application.status;
        this.application.startDate = application.startDate;
        this.application.endDate = application.endDate;

        if (this.application.startDate) {
          this.serializedStartDate.setValue(new Date(this.application.startDate));
        }
        if (this.application.endDate) {
          this.serializedEndDate.setValue(new Date(this.application.endDate));
        }
        this.application.category = application.category;
        this.application.owner = application.owner;
        this.application.contactPerson = application.contactPerson;
        this.application.contactEmail = application.contactEmail;
        this.application.contactPhone = application.contactPhone;
        this.application.contactPersons = application.contactPersons ?? [];
        this.phoneCtrl.setValue(application.contactPhone);
        this.application.personalData = application.personalData;
        this.application.hardware = application.hardware;
        this.application.controlledProperties = application.controlledProperties.map(ctrlProperty => ctrlProperty.type);
        this.application.deviceTypes = application.deviceTypes.map(deviceType => deviceType.type);
        this.application.permissionIds = application.permissionIds;
        this.permissionMultiCtrl.setValue(this.application.permissionIds);
        if (application.metadata) {
          this.metadataTags = metadataToKeyValueList(application.metadata) ?? [];
        }

        this.fillDefaultMetadata();
      });
  }

  onSubmit(): void {
    if (this.serializedStartDate.invalid) {
      // Depending on what date component is used, it might use its own highlighting
      this.handleError(this.buildErrorMessage("MESSAGE.INVALID-DATE"), "application.startDate");
      return;
    } else if (this.serializedEndDate.invalid) {
      this.handleError(this.buildErrorMessage("MESSAGE.INVALID-DATE"), "application.endDate");
      return;
    }

    this.application.organizationId = this.sharedVariableService.getSelectedOrganisationId();
    this.application.startDate = this.serializedStartDate.value?.toISOString();
    this.application.endDate = this.serializedEndDate.value?.toISOString();
    this.application.contactPhone = this.phoneCtrl.value ? this.phoneCtrl.value : null;

    try {
      this.application.metadata = keyValueListToMetadata(this.metadataTags);
    } catch (error) {
      let message = error.message;
      if (error instanceof TranslatableError) {
        // @todo Can we safely use `instant` here?
        message = this.translate.instant(message, error.context);
      }
      this.handleError(this.buildErrorMessage(message), "application.metadata");
      return;
    }

    if (this.id) {
      this.updateApplication(this.id);
    } else {
      this.postApplication();
    }
  }

  updateApplication(id: number): void {
    this.applicationService.updateApplication(this.application, id).subscribe({
      next: response => {
        console.log(response);
        this.router.navigateByUrl("/applications");
      },
      error: (error: HttpErrorResponse) => {
        this.handleError(error);
      },
    });
  }

  postApplication(): void {
    this.applicationService.createApplication(this.application).subscribe({
      next: () => {
        this.router.navigateByUrl("/applications");
      },
      error: (error: HttpErrorResponse) => {
        this.handleError(error);
      },
    });
  }

  setExternalErrorMessages(errorMessages: object, path: string[], err: any): void {
    if (err.children && err.children.length > 0) {
      errorMessages[err.property] = {};
      err.children.forEach((child: any) =>
        this.setExternalErrorMessages(errorMessages[err.property], path.concat(err.property), child)
      );
    } else if (err.constraints) {
      const key = path.concat(err.property).join(".");
      const messages: string[] = Object.values(err.constraints);
      errorMessages[err.property] = messages;

      if (path.length > 0) {
        this.errorFields.push(key);
        this.errorMessages = this.errorMessages.concat(messages);
      }
    }
  }

  externalError(error: Pick<HttpErrorResponse, "error">) {
    error.error.message.forEach(err => {
      if (err.constraints) {
        this.errorFields.push(err.property);
        this.errorMessages = this.errorMessages.concat(Object.values(err.constraints));
      }
      this.setExternalErrorMessages(this.externalErrorMessages, [], err);
    });
    this.formFailedSubmit = true;
  }

  backendError(error: Pick<HttpErrorResponse, "error">, errorField = "name") {
    this.translate.get([error.error.message]).subscribe(translations => {
      this.errorMessages.push(translations[error.error.message]);
    });
    this.errorFields.push(errorField);
  }

  routeBack(): void {
    this.router.navigateByUrl("/applications");
  }

  public compare(o1: any, o2: any): boolean {
    return o1 === o2;
  }

  getPermissions(userId: number) {
    this.permissionsSubscription = this.permissionService
      .getPermissions(
        1000,
        0,
        undefined,
        undefined,
        this.meService.hasGlobalAdmin() ? undefined : userId,
        this.sharedVariableService.getSelectedOrganisationId()
      )
      .subscribe(res => {
        this.permissions = res.data.sort((a, b) => a.name.localeCompare(b.name, "da-DK", { numeric: true }));
        this.filteredPermissionsMulti.next(this.permissions.slice());
        if (!this.id) {
          this.application.permissionIds = this.permissions.map(permission => {
            if (
              permission.automaticallyAddNewApplications &&
              permission.type.find(
                permissionType =>
                  permissionType.type === PermissionType.OrganizationApplicationAdmin ||
                  permissionType.type === PermissionType.Read
              )
            ) {
              return permission.id;
            }
          });
          this.permissionMultiCtrl.setValue(this.application.permissionIds);
        }
      });
  }

  ngOnDestroy() {
    // prevent memory leak by unsubscribing
    if (this.applicationsSubscription) {
      this.applicationsSubscription.unsubscribe();
    }
    this._onDestroy.next();
    this._onDestroy.complete();
  }

  private buildErrorMessage(message: string): Pick<HttpErrorResponse, "error"> {
    return {
      error: {
        message,
      },
    };
  }

  private handleError(error: Pick<HttpErrorResponse, "error">, errorField?: string) {
    this.errorFields = [];
    this.errorMessages = [];
    this.externalErrorMessages = {};

    // Temp fix till we standardise backend error handling
    if (error.error?.message[0]?.property) {
      this.externalError(error);
    } else {
      this.backendError(error, errorField);
    }

    this.formFailedSubmit = true;
  }
}
