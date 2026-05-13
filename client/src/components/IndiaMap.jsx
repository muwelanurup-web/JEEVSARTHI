import { useState, memo } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps';

// India TopoJSON URL - accurate geographical data
const INDIA_GEO_URL = "https://raw.githubusercontent.com/Anujarya300/bubble_maps/master/data/geography-data/india.topo.json";

// Alternative URL if above doesn't work
const INDIA_GEO_URL_ALT = "https://cdn.jsdelivr.net/npm/india-states-topojson@1.0.0/india-states.json";

// State name normalization function
const normalizeStateName = (name) => {
  if (!name) return '';
  return name.trim().toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/&/g, 'and');
};

// State name mapping for variations (for matching violation data with map states)
const STATE_NAME_MAP = {
  'jammu and kashmir': 'Jammu and Kashmir',
  'j&k': 'Jammu and Kashmir',
  'himachal pradesh': 'Himachal Pradesh',
  'hp': 'Himachal Pradesh',
  'punjab': 'Punjab',
  'haryana': 'Haryana',
  'delhi': 'Delhi',
  'nct of delhi': 'Delhi',
  'uttar pradesh': 'Uttar Pradesh',
  'up': 'Uttar Pradesh',
  'uttarakhand': 'Uttarakhand',
  'uttaranchal': 'Uttarakhand',
  'rajasthan': 'Rajasthan',
  'raj': 'Rajasthan',
  'bihar': 'Bihar',
  'jharkhand': 'Jharkhand',
  'west bengal': 'West Bengal',
  'wb': 'West Bengal',
  'odisha': 'Odisha',
  'orissa': 'Odisha',
  'assam': 'Assam',
  'arunachal pradesh': 'Arunachal Pradesh',
  'manipur': 'Manipur',
  'meghalaya': 'Meghalaya',
  'mizoram': 'Mizoram',
  'nagaland': 'Nagaland',
  'tripura': 'Tripura',
  'sikkim': 'Sikkim',
  'madhya pradesh': 'Madhya Pradesh',
  'mp': 'Madhya Pradesh',
  'chhattisgarh': 'Chhattisgarh',
  'gujarat': 'Gujarat',
  'guj': 'Gujarat',
  'maharashtra': 'Maharashtra',
  'maha': 'Maharashtra',
  'goa': 'Goa',
  'karnataka': 'Karnataka',
  'kar': 'Karnataka',
  'kerala': 'Kerala',
  'ker': 'Kerala',
  'tamil nadu': 'Tamil Nadu',
  'tn': 'Tamil Nadu',
  'andhra pradesh': 'Andhra Pradesh',
  'ap': 'Andhra Pradesh',
  'telangana': 'Telangana',
  'ts': 'Telangana',
  'puducherry': 'Puducherry',
  'pondicherry': 'Puducherry',
  'andaman and nicobar islands': 'Andaman and Nicobar Islands',
  'andaman': 'Andaman and Nicobar Islands',
  'chandigarh': 'Chandigarh',
  'dadra and nagar haveli and daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'lakshadweep': 'Lakshadweep',
};

