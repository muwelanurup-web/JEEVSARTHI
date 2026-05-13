import { useState, useEffect } from 'react';
import {
  ComposableMap,
  Geographies,
  Geography,
} from 'react-simple-maps';
import { MapPin } from 'lucide-react';

// India TopoJSON URL - Multiple fallback options
const geoUrlOptions = [
  'https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson',
  'https://cdn.jsdelivr.net/npm/india-atlas@latest/states.json',
  'https://raw.githubusercontent.com/subhashish/react-india-states-map/main/src/geo/states.json',
];

const geoUrl = geoUrlOptions[0]; // Primary URL

// District to state mapping for major districts
const districtToStateMapping = {
  // Madhya Pradesh
  'Indore': 'Madhya Pradesh',
  'Bhopal': 'Madhya Pradesh',
  'Ujjain': 'Madhya Pradesh',
  'Jabalpur': 'Madhya Pradesh',
  'Gwalior': 'Madhya Pradesh',
  'Rewa': 'Madhya Pradesh',
  'Guna': 'Madhya Pradesh',
  'Satna': 'Madhya Pradesh',
  'Raisen': 'Madhya Pradesh',
  'Sehore': 'Madhya Pradesh',
  'Vidisha': 'Madhya Pradesh',
  'Ratlam': 'Madhya Pradesh',
  'Dhar': 'Madhya Pradesh',
  'Khargone': 'Madhya Pradesh',
  'Khandwa': 'Madhya Pradesh',
  'Sagar': 'Madhya Pradesh',
  'Chhindwara': 'Madhya Pradesh',
  'Betul': 'Madhya Pradesh',
  
  // Uttar Pradesh
  'Lucknow': 'Uttar Pradesh',
  'Kanpur': 'Uttar Pradesh',
  'Agra': 'Uttar Pradesh',
  'Meerut': 'Uttar Pradesh',
  'Varanasi': 'Uttar Pradesh',
  'Allahabad': 'Uttar Pradesh',
  'Prayagraj': 'Uttar Pradesh',
  'Ghaziabad': 'Uttar Pradesh',
  'Noida': 'Uttar Pradesh',
  'Bareilly': 'Uttar Pradesh',
  'Moradabad': 'Uttar Pradesh',
  'Aligarh': 'Uttar Pradesh',
  'Saharanpur': 'Uttar Pradesh',
  
  // Rajasthan
  'Jaipur': 'Rajasthan',
  'Jodhpur': 'Rajasthan',
  'Udaipur': 'Rajasthan',
  'Kota': 'Rajasthan',
  'Ajmer': 'Rajasthan',
  'Bikaner': 'Rajasthan',
  'Alwar': 'Rajasthan',
  'Bharatpur': 'Rajasthan',
  'Sikar': 'Rajasthan',
  'Nagaur': 'Rajasthan',
  'Pali': 'Rajasthan',
  'Chittorgarh': 'Rajasthan',
  
  // Gujarat
  'Ahmedabad': 'Gujarat',
  'Surat': 'Gujarat',
  'Vadodara': 'Gujarat',
  'Rajkot': 'Gujarat',
  'Gandhinagar': 'Gujarat',
  'Bhavnagar': 'Gujarat',
  'Jamnagar': 'Gujarat',
  'Junagadh': 'Gujarat',
  'Anand': 'Gujarat',
  'Bharuch': 'Gujarat',
  
  // Maharashtra
  'Mumbai': 'Maharashtra',
  'Pune': 'Maharashtra',
  'Nagpur': 'Maharashtra',
  'Aurangabad': 'Maharashtra',
  'Nashik': 'Maharashtra',
  'Solapur': 'Maharashtra',
  'Kolhapur': 'Maharashtra',
  'Sangli': 'Maharashtra',
  'Amravati': 'Maharashtra',
  'Yavatmal': 'Maharashtra',
  
  // Punjab
  'Amritsar': 'Punjab',
  'Ludhiana': 'Punjab',
  'Jalandhar': 'Punjab',
  'Patiala': 'Punjab',
  'Bathinda': 'Punjab',
  
  // Haryana
  'Gurgaon': 'Haryana',
  'Faridabad': 'Haryana',
  'Panipat': 'Haryana',
  'Ambala': 'Haryana',
  'Karnal': 'Haryana',
  
  // Bihar
  'Patna': 'Bihar',
  'Gaya': 'Bihar',
  'Bhagalpur': 'Bihar',
  'Muzaffarpur': 'Bihar',
  'Darbhanga': 'Bihar',
  
  // West Bengal
  'Kolkata': 'West Bengal',
  'Howrah': 'West Bengal',
  'Durgapur': 'West Bengal',
  'Asansol': 'West Bengal',
  'Siliguri': 'West Bengal',
};

