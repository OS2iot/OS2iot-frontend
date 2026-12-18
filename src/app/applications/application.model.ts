import { PermissionResponse } from "@app/admin/permission/permission.model";
import { ControlledPropertyTypes } from "@app/device-model/Enums/controlled-propperty.enum";
import { ApplicationDeviceTypeUnion } from "@shared/enums/device-type";
import { ControlledProperty } from "@shared/models/controlled-property.model";
import { Organisation } from "../admin/organisation/organisation.model";
import { ApplicationStatus } from "./enums/status.enum";
import { IotDevice } from "./iot-devices/iot-device.model";
import { ApplicationDeviceType } from "./models/application-device-type.model";
import { DataTargetConnection } from "@payload-decoder/payload-device-data.model";
import { ContactPerson } from "../contact-person/contact-person.model";
import { Datatarget } from "@app/datatarget/datatarget-models/datatarget.model";
import { KeyValue } from "@shared/types/tuple.type";
import { Metadata } from "@shared/types/metadata";

export type ApplicationWithStatus = Application & { statusCheck: "stable" | "alert" };

export class Application {
  public id: number;
  public createdAt: string;
  public updatedAt: string;
  public name: string;
  public description: string;
  public iotDevices?: IotDevice[];
  public belongsTo: Organisation;
  public createdBy: number;
  public updatedBy: number;
  public createdByName: string;
  public updatedByName: string;
  public status?: ApplicationStatus;
  public startDate?: Date;
  public endDate?: Date;
  public category?: string;
  public owner?: string;
  public contactPerson?: string;
  public contactEmail?: string;
  public contactPhone?: string;
  public contactPersons?: ContactPerson[];
  public personalData?: boolean;
  public hardware?: string;
  public controlledProperties?: ControlledProperty[];
  public deviceTypes?: ApplicationDeviceType[];
  public permissions: PermissionResponse[];
  public permissionIds: number[];
  public connections: DataTargetConnection[];
  public dataTargets: Datatarget[];
  public metadata?: Metadata;
}

export class ApplicationRequest {
  public name: string;
  public description: string;
  public organizationId: number;
  public status?: ApplicationStatus;
  public startDate?: Date;
  public endDate?: Date;
  public category?: string;
  public owner?: string;
  public contactPerson?: string;
  public contactEmail?: string;
  public contactPhone?: string;
  public contactPersons?: ContactPerson[] = [];
  public personalData?: boolean;
  public hardware?: string;
  public controlledProperties?: ControlledPropertyTypes[];
  public deviceTypes?: ApplicationDeviceTypeUnion[];
  public permissionIds: number[];
  public metadata?: Metadata;
}

export interface ApplicationData {
  data: Application[];
  ok?: boolean;
  count?: number;
}

export class UpdateApplicationOrganization {
  public organizationId: number;
  public permissionIds: number[];
}
