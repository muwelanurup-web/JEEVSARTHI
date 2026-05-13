import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { farmerAPI } from '../services/api';
import { toast } from 'react-hot-toast';

// Helper to resolve relative/absolute photo URLs
const resolvePhotoUrl = (raw) => {
  if (!raw) return null;
  if (
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('data:')
  ) {
    return raw;
  }
  const origin = window.location.origin;
  const apiBase = import.meta.env.VITE_API_URL || '';
  const base = apiBase && apiBase.startsWith('http')
    ? apiBase.replace(/\/api\/?$/, '')
    : origin;
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${path}`;
};

const AnimalDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const animal = location.state?.animal;
  const treatments = location.state?.treatments || [];

  const qrUrl = useMemo(() => {
    if (!animal?.pashuAadhaarId) return null;
    const origin = window.location.origin;
    return `${origin}/verify/${animal.pashuAadhaarId}`;
  }, [animal]);

  const frontPhoto = resolvePhotoUrl(animal?.frontPhoto || animal?.photo);
  const fullBodyPhoto = resolvePhotoUrl(animal?.fullBodyPhoto);

  if (!animal) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <p className="text-gray-700">
            Animal data not found. Please open this page via the Animals list.
          </p>
          <Button onClick={() => navigate('/dashboard/farmer/animals')}>
            Back to Animals
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <span className="text-2xl">
                {animal.species && animal.species.toLowerCase() === 'buffalo'
                  ? '🐃'
                  : animal.species && animal.species.toLowerCase() === 'cow'
                  ? '🐄'
                  : '🐾'}
              </span>
              {animal.animalName || 'Unnamed Animal'}
            </h1>
            <p className="mt-1 text-sm text-gray-600 font-mono">
              ID: {animal.pashuAadhaarId || animal.tagId || animal._id}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard/farmer/animals')}
          >
            Back to Animals
          </Button>
        </div>

        {/* Top section: photo + QR + key facts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Photos */}
          <Card className="p-5 rounded-[16px] md:col-span-2">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Animal Photos
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-gray-600 font-medium">Front Photo</p>
                {frontPhoto ? (
                  <img
                    src={frontPhoto}
                    alt="Animal front"
                    className="w-full h-56 object-cover rounded-[12px] border border-gray-200"
                  />
                ) : (
                  <div className="w-full h-56 rounded-[12px] bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
                    No photo available
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-600 font-medium">
                  Full Body Photo
                </p>
                {fullBodyPhoto ? (
                  <img
                    src={fullBodyPhoto}
                    alt="Animal full body"
                    className="w-full h-56 object-cover rounded-[12px] border border-gray-200"
                  />
                ) : (
                  <div className="w-full h-56 rounded-[12px] bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
                    No photo available
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* QR + status */}
          <Card className="p-5 rounded-[16px] flex flex-col items-center justify-between">
            <div className="flex flex-col items-center gap-3">
              <div className="bg-white p-3 rounded-[16px] border-2 border-gray-200">
                {qrUrl ? (
                  <QRCode
                    value={qrUrl}
                    size={160}
                    level="H"
                    style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
                  />
                ) : (
                  <div className="w-[160px] h-[160px] bg-gray-100 rounded flex items-center justify-center">
                    <span className="text-xs text-gray-400">No QR</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500">Scan QR Code</p>
            </div>

            <div className="mt-4 w-full space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium">Status</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    animal.healthStatus === 'healthy'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {animal.healthStatus === 'healthy' ? 'Healthy' : 'Unhealthy'}
                </span>
              </div>
              {animal.weight && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Weight</span>
                  <span className="text-gray-900">{animal.weight} kg</span>
                </div>
              )}
              {animal.breed && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Breed</span>
                  <span className="text-gray-900">{animal.breed}</span>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Details section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Animal + Farmer info */}
          <Card className="p-5 rounded-[16px] lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Animal & Farmer Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <DetailRow label="Animal Name" value={animal.animalName || 'N/A'} />
              <DetailRow
                label="Species"
                value={animal.species ? animal.species.toUpperCase() : 'N/A'}
              />
              <DetailRow label="Breed" value={animal.breed || 'N/A'} />
              <DetailRow
                label="Gender"
                value={animal.gender ? animal.gender.toUpperCase() : 'N/A'}
              />
              <DetailRow
                label="Date of Birth"
                value={
                  animal.dateOfBirth
                    ? new Date(animal.dateOfBirth).toLocaleDateString()
                    : 'N/A'
                }
              />
              <DetailRow
                label="Farmer Name"
                value={animal.farmerId?.name || 'N/A'}
              />
              <DetailRow
                label="Farmer Email"
                value={animal.farmerId?.email || 'N/A'}
              />
              <DetailRow
                label="Notes"
                value={animal.notes || 'No additional notes'}
              />
            </div>
          </Card>

          {/* Quick actions */}
          <Card className="p-5 rounded-[16px] space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                navigate('/dashboard/treatment/history', {
                  state: { filterAnimalId: animal._id },
                });
              }}
            >
              View Full Treatment History
            </Button>
          </Card>
        </div>

        {/* Treatment history list (summary) */}
        <Card className="p-5 rounded-[16px] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Recent Treatments
            </h2>
          </div>

          {treatments.length === 0 ? (
            <p className="text-sm text-gray-500">
              No treatments recorded yet for this animal.
            </p>
          ) : (
            <div className="space-y-3">
              {treatments.slice(0, 5).map((treatment) => (
                <div
                  key={treatment._id}
                  className="border border-gray-200 rounded-[12px] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {treatment.medicine}{' '}
                      <span className="text-xs text-gray-500">
                        ({treatment.dosage} {treatment.dosageUnit || 'mg'})
                      </span>
                    </p>
                    <p className="text-xs text-gray-500">
                      Given on{' '}
                      {treatment.dateGiven
                        ? new Date(treatment.dateGiven).toLocaleDateString()
                        : 'Unknown date'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {treatment.status && (
                      <span
                        className={`px-2 py-1 rounded-full text-[11px] font-semibold ${
                          treatment.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : treatment.status === 'completed'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {treatment.status.toUpperCase()}
                      </span>
                    )}
                    {treatment.withdrawalEndDate && (
                      <span className="px-2 py-1 rounded-full text-[11px] bg-gray-100 text-gray-700">
                        Withdrawal till{' '}
                        {new Date(
                          treatment.withdrawalEndDate
                        ).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
};

const DetailRow = ({ label, value }) => (
  <div>
    <p className="text-xs uppercase tracking-wide text-gray-500 font-medium">
      {label}
    </p>
    <p className="mt-1 text-sm text-gray-900">{value}</p>
  </div>
);

export default AnimalDetails;


