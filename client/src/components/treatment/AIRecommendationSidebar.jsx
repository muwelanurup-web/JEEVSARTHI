import { Card } from '../ui/card';
import {
  Brain,
  AlertTriangle,
  CheckCircle,
  Pill,
  Clock,
  TrendingUp,
  Info,
} from 'lucide-react';

const AIRecommendationSidebar = ({
  recommendations,
  selectedDrug,
  selectedAnimal,
}) => {
  if (!recommendations && !selectedDrug) {
    return (
      <Card className="p-6 rounded-xl border border-emerald-200/50 bg-white shadow-sm sticky top-6">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Brain className="w-10 h-10 text-gray-400 mb-4" />
          <p className="text-gray-600 font-medium text-sm">
            AI Recommendations will appear here
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Select an animal and medicine to get AI-powered insights
          </p>
        </div>
      </Card>
    );
  }

  const getRiskColor = (score) => {
    if (score >= 70) return 'text-red-600 bg-red-50 border-red-200';
    if (score >= 50) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (score >= 30) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-green-600 bg-green-50 border-green-200';
  };

  const getRiskLabel = (score) => {
    if (score >= 70) return 'High Risk';
    if (score >= 50) return 'Medium Risk';
    if (score >= 30) return 'Low Risk';
    return 'Very Low Risk';
  };

  return (
    <Card className="p-6 rounded-xl border border-emerald-200/50 bg-white shadow-sm sticky top-6">
      <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Brain className="w-5 h-5 text-emerald-600" />
        AI Recommendations
      </h3>

      <div className="space-y-5">
        {/* Risk Score */}
        {recommendations?.riskScore !== undefined && (
          <div
            className={`p-4 rounded-lg border ${getRiskColor(
              recommendations.riskScore
            )}`}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium">Risk Score</p>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold">{recommendations.riskScore}</p>
              <p className="text-xs">/ 100</p>
            </div>
            <p className="text-xs mt-2 font-semibold">
              {getRiskLabel(recommendations.riskScore)}
            </p>
          </div>
        )}

        {/* Predicted Withdrawal */}
        {recommendations?.predictedWithdrawal && (
          <div className="bg-emerald-50/50 p-4 rounded-lg border border-emerald-200">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              <p className="text-xs font-semibold text-gray-900">
                Predicted Withdrawal
              </p>
            </div>
            <p className="text-xl font-bold text-emerald-600">
              {recommendations.predictedWithdrawal} days
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Based on AI analysis of drug and animal profile
            </p>
          </div>
        )}

        {/* Alternative Medicines */}
        {recommendations?.alternativeMedicines &&
          recommendations.alternativeMedicines.length > 0 && (
            <div className="bg-white p-4 rounded-lg border border-emerald-200">
              <div className="flex items-center gap-2 mb-3">
                <Pill className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-semibold text-gray-900">
                  Alternative Medicines
                </p>
              </div>
              <div className="space-y-2">
                {recommendations.alternativeMedicines.map((alt, index) => (
                  <div
                    key={index}
                    className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200"
                  >
                    <p className="font-medium text-gray-900 text-xs">
                      {alt.name}
                    </p>
                    <span
                      className={`inline-block mt-1 px-2 py-1 rounded-md text-xs font-semibold ${
                        alt.riskLevel === 'Low'
                          ? 'bg-emerald-100 text-emerald-700'
                          : alt.riskLevel === 'Medium'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {alt.riskLevel} Risk
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        {/* Overdose Alerts */}
        {recommendations?.overdoseAlert && (
          <div
            className={`p-4 rounded-lg border ${
              recommendations.overdoseAlert.warning
                ? 'bg-yellow-50 border-yellow-300 text-yellow-800'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold mb-1 text-sm">Overdose Alert</p>
                <p className="text-xs">{recommendations.overdoseAlert.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Drug Safety Info */}
        {selectedDrug && (
          <div className="bg-white p-4 rounded-lg border border-emerald-200">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-emerald-600" />
              <p className="text-xs font-semibold text-gray-900">
                Drug Safety Info
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">MRL Limit:</span>
                <span className="font-semibold text-gray-900">
                  {selectedDrug.mrlLimit} {selectedDrug.mrlLimitUnit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Safe Dosage:</span>
                <span className="font-semibold text-gray-900">
                  {selectedDrug.safeDosageMgKg} {selectedDrug.dosageUnit}
                </span>
              </div>
              {selectedDrug.banned && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-xs font-semibold text-red-700 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    This drug is BANNED
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* No Alerts Message */}
        {recommendations &&
          !recommendations.overdoseAlert &&
          recommendations.riskScore < 50 && (
            <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-semibold text-emerald-800">
                  No critical alerts detected
                </p>
              </div>
            </div>
          )}
      </div>
    </Card>
  );
};

export default AIRecommendationSidebar;

