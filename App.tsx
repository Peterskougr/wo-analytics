import React, { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { Upload, Search, ChevronDown, SlidersHorizontal, Package, CalendarDays, Wrench, Euro, CalendarCheck, FileJson, FileSpreadsheet, LayoutDashboard, List, Download, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, ChevronUp } from 'lucide-react';
import { WorkOrder, AugmentedWorkOrder, FilterState, GeoJsonFeatureCollection, SortConfig } from './types';
import { normalizeData, calculateWorkingDays, parseDateRange, isPointInPolygon, getYearMonthKey } from './utils/dataProcessor';
import LeafletHeatmap from './components/LeafletHeatmap';
import { CustomXAxisTick, ComplianceLabel } from './components/ChartPrimitives';
import { Feature, Polygon, MultiPolygon } from 'geojson';

// --- Reusable Components defined in the same file for simplicity ---

const KpiCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number }> = ({ icon, title, value }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
        <div className="bg-blue-100 text-blue-600 p-3 rounded-lg">{icon}</div>
        <div>
            <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
        </div>
    </div>
);

const ChartCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="font-semibold mb-4 flex items-center text-slate-700 gap-2">{icon}<span>{title}</span></h3>
        {children}
    </div>
);

const DashboardPage: React.FC<{ filteredData: AugmentedWorkOrder[] }> = ({ filteredData }) => {
    // --- Dashboard Data Calculations ---
    const quantityPerInstallerData = useMemo(() => { const quantities = filteredData.reduce((acc: Record<string, number>, wo) => { if (!wo.installer) return acc; const quantity = Number.isFinite(wo.quantity) ? wo.quantity : 0; acc[wo.installer] = (acc[wo.installer] || 0) + quantity; return acc; }, {}); return Object.entries(quantities).map(([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity); }, [filteredData]);
    const avgWorkingDaysPerInstallerData = useMemo(() => { const stats = filteredData.reduce((acc: Record<string, { totalDays: number, orderCount: number }>, wo) => { if (wo.installer && wo.productDeliveryDate && wo.completedOn) { const days = calculateWorkingDays(new Date(wo.productDeliveryDate), new Date(wo.completedOn)); if (!acc[wo.installer]) acc[wo.installer] = { totalDays: 0, orderCount: 0 }; acc[wo.installer].totalDays += days; acc[wo.installer].orderCount++; } return acc; }, {}); return Object.entries(stats).map(([name, s]) => ({ name, avgDays: s.orderCount > 0 ? s.totalDays / s.orderCount : 0 })).sort((a, b) => a.avgDays - b.avgDays); }, [filteredData]);
    const avgWorkingDaysPerSkillData = useMemo(() => { const stats = filteredData.reduce((acc: Record<string, { totalDays: number, orderCount: number }>, wo) => { if (wo.requiredSkills && wo.productDeliveryDate && wo.completedOn) { const days = calculateWorkingDays(new Date(wo.productDeliveryDate), new Date(wo.completedOn)); const skills = wo.requiredSkills.split(',').map(s => s.trim()); skills.forEach(skill => { if (!acc[skill]) acc[skill] = { totalDays: 0, orderCount: 0 }; acc[skill].totalDays += days; acc[skill].orderCount++; }); } return acc; }, {}); return Object.entries(stats).map(([name, s]) => ({ name, avgDays: s.orderCount > 0 ? s.totalDays / s.orderCount : 0 })).sort((a, b) => a.avgDays - b.avgDays); }, [filteredData]);
    const extraChargesPerInstallerData = useMemo(() => { const charges = filteredData.reduce((acc: Record<string, number>, wo) => { if (!wo.installer) return acc; const extraCharges = Number.isFinite(wo.extraCharges) ? wo.extraCharges : 0; acc[wo.installer] = (acc[wo.installer] || 0) + extraCharges; return acc; }, {}); return Object.entries(charges).map(([name, totalCharges]) => ({ name, totalCharges })).sort((a, b) => b.totalCharges - a.totalCharges); }, [filteredData]);
    const quantityPerMonthData = useMemo(() => { const quantities = filteredData.reduce((acc: Record<string, number>, wo) => { if (wo.completedOn) { const key = getYearMonthKey(wo.completedOn); const quantity = Number.isFinite(wo.quantity) ? wo.quantity : 0; acc[key] = (acc[key] || 0) + quantity; } return acc; }, {}); return Object.entries(quantities).map(([key, totalQuantity]) => { const [year, month] = key.split('-'); const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1); const name = date.toLocaleString('default', { month: 'short' }); return { month: `${name} ${year}`, totalQuantity, sortKey: key }; }).sort((a, b) => a.sortKey.localeCompare(b.sortKey)); }, [filteredData]);
    const appointmentComplianceData = useMemo(() => { const stats = filteredData.reduce((acc: Record<string, { total: number, inRange: number }>, wo) => { if (wo.installer && wo.appointmentDate && wo.appointmentDateRange) { if (!acc[wo.installer]) acc[wo.installer] = { total: 0, inRange: 0 }; acc[wo.installer].total++; const range = parseDateRange(wo.appointmentDateRange, wo.appointmentDate.getFullYear()); if (range && wo.appointmentDate >= range.startDate && wo.appointmentDate <= range.endDate) acc[wo.installer].inRange++; } return acc; }, {}); return Object.entries(stats).map(([name, s]) => ({ name, percentage: s.total > 0 ? (s.inRange / s.total) * 100 : 0, total: s.total })).sort((a, b) => b.percentage - a.percentage); }, [filteredData]);
    const appointmentCompliancePerSkillData = useMemo(() => { const stats = filteredData.reduce((acc: Record<string, { total: number, inRange: number }>, wo) => { if (wo.requiredSkills && wo.appointmentDate && wo.appointmentDateRange) { const range = parseDateRange(wo.appointmentDateRange, wo.appointmentDate.getFullYear()); const skills = wo.requiredSkills.split(',').map(s => s.trim()); skills.forEach(skill => { if (!acc[skill]) acc[skill] = { total: 0, inRange: 0 }; acc[skill].total++; if (range && wo.appointmentDate >= range.startDate && wo.appointmentDate <= range.endDate) acc[skill].inRange++; }); } return acc; }, {}); return Object.entries(stats).map(([name, s]) => ({ name, percentage: s.total > 0 ? (s.inRange / s.total) * 100 : 0, total: s.total })).sort((a, b) => b.percentage - a.percentage); }, [filteredData]);
    const quantityPerPolygonData = useMemo(() => { const quantities = filteredData.reduce((acc: Record<string, number>, wo) => { if (wo.polygonId !== 'N/A') { const quantity = Number.isFinite(wo.quantity) ? wo.quantity : 0; acc[wo.polygonId] = (acc[wo.polygonId] || 0) + quantity; } return acc; }, {}); return Object.entries(quantities).map(([name, totalQuantity]) => ({ name, totalQuantity })).sort((a, b) => b.totalQuantity - a.totalQuantity); }, [filteredData]);
    const kpiData = useMemo(() => { const totalQuantity = filteredData.reduce((sum, wo) => sum + (Number.isFinite(wo.quantity) ? wo.quantity : 0), 0); const ordersWithDates = filteredData.filter(wo => wo.productDeliveryDate && wo.completedOn); const totalDays = ordersWithDates.reduce((sum, wo) => sum + calculateWorkingDays(new Date(wo.productDeliveryDate!), new Date(wo.completedOn!)), 0); return { totalQuantity, averageDays: ordersWithDates.length > 0 ? totalDays / ordersWithDates.length : 0 }; }, [filteredData]);

    const ChartContainer: React.FC<{ data: any[]; children: React.ReactElement }> = ({ data, children }) => (
        <div className="w-full overflow-x-auto">
            <div style={{ width: Math.max(data.length * 80, 500), height: 400 }}>
                <ResponsiveContainer width="100%" height="100%">
                    {children}
                </ResponsiveContainer>
            </div>
        </div>
    );
    
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6"><KpiCard icon={<Package/>} title="Total Quantity" value={kpiData.totalQuantity.toLocaleString()} /><KpiCard icon={<CalendarDays/>} title="Avg. Days Delivery to Complete" value={`${kpiData.averageDays.toFixed(1)} days`} /></div>
            <LeafletHeatmap data={filteredData} />
            <ChartCard title="Total Quantity per Month" icon={<Package className="h-5 w-5"/>}><ChartContainer data={quantityPerMonthData}><BarChart data={quantityPerMonthData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(value: number) => value.toLocaleString()}/><Bar dataKey="totalQuantity" fill="#60a5fa"><LabelList dataKey="totalQuantity" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? value.toLocaleString() : ''} /></Bar></BarChart></ChartContainer></ChartCard>
            <ChartCard title="Quantity per Area" icon={<Package className="h-5 w-5"/>}><ChartContainer data={quantityPerPolygonData}><BarChart data={quantityPerPolygonData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis /><Tooltip formatter={(value: number) => value.toLocaleString()}/><Bar dataKey="totalQuantity" fill="#34d399"><LabelList dataKey="totalQuantity" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? value.toLocaleString() : ''}/></Bar></BarChart></ChartContainer></ChartCard>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Installers by Quantity" icon={<Package className="h-5 w-5"/>}><ChartContainer data={quantityPerInstallerData}><BarChart data={quantityPerInstallerData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis /><Tooltip formatter={(value: number) => value.toLocaleString()}/><Bar dataKey="quantity" fill="#82ca9d"><LabelList dataKey="quantity" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? value.toLocaleString() : ''}/></Bar></BarChart></ChartContainer></ChartCard>
                <ChartCard title="Average Delivery to Complete" icon={<CalendarDays className="h-5 w-5"/>}><ChartContainer data={avgWorkingDaysPerInstallerData}><BarChart data={avgWorkingDaysPerInstallerData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis /><Tooltip formatter={(value: number) => `${value.toFixed(1)} days`}/><Bar dataKey="avgDays" fill="#ffc658"><LabelList dataKey="avgDays" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? value.toFixed(1) : ''} /></Bar></BarChart></ChartContainer></ChartCard>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Installers by Extra Charges" icon={<Euro className="h-5 w-5"/>}><ChartContainer data={extraChargesPerInstallerData}><BarChart data={extraChargesPerInstallerData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis /><Tooltip formatter={(value: number) => `€${value.toLocaleString()}`}/><Bar dataKey="totalCharges" fill="#f87171"><LabelList dataKey="totalCharges" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? `€${value.toLocaleString()}`: ''} /></Bar></BarChart></ChartContainer></ChartCard>
                <ChartCard title="Appointment in Range Compliance" icon={<CalendarCheck className="h-5 w-5"/>}><ChartContainer data={appointmentComplianceData}><BarChart data={appointmentComplianceData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis unit="%" domain={[0, 100]} /><Tooltip formatter={(value: number) => `${value.toFixed(1)}%`}/><Bar dataKey="percentage" fill="#a78bfa"><LabelList content={<ComplianceLabel />} /></Bar></BarChart></ChartContainer></ChartCard>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Avg. Delivery to Complete per Skill" icon={<Wrench className="h-5 w-5"/>}><ChartContainer data={avgWorkingDaysPerSkillData}><BarChart data={avgWorkingDaysPerSkillData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis /><Tooltip formatter={(value: number) => `${value.toFixed(1)} days`}/><Bar dataKey="avgDays" fill="#fb923c" ><LabelList dataKey="avgDays" position="top" style={{ fill: '#334155', fontSize: 12 }} formatter={(value: number) => value > 0 ? value.toFixed(1) : ''} /></Bar></BarChart></ChartContainer></ChartCard>
                <ChartCard title="Appointment Compliance per Skill" icon={<CalendarCheck className="h-5 w-5"/>}><ChartContainer data={appointmentCompliancePerSkillData}><BarChart data={appointmentCompliancePerSkillData} margin={{ top: 20, right: 30, left: 20, bottom: 120 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" height={100} tick={<CustomXAxisTick />} interval={0} /><YAxis unit="%" domain={[0, 100]} /><Tooltip formatter={(value: number) => `${value.toFixed(1)}%`}/><Bar dataKey="percentage" fill="#22d3ee"><LabelList content={<ComplianceLabel />} /></Bar></BarChart></ChartContainer></ChartCard>
            </div>
        </div>
    );
};

const WorkOrderListPage: React.FC<{ data: AugmentedWorkOrder[] }> = ({ data }) => {
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'appointmentDate', direction: 'descending' });
    const [currentPage, setCurrentPage] = useState(1);
    const rowsPerPage = 20;

    const sortedData = useMemo(() => {
        let sortableData = [...data];
        sortableData.sort((a, b) => {
            const aVal = a[sortConfig.key];
            const bVal = b[sortConfig.key];
            if (aVal === null || aVal === undefined) return 1;
            if (bVal === null || bVal === undefined) return -1;
            if (aVal < bVal) return sortConfig.direction === 'ascending' ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === 'ascending' ? 1 : -1;
            return 0;
        });
        return sortableData;
    }, [data, sortConfig]);
    
    const requestSort = (key: keyof AugmentedWorkOrder) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };
    
    const handleExport = () => {
        const keyMapping: Record<string, string> = {'woId':'(Do Not Modify) WO Number','workOrderNumber':'Work Order Number','installer':'Installer/Repairer','service':'Service','productDeliveryDate':'Product Delivery Date','appointmentDate':'Appointment Date','systemStatus':'System Status','substatus':'Substatus','lastAssignedOn':'Last Assigned On','completedOn':'Completed On','quantity':'Quantity','extraCharges':'Extra Charges','productId':'Product ID (SKU) (Service) (Product)','postalCode':'Postal Code','latitude':'Latitude','longitude':'Longitude','sapOrder':'SAP Order','product':'Product','requiredSkills':'Required Skills','appointmentDateRange':'Appointment Date Range','polygonId':'Polygon ID'};
        const dataToExport = sortedData.map(wo => {
            const exportedRow: Record<string, any> = {};
            Object.keys(keyMapping).forEach(key => {
                 if (wo.hasOwnProperty(key)) {
                    let value = wo[key as keyof AugmentedWorkOrder];
                    if (value instanceof Date) value = value.toLocaleString();
                    exportedRow[keyMapping[key]] = value;
                }
            });
            return exportedRow;
        });
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Work Orders");
        XLSX.writeFile(workbook, "Work_Orders_Export.xlsx");
    };

    const totalPages = Math.ceil(sortedData.length / rowsPerPage);
    const paginatedData = sortedData.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    const columns: { key: keyof AugmentedWorkOrder; title: string }[] = [{key:'workOrderNumber',title:'WO Number'},{key:'installer',title:'Installer'},{key:'service',title:'Service'},{key:'appointmentDate',title:'Appointment'},{key:'polygonId',title:'Polygon ID'},{key:'systemStatus',title:'Status'}];

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-4"><h2 className="text-xl font-semibold">Work Order List</h2><button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"><Download size={16}/><span>Export to Excel</span></button></div>
            <div className="overflow-x-auto"><table className="w-full text-sm text-left text-slate-500"><thead className="text-xs text-slate-700 uppercase bg-slate-50"><tr>{columns.map(col => (<th key={col.key} scope="col" className="px-6 py-3 cursor-pointer" onClick={() => requestSort(col.key)}><div className="flex items-center">{col.title}{sortConfig.key === col.key && (sortConfig.direction === 'ascending' ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />)}</div></th>))}</tr></thead><tbody>{paginatedData.map((wo, index) => (<tr key={wo.woId?.toString() || index} className="bg-white border-b hover:bg-slate-50">{columns.map(col => (<td key={col.key} className="px-6 py-4 whitespace-nowrap">{wo[col.key] instanceof Date ? (wo[col.key] as Date).toLocaleDateString() : (wo[col.key]?.toString() || 'N/A')}</td>))}</tr>))}</tbody></table></div>
            <div className="flex items-center justify-between mt-4"><span className="text-sm text-slate-700">Page <span className="font-semibold">{currentPage}</span> of <span className="font-semibold">{totalPages}</span></span><div className="flex items-center space-x-2"><button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="p-2 rounded-md disabled:opacity-50 enabled:hover:bg-slate-100"><ChevronsLeft className="h-4 w-4" /></button><button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-md disabled:opacity-50 enabled:hover:bg-slate-100"><ChevronLeft className="h-4 w-4" /></button><button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-md disabled:opacity-50 enabled:hover:bg-slate-100"><ChevronRight className="h-4 w-4" /></button><button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="p-2 rounded-md disabled:opacity-50 enabled:hover:bg-slate-100"><ChevronsRight className="h-4 w-4" /></button></div></div>
        </div>
    );
};


