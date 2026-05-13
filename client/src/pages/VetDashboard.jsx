import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { treatmentAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { FiActivity, FiUsers, FiClock, FiFileText } from 'react-icons/fi';

const VetDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    animalsUnderCare: 0,
    activePrescriptions: 0,
    scheduledVisitsToday: 0,
    urgentAlerts: 0,
  });
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await treatmentAPI.getTreatments({});
      const allTreatments = response.data.data || [];
      const activeTreatments = allTreatments.filter((t) => t.status === 'active');

      setTreatments(activeTreatments);

      const animalsSet = new Set(
        allTreatments.map((t) => t.animalId?._id).filter(Boolean)
      );
      const urgentCount = activeTreatments.filter((t) => t.severity === 'high')
        .length;

      setStats({
        animalsUnderCare: animalsSet.size,
        activePrescriptions: activeTreatments.length,
        scheduledVisitsToday: activeTreatments.length,
        urgentAlerts: urgentCount,
      });
    } catch (error) {
      console.error('Failed to load vet dashboard:', error);
      toast.error('Failed to load vet dashboard');
    } finally {
      setLoading(false);
    }
  };

  const recentPrescriptions = useMemo(
    () => treatments.slice(0, 4),
    [treatments]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        Loading veterinarian dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] py-6 px-2 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div className="flex flex-col gap-1">
            <p className="text-gray-900 text-2xl sm:text-3xl font-bold leading-tight">
              Welcome back, Dr. {user?.name || 'Sharma'}!
            </p>
            <p className="text-gray-500 text-sm sm:text-base">
              Here&apos;s a summary of your activity for today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard/vet/prescription')}
              className="flex cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-emerald-500/15 text-gray-900 text-sm font-semibold tracking-wide hover:bg-emerald-500/25"
            >
              <span className="mr-2 text-base">＋</span>
              <span className="truncate">Add Prescription</span>
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            label="Animals Treated Today"
            value={stats.animalsUnderCare}
          />
          <StatCard
            label="Scheduled Visits Today"
            value={stats.scheduledVisitsToday}
          />
          <StatCard
            label="Prescriptions Written"
            value={stats.activePrescriptions}
          />
          <StatCard label="Urgent Alerts" value={stats.urgentAlerts} urgent />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column */}
          <div className="lg:col-span-2 flex flex-col gap-8">
            {/* Today&apos;s Appointments */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-gray-900 text-xl font-bold tracking-tight mb-4">
                Today&apos;s Appointments
              </h2>
              <div className="flex flex-col divide-y divide-gray-100">
                {treatments.slice(0, 3).map((treatment) => (
                  <div
                    key={treatment._id}
                    className="flex items-center gap-4 py-4 justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-gray-700 flex items-center justify-center rounded-lg bg-emerald-500/15 shrink-0 h-12 w-12">
                        <FiClock className="w-5 h-5" />
                      </div>
                      <div className="flex flex-1 flex-col justify-center">
                        <p className="text-gray-900 text-sm font-semibold">
                          {treatment.farmerId?.name || 'Farmer'}
                        </p>
                        <p className="text-gray-500 text-xs">
                          Animal:{' '}
                          {treatment.animalId?.animalName || 'Unknown'} (
                          {treatment.animalId?.species || 'N/A'})
                        </p>
                        {treatment.diagnosis && (
                          <p className="text-gray-500 text-xs">
                            Issue: {treatment.diagnosis}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      <button className="flex cursor-pointer items-center justify-center overflow-hidden rounded-lg h-9 px-4 bg-emerald-500/15 text-gray-900 text-xs font-semibold hover:bg-emerald-500/25">
                        Start Treatment
                      </button>
                    </div>
                  </div>
                ))}
                {treatments.length === 0 && (
                  <p className="text-sm text-gray-500 py-4">
                    No appointments for today.
                  </p>
                )}
              </div>
            </div>

            {/* Active Treatments */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-gray-900 text-xl font-bold tracking-tight mb-4">
                Active Treatments
              </h2>
              <div className="flex flex-col divide-y divide-gray-100">
                {treatments.length === 0 ? (
                  <p className="text-sm text-gray-500 py-4">
                    No active treatments at the moment.
                  </p>
                ) : (
                  treatments.map((treatment) => (
                    <div
                      key={treatment._id}
                      className="flex items-center justify-between py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center shrink-0 h-12 w-12 rounded-lg bg-amber-500/15 text-amber-700">
                          <FiActivity className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">
                            {treatment.diagnosis || treatment.medicine} -{' '}
                            {treatment.animalId?.animalName || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            Owner: {treatment.farmerId?.name || 'Unknown'} |{' '}
                            Prescription: {treatment.medicine}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                        Ongoing
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right column: Recent prescriptions */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-gray-900 text-xl font-bold tracking-tight mb-4">
                Recent Prescriptions
              </h2>
              <div className="flex flex-col gap-4">
                {recentPrescriptions.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No prescriptions recorded yet.
                  </p>
                ) : (
                  recentPrescriptions.map((treatment) => (
                    <div
                      key={treatment._id}
                      className="flex items-start gap-3"
                    >
                      <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-emerald-500/15 text-gray-700">
                        <FiFileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-gray-800">
                          {treatment.animalId?.animalName || 'Animal'} –{' '}
                          {treatment.medicine}
                        </p>
                        <p className="text-xs text-gray-500">
                          {treatment.dateGiven
                            ? new Date(
                                treatment.dateGiven
                              ).toLocaleDateString()
                            : 'Unknown date'}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, urgent }) => (
  <div
    className={`flex flex-col gap-2 rounded-xl p-6 shadow-sm ${
      urgent
        ? 'bg-red-500/10 border border-red-500/20'
        : 'bg-white border border-emerald-100'
    }`}
  >
    <p
      className={`text-base font-medium ${
        urgent ? 'text-red-800' : 'text-gray-600'
      }`}
    >
      {label}
    </p>
    <p
      className={`text-3xl font-bold leading-tight ${
        urgent ? 'text-red-900' : 'text-gray-900'
      }`}
    >
      {value}
    </p>
  </div>
);

export default VetDashboard;


