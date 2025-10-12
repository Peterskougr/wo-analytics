
import { WorkOrder } from '../types';

// Helper to calculate working days (excluding Sundays)
export const calculateWorkingDays = (startDate: Date, endDate: Date): number => {
    if (!startDate || !endDate || endDate < startDate) {
        return 0;
    }
    let count = 0;
    const curDate = new Date(startDate.getTime());
    // Loop through each day
    while (curDate <= endDate) {
        const dayOfWeek = curDate.getDay();
        if (dayOfWeek !== 0) { // 0 is Sunday
            count++;
        }
        curDate.setDate(curDate.getDate() + 1);
    }
    return count;
};

// Helper to parse the custom date range string
export const parseDateRange = (rangeString: string, appointmentYear: number): { startDate: Date; endDate: Date } | null => {
    try {
        const parts = rangeString.split('έως').map(p => p.trim());
        if (parts.length !== 2) return null;

        const [startDay, startMonth] = parts[0].split('/').map(Number);
        const [endDay, endMonth] = parts[1].split('/').map(Number);

        if (!startDay || !startMonth || !endDay || !endMonth) return null;

        const startDate = new Date(appointmentYear, startMonth - 1, startDay);
        startDate.setHours(0, 0, 0, 0);

        const endDate = new Date(appointmentYear, endMonth - 1, endDay);
        endDate.setHours(23, 59, 59, 999);

        // Handle year transition for ranges like "28/12 έως 02/01"
        if (endDate < startDate) {
            endDate.setFullYear(appointmentYear + 1);
        }

        return { startDate, endDate };
    } catch (e) {
        console.error("Error parsing date range:", rangeString, e);
        return null;
    }
};

// Point-in-polygon check using the ray casting algorithm
export const isPointInPolygon = (point: [number, number], polygon: number[][]): boolean => {
    if (!polygon || !Array.isArray(polygon)) return false;
    const x = point[0], y = point[1];
    let isInside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i][0], yi = polygon[i][1];
        const xj = polygon[j][0], yj = polygon[j][1];

        const intersect = ((yi > y) !== (yj > y))
            && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) isInside = !isInside;
    }
    return isInside;
};


// Helper to format column names for easier use
export const normalizeData = (data: any[]): WorkOrder[] => {
    const keyMapping: { [key: string]: keyof WorkOrder } = {
        '(Do Not Modify) WO Number': 'woId',
        'Work Order Number': 'workOrderNumber',
        'Installer/Repairer': 'installer',
        'Service': 'service',
        'Product Delivery Date': 'productDeliveryDate',
        'Appointment Date': 'appointmentDate',
        'System Status': 'systemStatus',
        'Substatus': 'substatus',
        'Last Assigned On': 'lastAssignedOn',
        'Completed On': 'completedOn',
        'Quantity': 'quantity',
        'Extra Charges': 'extraCharges',
        'Product ID (SKU) (Service) (Product)': 'productId',
        'Postal Code': 'postalCode',
        'Latitude': 'latitude',
        'Longitude': 'longitude',
        'SAP Order': 'sapOrder',
        'Product': 'product',
        'Required Skills': 'requiredSkills',
        'Appointment Date Range': 'appointmentDateRange'
    };

    return data.map(row => {
        const newRow: Partial<WorkOrder> = {};
        for (const key in row) {
            const newKey = keyMapping[key];
            if (newKey) {
                let value = row[key];

                // FIX: Cast `newKey` to string for `includes` method, as `keyof WorkOrder` can be `string | number`.
                if (['quantity', 'extraCharges', 'latitude', 'longitude'].includes(newKey as string)) {
                    value = parseFloat(value) || 0;
                // FIX: Cast `newKey` to string for `includes` method, as `keyof WorkOrder` can be `string | number`.
                } else if (['productDeliveryDate', 'appointmentDate', 'lastAssignedOn', 'completedOn'].includes(newKey as string)) {
                     if (value instanceof Date) {
                        // Value is already a Date object, use it directly
                    } else if (typeof value === 'number') { // Excel date serial number
                        // The `xlsx` library with `cellDates: true` should prevent this, but as a fallback:
                        value = new Date(Date.UTC(0, 0, value - 1));
                    } else if (typeof value === 'string' && value) {
                       value = new Date(value);
                    } else {
                       value = null;
                    }
                }
                (newRow as any)[newKey] = value;
            } else { // Keep original columns that are not in the mapping
                (newRow as any)[key.replace(/\s+/g, '')] = row[key];
            }
        }
        return newRow as WorkOrder;
    });
};
