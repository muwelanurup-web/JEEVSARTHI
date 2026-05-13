import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { consultationAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { io } from 'socket.io-client';
import {
  Bell,
  CheckCircle,
  XCircle,
  MapPin,
  Clock,
  User,
  MessageCircle,
  Video,
  Loader2,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = API_URL.replace('/api', '');

const VetConsultationPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef(null);

  const [incomingRequests, setIncomingRequests] = useState([]);
  const [myConsultations, setMyConsultations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Setup Socket.io connection
    setupSocket();

    // Load my consultations
    loadMyConsultations();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const setupSocket = () => {
    const token = localStorage.getItem('token');
    socketRef.current = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on('connect', () => {
      console.log('Vet socket connected');
      socketRef.current.emit('join-consultation-room', user?.id);
    });

    socketRef.current.on('consultation-request', (data) => {
      console.log('New consultation request:', data);
      setIncomingRequests((prev) => {
        // Check if request already exists
        const exists = prev.find((req) => req.consultationId === data.consultationId);
        if (exists) return prev;
        return [...prev, data];
      });
      toast.success(`New consultation request from ${data.farmerName} (${data.distance}km away)`);
    });

    socketRef.current.on('consultation-closed', (data) => {
      console.log('Consultation closed:', data);
      setIncomingRequests((prev) =>
        prev.filter((req) => req.consultationId !== data.consultationId)
      );
      toast.info('This consultation has already been accepted by another veterinarian');
    });

    socketRef.current.on('disconnect', () => {
      console.log('Vet socket disconnected');
    });
  };

  const loadMyConsultations = async () => {
    try {
      const response = await consultationAPI.getVetConsultations();
      if (response.data.success) {
        setMyConsultations(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading consultations:', error);
    }
  };

  const handleAccept = async (consultationId) => {
    setLoading(true);
    try {
      const response = await consultationAPI.acceptConsultation(consultationId);
      if (response.data.success) {
        toast.success('Consultation accepted successfully!');
        setIncomingRequests((prev) =>
          prev.filter((req) => req.consultationId !== consultationId)
        );
        await loadMyConsultations();
        // Navigate to chat
        navigate(`/dashboard/consultation/${consultationId}/chat`);
      } else {
        toast.error(response.data.message || 'Failed to accept consultation');
      }
    } catch (error) {
      console.error('Error accepting consultation:', error);
      toast.error(error.response?.data?.message || 'Failed to accept consultation');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = (consultationId) => {
    setIncomingRequests((prev) =>
      prev.filter((req) => req.consultationId !== consultationId)
    );
    toast.info('Consultation request dismissed');
  };

  const handleStartChat = (consultationId) => {
    navigate(`/dashboard/consultation/${consultationId}/chat`);
  };

  const handleStartVideoCall = (consultationId) => {
    navigate(`/dashboard/consultation/${consultationId}/video`);
  };

  return (
    <div className="min-h-screen bg-[#f6f8f6] py-6 px-2 sm:px-4 lg:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <Card className="p-6 sm:p-7 rounded-xl mb-2 border border-emerald-200/50 bg-white shadow-sm">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 tracking-tight">
            Consultation Requests
          </h1>
          <p className="text-gray-600 text-sm sm:text-base">
            Accept and manage consultation requests from farmers
          </p>
        </Card>

        {/* Incoming Requests */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-emerald-600" />
            <h2 className="text-xl font-bold text-gray-900">
              Incoming Requests ({incomingRequests.length})
            </h2>
          </div>

          {incomingRequests.length === 0 ? (
            <Card className="p-8 rounded-xl text-center border border-emerald-200/50 bg-white shadow-sm">
              <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 font-medium">No incoming consultation requests</p>
              <p className="text-sm text-gray-500 mt-2">
                You'll receive real-time notifications when farmers request consultations
              </p>
            </Card>
          ) : (
            <div className="grid gap-4">
              {incomingRequests.map((request) => (
                <Card
                  key={request.consultationId}
                  className="p-6 rounded-xl border border-emerald-200 bg-emerald-50/50 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="flex-1 w-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white text-base font-bold">
                          {request.farmerName?.charAt(0) || 'F'}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-base font-bold text-gray-900">
                            {request.farmerName || 'Farmer'}
                          </h3>
                          {request.mobileNumber && (
                            <p className="text-xs text-gray-600 mt-0.5">
                              📞 {request.mobileNumber}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 mt-1.5">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              <span>{request.distance} km away</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {new Date(request.createdAt).toLocaleTimeString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-lg border border-emerald-200">
                        <h4 className="font-semibold text-gray-900 mb-2 text-sm">Symptoms:</h4>
                        <p className="text-sm text-gray-700">{request.symptom}</p>
                      </div>
                    </div>

                    <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                      <Button
                        onClick={() => handleAccept(request.consultationId)}
                        disabled={loading}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg min-w-[120px] text-sm font-semibold flex-1 sm:flex-none"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Accepting...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Accept
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={() => handleReject(request.consultationId)}
                        variant="outline"
                        className="rounded-lg min-w-[120px] text-sm border-emerald-200 hover:bg-emerald-50 flex-1 sm:flex-none"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* My Consultations */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">My Consultations</h2>

          {myConsultations.length === 0 ? (
            <Card className="p-8 rounded-xl text-center border border-emerald-200/50 bg-white shadow-sm">
              <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 font-medium">No active consultations</p>
            </Card>
          ) : (
            <div className="grid gap-4">
              {myConsultations.map((consultation) => (
                <Card key={consultation._id} className="p-6 rounded-xl border border-emerald-200/50 bg-white shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="flex-1 w-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white text-base font-bold">
                          {consultation.farmerId?.name?.charAt(0) || 'F'}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-base font-bold text-gray-900">
                            {consultation.farmerId?.name || 'Farmer'}
                          </h3>
                          {consultation.mobileNumber && (
                            <p className="text-xs text-gray-600 mt-0.5">
                              📞 {consultation.mobileNumber}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 mt-1.5">
                            <span
                              className={`px-2 py-1 rounded-md text-xs font-semibold ${
                                consultation.status === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : consultation.status === 'closed'
                                  ? 'bg-gray-100 text-gray-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {consultation.status}
                            </span>
                            <span>
                              {new Date(consultation.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-emerald-50/50 p-4 rounded-lg border border-emerald-200">
                        <h4 className="font-semibold text-gray-900 mb-2 text-sm">Symptoms:</h4>
                        <p className="text-sm text-gray-700">{consultation.symptom}</p>
                      </div>
                    </div>

                    <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                      <Button
                        onClick={() => handleStartChat(consultation._id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg min-w-[120px] text-sm font-semibold flex-1 sm:flex-none"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Chat
                      </Button>
                      {consultation.status === 'active' && (
                        <Button
                          onClick={() => handleStartVideoCall(consultation._id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg min-w-[120px] text-sm font-semibold flex-1 sm:flex-none"
                        >
                          <Video className="w-4 h-4 mr-2" />
                          Video
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VetConsultationPage;

