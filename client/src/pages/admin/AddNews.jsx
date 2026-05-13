import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { FileText, ArrowLeft, Upload, X, Loader2 } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';

const CATEGORIES = [
  { value: 'scheme', label: 'Scheme' },
  { value: 'drug', label: 'Drug' },
  { value: 'disease', label: 'Disease Alert' },
  { value: 'general', label: 'General' },
];

const STATUS_OPTIONS = [
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
];

const AddNews = () => {
  const navigate = useNavigate();
  const { newsId } = useParams();
  const isEditMode = !!newsId;
  const [loading, setLoading] = useState(false);
  const [loadingNews, setLoadingNews] = useState(isEditMode);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const fileInputRef = useRef(null);
  
  const { register, handleSubmit, formState: { errors }, setValue, watch, reset, trigger } = useForm({
    defaultValues: {
      status: 'published',
      priority: 0,
      category: '',
    },
  });

  const category = watch('category');
  const status = watch('status');
  
  // Register category field for validation
  useEffect(() => {
    register('category', { required: 'Category is required' });
  }, [register]);

  // Load news data if editing
  useEffect(() => {
    if (isEditMode && newsId) {
      loadNewsData();
    }
  }, [newsId, isEditMode]);

  const loadNewsData = async () => {
    setLoadingNews(true);
    try {
      const response = await adminAPI.getNewsById(newsId);
      if (response.data.success) {
        const newsData = response.data.data;
        
        // Populate form
        setValue('title', newsData.title, { shouldValidate: true });
        setValue('description', newsData.description, { shouldValidate: true });
        setValue('fullDescription', newsData.fullDescription || '', { shouldValidate: false });
        setValue('category', newsData.category || '', { shouldValidate: true });
        setValue('status', newsData.status || 'published', { shouldValidate: false });
        setValue('priority', newsData.priority || 0, { shouldValidate: false });
        setValue('tags', newsData.tags?.join(', ') || '', { shouldValidate: false });
        setValue('imageUrl', newsData.imageUrl || '', { shouldValidate: false });
        
        console.log('News data loaded:', {
          title: newsData.title,
          category: newsData.category,
          status: newsData.status
        });
        
        // Set existing image
        if (newsData.imageUrl) {
          setExistingImageUrl(newsData.imageUrl);
          setImagePreview(newsData.imageUrl);
        }
      } else {
        toast.error('Failed to load news data');
        navigate('/dashboard/admin/super-admin/news-history');
      }
    } catch (error) {
      console.error('Error loading news:', error);
      toast.error(error.response?.data?.message || 'Failed to load news data');
      navigate('/dashboard/admin/super-admin/news-history');
    } finally {
      setLoadingNews(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image size should be less than 10MB');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file');
        return;
      }

      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setExistingImageUrl(null);
    setValue('imageUrl', '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onSubmit = async (data) => {
    console.log('=== Form Submitted ===');
    console.log('Form data:', data);
    console.log('Edit mode:', isEditMode);
    console.log('News ID:', newsId);
    console.log('Category:', data.category);
    console.log('Selected Image:', selectedImage);
    console.log('Existing Image URL:', existingImageUrl);
    
    // Validation - check all required fields
    if (!data.title || !data.title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    
    if (!data.description || !data.description.trim()) {
      toast.error('Please enter a description');
      return;
    }
    
    if (!data.category) {
      toast.error('Please select a category');
      return;
    }
    
    // In edit mode, existing image is valid. In create mode, need image or URL
    if (!isEditMode && !selectedImage && !data.imageUrl) {
      toast.error('Please upload an image or provide an image URL');
      return;
    }
    
    // In edit mode, at least one image source must exist
    if (isEditMode && !selectedImage && !data.imageUrl && !existingImageUrl) {
      toast.error('Please upload an image or provide an image URL');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      
      formData.append('title', data.title.trim());
      formData.append('description', data.description.trim());
      formData.append('category', data.category);
      formData.append('status', data.status || 'published');
      formData.append('priority', String(data.priority || 0));
      
      if (data.fullDescription) {
        formData.append('fullDescription', data.fullDescription.trim());
      }
      
      if (data.tags && data.tags.trim()) {
        const tagsArray = data.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        if (tagsArray.length > 0) {
          formData.append('tags', JSON.stringify(tagsArray));
        }
      }
      
      // Handle image
      if (selectedImage) {
        formData.append('image', selectedImage);
      } else if (data.imageUrl && data.imageUrl.trim()) {
        formData.append('imageUrl', data.imageUrl.trim());
      } else if (existingImageUrl) {
        // In edit mode, if no new image, keep existing one
        formData.append('imageUrl', existingImageUrl);
      }

      console.log('Submitting form:', {
        isEditMode,
        newsId: isEditMode ? newsId : 'new',
        title: data.title,
        category: data.category,
        status: data.status,
        hasImage: !!selectedImage,
        hasImageUrl: !!(data.imageUrl || existingImageUrl)
      });

      let response;
      if (isEditMode) {
        console.log('Updating news with ID:', newsId);
        response = await adminAPI.updateNews(newsId, formData);
      } else {
        console.log('Creating new news');
        response = await adminAPI.createNews(formData);
      }

      console.log('API Response:', response.data);

      if (response.data && response.data.success) {
        toast.success(`News ${isEditMode ? 'updated' : 'created'} successfully!`);
        
        if (isEditMode) {
          // For edit mode: Just show toast and navigate immediately - no modal
          setTimeout(() => {
            navigate('/dashboard/admin/super-admin/news-history');
          }, 800);
        } else {
          // For create mode: Show success modal
          setShowSuccessModal(true);
          setTimeout(() => {
            navigate('/dashboard/admin/super-admin/news-history');
          }, 2000);
        }
      } else {
        toast.error(response.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} news`);
      }
    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} news:`, error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          `Failed to ${isEditMode ? 'update' : 'create'} news. Please try again.`;
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard/admin/super-admin/news-history')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary-green" />
            {isEditMode ? 'Edit News & Announcement' : 'Add News & Announcement'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {isEditMode ? 'Update news article or announcement' : 'Create a new news article or announcement'}
          </p>
        </div>
      </div>

      <Card className="p-8 bg-white dark:bg-gray-800 rounded-xl shadow-md max-w-4xl mx-auto">
        {loadingNews ? (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-green mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading news data...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title', { 
                required: 'Title is required',
                maxLength: {
                  value: 200,
                  message: 'Title cannot exceed 200 characters'
                }
              })}
              placeholder="Enter news title"
              className="rounded-xl"
            />
            {errors.title && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.title.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Short Description *</Label>
            <Textarea
              id="description"
              {...register('description', { 
                required: 'Description is required',
                maxLength: {
                  value: 500,
                  message: 'Description cannot exceed 500 characters'
                }
              })}
              placeholder="Enter short description (max 500 characters)"
              className="rounded-xl min-h-[100px]"
              rows={4}
            />
            {errors.description && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.description.message}</p>
            )}
          </div>

          {/* Full Description */}
          <div className="space-y-2">
            <Label htmlFor="fullDescription">Full Article Content</Label>
            <Textarea
              id="fullDescription"
              {...register('fullDescription')}
              placeholder="Enter full article content (optional)"
              className="rounded-xl min-h-[200px]"
              rows={10}
            />
          </div>

          {/* Category and Status Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={category || ''}
                onValueChange={(value) => {
                  setValue('category', value, { shouldValidate: true });
                }}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-red-600 dark:text-red-400">{errors.category.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={status || 'published'}
                onValueChange={(value) => setValue('status', value, { shouldValidate: false })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <Label htmlFor="image">News Image *</Label>
            {!imagePreview && !selectedImage && !existingImageUrl ? (
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center hover:border-primary-green transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  id="image"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <label
                  htmlFor="image"
                  className="cursor-pointer flex flex-col items-center gap-4"
                >
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <Upload className="w-8 h-8 text-gray-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Click to upload image
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      PNG, JPG, JPEG up to 10MB
                    </p>
                  </div>
                </label>
              </div>
            ) : (
              <div className="relative">
                <div className="relative rounded-xl overflow-hidden border-2 border-gray-200 dark:border-gray-700">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-64 object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {selectedImage?.name} ({(selectedImage?.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              </div>
            )}
            
            {/* Alternative: Image URL */}
            {!selectedImage && (
              <div className="mt-4 space-y-2">
                <Label htmlFor="imageUrl">Or provide image URL</Label>
                <Input
                  id="imageUrl"
                  {...register('imageUrl')}
                  placeholder="https://example.com/image.jpg"
                  className="rounded-xl"
                  onChange={(e) => {
                    if (e.target.value) {
                      setImagePreview(e.target.value);
                      setExistingImageUrl(e.target.value);
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Tags and Priority Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                {...register('tags')}
                placeholder="dairy, subsidy, government"
                className="rounded-xl"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Separate multiple tags with commas
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Input
                id="priority"
                type="number"
                {...register('priority', {
                  valueAsNumber: true,
                  min: { value: 0, message: 'Priority must be 0 or greater' }
                })}
                placeholder="0"
                className="rounded-xl"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Higher priority news appears first (default: 0)
              </p>
              {errors.priority && (
                <p className="text-sm text-red-600 dark:text-red-400">{errors.priority.message}</p>
              )}
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>Note:</strong> Published news will be visible to all users. Draft news can be edited and published later.
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/dashboard/admin/super-admin/news-history')}
              className="flex-1 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary-green hover:bg-green-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || loadingNews}
              onClick={() => {
                console.log('=== Update Button Clicked ===');
                console.log('Loading state:', { loading, loadingNews });
                console.log('Current form values:', watch());
                console.log('Category:', category);
                console.log('Is Edit Mode:', isEditMode);
                console.log('News ID:', newsId);
              }}
            >
              {loading || loadingNews ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isEditMode ? 'Update News' : 'Create News'}
                </>
              ) : (
                <>
                  {isEditMode ? 'Update News' : 'Create News'}
                </>
              )}
            </Button>
          </div>
        </form>
        )}
      </Card>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="p-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg max-w-md mx-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-primary-green" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                News {isEditMode ? 'Updated' : 'Created'} Successfully!
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                The news article has been {isEditMode ? 'updated' : 'created'} and {status === 'published' ? 'is now visible to users.' : 'saved as draft.'}
              </p>
              <Button
                onClick={() => navigate('/dashboard/admin/super-admin/news-history')}
                className="bg-primary-green hover:bg-green-700 rounded-xl"
              >
                View All News
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AddNews;

