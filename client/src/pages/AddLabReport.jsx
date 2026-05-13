import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { labAPI, farmerAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { Upload, Loader2, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const AddLabReport = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const testId = searchParams.get('testId');
  const [loading, setLoading] = useState(false);
  const [loadingTestData, setLoadingTestData] = useState(false);
  const [searchingFarmer, setSearchingFarmer] = useState(false);
  const [searchingTest, setSearchingTest] = useState(false);
  const [farmerData, setFarmerData] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [testSuggestions, setTestSuggestions] = useState([]);
  const [existingTest, setExistingTest] = useState(null);
  const reportFileInputRef = useRef(null);
  const imageFileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    farmerAadhaarOrMobile: '',
    animalId: '',
    testName: '',
    sampleType: '',
    testDate: new Date().toISOString().split('T')[0],
    resultStatus: '',
    hemoglobin: '',
    wbcCount: '',
    infectionLevel: '',
    mastitisLevel: '',
    reportFile: null,
    microscopeImage: null,
    notes: '',
  });

  const testTypes = [
    'Complete Blood Count (CBC)',
    'Mastitis Test',
    'FMD Antibody Test',
    'Stool Test',
    'Urine Test',
    'Calcium Deficiency Test',
    'Parasite Detection',
    'Bacterial Culture',
  ];

  const sampleTypes = [
    { value: 'blood', label: 'Blood' },
    { value: 'milk', label: 'Milk' },
    { value: 'stool', label: 'Stool' },
    { value: 'urine', label: 'Urine' },
  ];

  const resultStatuses = [
    { value: 'positive', label: 'Positive' },
    { value: 'negative', label: 'Negative' },
    { value: 'normal', label: 'Normal' },
    { value: 'abnormal', label: 'Abnormal' },
  ];

  // Search farmer by Aadhaar or Mobile
  const handleSearchFarmer = async () => {
    const input = formData.farmerAadhaarOrMobile.replace(/\D/g, ''); // Remove non-digits
    if (!input || (input.length !== 10 && input.length !== 12)) {
      toast.error('Please enter a valid Aadhaar number (12 digits) or mobile number (10 digits)');
      return;
    }

    try {
      setSearchingFarmer(true);
      const response = await farmerAPI.getFarmerByAadhaarOrMobile(input);
      if (response.data.success) {
        const farmerInfo = response.data.data.farmer || response.data.data;
        setFarmerData(farmerInfo);
        // Load animals for this farmer
        const animalsList = response.data.data.animals || [];
        setAnimals(animalsList);
        toast.success(`Farmer found: ${farmerInfo.name || farmerInfo.fullName}`);
      } else {
        toast.error(response.data.message || 'Farmer not found. Please check the Aadhaar/Mobile number.');
        setFarmerData(null);
        setAnimals([]);
      }
    } catch (error) {
      console.error('Error searching farmer:', error);
      toast.error(error.response?.data?.message || 'Farmer not found. Please check the Aadhaar/Mobile number.');
      setFarmerData(null);
      setAnimals([]);
    } finally {
      setSearchingFarmer(false);
    }
  };

  // Load test data if testId is in URL
  useEffect(() => {
    const loadTestData = async () => {
      if (testId) {
        try {
          setLoadingTestData(true);
          const response = await labAPI.getTestDetails(testId);
          if (response.data.success) {
            const testData = response.data.data;
            setExistingTest(testData);
            
            // Pre-fill form with test data
            if (testData.animalId) {
              setFormData((prev) => ({
                ...prev,
                animalId: testData.animalId._id || testData.animalId,
                testName: testData.testType || testData.testName || '',
                sampleType: testData.sampleType || '',
                notes: testData.notes || '',
              }));
              
              // Load farmer and animals
              if (testData.farmerId) {
                const farmerId = testData.farmerId._id || testData.farmerId;
                const farmerResponse = await farmerAPI.getFarmerByAadhaarOrMobile(
                  testData.farmerId.aadhaarNumber || testData.farmerId.phone || ''
                );
                if (farmerResponse.data.success) {
                  const farmerInfo = farmerResponse.data.data.farmer || farmerResponse.data.data;
                  setFarmerData(farmerInfo);
                  setAnimals(farmerResponse.data.data.animals || []);
                  setFormData((prev) => ({
                    ...prev,
                    farmerAadhaarOrMobile: farmerInfo.aadhaarNumber || farmerInfo.phone || '',
                  }));
                }
              }
            }
          }
        } catch (error) {
          console.error('Error loading test data:', error);
          toast.error('Failed to load test data');
        } finally {
          setLoadingTestData(false);
        }
      }
    };

    loadTestData();
  }, [testId]);

  // Load test data if testId is in URL
  useEffect(() => {
    const loadTestData = async () => {
      if (testId) {
        try {
          setLoadingTestData(true);
          const response = await labAPI.getTestDetails(testId);
          if (response.data.success) {
            const testData = response.data.data;
            setExistingTest(testData);
            
            // Pre-fill form with test data
            if (testData.animalId) {
              setFormData((prev) => ({
                ...prev,
                animalId: testData.animalId._id || testData.animalId,
                testName: testData.testType || testData.testName || '',
                sampleType: testData.sampleType || '',
                notes: testData.notes || '',
              }));
              
              // Load farmer and animals
              if (testData.farmerId) {
                const farmerId = testData.farmerId._id || testData.farmerId;
                const aadhaarOrMobile = testData.farmerId.aadhaarNumber || testData.farmerId.phone || '';
                if (aadhaarOrMobile) {
                  try {
                    const farmerResponse = await farmerAPI.getFarmerByAadhaarOrMobile(aadhaarOrMobile);
                    if (farmerResponse.data.success) {
                      const farmerInfo = farmerResponse.data.data.farmer || farmerResponse.data.data;
                      setFarmerData(farmerInfo);
                      setAnimals(farmerResponse.data.data.animals || []);
                      setFormData((prev) => ({
                        ...prev,
                        farmerAadhaarOrMobile: farmerInfo.aadhaarNumber || farmerInfo.phone || '',
                      }));
                    }
                  } catch (err) {
                    console.error('Error loading farmer:', err);
                  }
                }
              }
            }
          }
        } catch (error) {
          console.error('Error loading test data:', error);
          toast.error('Failed to load test data');
        } finally {
          setLoadingTestData(false);
        }
      }
    };

    loadTestData();
  }, [testId]);

  // Search test types
  const handleTestSearch = (value) => {
    setFormData((prev) => ({ ...prev, testName: value }));
    if (value.length > 2) {
      const filtered = testTypes.filter((test) =>
        test.toLowerCase().includes(value.toLowerCase())
      );
      setTestSuggestions(filtered);
    } else {
      setTestSuggestions([]);
    }
  };

  const handleFileUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.error('File size must be less than 10MB');
        return;
      }
      if (type === 'report') {
        setFormData((prev) => ({ ...prev, reportFile: file }));
      } else if (type === 'image') {
        setFormData((prev) => ({ ...prev, microscopeImage: file }));
      }
    }
  };

  const removeFile = (type) => {
    if (type === 'report') {
      setFormData((prev) => ({ ...prev, reportFile: null }));
      if (reportFileInputRef.current) {
        reportFileInputRef.current.value = '';
      }
    } else if (type === 'image') {
      setFormData((prev) => ({ ...prev, microscopeImage: null }));
      if (imageFileInputRef.current) {
        imageFileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.animalId) {
      toast.error('Please select an animal');
      return;
    }

    if (!formData.testName) {
      toast.error('Please enter test name');
      return;
    }

    if (!formData.sampleType) {
      toast.error('Please select sample type');
      return;
    }

    if (!formData.resultStatus) {
      toast.error('Please select result status');
      return;
    }

    try {
      setLoading(true);

      const testResultData = {
        testId: testId || undefined, // Link to existing test order if available
        animalId: formData.animalId,
        testName: formData.testName, // Frontend sends testName
        testType: formData.testName, // Also send as testType for compatibility
        sampleType: formData.sampleType,
        testDate: new Date(formData.testDate),
        resultStatus: formData.resultStatus,
        labOfficerId: user.id,
        values: {
          hemoglobin: formData.hemoglobin || undefined,
          wbcCount: formData.wbcCount || undefined,
          infectionLevel: formData.infectionLevel || undefined,
          mastitisLevel: formData.mastitisLevel || undefined,
        },
        notes: formData.notes,
      };

      // Create FormData if files are present
      let submitData;
      if (formData.reportFile || formData.microscopeImage) {
        submitData = new FormData();
        submitData.append('data', JSON.stringify(testResultData));
        if (formData.reportFile) {
          submitData.append('reportFile', formData.reportFile);
        }
        if (formData.microscopeImage) {
          submitData.append('microscopeImage', formData.microscopeImage);
        }
      } else {
        submitData = testResultData;
      }

      const response = await labAPI.uploadLabReport(submitData);

      if (response.data.success) {
        toast.success('Lab report submitted successfully!');
        // Reset form
        setFormData({
          farmerAadhaarOrMobile: '',
          animalId: '',
          testName: '',
          sampleType: '',
          testDate: new Date().toISOString().split('T')[0],
          resultStatus: '',
          hemoglobin: '',
          wbcCount: '',
          infectionLevel: '',
          mastitisLevel: '',
          reportFile: null,
          microscopeImage: null,
          notes: '',
        });
        setFarmerData(null);
        setAnimals([]);
        // Navigate back to dashboard
        navigate('/dashboard/lab');
      } else {
        toast.error(response.data.message || 'Failed to submit lab report');
      }
    } catch (error) {
      console.error('Error submitting lab report:', error);
      toast.error(
        error.response?.data?.message || 'Failed to submit lab report. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loadingTestData) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading test data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] py-5 sm:py-8 md:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap justify-between gap-3 p-4 mb-6">
          <div>
            <h1 className="text-gray-900 text-3xl sm:text-4xl font-black leading-tight tracking-tight">
              Add New Lab Report
            </h1>
            {existingTest && (
              <p className="text-gray-600 text-sm mt-2">
                Adding result for: {existingTest.testType} - {existingTest.animalId?.animalName || 'Unknown'}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* Patient Information Card */}
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight px-6 pb-3 pt-5 border-b border-gray-200">
              Patient Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 p-6">
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Farmer Aadhaar / Mobile
                </Label>
                <div className="flex gap-2">
                  <Input
                    className="flex-1 rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                    placeholder="Enter Farmer Aadhaar or Mobile Number"
                    value={formData.farmerAadhaarOrMobile}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        farmerAadhaarOrMobile: e.target.value,
                      }))
                    }
                  />
                  <Button
                    type="button"
                    onClick={handleSearchFarmer}
                    disabled={searchingFarmer}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4"
                  >
                    {searchingFarmer ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Search'
                    )}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Select Animal
                </Label>
                <Select
                  value={formData.animalId}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, animalId: value }))
                  }
                  disabled={!farmerData && animals.length === 0}
                >
                  <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                    <SelectValue placeholder="Select an animal" />
                  </SelectTrigger>
                  <SelectContent>
                    {animals.length === 0 ? (
                      <div className="p-4 text-center text-gray-500 text-sm">
                        {farmerData
                          ? 'No animals found for this farmer'
                          : 'Please search for farmer first'}
                      </div>
                    ) : (
                      animals.map((animal) => (
                        <SelectItem key={animal._id} value={animal._id}>
                          {animal.animalName || 'Unnamed'} - {animal.pashuAadhaarId || animal.tagId} (
                          {animal.species})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Test Details Card */}
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight px-6 pb-3 pt-5 border-b border-gray-200">
              Test Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 p-6">
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Test Name (Search)
                </Label>
                <div className="relative">
                  <Input
                    className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                    placeholder="e.g., Complete Blood Count"
                    value={formData.testName}
                    onChange={(e) => handleTestSearch(e.target.value)}
                  />
                  {testSuggestions.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {testSuggestions.map((test, index) => (
                        <div
                          key={index}
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, testName: test }));
                            setTestSuggestions([]);
                          }}
                          className="p-3 hover:bg-emerald-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <p className="text-sm text-gray-900">{test}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Sample Type
                </Label>
                <Select
                  value={formData.sampleType}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, sampleType: value }))
                  }
                >
                  <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                    <SelectValue placeholder="Select Sample Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {sampleTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Test Date
                </Label>
                <Input
                  type="date"
                  className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                  value={formData.testDate}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, testDate: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Result Status
                </Label>
                <Select
                  value={formData.resultStatus}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, resultStatus: value }))
                  }
                >
                  <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {resultStatuses.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Report Values Card */}
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight px-6 pb-3 pt-5 border-b border-gray-200">
              Report Values
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 p-6">
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Hemoglobin (g/dL)
                </Label>
                <Input
                  className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                  placeholder="e.g., 12.5"
                  type="number"
                  step="0.1"
                  value={formData.hemoglobin}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, hemoglobin: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  WBC Count (cells/μL)
                </Label>
                <Input
                  className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                  placeholder="e.g., 8500"
                  type="number"
                  value={formData.wbcCount}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, wbcCount: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Infection Level
                </Label>
                <Input
                  className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                  placeholder="e.g., Mild, Moderate, Severe"
                  value={formData.infectionLevel}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, infectionLevel: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col min-w-40 flex-1 py-3">
                <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                  Mastitis Level
                </Label>
                <Input
                  className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                  placeholder="e.g., Subclinical, Clinical"
                  value={formData.mastitisLevel}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, mastitisLevel: e.target.value }))
                  }
                />
              </div>
            </div>
          </Card>

          {/* Attachments Card */}
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight px-6 pb-3 pt-5 border-b border-gray-200">
              Attachments
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div className="flex flex-col gap-2">
                <input
                  ref={reportFileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload(e, 'report')}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => reportFileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-3 h-14 border-2 border-dashed border-gray-400 bg-[#f6f8f6] hover:border-emerald-600 hover:text-emerald-600"
                >
                  <Upload className="w-5 h-5" />
                  Upload Lab Report (PDF/JPG)
                </Button>
                {formData.reportFile && (
                  <div className="flex items-center gap-2 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                    <span className="text-sm text-gray-700 flex-1">{formData.reportFile.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile('report')}
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload(e, 'image')}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => imageFileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-3 h-14 border-2 border-dashed border-gray-400 bg-[#f6f8f6] hover:border-emerald-600 hover:text-emerald-600"
                >
                  <Upload className="w-5 h-5" />
                  Upload Microscope Image (optional)
                </Button>
                {formData.microscopeImage && (
                  <div className="flex items-center gap-2 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                    <span className="text-sm text-gray-700 flex-1">
                      {formData.microscopeImage.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile('image')}
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end p-4">
            <Button
              type="submit"
              disabled={loading}
              className="flex w-full md:w-auto items-center justify-center gap-2 h-14 bg-emerald-600 hover:bg-emerald-700 text-white text-lg font-bold px-10"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Lab Report'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLabReport;