// --- Main App Component ---

const App: React.FC = () => {
    const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
    const [geojsonFeatures, setGeojsonFeatures] = useState<Feature<Polygon | MultiPolygon>[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState<'dashboard' | 'list'>('dashboard');
    const [filters, setFilters] = useState<FilterState>({ installer: '', service: '', status: '', skill: '', startDate: '', endDate: '', searchTerm: '' });
    const [filtersVisible, setFiltersVisible] = useState(true);

    const handleXLSXUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setIsLoading(true);
            setError(null);
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target!.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                    const sheetName = workbook.SheetNames.find(name => !name.toLowerCase().includes('hidden')) || workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet);
                    const normalized = normalizeData(jsonData);
                    setWorkOrders(normalized);
                } catch (err) {
                    setError("Failed to parse XLSX. Check file format.");
                    console.error(err);
                } finally {
                    setIsLoading(false);
                }
            };
            reader.readAsArrayBuffer(file);
        }
    };

    const handleGeoJSONUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setIsLoading(true);
            setError(null);
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data: GeoJsonFeatureCollection = JSON.parse(e.target!.result as string);
                    setGeojsonFeatures(data.features || []);
                } catch (err) {
                    setError("Failed to parse GeoJSON. Check file format.");
                    console.error(err);
                } finally {
                    setIsLoading(false);
                }
            };
            reader.readAsText(file);
        }
    };

    const augmentedData = useMemo<AugmentedWorkOrder[]>(() => {
        if (geojsonFeatures.length === 0) {
            return workOrders.map(wo => ({ ...wo, polygonId: 'N/A' }));
        }
        return workOrders.map(wo => {
            let polygonId = 'N/A';
            if (typeof wo.latitude === 'number' && Number.isFinite(wo.latitude) && typeof wo.longitude === 'number' && Number.isFinite(wo.longitude)) {
                const point: [number, number] = [wo.longitude, wo.latitude];
                outer: for (const feature of geojsonFeatures) {
                    if (!feature.geometry) continue;
                    if (feature.geometry.type === 'Polygon') {
                        if (isPointInPolygon(point, feature.geometry.coordinates[0] as number[][])) {
                            polygonId = feature.properties?.name || feature.properties?.id || 'Unknown Area';
                            break outer;
                        }
                    } else if (feature.geometry.type === 'MultiPolygon') {
                        for (const polygon of feature.geometry.coordinates) {
                            if (polygon && polygon.length > 0 && isPointInPolygon(point, polygon[0] as number[][])) {
                                polygonId = feature.properties?.name || feature.properties?.id || 'Unknown Area';
                                break outer;
                            }
                        }
                    }
                }
            }
            return { ...wo, polygonId };
        });
    }, [workOrders, geojsonFeatures]);
    
    const uniqueInstallers = useMemo(() => [...new Set(workOrders.map(wo => wo.installer).filter(Boolean))].sort(), [workOrders]);
    const uniqueServices = useMemo(() => [...new Set(workOrders.map(wo => wo.service).filter(Boolean))].sort(), [workOrders]);
    const uniqueStatuses = useMemo(() => [...new Set(workOrders.map(wo => wo.systemStatus).filter(Boolean))].sort(), [workOrders]);
    const uniqueSkills = useMemo(() => {
        const allSkills = workOrders.flatMap(wo => wo.requiredSkills ? wo.requiredSkills.split(',').map(s => s.trim()) : []);
        return [...new Set(allSkills)].sort();
    }, [workOrders]);

    const filteredData = useMemo(() => {
        // Correctly parse date strings from filters to avoid timezone issues.
        // new Date('YYYY-MM-DD') can be off by a day depending on the user's timezone.
        // This method constructs the date in the user's local timezone correctly.
        let startDate: Date | null = null;
        if (filters.startDate) {
            const parts = filters.startDate.split('-').map(Number);
            startDate = new Date(parts[0], parts[1] - 1, parts[2]);
            startDate.setHours(0, 0, 0, 0);
        }

        let endDate: Date | null = null;
        if (filters.endDate) {
            const parts = filters.endDate.split('-').map(Number);
            endDate = new Date(parts[0], parts[1] - 1, parts[2]);
            endDate.setHours(23, 59, 59, 999);
        }

        return augmentedData.filter(wo => {
            const { appointmentDate, requiredSkills, installer, service, systemStatus } = wo;

            if (startDate && appointmentDate && appointmentDate < startDate) return false;
            if (endDate && appointmentDate && appointmentDate > endDate) return false;

            const searchTermLower = filters.searchTerm.toLowerCase();
            const matchesSearch = filters.searchTerm ? Object.values(wo).some(value => String(value).toLowerCase().includes(searchTermLower)) : true;
            const matchesSkill = filters.skill ? (requiredSkills && requiredSkills.split(',').map(s => s.trim()).includes(filters.skill)) : true;

            return (!filters.installer || installer === filters.installer) &&
                   (!filters.service || service === filters.service) &&
                   (!filters.status || systemStatus === filters.status) &&
                   matchesSkill &&
                   matchesSearch;
        });
    }, [augmentedData, filters]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const resetFilters = useCallback(() => setFilters({ installer: '', service: '', status: '', skill: '', startDate: '', endDate: '', searchTerm: '' }), []);

    if (workOrders.length === 0 || geojsonFeatures.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 font-sans p-4">
                <div className="w-full max-w-lg text-center">
                    <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200">
                        <h1 className="text-2xl font-bold text-slate-800 mb-4">Analytics Dashboard Setup</h1>
                        <p className="text-slate-500 mb-6">Please upload both the work orders XLSX and the polygons GeoJSON file to begin.</p>
                        <div className="space-y-4">
                            <div className="relative"><input type="file" id="xlsx-upload" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".xlsx, .xls" onChange={handleXLSXUpload} disabled={isLoading}/><label htmlFor="xlsx-upload" className={`flex items-center justify-center w-full px-6 py-3 font-semibold rounded-lg transition-colors ${workOrders.length > 0 ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'}`}><FileSpreadsheet className="mr-2" />{workOrders.length > 0 ? 'XLSX Loaded' : (isLoading ? 'Processing...' : 'Upload Work Orders')}</label></div>
                            <div className="relative"><input type="file" id="json-upload" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".geojson, .json" onChange={handleGeoJSONUpload} disabled={isLoading}/><label htmlFor="json-upload" className={`flex items-center justify-center w-full px-6 py-3 font-semibold rounded-lg transition-colors ${geojsonFeatures.length > 0 ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'}`}><FileJson className="mr-2" />{geojsonFeatures.length > 0 ? 'GeoJSON Loaded' : (isLoading ? 'Processing...' : 'Upload Polygons')}</label></div>
                        </div>
                        {error && <p className="text-red-500 mt-4">{error}</p>}
                    </div>
                </div>
            </div>
        );
    }

    const navButtonClass = (pageName: 'dashboard' | 'list') => `flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${page === pageName ? 'bg-blue-100 text-blue-700' : 'text-slate-700 hover:bg-slate-100'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`;
    const headerButtonClass = `flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`;

    return (
        <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
            <header className="bg-white shadow-sm sticky top-0 z-20"><div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center"><div className="flex items-center gap-2"><button onClick={() => setPage('dashboard')} className={navButtonClass('dashboard')} disabled={isLoading}><LayoutDashboard size={16}/><span>Dashboard</span></button><button onClick={() => setPage('list')} className={navButtonClass('list')} disabled={isLoading}><List size={16}/><span>Work Order List</span></button></div><div className="flex items-center gap-4"><button onClick={() => setFiltersVisible(!filtersVisible)} className={headerButtonClass} disabled={isLoading}><SlidersHorizontal size={16} /><span>Filters</span><ChevronDown size={16} className={`transition-transform ${filtersVisible ? 'rotate-180' : ''}`} /></button><button onClick={() => { setWorkOrders([]); setGeojsonFeatures([]); }} className={headerButtonClass} disabled={isLoading}><Upload size={16} /><span>Upload New Files</span></button></div></div></header>
            <main className="max-w-screen-2xl mx-auto p-4 sm:p-6 lg:p-8">
                {filtersVisible && (
                    <div className="bg-white p-6 rounded-2xl shadow-sm mb-6 border border-slate-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6">
                            <div className="md:col-span-2 lg:col-span-4">
                                <label htmlFor="filter-search" className="sr-only">Search</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                    <input type="text" id="filter-search" name="searchTerm" placeholder="Search across all fields..." value={filters.searchTerm} onChange={handleFilterChange} className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"/>
                                </div>
                            </div>
                            
                            <div>
                                <label htmlFor="filter-installer" className="block text-sm font-medium text-slate-700 mb-1">Installer</label>
                                <select id="filter-installer" name="installer" value={filters.installer} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"><option value="">All Installers</option>{uniqueInstallers.map(i => <option key={i} value={i}>{i}</option>)}</select>
                            </div>

                            <div>
                                <label htmlFor="filter-service" className="block text-sm font-medium text-slate-700 mb-1">Service</label>
                                <select id="filter-service" name="service" value={filters.service} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"><option value="">All Services</option>{uniqueServices.map(s => <option key={s} value={s}>{s}</option>)}</select>
                            </div>
                            
                            <div>
                                <label htmlFor="filter-status" className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                                <select id="filter-status" name="status" value={filters.status} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"><option value="">All Statuses</option>{uniqueStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
                            </div>

                            <div>
                                <label htmlFor="filter-skill" className="block text-sm font-medium text-slate-700 mb-1">Skill</label>
                                <select id="filter-skill" name="skill" value={filters.skill} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"><option value="">All Skills</option>{uniqueSkills.map(s => <option key={s} value={s}>{s}</option>)}</select>
                            </div>

                            <div className="md:col-span-2 lg:col-span-3 self-end">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Appointment Date Range</label>
                                <div className="flex items-center space-x-2">
                                    <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"/>
                                    <span className="text-slate-500">to</span>
                                    <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-10"/>
                                </div>
                            </div>
                            
                            <div className="self-end">
                                <button onClick={resetFilters} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md w-full h-10">Reset Filters</button>
                            </div>
                        </div>
                    </div>
                )}
                {page === 'dashboard' ? <DashboardPage filteredData={filteredData} /> : <WorkOrderListPage data={filteredData} />}
            </main>
        </div>
    );
};

export default App;