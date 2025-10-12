import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import { Map } from 'lucide-react';
import { AugmentedWorkOrder } from '../types';

type InteractiveMapEventsProps = {
  data: AugmentedWorkOrder[];
};

const InteractiveMapEvents: React.FC<InteractiveMapEventsProps> = ({ data }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const clickLatLng = e.latlng;
      const CLICK_RADIUS_METERS = 500; // Define a search radius

      const nearbyWorkOrders = data.filter(wo => {
        if (typeof wo.latitude === 'number' && Number.isFinite(wo.latitude) && typeof wo.longitude === 'number' && Number.isFinite(wo.longitude)) {
          const woLatLng = L.latLng(wo.latitude, wo.longitude);
          return clickLatLng.distanceTo(woLatLng) < CLICK_RADIUS_METERS;
        }
        return false;
      });

      if (nearbyWorkOrders.length > 0) {
        const content = `
          <div style="max-height: 200px; overflow-y: auto; font-family: sans-serif; padding-right: 10px;">
            <h4 style="font-weight: bold; margin-top:0; margin-bottom: 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
              ${nearbyWorkOrders.length} Work Order(s) Nearby
            </h4>
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${nearbyWorkOrders.map(wo => `
                <li style="margin-bottom: 6px; padding-bottom: 6px; border-bottom: 1px solid #eee;">
                  <strong>WO:</strong> ${wo.workOrderNumber}<br/>
                  <strong>Installer:</strong> ${wo.installer || 'N/A'}<br/>
                  <strong>Service:</strong> ${wo.service || 'N/A'}
                </li>
              `).join('')}
            </ul>
          </div>
        `;
        L.popup()
          .setLatLng(clickLatLng)
          .setContent(content)
          .openOn(map);
      }
    };

    map.on('click', handleClick);

    return () => {
      map.off('click', handleClick);
    };
  }, [map, data]); // Rerun if map or data changes

  return null;
}


type HeatmapLayerProps = {
  points: [number, number, number][];
};

const HeatmapLayer: React.FC<HeatmapLayerProps> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    let heatLayer: L.Layer | null = null;

    if (points.length > 0) {
      heatLayer = (L as any).heatLayer(points, {
        radius: 25,
        blur: 15,
        maxZoom: 12,
      }).addTo(map);
    }

    return () => {
      if (heatLayer) {
        map.removeLayer(heatLayer);
      }
    };
  }, [map, points]);

  return null;
};

type LeafletHeatmapProps = {
  data: AugmentedWorkOrder[];
};

const LeafletHeatmap: React.FC<LeafletHeatmapProps> = ({ data }) => {
  const points = useMemo(() =>
    data
      .filter(p => typeof p.latitude === 'number' && Number.isFinite(p.latitude) && typeof p.longitude === 'number' && Number.isFinite(p.longitude))
      .map(p => [p.latitude as number, p.longitude as number, 1] as [number, number, number]),
    [data]
  );

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
      <h3 className="font-semibold mb-4 flex items-center">
        <Map className="mr-2 h-5 w-5 text-slate-700"/>Work Order Heatmap
      </h3>
      <div className="h-[75vh] w-full bg-slate-200 rounded-lg">
        <MapContainer 
          center={[39.0742, 21.8243]} 
          zoom={7} 
          style={{ height: '100%', width: '100%', borderRadius: '12px' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {points.length > 0 && <HeatmapLayer points={points} />}
          <InteractiveMapEvents data={data} />
        </MapContainer>
      </div>
    </div>
  );
};

export default LeafletHeatmap;
