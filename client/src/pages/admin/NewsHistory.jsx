import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { FileText, Plus, Edit, Trash2, Search, Eye, X } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'scheme', label: 'Scheme' },
  { value: 'drug', label: 'Drug' },
  { value: 'disease', label: 'Disease Alert' },
  { value: 'general', label: 'General' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
];

const NewsHistory = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [news, setNews] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteNewsId, setDeleteNewsId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, filterCategory, filterStatus, currentPage]);

  const loadNews = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 20,
      };

      if (filterCategory !== 'all') {
        params.category = filterCategory;
      }

      // For admin, pass status filter (including 'all' to show all statuses)
      if (filterStatus && filterStatus !== 'all') {
        params.status = filterStatus;
      } else if (filterStatus === 'all') {
        params.status = 'all'; // Backend will show all statuses for admin
      }
      // If no status filter, backend will show all for admin

      if (searchTerm && searchTerm.trim() !== '') {
        params.search = searchTerm.trim();
      }

      const response = await adminAPI.getAllNewsAdmin(params);

      if (response.data && response.data.success) {
        const newsData = response.data.data || [];
        setNews(newsData);
        setTotalPages(response.data.totalPages || 1);
      } else {
        toast.error(response.data?.message || 'Failed to load news');
        setNews([]);
      }
    } catch (error) {
      // Error loading news
      toast.error(error.response?.data?.message || 'Failed to load news. Please try again.');
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (newsItem) => {
    navigate(`/dashboard/admin/super-admin/edit-news/${newsItem._id}`);
  };

  const handleDelete = (id) => {
    setDeleteNewsId(id);
    setShowDeleteModal(true);
  };

  const handleToggleAnnouncement = async (newsItem) => {
    try {
      const newValue = !newsItem.isAnnouncement;
      const formData = new FormData();
      formData.append('isAnnouncement', newValue);
      
      const response = await adminAPI.updateNews(newsItem._id, formData);
      
      if (response.data.success) {
        toast.success(`News ${newValue ? 'added to' : 'removed from'} announcements`);
        loadNews();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update announcement status');
    }
  };

  const confirmDelete = async () => {
    if (!deleteNewsId) return;

    setDeleting(true);
    try {
      const response = await adminAPI.deleteNews(deleteNewsId);
      if (response.data.success) {
        toast.success('News deleted successfully');
        setShowDeleteModal(false);
        setDeleteNewsId(null);
        loadNews();
      } else {
        toast.error(response.data.message || 'Failed to delete news');
      }
    } catch (error) {
      // Error deleting news
      toast.error(error.response?.data?.message || 'Failed to delete news');
    } finally {
      setDeleting(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      scheme: 'bg-green-500',
      drug: 'bg-blue-500',
      disease: 'bg-red-500',
      general: 'bg-gray-500',
    };
    return colors[category] || 'bg-gray-500';
  };

  const getCategoryLabel = (category) => {
    const labels = {
      scheme: 'Scheme',
      drug: 'Drug',
      disease: 'Disease Alert',
      general: 'General',
    };
    return labels[category] || category;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6 p-3 sm:p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2 sm:gap-3">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-primary-green" />
            News History
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Manage all news articles and announcements</p>
        </div>
        <Button
          onClick={() => navigate('/dashboard/admin/super-admin/add-news')}
          className="bg-primary-green hover:bg-green-700 rounded-xl flex items-center gap-2 w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Add New
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="sm:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
              <Input
                placeholder="Search by title or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 sm:pl-10 rounded-xl text-sm sm:text-base"
              />
            </div>
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="rounded-xl text-sm sm:text-base">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="rounded-xl text-sm sm:text-base">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* News Table */}
      <Card className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-green"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400 text-sm sm:text-base">Loading news...</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Announcement</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {news.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12">
                        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-gray-400">No news found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    news.map((newsItem) => (
                      <TableRow key={newsItem._id}>
                        <TableCell>
                          {newsItem.imageUrl ? (
                            <img
                              src={newsItem.imageUrl}
                              alt={newsItem.title}
                              className="w-16 h-16 object-cover rounded-lg"
                              onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/64x64?text=No+Image';
                              }}
                            />
                          ) : (
                            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                              <FileText className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <p className="font-medium text-gray-900 dark:text-white truncate">
                              {newsItem.title}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                              {newsItem.description}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${getCategoryColor(newsItem.category)} text-white text-xs`}>
                            {getCategoryLabel(newsItem.category)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              newsItem.status === 'published'
                                ? 'bg-green-500 text-white text-xs'
                                : 'bg-yellow-500 text-white text-xs'
                            }
                          >
                            {newsItem.status === 'published' ? 'Published' : 'Draft'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{newsItem.priority || 0}</span>
                        </TableCell>
                        <TableCell>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newsItem.isAnnouncement || false}
                              onChange={() => handleToggleAnnouncement(newsItem)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-green rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-green"></div>
                          </label>
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(newsItem.createdAt)}</TableCell>
                        <TableCell className="text-sm">
                          {newsItem.createdBy?.name || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(newsItem)}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1"
                            >
                              <Edit className="w-4 h-4" />
                              <span className="hidden xl:inline">Edit</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(newsItem._id)}
                              className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 flex items-center gap-1"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span className="hidden xl:inline">Delete</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Mobile/Tablet Card View */}
            <div className="lg:hidden space-y-4">
              {news.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No news found</p>
                </div>
              ) : (
                news.map((newsItem) => (
                  <Card key={newsItem._id} className="p-4 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                    <div className="flex gap-4">
                      {/* Image */}
                      <div className="flex-shrink-0">
                        {newsItem.imageUrl ? (
                          <img
                            src={newsItem.imageUrl}
                            alt={newsItem.title}
                            className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg"
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/96x96?text=No+Image';
                            }}
                          />
                        ) : (
                          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gray-200 dark:bg-gray-600 rounded-lg flex items-center justify-center">
                            <FileText className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base mb-1 line-clamp-2">
                          {newsItem.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">
                          {newsItem.description}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <Badge className={`${getCategoryColor(newsItem.category)} text-white text-xs`}>
                            {getCategoryLabel(newsItem.category)}
                          </Badge>
                          <Badge
                            className={
                              newsItem.status === 'published'
                                ? 'bg-green-500 text-white text-xs'
                                : 'bg-yellow-500 text-white text-xs'
                            }
                          >
                            {newsItem.status === 'published' ? 'Published' : 'Draft'}
                          </Badge>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            Priority: {newsItem.priority || 0}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500 dark:text-gray-400">Announcement:</span>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={newsItem.isAnnouncement || false}
                                  onChange={() => handleToggleAnnouncement(newsItem)}
                                  className="sr-only peer"
                                />
                                <div className="w-10 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-green rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-green"></div>
                              </label>
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(newsItem.createdAt)}
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600 flex items-center justify-between">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            By: {newsItem.createdBy?.name || 'N/A'}
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(newsItem)}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 h-8 px-3"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(newsItem._id)}
                              className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 h-8 px-3"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && news.length > 0 && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between mt-4 sm:mt-6 gap-3 sm:gap-0">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-xl flex-1 sm:flex-initial text-sm"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="rounded-xl flex-1 sm:flex-initial text-sm"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6 sm:w-8 sm:h-8 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Delete News?
              </h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to delete this news article? This action cannot be undone.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteNewsId(null);
                  }}
                  className="flex-1 rounded-xl text-sm sm:text-base"
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDelete}
                  className="flex-1 bg-red-600 hover:bg-red-700 rounded-xl text-sm sm:text-base"
                  disabled={deleting}
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default NewsHistory;

