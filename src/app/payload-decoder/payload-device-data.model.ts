import { IotDevice } from "@applications/iot-devices/iot-device.model";
import { PayloadDecoder } from "./payload-decoder.model";
import { Datatarget } from "@app/datatarget/datatarget-models/datatarget.model";
import { Application } from "@applications/application.model";

export class PayloadDeviceDatatarget {
  id: number;
  applicationId: number;
  dataTargetId: number;
  consumers: CreateConsumersDto[];
}

export class CreateConsumersDto {
  id: number | undefined;
  iotDeviceIds: number[];
  payloadDecoderId?: number;
  defaultConnection: boolean = false;
}

export interface DataTargetConnectionGetManyResponse {
  data: DataTargetConnectionResponse[];
  count: number;
}

export interface DataTargetConnectionResponse {
  id: number;
  dataTarget: Datatarget;
  application: Application;
  consumers: DataTargetConnectionConsumer[];
}

export class AppendCopiedDeviceDto {
  deviceId: number;
}

export class DataTargetConnection implements DataTargetConnectionResponse {
  id: number;
  dataTarget: Datatarget;
  application: Application;
  consumers: DataTargetConnectionConsumer[];
}

export class DataTargetConnectionConsumer {
  id: number;
  iotDevices: IotDevice[];
  payloadDecoder?: PayloadDecoder;
  defaultConnection: boolean;
}
