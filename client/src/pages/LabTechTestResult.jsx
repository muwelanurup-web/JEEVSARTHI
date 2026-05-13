import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { labTestAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { FlaskConical, Loader2, Save, Plus, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const LabTechTestResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [test, setTest] = useState(null);
  const [testType, setTestType] = useState('biochemical');
  const [residues, setResidues] = useState([]);
  const [newResidue, setNewResidue] = useState({
    substance: '',
    value: '',
    unit: 'ppb',
  });

  // Biochemical values
  const [biochemicalValues, setBiochemicalValues] = useState({
    TB: '',
    Creatinine: '',
    BUN: '',
    Glucose: '',
    Sodium: '',
    Potassium: '',
    Phosphorus: '',
    Calcium: '',
    TotalProtein: '',
  });

  const [interpretation, setInterpretation] = useState('');

  useEffect(() => {
    loadTest();
  }, [id]);

  const loadTest = async () => {
    try {
      setLoading(true);
      const response = await labTestAPI.getLabTestById(id);
      if (response.data.success) {
        setTest(response.data.data);
        setTestType(response.data.data.testType);
        if (response.data.data.result?.values) {
          setBiochemicalValues(response.data.data.result.values);
        }
        if (response.data.data.result?.residues) {
          setResidues(response.data.data.result.residues);
        }
        if (response.data.data.result?.overallInterpretation) {
          setInterpretation(response.data.data.result.overallInterpretation);
        }
      }
    } catch (error) {
      console.error('Error loading test:', error);
      toast.error('Failed to load test details');
      navigate('/lab-tech');
    } finally {
      setLoading(false);
    }
  };

  const handleBiochemicalChange = (field, value) => {
    setBiochemicalValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addResidue = () => {
    if (!newResidue.substance || !newResidue.value) {
      toast.error('Please fill in substance and value');
      return;
    }
    setResidues((prev) => [
      ...prev,
      {
        ...newResidue,
        value: parseFloat(newResidue.value),
      },
    ]);
    setNewResidue({ substance: '', value: '', unit: 'ppb' });
  };

  const removeResidue = (index) => {
    setResidues((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (testType === 'biochemical' && Object.values(biochemicalValues).every((v) => !v)) {
      toast.error('Please enter at least one biochemical value');
      return;
    }

    if (testType === 'residue' && residues.length === 0) {
      toast.error('Please add at least one residue test result');
      return;
    }

    try {
      setSubmitting(true);

      const resultData = {
        values: testType === 'biochemical' ? biochemicalValues : {},
        residues: testType === 'residue' ? residues : [],
        overallInterpretation: interpretation,
      };

      // Convert empty strings to null for numeric fields
      if (resultData.values) {
        Object.keys(resultData.values).forEach((key) => {
          if (resultData.values[key] === '') {
            resultData.values[key] = null;
          } else if (resultData.values[key]) {
            resultData.values[key] = parseFloat(resultData.values[key]);
          }
        });
      }

      const response = await labTestAPI.updateTestResult(id, resultData);

      if (response.data.success) {
        toast.success('Test result submitted successfully!');
        navigate('/dashboard/lab/lab-tech');
      } else {
        toast.error(response.data.message || 'Failed to submit result');
      }
    } catch (error) {
      console.error('Error submitting result:', error);
      toast.error(error.response?.data?.message || 'Failed to submit test result');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Test not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f5] py-6 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button variant="outline" onClick={() => navigate('/dashboard/lab/lab-tech')} className="mb-4">
            ← Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Enter Test Result</h1>
          <p className="text-gray-600">
            Test: {test.testNames?.join(', ')} | Animal: {test.animalId?.animalName} (
            {test.animalId?.species})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Test Type Info */}
          <Card className="p-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Test Type:</span>
                <p className="text-gray-900 capitalize">{test.testType}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Sample Type:</span>
                <p className="text-gray-900">{test.sampleType}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Urgency:</span>
                <p className="text-gray-900">{test.urgency}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Ordered By:</span>
                <p className="text-gray-900">{test.orderedByVetId?.name}</p>
              </div>
            </div>
          </Card>

          {/* Biochemical Tests */}
          {test.testType === 'biochemical' && (
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Biochemical Test Values</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.keys(biochemicalValues).map((key) => (
                  <div key={key}>
                    <Label>{key}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={biochemicalValues[key]}
                      onChange={(e) => handleBiochemicalChange(key, e.target.value)}
                      placeholder="Enter value"
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Residue Tests */}
          {test.testType === 'residue' && (
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Residue Test Results</h2>
              <p className="text-sm text-gray-600 mb-4">
                MRL compliance will be automatically checked when you submit
              </p>

              {/* Add New Residue */}
              <div className="grid grid-cols-12 gap-2 mb-4">
                <div className="col-span-4">
                  <Input
                    placeholder="Substance (e.g., Tetracycline)"
                    value={newResidue.substance}
                    onChange={(e) =>
                      setNewResidue((prev) => ({ ...prev, substance: e.target.value }))
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Value"
                    value={newResidue.value}
                    onChange={(e) =>
                      setNewResidue((prev) => ({ ...prev, value: e.target.value }))
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Select
                    value={newResidue.unit}
                    onValueChange={(value) =>
                      setNewResidue((prev) => ({ ...prev, unit: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ppb">ppb</SelectItem>
                      <SelectItem value="ppm">ppm</SelectItem>
                      <SelectItem value="mg/kg">mg/kg</SelectItem>
                      <SelectItem value="μg/kg">μg/kg</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Button type="button" onClick={addResidue} className="w-full">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Residues List */}
              {residues.length > 0 && (
                <div className="space-y-2">
                  {residues.map((residue, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex-1">
                        <span className="font-medium">{residue.substance}</span>
                        <span className="ml-2 text-gray-600">
                          {residue.value} {residue.unit}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeResidue(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Overall Interpretation */}
          <Card className="p-6">
            <Label htmlFor="interpretation">Overall Interpretation</Label>
            <Textarea
              id="interpretation"
              rows={4}
              value={interpretation}
              onChange={(e) => setInterpretation(e.target.value)}
              placeholder="Enter overall interpretation of the test results..."
              className="mt-2"
            />
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate('/lab-tech')}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="bg-[#2E7D32] hover:bg-[#1B5E20]">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Submit Result
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LabTechTestResult;

