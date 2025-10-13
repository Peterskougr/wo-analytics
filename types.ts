
import { Feature, Polygon, MultiPolygon } from 'geojson';

export interface WorkOrder {
  woId: string | number;
  workOrderNumber: string;
  installer: string;
  service: string;
  productDeliveryDate: Date | null;
  appointmentDate: Date | null;
  systemStatus: string;
  substatus: string;
  lastAssignedOn: Date | null;
  completedOn: Date | null;
  quantity: number;
  extraCharges: number;
  productId: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  sapOrder: string;
  product: string;
  requiredSkills: string;
  appointmentDateRange: string;
  [key: string]: any; 
}

export interface AugmentedWorkOrder extends WorkOrder {
  polygonId: string;
}

export interface FilterState {
  installer: string;
  service: string;
  status: string;
  skill: string;
  startDate: string;
  endDate: string;
  searchTerm: string;
}

export interface SortConfig {
  key: keyof AugmentedWorkOrder;
  direction: 'ascending' | 'descending';
}

export type GeoJsonFeatureCollection = {
  type: 'FeatureCollection';
  features: Feature<Polygon | MultiPolygon>[];
};
