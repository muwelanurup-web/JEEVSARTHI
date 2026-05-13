import { Card } from '../ui/card';
import { Calendar, Clock, AlertCircle, Brain, TrendingUp, Shield } from 'lucide-react';

const WithdrawalInfoCard = ({ withdrawalEndDate, withdrawalPeriod, medicine, mlPrediction }) => {
  if (!withdrawalEndDate) return null;

  const isWithdrawalActive = new Date(withdrawalEndDate) > new Date();
  const daysRemaining = Math.ceil(
    (new Date(withdrawalEndDate) - new Date()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        <Clock className="w-5 h-5 text-purple-600" />
        Withdrawal Period Information
      </h3>

      <div className="space-y-3">
        {/* ML Prediction Info */}
        {mlPrediction && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-lg border-2 border-blue-300 mb-3">
            <div className="flex items-start gap-2 mb-2">
              <Brain className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-blue-800 mb-1">
                  AI-Powered Prediction
                </p>
                <p className="text-sm text-blue-700 mb-2">
                  ML Model predicts: <span className="font-bold">{mlPrediction.withdrawalRange}</span> ({mlPrediction.withdrawalDaysMin}-{mlPrediction.withdrawalDaysMax} days)
                </p>
                <div className="flex gap-2 mt-2">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    mlPrediction.mrlRisk === 'critical' ? 'bg-red-100 text-red-700' :
                    mlPrediction.mrlRisk === 'high' ? 'bg-orange-100 text-orange-700' :
                    mlPrediction.mrlRisk === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    <Shield className="w-3 h-3 inline mr-1" />
                    MRL: {mlPrediction.mrlRisk.toUpperCase()}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    mlPrediction.amuRisk === 'high' ? 'bg-red-100 text-red-700' :
                    mlPrediction.amuRisk === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    <TrendingUp className="w-3 h-3 inline mr-1" />
                    AMU: {mlPrediction.amuRisk.toUpperCase()}
                  </span>
                </div>
                {mlPrediction.confidence && (
                  <p className="text-xs text-gray-600 mt-2">
                    Confidence: {(mlPrediction.confidence * 100).toFixed(0)}%
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Withdrawal Period */}
        <div className="bg-white p-3 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600 mb-1">Withdrawal Period</p>
          <p className="text-lg font-semibold text-gray-800">
            {withdrawalPeriod} days
            {mlPrediction && (
              <span className="text-sm text-blue-600 ml-2">
                (ML: {mlPrediction.withdrawalDaysMin}-{mlPrediction.withdrawalDaysMax} days)
              </span>
            )}
          </p>
        </div>

        {/* End Date */}
        <div className="bg-white p-3 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600 mb-1 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Withdrawal Ends On
          </p>
          <p className="text-lg font-semibold text-gray-800">
            {new Date(withdrawalEndDate).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {/* Status */}
        {isWithdrawalActive && (
          <div className="bg-yellow-50 p-3 rounded-lg border-2 border-yellow-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-semibold text-yellow-800 mb-1">
                  Withdrawal Period Active
                </p>
                <p className="text-sm text-yellow-700">
                  {daysRemaining > 0
                    ? `${daysRemaining} days remaining. Do not sell milk or meat until withdrawal period ends.`
                    : 'Withdrawal period ends today. Wait until tomorrow before selling.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {!isWithdrawalActive && (
          <div className="bg-green-50 p-3 rounded-lg border-2 border-green-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <p className="font-semibold text-green-800 mb-1">
                  Withdrawal Period Completed
                </p>
                <p className="text-sm text-green-700">
                  Safe to sell milk and meat.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default WithdrawalInfoCard;