const IndiaMap = ({ violationData = [], onStateClick }) => {
  const [hoveredState, setHoveredState] = useState(null);
  const [geoUrl, setGeoUrl] = useState(INDIA_GEO_URL);

  // Create a map of state to violation data with normalized names
  const violationMap = {};
  violationData.forEach(item => {
    const normalizedName = normalizeStateName(item.state);
    const mappedName = STATE_NAME_MAP[normalizedName] || item.state;
    violationMap[mappedName] = {
      ...item,
      originalState: item.state,
    };
  });

  const getStateFillColor = (stateName) => {
    const data = violationMap[stateName];
    if (!data || !data.totalTests || data.totalTests === 0) {
      return '#d1d5db'; // Gray - No data
    }
    
    const rate = parseFloat(data.violationRate);
    if (rate > 10) {
      return '#f97316'; // Orange-500 - High violation
    } else if (rate > 5) {
      return '#fb923c'; // Orange-300 - Medium violation
    } else if (rate > 0) {
      return '#86efac'; // Green-300 - Low violation
    } else {
      return '#22c55e'; // Green-500 - No violations
    }
  };

  const getStateStrokeColor = (stateName) => {
    if (hoveredState === stateName) {
      return '#3b82f6'; // Blue-500
    }
    return '#6b7280'; // Gray-500
  };

  const getStateStrokeWidth = (stateName) => {
    if (hoveredState === stateName) {
      return 2.5;
    }
    return 1;
  };

  const getTooltipContent = (stateName) => {
    const data = violationMap[stateName];
    if (!data) {
      return { title: stateName, subtitle: 'No test data available' };
    }
    
    return {
      title: stateName,
      subtitle: `${data.failedTests} violations out of ${data.totalTests} tests`,
      violationRate: `${data.violationRate}% violation rate`,
      riskLevel: data.riskLevel === 'high' ? 'High Risk' : data.riskLevel === 'medium' ? 'Medium Risk' : 'Low Risk',
    };
  };

  const tooltipData = hoveredState ? getTooltipContent(hoveredState) : null;

  const handleGeographyClick = (geo) => {
    const stateName = geo.properties?.NAME_1 || geo.properties?.name || geo.properties?.ST_NM || 'Unknown';
    const data = violationMap[stateName];
    if (onStateClick) {
      onStateClick(stateName, data);
    }
  };

  const handleGeographyMouseEnter = (geo) => {
    const stateName = geo.properties?.NAME_1 || geo.properties?.name || geo.properties?.ST_NM || 'Unknown';
    setHoveredState(stateName);
  };

  const handleGeographyMouseLeave = () => {
    setHoveredState(null);
  };

  return (
    <div className="relative w-full flex flex-col items-center">
      {/* SVG Map Container */}
      <div className="relative w-full flex justify-center items-center bg-white dark:bg-gray-800 rounded-lg p-4" style={{ position: 'relative', minHeight: '450px' }}>
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{
            center: [82, 23],
            scale: 1000,
          }}
          style={{ width: '100%', height: 'auto' }}
        >
          <ZoomableGroup>
            <Geographies geography={geoUrl}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const stateName = geo.properties?.NAME_1 || geo.properties?.name || geo.properties?.ST_NM || 'Unknown';
                  const fillColor = getStateFillColor(stateName);
                  const strokeColor = getStateStrokeColor(stateName);
                  const strokeWidth = getStateStrokeWidth(stateName);
                  const data = violationMap[stateName];
                  const hasData = data && data.totalTests > 0;
                  const rate = data ? parseFloat(data.violationRate || 0) : 0;

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      style={{
                        default: {
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        },
                        hover: {
                          fill: hoveredState === stateName ? fillColor : fillColor,
                          outline: 'none',
                          cursor: 'pointer',
                          filter: hoveredState === stateName ? 'brightness(1.15) drop-shadow(0 4px 8px rgba(0,0,0,0.25))' : 'none',
                        },
                        pressed: {
          outline: 'none',
                        },
                      }}
                      onMouseEnter={() => handleGeographyMouseEnter(geo)}
                      onMouseLeave={handleGeographyMouseLeave}
                      onClick={() => handleGeographyClick(geo)}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {/* Fallback message if map fails to load */}
        {geoUrl === INDIA_GEO_URL && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-lg opacity-0 hover:opacity-100 transition-opacity">
            <button
              onClick={() => setGeoUrl(INDIA_GEO_URL_ALT)}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm"
            >
              Try Alternative Map Source
            </button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-orange-500 rounded border border-gray-400 shadow-sm"></div>
          <span className="text-gray-700 dark:text-gray-300 font-medium">High Risk (&gt;10%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-orange-300 rounded border border-gray-400 shadow-sm"></div>
          <span className="text-gray-700 dark:text-gray-300 font-medium">Medium Risk (5-10%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-green-300 rounded border border-gray-400 shadow-sm"></div>
          <span className="text-gray-700 dark:text-gray-300 font-medium">Low Risk (0-5%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-green-500 rounded border border-gray-400 shadow-sm"></div>
          <span className="text-gray-700 dark:text-gray-300 font-medium">No Violations</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-gray-200 dark:bg-gray-700 rounded border border-gray-400 shadow-sm"></div>
          <span className="text-gray-700 dark:text-gray-300 font-medium">No Data</span>
        </div>
      </div>

      {/* Tooltip - Positioned near state */}
      {tooltipData && hoveredState && (
        <div 
          className="absolute bg-gray-900 text-white px-4 py-3 rounded-lg shadow-xl z-50 text-sm min-w-[220px] border border-gray-700 pointer-events-none"
          style={{ 
            top: '20%',
            right: '5%',
          }}
        >
          <div className="font-bold mb-2 text-base">{tooltipData.title}</div>
          <div className="text-gray-300 text-xs mb-2 border-b border-gray-700 pb-2">{tooltipData.subtitle}</div>
          {tooltipData.violationRate && (
            <div className="flex items-center gap-2">
              {tooltipData.riskLevel === 'High Risk' ? (
                <AlertTriangle className="w-5 h-5 text-red-400" />
              ) : tooltipData.riskLevel === 'Medium Risk' ? (
                <AlertTriangle className="w-5 h-5 text-orange-400" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-400" />
              )}
              <div>
                <div className="text-xs font-semibold">{tooltipData.violationRate}</div>
                <div className="text-xs text-gray-400">{tooltipData.riskLevel}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default memo(IndiaMap);
