import { useState, useEffect } from 'react';
import { MapPin, AlertTriangle, Activity } from 'lucide-react';
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps';

// Color scale for intensity
const getColor = (score, maxScore, type = 'amu') => {
  if (!score || score === 0) return '#E5E7EB'; // Gray for no data
  
  const intensity = score / maxScore;
  
  if (type === 'amu') {
    // AMU: Green (low) to Red (high usage)
    if (intensity >= 0.8) return '#DC2626'; // Red - Very High
    if (intensity >= 0.6) return '#F59E0B'; // Orange - High
    if (intensity >= 0.4) return '#EAB308'; // Yellow - Medium
    if (intensity >= 0.2) return '#84CC16'; // Light Green - Low
    return '#22C55E'; // Green - Very Low
  } else {
    // MRL: Green (good) to Red (high violations)
    if (intensity >= 0.8) return '#DC2626'; // Red - Very High Risk
    if (intensity >= 0.6) return '#F59E0B'; // Orange - High Risk
    if (intensity >= 0.4) return '#EAB308'; // Yellow - Medium Risk
    if (intensity >= 0.2) return '#84CC16'; // Light Green - Low Risk
    return '#22C55E'; // Green - Good Compliance
  }
};

// India TopoJSON URL for state boundaries
const INDIA_GEO_URL = "https://raw.githubusercontent.com/Anujarya300/bubble_maps/master/data/geography-data/india.topo.json";
const INDIA_GEO_URL_ALT = "https://cdn.jsdelivr.net/npm/india-states-topojson@1.0.0/india-states.json";

// District-level GeoJSON URLs for major states
const DISTRICT_GEO_URLS = {
  'tamil nadu': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Tamil_Nadu_2011.geojson',
  'madhya pradesh': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Madhya_Pradesh_2011.geojson',
  'uttar pradesh': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Uttar_Pradesh_2011.geojson',
  'maharashtra': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Maharashtra_2011.geojson',
  'gujarat': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Gujarat_2011.geojson',
  'karnataka': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Karnataka_2011.geojson',
  'rajasthan': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Rajasthan_2011.geojson',
  'west bengal': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/West_Bengal_2011.geojson',
  'andhra pradesh': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Andhra_Pradesh_2011.geojson',
  'kerala': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Kerala_2011.geojson',
  'odisha': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Odisha_2011.geojson',
  'bihar': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Bihar_2011.geojson',
  'punjab': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Punjab_2011.geojson',
  'haryana': 'https://raw.githubusercontent.com/datameet/maps/master/Districts/Haryana_2011.geojson',
};

// Alternative district GeoJSON sources (fallback URLs)
const ALTERNATIVE_DISTRICT_URLS = {
  'tamil nadu': 'https://raw.githubusercontent.com/jashkenas/backbone/master/examples/india/maps/tamilnadu-districts.geojson',
  // Add more alternative URLs here if needed for other states
};

// Normalize state name for matching (must be defined before component)
const normalizeStateName = (name) => {
  if (!name) return '';
  return name.trim().toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/&/g, 'and')
    .replace(/madhyapradesh/gi, 'madhya pradesh')
    .replace(/uttarpradesh/gi, 'uttar pradesh');
};

