import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { vetAPI, labAPI, farmerAPI, labTestAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { FlaskConical, Loader2, Calendar, AlertCircle, FileText, Upload, X, CheckCircle2 } from 'lucide-react';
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
// Using custom modal instead of Dialog component

const VetOrderLabTest = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [searchingFarmer, setSearchingFarmer] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [showTestTypeDialog, setShowTestTypeDialog] = useState(false);
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [attachedImages, setAttachedImages] = useState([]);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    testTypes: [], // Multi-select
    sampleType: '',
    symptoms: '',
    selectedSymptoms: [], // Chips
    notes: '',
    urgencyLevel: 'normal',
    expectedDueTime: '',
    estimatedCost: '',
  });

  const testTypes = [
    'CBC (Complete Blood Count)',
    'Mastitis Test (Milk Test)',
    'FMD Antibody Test',
    'Stool Test',
    'Urine Test',
    'Calcium Deficiency Test',
    'Parasite Detection',
    'Bacterial Culture',
    'Liver Function Test',
    'Kidney Function Test',
    'Fecal Egg Count',
    'MRL Test',
    'Other',
  ];

  const sampleTypes = [
    'Blood',
    'Serum',
    'Urine',
    'Fecal',
    'Milk',
    'Skin scraping',
    'Nasal swab',
    'Tissue biopsy',
  ];

  const urgencyLevels = [
    { 
      value: 'normal', 
      label: 'Normal', 
      color: 'bg-blue-100 text-blue-800',
      hint: '24-48 hrs'
    },
    { 
      value: 'urgent', 
      label: 'Urgent', 
      color: 'bg-yellow-100 text-yellow-800',
      hint: 'Same day'
    },
    { 
      value: 'critical', 
      label: 'Critical', 
      color: 'bg-red-100 text-red-800',
      hint: '2-4 hrs'
    },
  ];

  const symptomChips = [
    'Fever',
    'Diarrhea',
    'Coughing',
    'Nasal discharge',
    'Mastitis signs',
    'Skin lesions',
    'Loss of appetite',
  ];

  const formatAadhaar = (text) => {
    const numbers = text.replace(/\D/g, '');
    if (numbers.length > 12) return aadhaarNumber;
    
    let formatted = numbers;
    if (numbers.length > 4) {
      formatted = numbers.slice(0, 4) + '-' + numbers.slice(4);
    }
    if (numbers.length > 8) {
      formatted = numbers.slice(0, 4) + '-' + numbers.slice(4, 8) + '-' + numbers.slice(8);
    }
    return formatted;
  };

  const handleAadhaarChange = (e) => {
    const formatted = formatAadhaar(e.target.value);
    setAadhaarNumber(formatted);
    
    // Auto-search when 12 digits entered
    if (formatted.replace(/\D/g, '').length === 12) {
      searchFarmerByAadhaar(formatted.replace(/\D/g, ''));
    }
  };

  const searchFarmerByAadhaar = async (aadhaar) => {
    if (!aadhaar || aadhaar.length !== 12) {
      toast.error('Please enter a valid 12-digit Aadhaar number');
      return;
    }

    setSearchingFarmer(true);
    try {
      const response = await farmerAPI.getFarmerByAadhaar(aadhaar);
      if (response.data.success) {
        const farmerData = response.data.data;
        setSelectedFarmer(farmerData.farmer);
        const animalsList = farmerData.animals || [];
        setAnimals(animalsList);
        
        if (animalsList.length === 0) {
          toast.error('No animals found for this farmer');
        } else {
          toast.success(`Found ${animalsList.length} animal(s) for ${farmerData.farmer.name}`);
        }
      } else {
        toast.error(response.data.message || 'Farmer not found');
        setSelectedFarmer(null);
        setAnimals([]);
      }
    } catch (error) {
      console.error('Error searching farmer:', error);
      toast.error(error.response?.data?.message || 'Failed to search farmer');
      setSelectedFarmer(null);
      setAnimals([]);
    } finally {
      setSearchingFarmer(false);
    }
  };

  const toggleTestType = (testType) => {
    setFormData((prev) => {
      const isSelected = prev.testTypes.includes(testType);
      return {
        ...prev,
        testTypes: isSelected
          ? prev.testTypes.filter((t) => t !== testType)
          : [...prev.testTypes, testType],
      };
    });
  };

  const toggleSymptom = (symptom) => {
    setFormData((prev) => {
      const isSelected = prev.selectedSymptoms.includes(symptom);
      const newSymptoms = isSelected
        ? prev.selectedSymptoms.filter((s) => s !== symptom)
        : [...prev.selectedSymptoms, symptom];
      
      // Update symptoms text
      const existingText = prev.symptoms;
      const chipText = newSymptoms.join(', ');
      const symptomsText = chipText + (existingText && !chipText.includes(existingText) ? (chipText ? ', ' : '') + existingText : '');
      
      return {
        ...prev,
        selectedSymptoms: newSymptoms,
        symptoms: symptomsText.trim(),
      };
    });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedImages(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setAttachedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedAnimal) {
      toast.error('Please select an animal');
      return;
    }

    if (formData.testTypes.length === 0) {
      toast.error('Please select at least one test type');
      return;
    }

    if (!formData.sampleType) {
      toast.error('Please select sample type');
      return;
    }

    if (!formData.symptoms.trim()) {
      toast.error('Please describe symptoms');
      return;
    }

    try {
      setLoading(true);

      // Parse and validate expected due time
      let expectedDueTimeISO = undefined;
      if (formData.expectedDueTime && formData.expectedDueTime.trim()) {
        try {
          const parsedDate = new Date(formData.expectedDueTime);
          if (!isNaN(parsedDate.getTime()) && parsedDate.getTime() > 0) {
            expectedDueTimeISO = parsedDate.toISOString();
          }
        } catch (error) {
          console.warn('Error parsing date:', error);
        }
      }

      // Determine test type based on selected tests
      const isResidueTest = formData.testTypes.some(t => 
        t.toLowerCase().includes('mrl') || 
        t.toLowerCase().includes('residue') ||
        t.toLowerCase().includes('tetracycline') ||
        t.toLowerCase().includes('penicillin')
      );
      
      const testType = isResidueTest ? 'residue' : 
                      formData.testTypes.some(t => t.toLowerCase().includes('culture')) ? 'culture' :
                      formData.testTypes.some(t => t.toLowerCase().includes('cbc') || t.toLowerCase().includes('biochemical')) ? 'biochemical' : 'other';

      const testOrderData = {
        animalId: selectedAnimal._id,
        testType: testType,
        testNames: formData.testTypes, // Array of test names
        sampleType: formData.sampleType,
        urgency: formData.urgencyLevel.charAt(0).toUpperCase() + formData.urgencyLevel.slice(1), // Normal, Urgent, Critical
        expectedDueTime: expectedDueTimeISO,
        notes: formData.notes || '',
      };

      const response = await labTestAPI.createLabTest(testOrderData);

      if (response.data.success) {
        toast.success('Lab test ordered successfully! Lab request will be visible on Lab Dashboard and Farmer Health Card.');
        // Reset form
        setAadhaarNumber('');
        setSelectedFarmer(null);
        setAnimals([]);
        setSelectedAnimal(null);
        setAttachedImages([]);
        setFormData({
          testTypes: [],
          sampleType: '',
          symptoms: '',
          selectedSymptoms: [],
          notes: '',
          urgencyLevel: 'normal',
          expectedDueTime: '',
          estimatedCost: '',
        });
        navigate('/dashboard/vet');
      } else {
        toast.error(response.data.message || 'Failed to order lab test');
      }
    } catch (error) {
      console.error('Error ordering lab test:', error);
      toast.error(
        error.response?.data?.message || 'Failed to order lab test. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredTestTypes = testTypes.filter((type) =>
    type.toLowerCase().includes(testSearchQuery.toLowerCase())
  );

  const getUrgencyHint = () => {
    const urgency = urgencyLevels.find((u) => u.value === formData.urgencyLevel);
    return urgency ? `${urgency.label}: ${urgency.hint}` : '';
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5] py-6 px-2 sm:px-4 lg:px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-gray-900 text-3xl sm:text-4xl font-black leading-tight tracking-tight mb-2">
            Order Lab Test
          </h1>
          <p className="text-gray-600 text-sm sm:text-base">
            Request laboratory tests for animal diagnosis
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Aadhaar Search Section */}
          {!selectedFarmer && (
            <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
              <div className="px-6 pb-3 pt-5 border-b border-gray-200 flex items-center gap-2">
                <FileText className="w-6 h-6 text-[#2E7D32]" />
                <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight">
                  Search Farmer
                </h2>
              </div>
              <div className="p-6">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col min-w-40 flex-1">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Aadhaar Number *
                    </Label>
                    <div className="relative">
                      <Input
                        className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12 pl-10"
                        placeholder="XXXX-XXXX-XXXX"
                        value={aadhaarNumber}
                        onChange={handleAadhaarChange}
                        maxLength={14}
                        disabled={searchingFarmer}
                      />
                      <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      {searchingFarmer && (
                        <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 animate-spin text-[#2E7D32]" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Animal Information Card */}
          {selectedFarmer && (
            <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
              <div className="px-6 pb-3 pt-5 border-b border-gray-200 flex items-center gap-2">
                <FileText className="w-6 h-6 text-[#2E7D32]" />
                <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight">
                  Animal Information
                </h2>
              </div>
              <div className="p-6">
                {/* Farmer Info Display */}
                {selectedFarmer && (
                  <div className="bg-[#f6f8f6] rounded-lg p-4 mb-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-[#2E7D32]" />
                      <span className="text-sm font-medium text-gray-700">
                        {selectedFarmer.name || 'N/A'} • {selectedFarmer.village || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <span className="text-xs text-gray-500">
                        {selectedFarmer.aadhaarNumber
                          ? `XXXX-XXXX-${selectedFarmer.aadhaarNumber.slice(-4)}`
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  <div className="flex flex-col min-w-40 flex-1">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Select Animal *
                    </Label>
                    <Select
                      value={selectedAnimal?._id || ''}
                      onValueChange={(value) => {
                        const animal = animals.find(a => a._id === value);
                        setSelectedAnimal(animal);
                      }}
                    >
                      <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                        <SelectValue placeholder="Select an animal (Tag ID / Name)" />
                      </SelectTrigger>
                      <SelectContent>
                        {animals.length === 0 ? (
                          <div className="p-4 text-center text-gray-500 text-sm">
                            No animals found
                          </div>
                        ) : (
                          animals.map((animal) => (
                            <SelectItem key={animal._id} value={animal._id}>
                              {animal.animalName || 'Unnamed'} - {animal.species} ({animal.pashuAadhaarId || animal.tagId || 'N/A'})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1 italic">
                      Owner name and village auto-fill after animal selection
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Test Details Card */}
          {selectedAnimal && (
            <>
              <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
                <div className="px-6 pb-3 pt-5 border-b border-gray-200 flex items-center gap-2">
                  <FlaskConical className="w-6 h-6 text-[#2E7D32]" />
                  <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight">
                    Test Details
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 p-6">
                  {/* Test Name - Multi-select */}
                  <div className="flex flex-col min-w-40 flex-1 py-3 md:col-span-2">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Test Name (Search) *
                    </Label>
                    <button
                      type="button"
                      onClick={() => setShowTestTypeDialog(true)}
                      className="rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12 px-4 text-left flex items-center justify-between hover:bg-gray-50"
                    >
                      <div className="flex flex-wrap gap-2 flex-1">
                        {formData.testTypes.length > 0 ? (
                          <>
                            {formData.testTypes.slice(0, 2).map((type, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#2E7D32]/20 text-[#2E7D32]"
                              >
                                {type}
                              </span>
                            ))}
                            {formData.testTypes.length > 2 && (
                              <span className="text-sm text-gray-500 italic">
                                +{formData.testTypes.length - 2} more
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-gray-400">
                            e.g. CBC, Mastitis Test, Fecal Egg Count
                          </span>
                        )}
                      </div>
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>

                  {/* Sample Type */}
                  <div className="flex flex-col min-w-40 flex-1 py-3">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Sample Type *
                    </Label>
                    <Select
                      value={formData.sampleType}
                      onValueChange={(value) =>
                        setFormData((prev) => ({ ...prev, sampleType: value }))
                      }
                    >
                      <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                        <SelectValue placeholder="Select sample type" />
                      </SelectTrigger>
                      <SelectContent>
                        {sampleTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Urgency Level */}
                  <div className="flex flex-col min-w-40 flex-1 py-3">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Urgency Level *
                    </Label>
                    <Select
                      value={formData.urgencyLevel}
                      onValueChange={(value) =>
                        setFormData((prev) => ({ ...prev, urgencyLevel: value }))
                      }
                    >
                      <SelectTrigger className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {urgencyLevels.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded text-xs ${level.color}`}>
                                {level.label}
                              </span>
                              <span className="text-xs text-gray-500">({level.hint})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1 italic">
                      {getUrgencyHint()}
                    </p>
                  </div>

                  {/* Expected Due Time */}
                  <div className="flex flex-col min-w-40 flex-1 py-3">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Expected Due Time
                    </Label>
                    <Input
                      type="datetime-local"
                      className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] h-12"
                      value={formData.expectedDueTime}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, expectedDueTime: e.target.value }))
                      }
                    />
                  </div>

                  {/* Estimated Test Cost */}
                  <div className="flex flex-col min-w-40 flex-1 py-3 md:col-span-2">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Estimated Test Cost
                    </Label>
                    <Input
                      className="rounded-lg border-gray-300 bg-gray-200 h-12 cursor-not-allowed"
                      value={formData.estimatedCost || 'Auto-calculated after selecting tests'}
                      disabled
                      readOnly
                    />
                  </div>

                  {/* Attach Files */}
                  <div className="flex flex-col min-w-40 flex-1 py-3 md:col-span-2">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Attach Files / Images
                    </Label>
                    <div
                      className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-[#f6f8f6] hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 mb-1">
                        Attach wound or udder images (optional)
                      </p>
                      <p className="text-xs text-gray-500">
                        Drag & drop or <span className="text-[#2E7D32] underline">browse</span>
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    {attachedImages.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {attachedImages.map((image, index) => (
                          <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-300">
                            <img src={image} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Symptoms & Notes Card */}
              <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
                <div className="px-6 pb-3 pt-5 border-b border-gray-200 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-[#2E7D32]" />
                  <h2 className="text-gray-900 text-[22px] font-bold leading-tight tracking-tight">
                    Symptoms & Notes
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex flex-col min-w-40 flex-1">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Symptoms *
                    </Label>
                    <Textarea
                      className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] min-h-[100px]"
                      placeholder="Describe the symptoms observed in the animal..."
                      value={formData.symptoms}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, symptoms: e.target.value }))
                      }
                      required
                    />
                    {/* Symptom Chips */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {symptomChips.map((symptom) => {
                        const isSelected = formData.selectedSymptoms.includes(symptom);
                        return (
                          <button
                            key={symptom}
                            type="button"
                            onClick={() => toggleSymptom(symptom)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#2E7D32] text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                            }`}
                          >
                            {symptom}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col min-w-40 flex-1">
                    <Label className="text-gray-900 text-base font-medium leading-normal pb-2">
                      Additional Notes
                    </Label>
                    <Textarea
                      className="rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500/50 bg-[#f6f8f6] min-h-[100px]"
                      placeholder="Any additional observations, history, or previous treatment..."
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, notes: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </Card>

              {/* Footer Actions */}
              <div className="mt-4">
                <p className="text-xs text-gray-500 text-center mb-4 italic">
                  Lab request will be visible on Lab Dashboard and Farmer Health Card.
                </p>
                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate('/dashboard/vet')}
                    className="px-6 py-2.5"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex items-center justify-center gap-2 h-12 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-lg font-bold px-10"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Ordering...
                      </>
                    ) : (
                      <>
                        <FlaskConical className="w-5 h-5" />
                        Order Lab Test
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>

      {/* Test Type Multi-Select Modal */}
      {showTestTypeDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowTestTypeDialog(false)}>
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">Select Test Types</h3>
            </div>
            <div className="p-6 space-y-4 flex-1 overflow-hidden flex flex-col">
              <div className="relative">
                <Input
                  placeholder="Search tests..."
                  value={testSearchQuery}
                  onChange={(e) => setTestSearchQuery(e.target.value)}
                  className="pl-10"
                />
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div className="max-h-96 overflow-y-auto space-y-1 flex-1">
                {filteredTestTypes.map((type) => {
                  const isSelected = formData.testTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleTestType(type)}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-[#2E7D32]/10 border-[#2E7D32] text-[#2E7D32]'
                          : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{type}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-5 h-5 text-[#2E7D32]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowTestTypeDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => setShowTestTypeDialog(false)}
                  className="bg-[#2E7D32] hover:bg-[#1B5E20]"
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VetOrderLabTest;
