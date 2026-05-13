import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { farmerAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import {
  FiBell,
  FiSettings,
  FiSearch,
  FiUsers,
  FiAlertCircle,
  FiCheckCircle,
  FiCalendar,
  FiActivity,
} from 'react-icons/fi';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalAnimals: 0,
    activeTreatments: 0,
    pendingWithdrawals: 0,
    unreadAlerts: 0,
    complianceRate: 100,
  });

  const [dailyUsage, setDailyUsage] = useState({});
  const [animals, setAnimals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const [dashboardRes, animalsRes, alertsRes] = await Promise.all([
          farmerAPI.getDashboard(),
          farmerAPI.getAnimals(),
          farmerAPI.getAlerts({ readStatus: false }),
        ]);

        if (dashboardRes.data?.data?.stats) {
          setStats(dashboardRes.data.data.stats);
          setDailyUsage(dashboardRes.data.data.dailyUsage || {});
        }

        if (animalsRes.data?.success) {
          setAnimals(animalsRes.data.data || []);
        }

        if (alertsRes.data?.data) {
          setAlerts(alertsRes.data.data.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to load farmer dashboard:', error);
        toast.error('Failed to load farmer dashboard');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const { medicineLimit, medicineUsed, medicineRemaining, medicineProgress } = useMemo(() => {
    const limit = 30; // mg – UI-only limit for now
    const totalUsed =
      Object.values(dailyUsage || {}).reduce((sum, value) => sum + (Number(value) || 0), 0) || 0;

    const used = Math.min(totalUsed, limit);
    const remaining = Math.max(limit - used, 0);
    const progress = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;

    return {
      medicineLimit: limit,
      medicineUsed: used,
      medicineRemaining: remaining,
      medicineProgress: progress,
    };
  }, [dailyUsage]);

  const getAlertIcon = (type) => {
    switch (type) {
      case 'safe':
        return (
          <div className="mt-1 flex size-8 flex-shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
            <FiCheckCircle className="w-4 h-4" />
          </div>
        );
      case 'warning':
        return (
          <div className="mt-1 flex size-8 flex-shrink-0 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
            <FiAlertCircle className="w-4 h-4" />
          </div>
        );
      case 'violation':
      default:
        return (
          <div className="mt-1 flex size-8 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <FiAlertCircle className="w-4 h-4" />
          </div>
        );
    }
  };

  const getAlertTimeLabel = (dateString) => {
    if (!dateString) return '';
    const created = new Date(dateString);
    const now = new Date();
    const diffMs = now - created;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return '1 day ago';
    return `${diffDays} days ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-600">Loading farmer dashboard...</p>
      </div>
    );
  }

  const primaryAnimal = animals[0];
  const secondaryAnimals = animals.slice(1, 3);

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col text-gray-800 dark:text-gray-100">
      <div className="flex flex-1 flex-col xl:flex-row gap-6 p-4 sm:p-6 lg:p-8">
        {/* Left / Main column */}
        <section className="xl:col-span-2 flex-1 flex flex-col gap-6">
          {/* Stats cards row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Animals"
              value={stats.totalAnimals}
              icon={<FiUsers className="w-5 h-5" />}
              iconColor="text-green-600 bg-green-100"
            />
            <StatCard
              title="Pending Prescriptions"
              value={stats.pendingWithdrawals}
              icon={<FiActivity className="w-5 h-5" />}
              iconColor="text-orange-600 bg-orange-100"
            />
            <StatCard
              title="Medicine Limit"
              value={`${medicineUsed}/${medicineLimit} mg`}
              icon={<FiAlertCircle className="w-5 h-5" />}
              iconColor="text-green-700 bg-green-100"
            />
            <StatCard
              title="Vaccination Due"
              value={`${stats.unreadAlerts || 0} Alerts`}
              icon={<FiCalendar className="w-5 h-5" />}
              iconColor="text-red-600 bg-red-100"
            />
          </div>

          {/* Registered Animals */}
          <div className="flex flex-col gap-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">Registered Animals</h2>

            <div className="relative overflow-x-auto border border-green-500/20 rounded-xl bg-white dark:bg-gray-900">
              <table className="w-full text-sm text-left text-gray-600 dark:text-gray-300">
                <thead className="text-xs uppercase bg-green-500/10 dark:bg-green-500/20 text-gray-700 dark:text-gray-100">
                  <tr>
                    <th scope="col" className="px-6 py-3">
                      Animal
                    </th>
                    <th scope="col" className="px-6 py-3 hidden md:table-cell">
                      Tag No.
                    </th>
                    <th scope="col" className="px-6 py-3 hidden lg:table-cell">
                      Age
                    </th>
                    <th scope="col" className="px-6 py-3">
                      Health Status
                    </th>
                    <th scope="col" className="px-6 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[primaryAnimal, ...secondaryAnimals].filter(Boolean).length === 0 && (
                    <tr>
                      <td className="px-6 py-4 text-center text-gray-500" colSpan={5}>
                        No animals registered yet.
                      </td>
                    </tr>
                  )}

                  {[primaryAnimal, ...secondaryAnimals]
                    .filter(Boolean)
                    .map((animal) => (
                      <AnimalRow key={animal._id} animal={animal} />
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right sidebar column */}
        <aside className="xl:w-[360px] flex flex-col gap-6">
          {/* Monthly Medicine Limit */}
          <div className="flex flex-col gap-4 p-5 border border-green-500/20 rounded-xl bg-white dark:bg-gray-900">
            <h3 className="font-bold text-lg">Monthly Medicine Limit</h3>

            <div className="w-full bg-green-500/15 rounded-full h-3 overflow-hidden">
              <div
                className="bg-green-500 h-3 rounded-full transition-all"
                style={{ width: `${medicineProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-3 text-center divide-x divide-green-500/20 dark:divide-green-500/10">
              <div className="pr-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">Limit</p>
                <p className="font-bold text-base sm:text-lg">{medicineLimit}mg</p>
              </div>
              <div className="px-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">Used</p>
                <p className="font-bold text-base sm:text-lg">{medicineUsed.toFixed(1)}mg</p>
              </div>
              <div className="pl-2">
                <p className="text-xs text-green-600 dark:text-green-400">Remaining</p>
                <p className="font-bold text-base sm:text-lg text-green-600 dark:text-green-400">
                  {medicineRemaining.toFixed(1)}mg
                </p>
              </div>
            </div>
          </div>

          {/* Recent Updates */}
          <div className="flex flex-col gap-4 p-5 border border-green-500/20 rounded-xl bg-white dark:bg-gray-900">
            <h3 className="font-bold text-lg">Recent Updates</h3>
            <ul className="space-y-4">
              {alerts.length === 0 && (
                <li className="text-sm text-gray-500 dark:text-gray-400">
                  No recent alerts. All good with your animals!
                </li>
              )}

              {alerts.map((alert) => (
                <li key={alert._id} className="flex items-start gap-4">
                  {getAlertIcon(alert.type)}
                  <div>
                    <p className="font-medium text-sm sm:text-base">{alert.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {alert.message}
                    </p>
                    <time className="block text-[11px] text-gray-400 mt-1">
                      {getAlertTimeLabel(alert.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Bottom navigation for mobile (inside farmer dashboard only) */}
      <nav className="lg:hidden border-t border-green-500/20 px-2 py-2 flex justify-around bg-[#f6f8f6] dark:bg-gray-900 rounded-b-xl">
        <MobileNavItem icon={<FiUsers className="w-5 h-5" />} label="Dashboard" active />
        <MobileNavItem
          icon={<FiUsers className="w-5 h-5" />}
          label="Animals"
          onClick={() => navigate('/dashboard/farmer/animals')}
        />
        <MobileNavItem
          icon={<FiActivity className="w-5 h-5" />}
          label="QR Card"
          onClick={() => navigate('/dashboard/farmer/scan-qr')}
        />
        <MobileNavItem
          icon={<FiBell className="w-5 h-5" />}
          label="Alerts"
          onClick={() => navigate('/dashboard/alerts')}
        />
        <MobileNavItem
          icon={<FiSettings className="w-5 h-5" />}
          label="Profile"
          onClick={() => navigate('/dashboard/farmer/profile')}
        />
      </nav>
    </div>
  );
};

const StatCard = ({ title, value, icon, iconColor }) => {
  return (
    <div className="flex flex-col gap-2 rounded-xl p-4 sm:p-5 border border-green-500/20 bg-white dark:bg-gray-900">
      <div className="flex items-center justify-between">
        <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
          {title}
        </p>
        <div
          className={`p-2 rounded-full text-xs sm:text-sm flex items-center justify-center ${iconColor}`}
        >
          {icon}
        </div>
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-50">{value}</p>
    </div>
  );
};

const getHealthBadge = (healthStatus) => {
  if (!healthStatus || healthStatus === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full" /> Healthy
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
      <span className="inline-block w-1.5 h-1.5 bg-yellow-500 rounded-full" /> Check-up Due
    </span>
  );
};

const AnimalRow = ({ animal }) => {
  const navigate = useNavigate();
  const displayName = animal.animalName || `${animal.species || 'Animal'}`;
  const tag = animal.pashuAadhaarId || animal.tagId || '—';
  const approxAge = animal.age || animal.approxAge || '—';

  return (
    <tr className="border-b last:border-b-0 border-green-500/15">
      <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-50 whitespace-nowrap">
        <div className="flex items-center gap-3">
          <div className="bg-center bg-no-repeat bg-cover rounded-full h-10 w-10 bg-gray-200" />
          <div>
            <p className="font-semibold">{displayName}</p>
            <p className="md:hidden text-xs text-gray-500 dark:text-gray-400">{tag}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 hidden md:table-cell">{tag}</td>
      <td className="px-6 py-4 hidden lg:table-cell">{approxAge}</td>
      <td className="px-6 py-4">{getHealthBadge(animal.healthStatus)}</td>
      <td className="px-6 py-4 text-right">
        <button
          type="button"
          className="font-medium text-green-700 dark:text-green-400 hover:underline text-sm"
          onClick={() =>
            navigate(`/dashboard/farmer/animals/${animal._id}`, {
              state: { animal },
            })
          }
        >
          View Details
        </button>
      </td>
    </tr>
  );
};

const MobileNavItem = ({ icon, label, active, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1 px-2 py-1 text-xs ${
        active
          ? 'text-green-600'
          : 'text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
};

export default FarmerDashboard;