// Color scale for AMU intensity
const getColor = (usageScore, maxUsage) => {
  if (!usageScore || usageScore === 0) return '#E5E7EB'; // Gray for no data
  
  const intensity = usageScore / maxUsage;
  
  if (intensity >= 0.8) return '#DC2626'; // Red - Very High
  if (intensity >= 0.6) return '#F59E0B'; // Orange - High
  if (intensity >= 0.4) return '#EAB308'; // Yellow - Medium
  if (intensity >= 0.2) return '#84CC16'; // Light Green - Low
  return '#22C55E'; // Green - Very Low
};

const IndiaHeatMap = ({ districtData, dateRange = 'Last 30 Days' }) => {
  const [tooltipContent, setTooltipContent] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [mapError, setMapError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log('IndiaHeatMap: districtData received:', districtData);
    console.log('IndiaHeatMap: districtData length:', districtData?.length || 0);
  }, [districtData]);

  // Group districts by state for state-level visualization
  // Calculate average AMU per state (average of all district averages)
  const stateData = {};
  const districtDataMap = {};

  if (districtData && districtData.length > 0) {
    districtData.forEach((district) => {
      const state = district.state || 'Unknown';
      if (!stateData[state]) {
        stateData[state] = {
          state,
          totalCount: 0,
          totalDosage: 0,
          prescriptionCount: 0,
          districts: [],
          maxDistrictAverage: 0,
          averageAMU: 0,
        };
      }
      // Use averageDosageMg or usageScore (which is now average) for calculations
      const avgUsage = district.averageDosageMg || district.usageScore || 0;
      stateData[state].totalDosage += district.totalDosageMg || 0;
      stateData[state].prescriptionCount += district.prescriptionCount || 0;
      stateData[state].districts.push(district);
      
      // Track maximum average in the state
      if (avgUsage > stateData[state].maxDistrictAverage) {
        stateData[state].maxDistrictAverage = avgUsage;
      }
      
      // Store district data for tooltip
      districtDataMap[`${district.state}||${district.district}`] = district;
    });

    // Calculate state-level average AMU (average of district averages)
    Object.values(stateData).forEach((state) => {
      if (state.districts.length > 0) {
        const sumOfAverages = state.districts.reduce(
          (sum, d) => sum + (d.averageDosageMg || d.usageScore || 0),
          0
        );
        state.averageAMU = Math.round((sumOfAverages / state.districts.length) * 100) / 100;
      }
    });
  }

  // Find max average usage across all states
  const maxUsage = Math.max(
    ...Object.values(stateData).map((s) => s.maxDistrictAverage),
    1
  );

  // Handle geography click/mouse events
  const handleGeographyClick = (geo) => {
    const stateName = geo.properties?.NAME_1 || geo.properties?.ST_NM || geo.properties?.name || 'Unknown';
    const stateInfo = stateData[stateName];
    if (stateInfo) {
      setSelectedDistrict({
        state: stateName,
        totalDosage: stateInfo.totalDosage,
        prescriptionCount: stateInfo.prescriptionCount,
        averageAMU: stateInfo.averageAMU,
        districtCount: stateInfo.districts.length,
        districts: stateInfo.districts,
      });
    }
  };

  const handleGeographyMouseEnter = (geo) => {
    const stateName = geo.properties?.NAME_1 || geo.properties?.ST_NM || geo.properties?.name || 'Unknown';
    const stateInfo = stateData[stateName];
    if (stateInfo) {
      const avgUsage = stateInfo.averageAMU || 0;
      const percentage = Math.round((avgUsage / maxUsage) * 100);
      setTooltipContent(
        `${stateName}\nAvg AMU: ${avgUsage.toFixed(2)} mg/prescription\nTotal: ${stateInfo.totalDosage.toLocaleString()} mg\nDistricts: ${stateInfo.districts.length}\nPrescriptions: ${stateInfo.prescriptionCount}\nIntensity: ${percentage}%`
      );
    } else {
      setTooltipContent(`${stateName}\nNo AMU data available`);
    }
  };

  const handleGeographyMouseLeave = () => {
    setTooltipContent('');
  };

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              Average AMU Usage Intensity ({dateRange})
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-300"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">No Data</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Low Avg (&lt;20%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Medium Avg (20-40%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-orange-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">High Avg (40-60%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-600"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Very High Avg (&gt;60%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mb-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 text-xs rounded">
          <strong>Debug:</strong> Districts: {districtData?.length || 0} | 
          States: {Object.keys(stateData).length} | 
          Max Usage: {maxUsage}
        </div>
      )}

      {/* Map Container */}
      <div className="relative w-full bg-gray-50 dark:bg-gray-900 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
        {mapError ? (
          <div className="flex items-center justify-center h-[600px] text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <MapPin className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-semibold">Map Loading Error</p>
              <p className="text-sm mt-2">
                Unable to load India map. Please check your internet connection.
              </p>
              <button
                onClick={() => {
                  setMapError(false);
                  setIsLoading(true);
                  window.location.reload();
                }}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <div style={{ position: 'relative', width: '100%', height: '600px' }}>
            <ComposableMap
              projection="geoMercator"
              projectionConfig={{
                center: [78, 22],
                scale: 1000,
              }}
              style={{ width: '100%', height: '600px' }}
            >
            <Geographies 
              geography={geoUrl}
              onError={(error) => {
                console.error('Map loading error:', error);
                setMapError(true);
                setIsLoading(false);
              }}
            >
              {({ geographies }) => {
                if (isLoading) setIsLoading(false);
                
                if (!geographies || geographies.length === 0) {
                  return (
                    <g>
                      <text
                        x="50%"
                        y="50%"
                        textAnchor="middle"
                        fill="#666"
                        fontSize="16"
                      >
                        Loading map...
                      </text>
                    </g>
                  );
                }

                return geographies.map((geo) => {
                  // Try multiple property name variations for state names
                  const stateName = 
                    geo.properties?.NAME_1 || 
                    geo.properties?.ST_NM || 
                    geo.properties?.state || 
                    geo.properties?.State || 
                    geo.properties?.NAME || 
                    geo.properties?.name || 
                    'Unknown';
                  
                  const stateInfo = stateData[stateName];
                  // Use average AMU for coloring
                  const avgUsage = stateInfo ? stateInfo.averageAMU : 0;
                  const fill = getColor(avgUsage, maxUsage);

                  return (
                    <Geography
                      key={geo.rsmKey || geo.id}
                      geography={geo}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth={0.5}
                      style={{
                        default: {
                          fill: fill,
                          outline: 'none',
                          cursor: 'pointer',
                        },
                        hover: {
                          fill: avgUsage > 0 ? fill : '#9CA3AF',
                          outline: 'none',
                          cursor: 'pointer',
                        },
                        pressed: {
                          fill: '#6366F1',
                          outline: 'none',
                        },
                      }}
                      onMouseEnter={() => handleGeographyMouseEnter(geo)}
                      onMouseLeave={handleGeographyMouseLeave}
                      onClick={() => handleGeographyClick(geo)}
                    />
                  );
                });
              }}
            </Geographies>
          </ComposableMap>
          
          {/* Loading indicator */}
          {isLoading && !mapError && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80 dark:bg-gray-900/80 z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading India map...</p>
              </div>
            </div>
          )}
          
          {/* Empty state message */}
          {!isLoading && !mapError && (!districtData || districtData.length === 0) && (
            <div className="absolute top-4 right-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 max-w-xs">
              <p className="text-xs text-yellow-800 dark:text-yellow-200">
                <strong>Note:</strong> No district AMU data available. Map will show gray states until data is loaded.
              </p>
            </div>
          )}
          </div>
        )}
      </div>

      {/* Tooltip */}
      {tooltipContent && (
        <div
          className="fixed z-50 p-3 bg-gray-900 text-white text-sm rounded-lg shadow-lg pointer-events-none"
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            whiteSpace: 'pre-line',
          }}
        >
          {tooltipContent}
        </div>
      )}

      {/* Selected State Details */}
      {selectedDistrict && (
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-blue-900 dark:text-blue-100">
              {selectedDistrict.state} - District Details
            </h4>
            <button
              onClick={() => setSelectedDistrict(null)}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Avg AMU per Prescription</p>
              <p className="text-lg font-bold text-blue-900 dark:text-blue-100">
                {selectedDistrict.districts.length > 0 
                  ? (selectedDistrict.districts.reduce((sum, d) => sum + (d.averageDosageMg || d.usageScore || 0), 0) / selectedDistrict.districts.length).toFixed(2)
                  : '0.00'} mg
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Total AMU Usage</p>
              <p className="text-lg font-bold text-blue-900 dark:text-blue-100">
                {selectedDistrict.districts.reduce((sum, d) => sum + (d.totalDosageMg || 0), 0).toLocaleString()} mg
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Active Districts</p>
              <p className="text-lg font-bold text-blue-900 dark:text-blue-100">
                {selectedDistrict.districtCount}
              </p>
            </div>
          </div>
          <div className="max-h-40 overflow-y-auto">
            <div className="space-y-1">
              {selectedDistrict.districts
                .sort((a, b) => (b.totalCount || 0) - (a.totalCount || 0))
                .slice(0, 10)
                .map((district, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-sm p-2 bg-white dark:bg-gray-800 rounded"
                  >
                    <span className="text-gray-700 dark:text-gray-300">
                      {district.district}
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {(district.averageDosageMg || district.usageScore || 0).toFixed(2)} mg
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IndiaHeatMap;