const DistrictHeatMap = ({ districtData, type = 'amu', dateRange = 'Last 30 Days', stateName = '' }) => {
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [sortBy, setSortBy] = useState('value'); // 'value' or 'name'
  const [geoUrl, setGeoUrl] = useState(INDIA_GEO_URL);
  const [districtGeoUrl, setDistrictGeoUrl] = useState(null);
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [tooltipContent, setTooltipContent] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [loadingMap, setLoadingMap] = useState(false);
  const [mapError, setMapError] = useState(false);

  // Load district GeoJSON when state changes
  useEffect(() => {
    if (stateName) {
      const normalizedState = normalizeStateName(stateName);
      const primaryUrl = DISTRICT_GEO_URLS[normalizedState];
      const alternativeUrl = ALTERNATIVE_DISTRICT_URLS[normalizedState];
      
      // Try primary URL first, then alternative if available
      const urlsToTry = [primaryUrl, alternativeUrl].filter(Boolean);
      
      if (urlsToTry.length > 0) {
        setLoadingMap(true);
        setMapError(false);
        
        // Try to load district GeoJSON, starting with primary URL
        const tryLoadDistrictMap = async (urlIndex = 0) => {
          if (urlIndex >= urlsToTry.length) {
            // All URLs failed, fall back to state map
            console.warn('All district GeoJSON URLs failed for', stateName);
            setDistrictGeoUrl(null);
            setMapError(false);
            setLoadingMap(false);
            return;
          }
          
          try {
            const response = await fetch(urlsToTry[urlIndex]);
            if (response.ok) {
              setDistrictGeoUrl(urlsToTry[urlIndex]);
              setMapError(false);
              setLoadingMap(false);
            } else {
              throw new Error(`HTTP ${response.status}`);
            }
          } catch (error) {
            console.warn(`Failed to load district GeoJSON (attempt ${urlIndex + 1}) for`, stateName, ':', error);
            // Try next URL if available
            tryLoadDistrictMap(urlIndex + 1);
          }
        };
        
        tryLoadDistrictMap(0);
      } else {
        // If no district GeoJSON available, use state-level map
        setDistrictGeoUrl(null);
        setMapError(false);
        setLoadingMap(false);
      }
    } else {
      setDistrictGeoUrl(null);
      setMapError(false);
      setLoadingMap(false);
    }
  }, [stateName]);

  if (!districtData || districtData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[400px] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg">
        <div className="text-center">
          <MapPin className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-semibold">No District Data Available</p>
          <p className="text-sm mt-2">
            {type === 'amu' 
              ? 'District-wise AMU usage data will appear here once treatments are recorded'
              : 'District-wise MRL compliance data will appear here once lab tests are conducted'}
          </p>
        </div>
      </div>
    );
  }

  // Prepare data for display
  const displayData = districtData.map(item => {
    if (type === 'amu') {
      return {
        district: item.district,
        value: item.totalCount || item.usageScore || 0,
        usagePercentage: item.usagePercentage || 0,
        prescriptionCount: item.prescriptionCount || 0,
        treatmentCount: item.treatmentCount || 0,
        label: `${item.totalCount || 0} treatments`,
      };
    } else {
      return {
        district: item.district,
        value: item.violations || item.violationRate || 0,
        violationPercentage: item.violationPercentage || 0,
        totalTests: item.totalTests || 0,
        passedTests: item.passedTests || 0,
        failedTests: item.failedTests || 0,
        complianceRate: item.complianceRate || 100,
        violationRate: item.violationRate || 0,
        label: `${item.complianceRate?.toFixed(1) || 100}% compliant`,
      };
    }
  });

  // Find max value for color scaling
  const maxValue = Math.max(...displayData.map(d => d.value), 1);

  // Sort data
  const sortedData = [...displayData].sort((a, b) => {
    if (sortBy === 'name') {
      return a.district.localeCompare(b.district);
    } else {
      return b.value - a.value; // Sort by value descending
    }
  });

  // Normalize district name for matching (handles various formats)
  const normalizeDistrictName = (name) => {
    if (!name) return '';
    return name.trim().toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/\b(district|dt\.|dt)\b/gi, '')
      .trim();
  };

  // Get district data by normalized name
  const getDistrictData = (districtName) => {
    const normalized = normalizeDistrictName(districtName);
    return displayData.find(d => 
      normalizeDistrictName(d.district) === normalized ||
      d.district.toLowerCase().includes(normalized) ||
      normalized.includes(d.district.toLowerCase())
    );
  };

  // Create district data map
  const districtMap = new Map();
  displayData.forEach(item => {
    districtMap.set(normalizeStateName(item.district), item);
  });

  // Get state center coordinates for zoom
  const getStateCenter = (state) => {
    const stateCenters = {
      'madhya pradesh': [78.5, 23.5],
      'uttar pradesh': [80.5, 27],
      'maharashtra': [75.5, 19],
      'karnataka': [76.5, 14],
      'gujarat': [71.5, 23],
      'rajasthan': [74.5, 27],
      'west bengal': [88.5, 24],
      'tamil nadu': [79, 11],
      'andhra pradesh': [79.5, 15.5],
      'telangana': [79.5, 18],
      'bihar': [85.5, 25.5],
      'kerala': [76.5, 10.5],
      'odisha': [85, 20.5],
      'assam': [93, 26.5],
      'punjab': [75.5, 31],
      'haryana': [76.5, 29.5],
    };
    const normalized = normalizeStateName(state);
    return stateCenters[normalized] || [78, 23]; // Default to center of India
  };

  const stateCenter = getStateCenter(stateName);

  return (
    <div className="w-full">
      {/* Legend and Controls */}
      <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            {type === 'amu' ? (
              <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            )}
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              {type === 'amu' ? 'AMU Usage' : 'MRL Compliance'} by District - {stateName}
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Sort Control */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-green"
            >
              <option value="value">Sort by Value</option>
              <option value="name">Sort by Name</option>
            </select>

            {/* Legend */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-gray-300"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">No Data</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-500"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {type === 'amu' ? 'Low' : 'Good'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-yellow-500"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">Medium</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-orange-500"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">High</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-600"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {type === 'amu' ? 'Very High' : 'Critical'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* State Map with District-wise Choropleth Heat Map */}
      <div className="mb-6 relative w-full bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden" style={{ minHeight: '500px' }}>
        {loadingMap ? (
          <div className="flex items-center justify-center h-[500px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading {stateName} district map...</p>
            </div>
          </div>
        ) : districtGeoUrl ? (
          // District-level choropleth map for the specific state
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{
              center: stateCenter,
              scale: stateName ? 4000 : 2000, // Higher scale for better district visibility
            }}
            style={{ width: '100%', height: 'auto' }}
          >
            <ZoomableGroup center={[0, 0]} zoom={1}>
              <Geographies geography={districtGeoUrl}>
                {({ geographies }) =>
                  geographies.map((geo) => {
                    // Try multiple property names for district name
                    const geoDistrictName = geo.properties?.NAME_2 || 
                                          geo.properties?.NAME || 
                                          geo.properties?.DISTRICT || 
                                          geo.properties?.district || 
                                          geo.properties?.District ||
                                          geo.properties?.dtname ||
                                          geo.properties?.DT_NAME ||
                                          geo.properties?.name ||
                                          '';
                    
                    const districtData = getDistrictData(geoDistrictName);
                    const districtValue = districtData?.value || 0;
                    const districtColor = getColor(districtValue, maxValue, type);
                    const isHovered = hoveredDistrict === geoDistrictName;
                    const isSelected = selectedDistrict?.district === geoDistrictName;
                    
                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={districtColor}
                        stroke={isSelected ? '#3B82F6' : isHovered ? '#1E40AF' : '#FFFFFF'}
                        strokeWidth={isSelected ? 2.5 : isHovered ? 2 : 1}
                        style={{
                          default: {
                            fill: districtColor,
                            outline: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          },
                          hover: {
                            fill: districtColor,
                            outline: 'none',
                            cursor: 'pointer',
                            stroke: '#1E40AF',
                            strokeWidth: 2,
                            filter: 'brightness(1.1)',
                          },
                          pressed: {
                            fill: districtColor,
                            outline: 'none',
                          },
                        }}
                        onMouseEnter={(e) => {
                          setHoveredDistrict(geoDistrictName);
                          const rect = e.currentTarget.closest('svg')?.getBoundingClientRect();
                          if (rect && districtData) {
                            setTooltipContent({
                              district: geoDistrictName || 'Unknown',
                              ...districtData,
                            });
                            setTooltipPosition({
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top,
                            });
                          }
                        }}
                        onMouseLeave={() => {
                          setHoveredDistrict(null);
                          setTooltipContent(null);
                        }}
                        onMouseMove={(e) => {
                          const rect = e.currentTarget.closest('svg')?.getBoundingClientRect();
                          if (rect) {
                            setTooltipPosition({
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top,
                            });
                          }
                        }}
                        onClick={() => {
                          if (districtData) {
                            setSelectedDistrict(selectedDistrict?.district === geoDistrictName ? null : districtData);
                          }
                        }}
                      />
                    );
                  })
                }
              </Geographies>
            </ZoomableGroup>
          </ComposableMap>
        ) : (
          // Fallback: Show only the selected state from India map with districts as cards
          <div className="relative w-full h-full">
            <ComposableMap
              projection="geoMercator"
              projectionConfig={{
                center: stateCenter,
                scale: stateName ? 3000 : 1000,
              }}
              style={{ width: '100%', height: 'auto' }}
            >
              <ZoomableGroup center={[0, 0]} zoom={1}>
                <Geographies geography={geoUrl}>
                  {({ geographies }) =>
                    geographies
                      .filter((geo) => {
                        // Show only the selected state
                        if (!stateName) return false;
                        const geoStateName = geo.properties?.NAME_1 || geo.properties?.ST_NM || geo.properties?.name || '';
                        return normalizeStateName(geoStateName) === normalizeStateName(stateName);
                      })
                      .map((geo) => {
                        // Calculate state-level aggregate data for coloring
                        const stateTotalValue = displayData.reduce((sum, d) => sum + d.value, 0);
                        const stateColor = getColor(stateTotalValue, maxValue, type);
                        
                        return (
                          <Geography
                            key={geo.rsmKey}
                            geography={geo}
                            fill={stateColor}
                            stroke="#4F46E5"
                            strokeWidth={2}
                            style={{
                              default: {
                                fill: stateColor,
                                outline: 'none',
                                cursor: 'pointer',
                              },
                              hover: {
                                fill: stateColor,
                                outline: 'none',
                                filter: 'brightness(1.1)',
                              },
                              pressed: {
                                fill: '#A5B4FC',
                                outline: 'none',
                              },
                            }}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.closest('svg')?.getBoundingClientRect();
                              if (rect) {
                                setTooltipContent({
                                  district: stateName,
                                  value: stateTotalValue,
                                  label: `${stateTotalValue.toLocaleString()} total ${type === 'amu' ? 'treatments' : 'tests'}`,
                                  districts: displayData.length,
                                });
                                setTooltipPosition({
                                  x: e.clientX - rect.left,
                                  y: e.clientY - rect.top,
                                });
                              }
                            }}
                            onMouseLeave={() => {
                              setTooltipContent(null);
                            }}
                            onMouseMove={(e) => {
                              const rect = e.currentTarget.closest('svg')?.getBoundingClientRect();
                              if (rect) {
                                setTooltipPosition({
                                  x: e.clientX - rect.left,
                                  y: e.clientY - rect.top,
                                });
                              }
                            }}
                          />
                        );
                      })
                  }
                </Geographies>
              </ZoomableGroup>
            </ComposableMap>
            
            {/* Subtle notification that district map is not available */}
            <div className="absolute top-4 right-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3 max-w-xs shadow-sm">
              <p className="text-xs text-blue-800 dark:text-blue-200">
                <strong>Note:</strong> District-level map not available for {stateName}. Showing state map with district data below.
              </p>
            </div>
          </div>
        )}

        {/* Tooltip */}
        {tooltipContent && (
          <div
            className="absolute z-50 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-xl text-sm min-w-[220px] pointer-events-none border border-gray-700"
            style={{
              left: `${tooltipPosition.x + 10}px`,
              top: `${tooltipPosition.y + 10}px`,
              transform: 'translate(0, -50%)',
            }}
          >
            <div className="font-bold mb-2 text-base">{tooltipContent.district}</div>
            <div className="text-gray-300 text-xs space-y-1">
              {tooltipContent.districts ? (
                <>
                  <div>Total {type === 'amu' ? 'Usage' : 'Tests'}: {tooltipContent.value?.toLocaleString() || 0}</div>
                  <div>Districts: {tooltipContent.districts}</div>
                  <div className="text-gray-400 mt-1">See district cards below for details</div>
                </>
              ) : type === 'amu' ? (
                <>
                  <div>Total Usage: {tooltipContent.value.toLocaleString()}</div>
                  <div>Prescriptions: {tooltipContent.prescriptionCount || 0}</div>
                  <div>Treatments: {tooltipContent.treatmentCount || 0}</div>
                  <div>Intensity: {tooltipContent.usagePercentage}%</div>
                </>
              ) : (
                <>
                  <div>Compliance: {tooltipContent.complianceRate?.toFixed(1) || 0}%</div>
                  <div>Total Tests: {tooltipContent.totalTests || 0}</div>
                  <div>Violations: {tooltipContent.failedTests || 0}</div>
                  <div>Violation Rate: {tooltipContent.violationRate?.toFixed(1) || 0}%</div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Color Scale Legend (like reference image) */}
        <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
            {type === 'amu' ? 'AMU Usage' : 'MRL Compliance'} Scale
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-col h-32 justify-between">
              <div className="text-xs text-gray-600 dark:text-gray-400">High</div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Low</div>
            </div>
            <div 
              className="w-6 h-32 rounded"
              style={{
                background: type === 'amu' 
                  ? 'linear-gradient(to top, #DC2626, #F59E0B, #EAB308, #84CC16, #22C55E)'
                  : 'linear-gradient(to top, #DC2626, #F59E0B, #EAB308, #84CC16, #22C55E)'
              }}
            ></div>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Max: {maxValue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* District List/Grid below Map - Always visible for reference */}
      <div className="mt-4">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          District-wise Details ({sortedData.length} districts)
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {sortedData.map((item, index) => {
          const color = getColor(item.value, maxValue, type);
          const intensity = item.value / maxValue;
          const isHovered = hoveredDistrict === item.district;
          const isSelected = selectedDistrict?.district === item.district;
          
          return (
            <div
              key={index}
              onClick={() => setSelectedDistrict(selectedDistrict?.district === item.district ? null : item)}
              onMouseEnter={() => setHoveredDistrict(item.district)}
              onMouseLeave={() => setHoveredDistrict(null)}
              className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all hover:scale-105 hover:shadow-lg ${
                isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
              }`}
              style={{
                backgroundColor: color,
                borderColor: isSelected ? '#3B82F6' : (intensity > 0.5 ? color : '#D1D5DB'),
                borderWidth: isSelected ? 3 : 2,
                color: intensity > 0.6 ? '#FFFFFF' : '#1F2937',
                transform: isHovered ? 'scale(1.05)' : 'scale(1)',
              }}
            >
              <div className="flex flex-col gap-1">
                <h4 className="font-semibold text-sm">{item.district}</h4>
                <p className="text-xs opacity-90">{item.label}</p>
                {type === 'amu' && (
                  <div className="mt-2 text-xs opacity-75">
                    <div>Prescriptions: {item.prescriptionCount}</div>
                    <div>Treatments: {item.treatmentCount}</div>
                  </div>
                )}
                {type === 'mrl' && (
                  <div className="mt-2 text-xs opacity-75">
                    <div>Tests: {item.totalTests}</div>
                    <div>Violations: {item.failedTests}</div>
                  </div>
                )}
              </div>
              
              {/* Intensity indicator */}
              <div className="absolute top-2 right-2">
                <div className="w-3 h-3 rounded-full bg-white/30"></div>
              </div>
              
              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute top-1 left-1">
                  <MapPin className="w-4 h-4 text-blue-500" fill="currentColor" />
                </div>
              )}
            </div>
          );
        })}
        </div>
      </div>

      {/* Selected District Details */}
      {selectedDistrict && (
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 text-lg">
              {selectedDistrict.district} - Detailed Information
            </h4>
            <button
              onClick={() => setSelectedDistrict(null)}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 text-xl font-bold"
            >
              ×
            </button>
          </div>
          
          {type === 'amu' ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Total Usage</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.value.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">treatments</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Prescriptions</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.prescriptionCount.toLocaleString()}
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Treatments</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.treatmentCount.toLocaleString()}
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Intensity</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.usagePercentage}%
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Compliance Rate</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.complianceRate.toFixed(1)}%
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Total Tests</p>
                <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
                  {selectedDistrict.totalTests.toLocaleString()}
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Violations</p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">
                  {selectedDistrict.failedTests.toLocaleString()}
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-3 rounded">
                <p className="text-xs text-gray-600 dark:text-gray-400">Violation Rate</p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">
                  {selectedDistrict.violationRate.toFixed(1)}%
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DistrictHeatMap;

