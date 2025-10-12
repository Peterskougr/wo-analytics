
import React from 'react';

interface CustomXAxisTickProps {
  x?: number;
  y?: number;
  payload?: {
    value: string;
  };
}

export const CustomXAxisTick: React.FC<CustomXAxisTickProps> = ({ x = 0, y = 0, payload }) => {
  if (!payload) return null;
  const { value } = payload;
  const truncatedName = value.length > 12 ? `${value.substring(0, 12)}...` : value;
  return (
    <g transform={`translate(${x},${y})`}>
      <title>{value}</title> {/* Native browser tooltip */}
      <text x={0} y={0} dy={16} textAnchor="end" fill="#666" transform="rotate(-45)" fontSize={12}>
        {truncatedName}
      </text>
    </g>
  );
};

interface ComplianceLabelProps {
  x?: number;
  y?: number;
  width?: number;
  value?: number;
  payload?: {
    total?: number;
  };
}

export const ComplianceLabel: React.FC<ComplianceLabelProps> = (props) => {
  const { x = 0, y = 0, width = 0, value, payload } = props;
  if (payload && typeof payload.total !== 'undefined' && typeof value !== 'undefined') {
    return (
      <text x={x + width / 2} y={y} dy={-4} fill="#334155" fontSize={12} textAnchor="middle">
        {`${Number(value).toFixed(0)}% (${payload.total})`}
      </text>
    );
  }
  return null;
};
