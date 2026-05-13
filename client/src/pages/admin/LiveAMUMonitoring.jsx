import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { 
  Activity,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  FlaskConical,
  Building2,
  User,
  Beaker,
  Pill,
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const LiveAMUMonitoring = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState('State'); // National, State, District
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check if dark mode is active
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    
    checkDarkMode();
    
    // Watch for dark mode changes
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    
    return () => observer.disconnect();
  }, []);

  const [dashboardData, setDashboardData] = useState({
    kpis: {
      currentActiveTreatments: 0,
      totalAMUToday: 0,
      highRiskDrugsInUse: 0,
      onlineFarmsReporting: 0,
    },
    amuTodayData: [],
    topDrugsData: [],
    liveActivity: [],
    liveAlerts: {
      criticalOveruse: 0,
      watchlistDrugs: 0,
      resolvedOutbreaks: 0,
    },
    retailerAnalytics: {
      kpis: {
        totalFeedSales: 0,
        highRiskFeedSales: 0,
        totalFeedQuantity: 0,
        avgRiskScore: 0,
      },
      feedSalesTrend: [],
      feedTypeDistribution: [],
      riskDistribution: [],
      amrImpactDistribution: [],
      feedSourceDistribution: [],
      topRetailers: [],
      recentFeedSales: [],
    },
  });

  useEffect(() => {
    loadDashboardData();
    // Set up live sync interval
    const interval = setInterval(() => {
      loadDashboardData();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [scope]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getLiveAMUMonitoring(scope);
      if (response.data.success) {
        const data = response.data.data || {};
        
        // Transform live activity to include icon components
        const transformedLiveActivity = (data.liveActivity || []).map((activity) => {
          let IconComponent = Pill; // Default icon
          
          if (activity.type === 'vet') {
            IconComponent = Pill;
          } else if (activity.type === 'farmer') {
            IconComponent = activity.message.includes('completed') ? User : AlertCircle;
          } else if (activity.type === 'lab') {
            IconComponent = Beaker;
          }

          return {
            ...activity,
            icon: IconComponent,
          };
        });

        setDashboardData({
          kpis: {
            currentActiveTreatments: data.kpis?.currentActiveTreatments || 0,
            totalAMUToday: data.kpis?.totalAMUToday || 0,
            highRiskDrugsInUse: data.kpis?.highRiskDrugsInUse || 0,
            onlineFarmsReporting: data.kpis?.onlineFarmsReporting || 0,
          },
          amuTodayData: data.amuTodayData || [],
          topDrugsData: data.topDrugsData || [],
          liveActivity: transformedLiveActivity,
          liveAlerts: {
            criticalOveruse: data.liveAlerts?.criticalOveruse || 0,
            watchlistDrugs: data.liveAlerts?.watchlistDrugs || 0,
            resolvedOutbreaks: data.liveAlerts?.resolvedOutbreaks || 0,
          },
          retailerAnalytics: data.retailerAnalytics || {
            kpis: {
              totalFeedSales: 0,
              highRiskFeedSales: 0,
              totalFeedQuantity: 0,
              avgRiskScore: 0,
            },
            feedSalesTrend: [],
            feedTypeDistribution: [],
            riskDistribution: [],
            amrImpactDistribution: [],
            feedSourceDistribution: [],
            topRetailers: [],
            recentFeedSales: [],
          },
        });
      } else {
        toast.error(response.data.message || 'Failed to load AMU monitoring data');
      }
    } catch (error) {
      console.error('AMU monitoring load error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load AMU monitoring data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="w-full max-w-7xl mx-auto flex flex-col gap-6">
          {/* Page Heading & Scope Toggle */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-50 leading-tight">
                Live AMU Monitoring
              </h1>
              <p className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Live sync
              </p>
            </div>

            {/* Scope Toggle */}
            <div className="flex h-10 w-full max-w-xs items-center justify-center rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 shadow-sm">
              {['National', 'State', 'District'].map((option) => (
                <label
                  key={option}
                  className={`flex cursor-pointer h-full grow items-center justify-center overflow-hidden rounded-md px-2 text-sm font-medium transition-all ${
                    scope === option
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                >
                  <span className="truncate">{option}</span>
                  <input
                    className="invisible w-0"
                    name="scope-toggle"
                    type="radio"
                    value={option}
                    checked={scope === option}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </label>
              ))}
            </div>
          </header>

          {/* KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Current Active Treatments</p>
              <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                {dashboardData.kpis.currentActiveTreatments.toLocaleString()}
              </p>
              <p className="text-green-600 dark:text-green-400 text-sm font-medium flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                +2.1%
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total AMU (mg/kg) Today</p>
              <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                {dashboardData.kpis.totalAMUToday}
              </p>
              <p className="text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-1">
                <TrendingDown className="w-4 h-4" />
                -0.5%
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">High-Risk Drugs in Use</p>
              <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                {dashboardData.kpis.highRiskDrugsInUse}
              </p>
              <p className="text-green-600 dark:text-green-400 text-sm font-medium flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                +5.0%
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Online Farms Reporting Now</p>
              <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                {dashboardData.kpis.onlineFarmsReporting.toLocaleString()}
              </p>
              <p className="text-green-600 dark:text-green-400 text-sm font-medium flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                +1.2%
              </p>
            </Card>
          </section>

          {/* Two-Column Layout */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Live Activity Feed */}
            <div className="lg:col-span-1 flex flex-col gap-4">
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <h2 className="text-gray-900 dark:text-gray-50 text-lg font-bold p-4 border-b border-gray-200 dark:border-gray-700">
                  Live Activity Feed
                </h2>
                <div className="p-4 space-y-6 max-h-[600px] overflow-y-auto" style={{
                  scrollbarWidth: 'thin',
                  scrollbarColor: isDarkMode ? '#4b5563 #1f2937' : '#d1d5db #ffffff',
                }}>
                  {dashboardData.liveActivity && dashboardData.liveActivity.length > 0 ? (
                    dashboardData.liveActivity.map((activity, index) => {
                      const IconComponent = activity.icon || Pill;
                      const isLast = index === dashboardData.liveActivity.length - 1;
                    
                    return (
                      <div key={activity.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`flex-shrink-0 size-8 rounded-full ${activity.bgColor} flex items-center justify-center`}>
                            <IconComponent className={`${activity.iconColor} text-xl`} />
                          </div>
                          {!isLast && (
                            <div className="w-px h-full bg-gray-200 dark:bg-gray-700 mt-2"></div>
                          )}
                        </div>
                        <div className={isLast ? '' : 'pb-6'}>
                          <p className="text-gray-500 dark:text-gray-400 text-xs">{activity.time}</p>
                          <p className="text-gray-900 dark:text-gray-50 text-sm mt-1">
                            {activity.message.split(activity.highlight).map((part, i) => (
                              <span key={i}>
                                {part}
                                {i < activity.message.split(activity.highlight).length - 1 && (
                                  <span className="font-semibold">{activity.highlight}</span>
                                )}
                              </span>
                            ))}
                          </p>
                          <span className={`inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded-full ${activity.tagColor}`}>
                            {activity.tag}
                          </span>
                        </div>
                      </div>
                    );
                    })
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <p>No live activity available</p>
                      <p className="text-sm mt-2">Activities will appear here as they occur</p>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Right Column: Charts */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* AMU Today Line Chart */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  AMU Today (24 hours)
                </h3>
                {dashboardData.amuTodayData && dashboardData.amuTodayData.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dashboardData.amuTodayData}>
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                        />
                        <XAxis 
                          dataKey="time" 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Legend 
                          wrapperStyle={{
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="amu"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          name="AMU (mg/kg)"
                          dot={{ fill: '#3b82f6', r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="target"
                          stroke="#ef4444"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          name="Target Limit"
                          dot={{ fill: '#ef4444', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No AMU data available for today</p>
                      <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Top 5 Drugs Bar Chart */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Top 5 Drugs Used (Last 7 Days)
                </h3>
                {dashboardData.topDrugsData && dashboardData.topDrugsData.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.topDrugsData}>
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                        />
                        <XAxis 
                          dataKey="drug" 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Legend 
                          wrapperStyle={{
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Bar 
                          dataKey="usage" 
                          fill="#3b82f6"
                          radius={[8, 8, 0, 0]}
                          name="Usage Count"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No drug usage data available</p>
                      <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </section>

          {/* Retailer Analytics Section */}
          <section className="mt-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-6">
              Retailer Feed Sales Analytics
            </h2>
            
            {/* Retailer KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Feed Sales</p>
                <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                  {(dashboardData.retailerAnalytics?.kpis?.totalFeedSales || 0).toLocaleString()}
                </p>
                <p className="text-blue-600 dark:text-blue-400 text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  Last 7 Days
                </p>
              </Card>

              <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">High Risk Feed Sales</p>
                <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                  {(dashboardData.retailerAnalytics?.kpis?.highRiskFeedSales || 0).toLocaleString()}
                </p>
                <p className="text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  Requires Attention
                </p>
              </Card>

              <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Feed Quantity (kg)</p>
                <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                  {(dashboardData.retailerAnalytics?.kpis?.totalFeedQuantity || 0).toLocaleString()}
                </p>
                <p className="text-green-600 dark:text-green-400 text-sm font-medium flex items-center gap-1">
                  <Activity className="w-4 h-4" />
                  Sold
                </p>
              </Card>

              <Card className="flex flex-col gap-2 rounded-lg p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Average Risk Score</p>
                <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
                  {(dashboardData.retailerAnalytics?.kpis?.avgRiskScore || 0).toFixed(1)}
                </p>
                <p className="text-amber-600 dark:text-amber-400 text-sm font-medium flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  /10
                </p>
              </Card>
            </div>

            {/* Retailer Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Feed Sales Trend */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Feed Sales Trend (Last 7 Days)
                </h3>
                {dashboardData.retailerAnalytics?.feedSalesTrend && dashboardData.retailerAnalytics.feedSalesTrend.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dashboardData.retailerAnalytics.feedSalesTrend}>
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                        />
                        <XAxis 
                          dataKey="date" 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Legend 
                          wrapperStyle={{
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="sales"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          name="Sales Count"
                          dot={{ fill: '#3b82f6', r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="avgRiskScore"
                          stroke="#ef4444"
                          strokeWidth={2}
                          name="Avg Risk Score"
                          dot={{ fill: '#ef4444', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No feed sales data available</p>
                      <p className="text-sm mt-2">Data will appear here once feed sales are recorded</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Feed Type Distribution */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Feed Type Distribution
                </h3>
                {dashboardData.retailerAnalytics?.feedTypeDistribution && dashboardData.retailerAnalytics.feedTypeDistribution.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardData.retailerAnalytics.feedTypeDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {dashboardData.retailerAnalytics.feedTypeDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No feed type data available</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Risk Distribution */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Risk Score Distribution
                </h3>
                {dashboardData.retailerAnalytics?.riskDistribution && dashboardData.retailerAnalytics.riskDistribution.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.retailerAnalytics.riskDistribution}>
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                        />
                        <XAxis 
                          dataKey="name" 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Legend />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                          {dashboardData.retailerAnalytics.riskDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No risk distribution data available</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* AMR Impact Distribution */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  AMR Impact Distribution
                </h3>
                {dashboardData.retailerAnalytics?.amrImpactDistribution && dashboardData.retailerAnalytics.amrImpactDistribution.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardData.retailerAnalytics.amrImpactDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {dashboardData.retailerAnalytics.amrImpactDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No AMR impact data available</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Feed Source Distribution */}
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex flex-col lg:col-span-2">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Feed Source Distribution
                </h3>
                {dashboardData.retailerAnalytics?.feedSourceDistribution && dashboardData.retailerAnalytics.feedSourceDistribution.length > 0 ? (
                  <div className="flex-1 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardData.retailerAnalytics.feedSourceDistribution}>
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                        />
                        <XAxis 
                          dataKey="name" 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                          tick={{ 
                            fill: isDarkMode ? '#9ca3af' : '#6b7280', 
                            fontSize: 12 
                          }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                            border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                            borderRadius: '8px',
                            color: isDarkMode ? '#f3f4f6' : '#111827',
                          }}
                        />
                        <Legend />
                        <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[300px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p>No feed source data available</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* Top Retailers Table */}
            {dashboardData.retailerAnalytics?.topRetailers && dashboardData.retailerAnalytics.topRetailers.length > 0 && (
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 lg:col-span-2">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Top Retailers by Sales (Last 7 Days)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Rank</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Retailer Name</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Shop ID</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Total Sales</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Total Quantity (kg)</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">High Risk Sales</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Avg Risk Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.retailerAnalytics.topRetailers.map((retailer, index) => (
                        <tr key={retailer.retailerId} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-gray-50 font-medium">#{index + 1}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-gray-50">{retailer.retailerName}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{retailer.shopId}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-gray-50 font-semibold">{retailer.totalSales}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{Math.round(retailer.totalQuantity * 100) / 100}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              retailer.highRiskSales > 0 
                                ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300' 
                                : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'
                            }`}>
                              {retailer.highRiskSales}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              retailer.avgRiskScore >= 8 
                                ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300'
                                : retailer.avgRiskScore >= 6
                                ? 'text-orange-700 bg-orange-100 dark:bg-orange-900/50 dark:text-orange-300'
                                : retailer.avgRiskScore >= 4
                                ? 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300'
                                : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'
                            }`}>
                              {retailer.avgRiskScore.toFixed(1)}/10
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Recent Feed Sales Table */}
            {dashboardData.retailerAnalytics?.recentFeedSales && dashboardData.retailerAnalytics.recentFeedSales.length > 0 && (
              <Card className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 lg:col-span-2">
                <h3 className="text-gray-900 dark:text-gray-50 text-lg font-bold mb-4">
                  Recent Feed Sales
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Retailer</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Shop ID</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Farmer</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Feed Type</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Brand</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Quantity</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Date</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Risk Score</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">AMR Impact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.retailerAnalytics.recentFeedSales.map((sale) => (
                        <tr key={sale.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                          <td className="py-3 px-4 text-sm text-gray-900 dark:text-gray-50">{sale.retailerName}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{sale.shopId}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{sale.farmerName}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400 capitalize">{sale.feedType?.replace('_', ' ')}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{sale.brandSupplier}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{sale.quantitySold} {sale.quantityUnit}</td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                            {new Date(sale.dateOfSale).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              sale.feedRiskScore >= 8 
                                ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300'
                                : sale.feedRiskScore >= 6
                                ? 'text-orange-700 bg-orange-100 dark:bg-orange-900/50 dark:text-orange-300'
                                : sale.feedRiskScore >= 4
                                ? 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300'
                                : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'
                            }`}>
                              {sale.feedRiskScore}/10
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${
                              sale.expectedAMRImpact === 'critical'
                                ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300'
                                : sale.expectedAMRImpact === 'high'
                                ? 'text-orange-700 bg-orange-100 dark:bg-orange-900/50 dark:text-orange-300'
                                : sale.expectedAMRImpact === 'medium'
                                ? 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300'
                                : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'
                            }`}>
                              {sale.expectedAMRImpact}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </section>
        </div>
      </main>

      {/* Live Alerts Strip */}
      <footer className="sticky bottom-0 left-0 right-0 w-full bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-3 px-8 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-start gap-4">
          <h4 className="text-sm font-bold text-gray-900 dark:text-gray-50 whitespace-nowrap">
            Live Alerts:
          </h4>
          <div className="flex items-center gap-3 overflow-x-auto">
            <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300 rounded-full whitespace-nowrap hover:bg-red-200 dark:hover:bg-red-900/70 transition-colors">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              {dashboardData.liveAlerts.criticalOveruse} Critical Overuse Alerts
            </button>

            <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-amber-700 bg-amber-100 dark:bg-amber-900/50 dark:text-amber-300 rounded-full whitespace-nowrap hover:bg-amber-200 dark:hover:bg-amber-900/70 transition-colors">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              {dashboardData.liveAlerts.watchlistDrugs} Watchlist Drug Alerts
            </button>

            <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300 rounded-full whitespace-nowrap hover:bg-green-200 dark:hover:bg-green-900/70 transition-colors">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              {dashboardData.liveAlerts.resolvedOutbreaks} Resolved Outbreaks
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LiveAMUMonitoring;

