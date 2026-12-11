import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';

function JewelleryCatalogue() {
  const navigate = useNavigate();
  const [jewellery, setJewellery] = useState([]);
  const [sortOrder, setSortOrder] = useState('desc');
  const [sortByDate, setSortByDate] = useState('newest');
  const [stoneFilter, setStoneFilter] = useState('');
  const [metalFilter, setMetalFilter] = useState('');
  const [weightMin, setWeightMin] = useState(0);
  const [weightMax, setWeightMax] = useState(200);
  const [selectedCategory, setSelectedCategory] = useState([]);
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchId, setSearchId] = useState('');
  const [newItem, setNewItem] = useState({});
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isDataFetched, setIsDataFetched] = useState(false);
  
  // Enhanced media file handling
  const [imageUrls, setImageUrls] = useState([]);
  const [videoUrls, setVideoUrls] = useState([]);

  
  const [isEditing, setIsEditing] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  
  // Enhanced modal media handling
  const [modalMedia, setModalMedia] = useState([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  
  // Enhanced responsive grid system
  const [gridCols, setGridCols] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768 ? 2 : 4;
    }
    return 4;
  });
  const [isMobile, setIsMobile] = useState(false);
  
  const [sortField, setSortField] = useState('clickCount');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showSortPanel, setShowSortPanel] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  
  // Enhanced item selection with navigation
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(-1);
  
  // Touch/swipe handling
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  
  const [designFilter, setDesignFilter] = useState('');

  // ID Generation state
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [bulkImporting, setBulkImporting] = useState(false);

  // Static categories - consistent with UserCatalogue
  const catagories = [
    'Earrings',
    'Pendants',
    'Rings',
    'Mangalsutra',
    'Chains',
    'Bracelets',
    'Necklace',
    'Hara',
    'Bangles',
    'Silver',
    'Diamond',
    'Custom',
  ];
  
  // Category code mapping for ID generation
  const categoryCodeMap = {
    'Earrings': 'EAR',
    'Pendants': 'PEN',
    'Rings': 'RIN',
    'Mangalsutra': 'MAN',
    'Chains': 'CHA',
    'Silver': 'SIL',
    'Necklace': 'NEC',
    'Hara': 'SET',
    'Bangles': 'BAN',
    'Bracelets': 'BRA',
    'Diamond': 'DIA',
    'Custom': 'CUS'
  };

  const genders = ['All', 'Unisex', 'Women', 'Men'];
  const types = ['All', 'Festival', 'Lightweight', 'Daily Wear', 'Fancy', 'Normal'];
  const metals = ['All', 'Gold', 'Silver', 'Diamond', 'Platinum', 'Rose Gold'];

  // Category images for better UX
  const CATEGORY_IMAGES = {
    Custom: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385032093.jpeg",
    Necklace: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383126443.jpeg",
    Mangalsutra: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383647096.jpeg",
    Earrings: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768381667017.jpeg",
    Silver: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383195535.jpeg",
    Bangles: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384569628.jpeg",
    Chains: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385170537.jpeg",
    Pendants: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768453799461.jpeg",
    Rings: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384064227.jpeg",
    Hara: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385454261.jpeg",
    Bracelets: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384879673.jpeg",
    Diamond: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383068506.jpeg",
  };

  const isAdmin = true;

  const extractBulkImageUrls = (rows = []) => {
    const candidates = [];
    const seen = new Set();

    console.log('📊 DEBUG: extractBulkImageUrls received rows:', rows);
    console.log('📊 DEBUG: Number of rows:', rows.length);
    if (rows.length > 0) {
      console.log('📊 DEBUG: First row keys:', Object.keys(rows[0]));
    }

    const addUrl = (value) => {
      console.log('  → Checking value:', value, '| Type:', typeof value);
      if (typeof value !== 'string' && typeof value !== 'number') {
        console.log('    ✗ Skipped: not string/number');
        return;
      }
      const trimmed = String(value).trim();
      if (!trimmed) {
        console.log('    ✗ Skipped: empty after trim');
        return;
      }
      const normalized = trimmed.replace(/\s+/g, '');

      if (!/^https?:\/\//i.test(normalized)) {
        console.log('    ✗ Skipped: not HTTPS URL');
        return;
      }

      if (!seen.has(normalized)) {
        seen.add(normalized);
        candidates.push(normalized);
        console.log('    ✅ Added URL:', normalized);
      } else {
        console.log('    ⚠ Duplicate URL');
      }
    };

    rows.forEach((row, rowIndex) => {
      console.log(`\n📌 Processing row ${rowIndex}:`, row);
      if (!row) {
        console.log('  ✗ Row is empty');
        return;
      }

      if (typeof row === 'string' || typeof row === 'number') {
        console.log('  Direct string/number value');
        addUrl(row);
        return;
      }

      // Generate all possible field name variations
      const baseFieldNames = [
        'image',
        'images',
        'imageUrl',
        'imageURL',
        'img',
        'url',
        'link',
        'Image',
        'Image URL',
        'ImageUrl',
        'PHOTO',
        'Photo',
      ];

      // Add XLSX-normalized variations (spaces to underscores/removed)
      const expandedFieldNames = new Set(baseFieldNames);
      baseFieldNames.forEach((name) => {
        expandedFieldNames.add(name.replace(/\s+/g, '_')); // space to underscore
        expandedFieldNames.add(name.replace(/\s+/g, '')); // remove spaces
        expandedFieldNames.add(name.toLowerCase());
        expandedFieldNames.add(name.toUpperCase());
      });

      console.log('  Checking predefined fields:', Array.from(expandedFieldNames));
      expandedFieldNames.forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(row, field)) {
          console.log(`  Found field '${field}'`);
          const value = row[field];
          if (Array.isArray(value)) {
            value.forEach(addUrl);
          } else {
            addUrl(value);
          }
        }
      });

      // Also check for case-insensitive matches
      const rowKeys = Object.keys(row);
      console.log('  Checking for case-insensitive field matches');
      rowKeys.forEach((key) => {
        const lowerKey = key.toLowerCase();
        if (
          lowerKey.includes('image') ||
          lowerKey.includes('url') ||
          lowerKey.includes('link') ||
          lowerKey.includes('photo')
        ) {
          console.log(`  Found potential URL field: '${key}'`);
          const value = row[key];
          if (Array.isArray(value)) {
            value.forEach(addUrl);
          } else {
            addUrl(value);
          }
        }
      });

      console.log('  Checking all remaining object values:');
      Object.values(row).forEach((value) => {
        if (Array.isArray(value)) {
          value.forEach(addUrl);
        } else {
          addUrl(value);
        }
      });
    });

    console.log('✅ Final extracted URLs:', candidates);
    return candidates;
  };

  const handleBulkExcelImport = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const categoryFromFilename = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv',
    ];
    const extension = file.name.split('.').pop()?.toLowerCase();

    if (!validTypes.includes(file.type) && !['csv', 'xlsx', 'xls'].includes(extension || '')) {
      alert('Please upload a valid Excel or CSV file.');
      event.target.value = '';
      return;
    }

    try {
      setBulkImporting(true);
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
      const imageUrls = extractBulkImageUrls(rows);

      console.log('🚀 About to send bulk import request');
      console.log('📤 Extracted URLs count:', imageUrls.length);
      console.log('📤 Extracted URLs:', imageUrls);

      if (!imageUrls.length) {
        throw new Error('No valid image URLs found in the file. Please include an image/imageUrl/url/link column in the Excel sheet.');
      }

      const token = localStorage.getItem('token');
      const payload = { category: categoryFromFilename, items: imageUrls };
      console.log('📦 Payload to send:', JSON.stringify(payload));
      
      const response = await axios.post(
        '/api/jewellery/bulk-import',
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log('✅ Backend response:', response.data);
      console.log('✅ Items inserted:', response.data.inserted);

      await fetchJewellery();
      alert(`${response.data.inserted} bulk image item(s) added successfully.`);
    } catch (error) {
      console.error('Bulk import error:', error);
      alert(error.response?.data?.error || error.message || 'Bulk image import failed.');
    } finally {
      setBulkImporting(false);
      event.target.value = '';
    }
  };

  // FIXED: Enhanced function to generate next ID for a category with comprehensive fallback
  const generateNextId = async (category) => {
    if (!category || category === 'Custom' || !categoryCodeMap[category]) {
      return '';
    }

    setIsGeneratingId(true);
    
    try {
      const categoryCode = categoryCodeMap[category];
      const token = localStorage.getItem('token');
      
      // Primary: Try specific latest ID API endpoint
      try {
        console.log(`🔍 Attempting primary API: latest ID for category ${category}`);
        const response = await axios.get(
          `/api/jewellery/latest-id/${encodeURIComponent(category)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000
          }
        );

        if (response.data && response.data.latestId) {
          const latestId = response.data.latestId;
          const numberPart = latestId.substring(categoryCode.length);
          const currentNumber = parseInt(numberPart, 10) || 0;
          const nextNumber = currentNumber + 1;
          const formattedNumber = nextNumber.toString().padStart(5, '0');
          const newId = `${categoryCode}${formattedNumber}`;
          
          console.log(`✅ Primary API success: ${latestId} -> ${newId}`);
          return newId;
        }
      } catch (primaryError) {
        console.warn(`❌ Primary API failed:`, primaryError.message);
      }

      // Secondary: Fetch all items for this specific category (without pagination)
      try {
        console.log(`🔍 Attempting secondary API: fetch all items for category ${category}`);
        const response = await axios.get(`/api/jewellery`, {
          params: {
            catagories: category,
            pageSize: 10000, // Large number to get all items
            sortField: 'id',
            sortOrder: 'desc'
          },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000
        });

        let allCategoryItems = [];
        
        // Handle different response formats
        if (response.data) {
          if (Array.isArray(response.data)) {
            allCategoryItems = response.data;
          } else if (response.data.items && Array.isArray(response.data.items)) {
            allCategoryItems = response.data.items;
          } else if (response.data.data && Array.isArray(response.data.data)) {
            allCategoryItems = response.data.data;
          } else if (response.data.jewellery && Array.isArray(response.data.jewellery)) {
            allCategoryItems = response.data.jewellery;
          }
        }

        // Filter for exact category match and valid IDs
        const categoryItems = allCategoryItems.filter(item => 
          item.category?.main === category && 
          item.id && 
          item.id.startsWith(categoryCode)
        );

        console.log(`📊 Found ${categoryItems.length} items in category ${category} from secondary API`);
        
        let maxNumber = 0;
        categoryItems.forEach(item => {
          if (item.id && item.id.startsWith(categoryCode)) {
            const numberPart = item.id.substring(categoryCode.length);
            const number = parseInt(numberPart, 10);
            if (!isNaN(number) && number > maxNumber) {
              maxNumber = number;
            }
          }
        });

        const nextNumber = maxNumber + 1;
        const formattedNumber = nextNumber.toString().padStart(5, '0');
        const newId = `${categoryCode}${formattedNumber}`;
        
        console.log(`✅ Secondary API success: Max found: ${maxNumber}, Generated: ${newId}`);
        return newId;

      } catch (secondaryError) {
        console.warn(`❌ Secondary API failed:`, secondaryError.message);
      }

      // Tertiary: Try a specific endpoint for category max ID
      try {
        console.log(`🔍 Attempting tertiary API: max ID for category ${category}`);
        const response = await axios.get(`/api/jewellery/max-id/${encodeURIComponent(category)}`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000
        });

        if (response.data && typeof response.data.maxNumber === 'number') {
          const nextNumber = response.data.maxNumber + 1;
          const formattedNumber = nextNumber.toString().padStart(5, '0');
          const newId = `${categoryCode}${formattedNumber}`;
          
          console.log(`✅ Tertiary API success: Max: ${response.data.maxNumber}, Generated: ${newId}`);
          return newId;
        }
      } catch (tertiaryError) {
        console.warn(`❌ Tertiary API failed:`, tertiaryError.message);
      }

      // Final fallback: Use local data from current page (last resort)
      console.log(`🔍 Final fallback: using local paginated data`);
      const categoryItems = jewellery.filter(item => 
        item.category?.main === category && 
        item.id && 
        item.id.startsWith(categoryCode)
      );
      
      let maxNumber = 0;
      categoryItems.forEach(item => {
        if (item.id && item.id.startsWith(categoryCode)) {
          const numberPart = item.id.substring(categoryCode.length);
          const number = parseInt(numberPart, 10);
          if (!isNaN(number) && number > maxNumber) {
            maxNumber = number;
          }
        }
      });
      
      // If no items found locally, start from 1
      const nextNumber = maxNumber + 1;
      const formattedNumber = nextNumber.toString().padStart(5, '0');
      const newId = `${categoryCode}${formattedNumber}`;
      
      console.log(`⚠️ Final fallback used: Local max: ${maxNumber}, Generated: ${newId}`);
      console.log(`⚠️ Warning: This may not be accurate due to pagination. Consider implementing server-side max ID endpoint.`);
      
      return newId;
      
    } catch (error) {
      console.error('❌ Critical error in ID generation:', error);
      
      // Ultimate emergency fallback
      const categoryCode = categoryCodeMap[category];
      const emergencyId = `${categoryCode}00001`;
      console.log(`🚨 Emergency fallback: ${emergencyId}`);
      return emergencyId;
      
    } finally {
      setIsGeneratingId(false);
    }
  };

  // Device detection and responsive handling
  useEffect(() => {
    const checkDevice = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      
      if (mobile && gridCols > 2) {
        setGridCols(2);
      } else if (!mobile && gridCols < 2) {
        setGridCols(4);
      }
    };

    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, [gridCols]);

  // Enhanced grid cycling function with device-aware options
  const cycleGrid = () => {
    setGridCols(prev => {
      if (isMobile) {
        return prev === 1 ? 2 : 1;
      } else {
        if (prev === 2) return 3;
        if (prev === 3) return 4;
        if (prev === 4) return 6;
        return 2;
      }
    });
  };

  // FIXED: Get responsive grid classes - Fixed mobile 3-column issue
  const getGridClasses = () => {
    if (isMobile) {
      switch (gridCols) {
        case 1: return 'grid grid-cols-1';
        case 2: return 'grid grid-cols-2';
        default: return 'grid grid-cols-2';
      }
    } else {
      switch (gridCols) {
        case 2: return 'grid grid-cols-2 lg:grid-cols-2';
        case 3: return 'grid grid-cols-2 lg:grid-cols-3';
        case 4: return 'grid grid-cols-2 lg:grid-cols-4';
        case 6: return 'grid grid-cols-3 lg:grid-cols-6';
        default: return 'grid grid-cols-2 lg:grid-cols-4';
      }
    }
  };

  // Get responsive text size classes
  const getTextSizeClasses = () => {
    if (isMobile) {
      return gridCols === 1
        ? { title: 'text-lg', detail: 'text-sm' }
        : { title: 'text-sm', detail: 'text-xs' };
    } else {
      switch (gridCols) {
        case 2: return { title: 'text-lg', detail: 'text-base' };
        case 3: return { title: 'text-base', detail: 'text-sm' };
        case 4: return { title: 'text-sm', detail: 'text-xs' };
        case 6: return { title: 'text-xs', detail: 'text-xs' };
        default: return { title: 'text-sm', detail: 'text-xs' };
      }
    }
  };

  // Enhanced fetchJewellery - matching UserCatalogue implementation
  const fetchJewellery = useCallback(async () => {
    setLoading(true);
    setIsDataFetched(false);
    try {
      const params = new URLSearchParams();
      
      // Always add basic pagination params
      params.append('page', currentPage.toString());
      params.append('pageSize', itemsPerPage.toString());
      
      // Add sort parameters
      if (sortByDate) {
        params.append('sortByDate', sortByDate);
      } else {
        params.append('sortField', sortField || 'clickCount');
        params.append('sortOrder', sortOrder || 'desc');
      }

      // Add filters only if they have valid values
      if (selectedCategory.length > 0 && !selectedCategory.includes('All Jewellery')) {
        params.append('catagories', selectedCategory.join(','));
      }
      
      if (selectedSubCategory && selectedSubCategory.trim() !== '') {
        params.append('subCategory', selectedSubCategory);
      }
      
      if (selectedType && selectedType !== '' && selectedType !== 'All') {
        params.append('type', selectedType);
      }
      
      if (selectedGender && selectedGender !== '' && selectedGender !== 'All') {
        params.append('gender', selectedGender);
      }
      
      if (metalFilter && metalFilter !== '' && metalFilter !== 'All') {
        params.append('metal', metalFilter);
      }
      
      if (stoneFilter && stoneFilter !== '') {
        params.append('stone', stoneFilter);
      }
      
      if (designFilter && designFilter !== '') {
        params.append('design', designFilter);
      }
      
      if (weightMin > 0 || weightMax < 200) {
        params.append('weightMin', weightMin.toString());
        params.append('weightMax', weightMax.toString());
      }
      
      if (searchQuery && searchQuery.trim() !== '') {
        params.append('search', searchQuery.trim());
      }
      
      if (searchId && searchId.trim() !== '') {
        params.append('searchId', searchId.trim());
      }

      console.log('API URL:', `/api/jewellery?${params.toString()}`);
      
      const res = await axios.get(`/api/jewellery?${params.toString()}`);
      const data = res.data;

      console.log('API Response:', data);

      // Handle API response - comprehensive handling like UserCatalogue
      let items = [];
      let total = 0;
      let pages = 1;

      if (data) {
        if (Array.isArray(data)) {
          items = data;
          total = data.length;
          pages = Math.ceil(total / itemsPerPage);
        } else if (data.items && Array.isArray(data.items)) {
          items = data.items;
          total = data.totalItems || data.total || data.count || 0;
          pages = data.totalPages || Math.ceil(total / itemsPerPage);
        } else if (data.data && Array.isArray(data.data)) {
          items = data.data;
          total = data.totalItems || data.total || data.count || data.data.length;
          pages = data.totalPages || Math.ceil(total / itemsPerPage);
        } else if (data.jewellery && Array.isArray(data.jewellery)) {
          items = data.jewellery;
          total = data.totalItems || data.total || data.count || data.jewellery.length;
          pages = data.totalPages || Math.ceil(total / itemsPerPage);
        } else if (data.pagination && data.items) {
           items = data.items;
           total = data.pagination.totalCount;
           pages = data.pagination.totalPages;
        }
      }

      if (items.length > 0) {
        setJewellery(items);
        setTotalItems(total);
        setTotalPages(pages);
      } else {
        // If API returns no items, clear the state
        setJewellery([]);
        setTotalItems(0);
        setTotalPages(1);
      }

    } catch (error) {
      console.error('Failed to load jewellery:', error);
      // In case of an error, reset to an empty state
      setJewellery([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
      setIsDataFetched(true);
    }
  }, [
    currentPage,
    itemsPerPage,
    sortField,
    sortOrder,
    sortByDate,
    selectedCategory,
    selectedSubCategory,
    selectedType,
    selectedGender,
    metalFilter,
    stoneFilter,
    designFilter,
    weightMin,
    weightMax,
    searchQuery,
    searchId,
  ]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedSubCategory, selectedType, selectedGender, metalFilter, stoneFilter, designFilter, weightMin, weightMax, searchQuery, searchId, sortField, sortOrder, sortByDate]);

  useEffect(() => {
    fetchJewellery();
  }, [fetchJewellery]);

  // Enhanced item click handler with index tracking
  const handleItemClick = async (item, index) => {
    setSelectedItem(item);
    setSelectedItemIndex(index);
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.patch(`/api/jewellery/${item._id}/click`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setJewellery(prev => prev.map(jewel => 
        jewel._id === item._id 
          ? { ...jewel, clickCount: response.data.clickCount || (jewel.clickCount || 0) + 1 }
          : jewel
      ));
    } catch (error) {
      console.error('Failed to update popularity:', error);
      setJewellery(prev => prev.map(jewel => 
        jewel._id === item._id 
          ? { ...jewel, clickCount: (jewel.clickCount || 0) + 1 }
          : jewel
      ));
    }
  };

  // Navigation functions for item details modal
  const navigateToItem = (direction) => {
    let newIndex = selectedItemIndex;
    
    if (direction === 'next') {
      newIndex = selectedItemIndex + 1;
      if (newIndex >= jewellery.length) {
        newIndex = 0;
      }
    } else if (direction === 'prev') {
      newIndex = selectedItemIndex - 1;
      if (newIndex < 0) {
        newIndex = jewellery.length - 1;
      }
    }
    
    if (newIndex !== selectedItemIndex && jewellery[newIndex]) {
      setSelectedItem(jewellery[newIndex]);
      setSelectedItemIndex(newIndex);
      handleItemClick(jewellery[newIndex], newIndex);
    }
  };

  // Touch event handlers for swipe detection
  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;
    
    if (isLeftSwipe) {
      navigateToItem('next');
    } else if (isRightSwipe) {
      navigateToItem('prev');
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!selectedItem) return;
      
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateToItem('prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateToItem('next');
      } else if (e.key === 'Escape') {
        setSelectedItem(null);
        setSelectedItemIndex(-1);
      }
    };

    if (selectedItem) {
      document.addEventListener('keydown', handleKeyPress);
      return () => document.removeEventListener('keydown', handleKeyPress);
    }
  }, [selectedItem, selectedItemIndex, jewellery]);

  const isOverlayOpen = selectedItem || modalMedia.length > 0 || showFilterPanel || showSortPanel || showSearch;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    if (isOverlayOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px';
    } else {
      document.body.style.overflow = previousOverflow || '';
      document.body.style.paddingRight = previousPaddingRight || '';
    }

    return () => {
      document.body.style.overflow = previousOverflow || '';
      document.body.style.paddingRight = previousPaddingRight || '';
    };
  }, [isOverlayOpen]);

  // Helper functions for media handling
  // ================= MEDIA HELPERS (S3 READY + BACKWARD COMPATIBLE) =================

// Returns all images (supports legacy `image` field)
// ================= MEDIA HELPERS (URL-FIRST, NO LEGACY) =================

// ✅ Returns ONLY URL-based images (NO fallback to old `image`)
const getItemImages = (item) => {
  if (!item) return [];

  if (Array.isArray(item.images) && item.images.length > 0) {
    return item.images.filter(
      (url) => typeof url === 'string' && url.trim() !== ''
    );
  }

  return [];
};

// ✅ Returns videos (URL-based)
const getItemVideos = (item) => {
  if (!item) return [];

  if (Array.isArray(item.videos) && item.videos.length > 0) {
    return item.videos.filter(
      (url) => typeof url === 'string' && url.trim() !== ''
    );
  }

  return [];
};

// ✅ Always returns a valid image (or placeholder)
const getMainImage = (item) => {
  const images = getItemImages(item);
  return images.length > 0 ? images[0] : '/no-image.png';
};

// ✅ Combined media list for modal/gallery
const getItemMedia = (item) => {
  if (!item) return [];

  const media = [];

  getItemImages(item).forEach((url) => {
    media.push({ type: 'image', src: url });
  });

  getItemVideos(item).forEach((url) => {
    media.push({ type: 'video', src: url });
  });

  return media;
};

  // Fixed pagination handlers
  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  };

  // Generate pagination range
  const getPaginationRange = () => {
    const range = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        range.push(i);
      }
    } else {
      let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
      let end = Math.min(totalPages, start + maxVisible - 1);
      
      if (end - start + 1 < maxVisible) {
        start = Math.max(1, end - maxVisible + 1);
      }
      
      for (let i = start; i <= end; i++) {
        range.push(i);
      }
    }
    
    return range;
  };

  const getAllcatagories = () => {
    return catagories;
  };

  const toggleCategory = (category) => {
    setSelectedCategory((previous) =>
      previous.length === 1 && previous[0] === category ? [] : [category]
    );
    setSelectedSubCategory('');
  };

  const getAllSubcatagories = () => {
    const subcatagories = jewellery
      .map(item => item.category?.sub)
      .filter(sub => sub && sub.trim() !== '')
      .filter((sub, index, arr) => arr.indexOf(sub) === index);
    
    return subcatagories.sort();
  };

  const getFilteredSubcatagories = () => {
    if (selectedCategory.length === 0) {
      return getAllSubcatagories();
    }
    
    const filteredSubcatagories = jewellery
      .filter(item => selectedCategory.includes(item.category?.main))
      .map(item => item.category?.sub)
      .filter(sub => sub && sub.trim() !== '')
      .filter((sub, index, arr) => arr.indexOf(sub) === index);
    
    return filteredSubcatagories.sort();
  };

  const getSubCategoriesForMainCategory = (mainCategory) => {
    if (!mainCategory) return [];
    return jewellery
      .filter(item => item.category?.main === mainCategory)
      .map(item => item.category?.sub)
      .filter(sub => sub && sub.trim() !== '')
      .filter((sub, index, arr) => arr.indexOf(sub) === index)
      .sort();
  };

  const clearAllFilters = () => {
    setSelectedCategory([]);
    setSelectedSubCategory('');
    setSelectedType('');
    setSelectedGender('');
    setStoneFilter('');
    setMetalFilter('');
    setDesignFilter('');
    setWeightMin(0);
    setWeightMax(200);
    setSearchQuery('');
    setSearchId('');
    setCurrentPage(1);
  };

  const clearAllSorts = () => {
    setSortField('');
    setSortOrder('desc');
    setSortByDate('');
    setCurrentPage(1);
  };

  const getActiveSortDescription = () => {
    if (sortByDate === 'newest') return 'Date: Newest First';
    if (sortByDate === 'oldest') return 'Date: Oldest First';
    if (sortField === 'weight' && sortOrder === 'asc') return 'Weight: Low to High';
    if (sortField === 'weight' && sortOrder === 'desc') return 'Weight: High to Low';
    if (sortField === 'clickCount' && sortOrder === 'desc') return 'Most Popular First';
    if (sortField === 'clickCount' && sortOrder === 'asc') return 'Least Popular First';
    return 'Most Popular First';
  };

  const shareOnWhatsApp = () => {
    if (!selectedItem) return;

    const mainImage = getMainImage(selectedItem);
    const imageUrl = mainImage || '';
    const websiteUrl = 'https://jewellery-catelogue.onrender.com/';

    const message =
      `*${selectedItem.name}*\n\n` +
      `*ID:* ${selectedItem.id}\n` +
      `*Category:* ${selectedItem.category?.main}${selectedItem.category?.sub ? ` - ${selectedItem.category.sub}` : ''}\n` +
      `*Type:* ${selectedItem.type}\n` +
      `*Gender:* ${selectedItem.gender}\n` +
      `*Purity:* ${selectedItem.carat || 'N/A'}\n` +
      `*Weight:* ${selectedItem.weight}g\n` +
      `*Stone Weight:* ${selectedItem.stoneWeight || 'N/A'}g\n` +
      `*Design:* ${selectedItem.isOurDesign === false ? 'Others' : 'In House'}\n\n` +
      (imageUrl ? `📸 Image: ${imageUrl}\n\n` : '') +
      `✨ *More designs available*\n` +
      `👉 ${websiteUrl}`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const enquireOnWhatsApp = () => {
    if (!selectedItem) return;

    const mainImage = getMainImage(selectedItem);
    const imageUrl = mainImage || '';
    const businessNumber = '918088305913';
    const websiteUrl = 'https://jewellery-catelogue.onrender.com/';

    const message =
      `👋 *Enquiry for Jewellery*\n\n` +
      `*${selectedItem.name}*\n\n` +
      `*ID:* ${selectedItem.id}\n` +
      `*Category:* ${selectedItem.category?.main}${selectedItem.category?.sub ? ` - ${selectedItem.category.sub}` : ''}\n` +
      `*Type:* ${selectedItem.type}\n` +
      `*Gender:* ${selectedItem.gender}\n` +
      `*Purity:* ${selectedItem.carat || 'N/A'}\n` +
      `*Weight:* ${selectedItem.weight}g\n` +
      `*Stone Weight:* ${selectedItem.stoneWeight || 'N/A'}g\n` +
      `*Design:* ${selectedItem.isOurDesign === false ? 'Others' : 'In House'}\n\n` +
      (imageUrl ? `📸 Image: ${imageUrl}\n\n` : '') +
      `🔗 Catalogue: ${websiteUrl}\n\n` +
      `Please share price and availability.`;

    const whatsappUrl = `https://wa.me/${businessNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const openMediaModal = (media, startIndex = 0) => {
    setModalMedia(media);
    setCurrentMediaIndex(startIndex);
  };

  const closeMediaModal = () => {
    setModalMedia([]);
    setCurrentMediaIndex(0);
  };

  const navigateMedia = (direction) => {
    if (direction === 'next') {
      setCurrentMediaIndex(prev => (prev + 1) % modalMedia.length);
    } else {
      setCurrentMediaIndex(prev => (prev - 1 + modalMedia.length) % modalMedia.length);
    }
  };

  // Get grid icon based on current state - matching UserCatalogue
  const getGridIcon = () => {
    if (isMobile) {
      switch (gridCols) {
        case 1:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          );
        case 2:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7" />
            </svg>
          );
        case 3:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h4M4 12h4M4 18h4M10 6h4M10 12h4M10 18h4M16 6h4M16 12h4M16 18h4" />
            </svg>
          );
        default:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7" />
            </svg>
          );
      }
    } else {
      switch (gridCols) {
        case 2:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7" />
            </svg>
          );
        case 3:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h4M4 12h4M4 18h4M10 6h4M10 12h4M10 18h4M16 6h4M16 12h4M16 18h4" />
            </svg>
          );
        case 4:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="3" y="3" width="4" height="4" />
              <rect x="10" y="3" width="4" height="4" />
              <rect x="17" y="3" width="4" height="4" />
              <rect x="3" y="10" width="4" height="4" />
              <rect x="10" y="10" width="4" height="4" />
              <rect x="17" y="10" width="4" height="4" />
              <rect x="3" y="17" width="4" height="4" />
              <rect x="10" y="17" width="4" height="4" />
              <rect x="17" y="17" width="4" height="4" />
            </svg>
          );
        case 6:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="2" y="3" width="3" height="3" />
              <rect x="6" y="3" width="3" height="3" />
              <rect x="10" y="3" width="3" height="3" />
              <rect x="14" y="3" width="3" height="3" />
              <rect x="18" y="3" width="3" height="3" />
              <rect x="2" y="10" width="3" height="3" />
              <rect x="6" y="10" width="3" height="3" />
              <rect x="10" y="10" width="3" height="3" />
              <rect x="14" y="10" width="3" height="3" />
              <rect x="18" y="10" width="3" height="3" />
              <rect x="2" y="17" width="3" height="3" />
              <rect x="6" y="17" width="3" height="3" />
              <rect x="10" y="17" width="3" height="3" />
              <rect x="14" y="17" width="3" height="3" />
              <rect x="18" y="17" width="3" height="3" />
            </svg>
          );
        default:
          return (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="3" y="3" width="4" height="4" />
              <rect x="10" y="3" width="4" height="4" />
              <rect x="17" y="3" width="4" height="4" />
              <rect x="3" y="10" width="4" height="4" />
              <rect x="10" y="10" width="4" height="4" />
              <rect x="17" y="10" width="4" height="4" />
              <rect x="3" y="17" width="4" height="4" />
              <rect x="10" y="17" width="4" height="4" />
              <rect x="17" y="17" width="4" height="4" />
            </svg>
          );
      }
    }
  };

  // Enhanced form handling functions with fixed automatic ID generation
  const handleFormChange = async (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'categories') {
      const updatedItem = {
        ...newItem,
        category: { ...newItem.category, main: value, sub: '' },
      };
      
      setNewItem(updatedItem);
      
      if (value !== 'Custom') {
        setCustomCategory('');
        
        // Generate automatic ID when category is selected (only for new items, not editing)
        if (!isEditing && value && categoryCodeMap[value]) {
          console.log(`Category changed to: ${value}, generating ID...`);
          const generatedId = await generateNextId(value);
          if (generatedId) {
            console.log(`Generated ID: ${generatedId}`);
            setNewItem(prev => ({
              ...prev,
              id: generatedId,
              category: { ...prev.category, main: value, sub: '' }
            }));
          }
        }
      }
    } else if (name === 'subCategory') {
      setNewItem((prev) => ({
        ...prev,
        category: { ...prev.category, sub: value },
      }));
    } else if (type === 'checkbox') {
      setNewItem((prev) => ({ ...prev, [name]: checked }));
    } else {
      setNewItem((prev) => ({ ...prev, [name]: value }));
    }
  };

  // ================= IMAGE URL HANDLERS =================

const addImageUrl = (url) => {
  if (!url || !url.trim()) return;

  if (imageUrls.length >= 10) {
    alert('Maximum 10 images allowed per item');
    return;
  }

  setImageUrls((prev) => [...prev, url.trim()]);
};

const removeImageUrl = (index) => {
  setImageUrls((prev) => prev.filter((_, i) => i !== index));
};


// ================= VIDEO URL HANDLERS =================

const addVideoUrl = (url) => {
  if (!url || !url.trim()) return;

  if (videoUrls.length >= 5) {
    alert('Maximum 5 videos allowed per item');
    return;
  }

  setVideoUrls((prev) => [...prev, url.trim()]);
};

const removeVideoUrl = (index) => {
  setVideoUrls((prev) => prev.filter((_, i) => i !== index));
};


  // ================= ADD ITEM =================
const handleAddItem = async (e) => {
  e.preventDefault();

  if (
    !newItem.id ||
    !newItem.name ||
    !newItem.category?.main ||
    !newItem.weight ||
    !newItem.metal ||
    !newItem.carat
  ) {
    alert('All required fields must be filled.');
    return;
  }

  if (imageUrls.length === 0 && videoUrls.length === 0) {
    alert('Please add at least one image or video URL.');
    return;
  }

  try {
    const payload = {
      id: newItem.id.trim(),
      name: newItem.name.trim(),
      category: {
        main:
          newItem.category.main === 'Custom'
            ? customCategory.trim()
            : newItem.category.main.trim(),
        sub: newItem.category.sub || '',
      },
      weight: Number(newItem.weight),
      metal: newItem.metal,
      carat: Number(newItem.carat),
      gender: newItem.gender || 'Unisex',
      stoneWeight: newItem.stoneWeight || null,
      type: newItem.type || 'normal',
      orderNo: newItem.orderNo || null,
      isOurDesign: newItem.isOurDesign !== false,
      images: imageUrls,
      videos: videoUrls,
      image: imageUrls[0] || null,
      clickCount: 0,
    };

    const token = localStorage.getItem('token');

    await axios.post('/api/jewellery', payload, {
      headers: { Authorization: `Bearer ${token}` },
    });

    fetchJewellery();
    setNewItem({});
    setImageUrls([]);
    setVideoUrls([]);
    setCustomCategory('');
    setShowForm(false);
    setIsEditing(false);

    alert('Item added successfully!');
  } catch (error) {
    console.error(error);
    alert(error.response?.data?.message || 'Error adding item');
  }
};



// ================= EDIT ITEM =================
const handleEdit = (item) => {
  const normalizeSelectValue = (value) => String(value ?? '').trim().toLowerCase();
  setNewItem({
    ...item,
    type: normalizeSelectValue(item.type),
    metal: normalizeSelectValue(item.metal),
    carat: item.carat === null || item.carat === undefined ? '' : String(item.carat),
    gender: item.gender || 'Unisex',
  });
  setShowForm(true);
  setIsEditing(true);
  setSelectedItem(null);

  // ✅ FIX: support BOTH old `image` and new `images[]`
  setImageUrls(
    Array.isArray(item.images) && item.images.length > 0
      ? item.images
      : item.image
      ? [item.image]
      : []
  );

  // videos safe
  setVideoUrls(Array.isArray(item.videos) ? item.videos : []);

  // Handle custom category safely
  if (item.category?.main && !catagories.includes(item.category.main)) {
    setCustomCategory(item.category?.main || '');
    setNewItem((prev) => ({
      ...prev,
      category: { ...prev.category, main: 'Custom' },
    }));
  } else {
    setCustomCategory('');
  }
};




// ================= UPDATE ITEM =================
const handleUpdateItem = async (e) => {
  e.preventDefault();

  try {
    // 🔒 SAFETY: preserve existing images/videos if user didn't change them
    const finalImages =
      imageUrls.length > 0
        ? imageUrls
        : Array.isArray(newItem.images)
        ? newItem.images
        : newItem.image
        ? [newItem.image]
        : [];

    const finalVideos =
      videoUrls.length > 0
        ? videoUrls
        : Array.isArray(newItem.videos)
        ? newItem.videos
        : [];

    const payload = {
      id: newItem.id.trim(),
      name: newItem.name.trim(),
      category: {
        main:
          newItem.category?.main === 'Custom'
            ? customCategory.trim()
            : newItem.category?.main?.trim(),
        sub: newItem.category?.sub || '',
      },
      weight: Number(newItem.weight),
      metal: newItem.metal,
      carat: Number(newItem.carat),
      gender: newItem.gender || 'Unisex',
      stoneWeight: newItem.stoneWeight || null,
      type: newItem.type || 'normal',
      orderNo: newItem.orderNo || null,
      isOurDesign: newItem.isOurDesign !== false,

      // ✅ FIXED MEDIA
      images: finalImages,
      videos: finalVideos,

      // backward compatibility
      image: finalImages[0] || null,

      updatedAt: new Date(),
    };

    const token = localStorage.getItem('token');

    await axios.put(`/api/jewellery/${newItem._id}`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    });

    fetchJewellery();
    setIsEditing(false);
    setNewItem({});
    setImageUrls([]);
    setVideoUrls([]);
    setCustomCategory('');
    setShowForm(false);

    alert('Item updated successfully!');
  } catch (error) {
    console.error(error);
    alert(error.response?.data?.message || 'Error updating item');
  }
};


const handleDelete = async (id) => {
  if (!id) return;

  const confirmDelete = window.confirm(
    'Are you sure you want to delete this item?\nThis action cannot be undone.'
  );

  if (!confirmDelete) return;

  try {
    const token = localStorage.getItem('token');

    await axios.delete(`/api/jewellery/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    setSelectedItem(null);
    fetchJewellery();

    alert('Item deleted successfully!');
  } catch (error) {
    console.error('Error deleting item:', error);
    alert(error.response?.data?.message || 'Error deleting item.');
  }
};



  const textSizes = getTextSizeClasses();

  return (
    <div style={{ backgroundColor: '#fff8e6' }} className="min-h-screen text-[#2e2e2e]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
        .brand-font { font-family: 'Playfair Display', serif; }
        .smooth-transition { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .hover-scale:hover { transform: scale(1.02); }
        .glass-effect { backdrop-filter: blur(12px); background: rgba(255, 255, 255, 0.95); }
        .gradient-gold { background: linear-gradient(135deg, #efb20c 0%, #fae382 100%); }
        .shadow-soft { box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
        .fade-in { animation: catalogueFadeIn 0.4s ease-out; }
        @keyframes catalogueFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      {/* Header with Logo and Company Name */}
      <div className="sticky top-0 left-0 w-full z-[90] shadow-xl p-4 bg-[#f9faf7] text-[#2e2e2e]">
        <div className="flex items-center gap-4 justify-center sm:justify-start max-w-7xl mx-auto">
          <div className="relative">
            <img
              src="https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/desings/logo.png"
              alt="Logo"
              loading="lazy"
              className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-full border-4 border-white shadow-2xl smooth-transition hover-scale"
            />
          </div>
          <div className="text-center sm:text-left">
            <h1 style={{ color: '#2e2e2e' }} className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black tracking-wide brand-font drop-shadow-sm">
              VIMALESHWARA JEWELLERS
            </h1>
            <p style={{ color: '#7f1a2b' }} className="text-xs sm:text-sm font-semibold tracking-wider">Premium Jewellery Collection</p>
          </div>
        </div>
      </div>

      {/* Combined Search, Filter, Sort Controls */}
      <div className="glass-effect sticky top-[72px] sm:top-[96px] left-0 w-full z-[85] shadow-lg p-3 border-b border-[#efb20c]">
        <div className="relative w-full max-w-7xl mx-auto">
          {/* Category carousel, matching the customer catalogue */}
          <div className="category-scroll overflow-x-auto no-scrollbar sm:no-scrollbar mb-3 pb-2">
            <div className="flex gap-4 px-1 sm:justify-center min-w-max pb-2">
              {catagories.map((category) => {
                const imageSrc = CATEGORY_IMAGES[category] || 'https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/categories/default.jpg';
                const isActive = selectedCategory.length === 1 && selectedCategory[0] === category;

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className="flex flex-col items-center min-w-[70px] focus:outline-none"
                    aria-pressed={isActive}
                  >
                    <span className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden transition-all duration-200 ${isActive ? 'border-4 border-amber-500 shadow-lg scale-105' : 'border-2 border-gray-300'}`}>
                      <img src={imageSrc} alt={category} loading="lazy" className="w-full h-full object-cover bg-gray-100" />
                    </span>
                    <span className={`mt-1.5 text-xs sm:text-sm font-semibold ${isActive ? 'text-amber-600' : 'text-gray-700'}`}>
                      {category}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {/* Filter and Sort Controls Row */}
          <div className="flex items-center justify-center gap-2 mb-2 border rounded-xl px-3 py-2 bg-white shadow-sm flex-wrap">
            {/* Filter By Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowFilterPanel(!showFilterPanel);
                  setShowSortPanel(false);
                  setShowSearch(false);
                }}
                className="px-4 py-1.5 rounded-full border text-sm border-[#7f1a2b] text-[#7f1a2b] hover:bg-rose-50 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span className="text-sm sm:text-base">Filter</span>
                <svg className={`w-3 h-3 sm:w-4 sm:h-4 transform transition-transform duration-300 ${showFilterPanel ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Filter Dropdown Panel */}
              {showFilterPanel && (
                <div className="fixed sm:absolute top-16 sm:top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 w-[92vw] sm:w-96 bg-white border border-gray-300 rounded-xl shadow-lg z-[90]">
                  <div className="max-h-[75vh] sm:max-h-[70vh] overflow-y-auto p-4 pb-8">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-semibold text-gray-700">Filters</span>
                      <button onClick={() => setShowFilterPanel(false)} className="w-7 h-7 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-800 smooth-transition" aria-label="Close filters">✕</button>
                    </div>
                    <button onClick={clearAllFilters} className="w-full mb-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 smooth-transition">Clear Filters</button>
                    <div className="space-y-4">
                    
                    {/* Category Multi-Select */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Categories</label>
                      <div className="max-h-32 overflow-y-auto border border-gray-300 rounded-lg p-2 bg-gray-50">
                        {getAllcatagories().map((cat) => (
                          <label key={cat} className="flex items-center gap-2 text-sm p-1 hover:bg-amber-50 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              value={cat}
                              checked={selectedCategory.includes(cat)}
                              onChange={(e) => {
                                const value = e.target.value;
                                setSelectedCategory((prev) =>
                                  e.target.checked
                                    ? [...prev, value]
                                    : prev.filter((v) => v !== value)
                                );
                                if (!e.target.checked) {
                                  setSelectedSubCategory('');
                                }
                              }}
                              className="w-4 h-4 accent-amber-600"
                            />
                            {cat}
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Sub-Category */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Sub-Category</label>
                      <select
                        value={selectedSubCategory}
                        onChange={(e) => setSelectedSubCategory(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        <option value="">All Sub-Categories</option>
                        {getFilteredSubcatagories().map((subCat) => (
                          <option key={subCat} value={subCat}>{subCat}</option>
                        ))}
                      </select>
                    </div>

                    {/* Type */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Occasion</label>
                      <select
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        {types.map((typeOpt, i) => (
                          <option key={i} value={typeOpt === 'All' ? '' : typeOpt}>
                            {typeOpt === 'All' ? 'All Types' : typeOpt[0].toUpperCase() + typeOpt.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Gender */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Gender</label>
                      <select
                        value={selectedGender}
                        onChange={(e) => setSelectedGender(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        {genders.map((gender, idx) => (
                          <option key={idx} value={gender === 'All' ? '' : gender}>
                            {gender}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Metal */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Metal</label>
                      <select
                        value={metalFilter}
                        onChange={(e) => setMetalFilter(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        {metals.map((metal, idx) => (
                          <option key={idx} value={metal === 'All' ? '' : metal}>
                            {metal === 'All' ? 'All Metals' : metal[0].toUpperCase() + metal.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Stone */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Stone</label>
                      <select
                        value={stoneFilter}
                        onChange={(e) => setStoneFilter(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        <option value="">All Stones</option>
                        <option value="with">With Stone</option>
                        <option value="without">Without Stone</option>
                      </select>
                    </div>

                    {/* Design */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Design</label>
                      <select
                        value={designFilter}
                        onChange={(e) => setDesignFilter(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                      >
                        <option value="">All Designs</option>
                        <option value="our">In House</option>
                        <option value="Others">Others Design</option>
                      </select>
                    </div>

                    {/* WEIGHT RANGE */}
                    <div>
                      <label className="block font-semibold text-gray-700 mb-2">Weight (grams)</label>

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="number"
                          min="0"
                          max={weightMax - 1}
                          value={weightMin}
                          onChange={(e) =>
                            setWeightMin(Math.max(0, Math.min(Number(e.target.value), weightMax - 1)))
                          }
                          className="p-2 text-sm border border-gray-300 rounded-lg text-center"
                          placeholder="Min"
                        />

                        <input
                          type="number"
                          min={weightMin + 1}
                          max="200"
                          value={weightMax}
                          onChange={(e) =>
                            setWeightMax(Math.max(weightMin + 1, Math.min(200, Number(e.target.value))))
                          }
                          className="p-2 text-sm border border-gray-300 rounded-lg text-center"
                          placeholder="Max"
                        />
                      </div>

                      <p className="mt-2 text-xs text-center text-gray-500">
                        {weightMin}g – {weightMax}g
                      </p>
                    </div>

                    {/* SEARCH BY ID */}
                    <div>
                      <label className="block text-sm font-semibold mb-1 text-gray-700">Search by ID</label>
                      <input
                        type="text"
                        value={searchId}
                        onChange={(e) => setSearchId(e.target.value)}
                        placeholder="Exact ID"
                        className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
                      />
                    </div>

                    {/* CLEAR FILTERS - at bottom */}
                    <button
                      onClick={clearAllFilters}
                      className="w-full px-4 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:border-amber-500 hover:bg-amber-50 transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Clear All Filters
                    </button>
                  </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sort By Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowSortPanel(!showSortPanel);
                  setShowFilterPanel(false);
                  setShowSearch(false);
                }}
                className="px-4 py-1.5 rounded-full border text-sm border-amber-500 text-amber-600 hover:bg-amber-50 transition-colors flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                  />
                </svg>
                <span className="text-sm sm:text-base">Sort</span>
                <svg
                  className={`w-3 h-3 sm:w-4 sm:h-4 transform transition-transform duration-300 ${
                    showSortPanel ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Sort Dropdown Panel */}
              {showSortPanel && (
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0 w-[90vw] sm:w-80 bg-white border border-gray-300 rounded-xl shadow-lg p-4 max-h-[70vh] overflow-y-auto z-[90]">
                  <div className="space-y-4">

                    {/* ACTIVE SORT INFO */}
                    <p className="text-center text-sm font-semibold text-gray-700">
                      {getActiveSortDescription()}
                    </p>

                    {/* SORT BY DATE */}
                    <div>
                      <p className="text-sm font-semibold mb-2 text-gray-700">
                        Sort by Date
                      </p>

                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSortByDate('newest');
                            setSortField('');
                          }}
                          className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
                            ${
                              sortByDate === 'newest'
                                ? 'border-amber-500 text-amber-600 font-semibold'
                                : 'border-gray-300 text-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          Newest
                        </button>

                        <button
                          onClick={() => {
                            setSortByDate('oldest');
                            setSortField('');
                          }}
                          className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
                            ${
                              sortByDate === 'oldest'
                                ? 'border-amber-500 text-amber-600 font-semibold'
                                : 'border-gray-300 text-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          Oldest
                        </button>
                      </div>
                    </div>

                    {/* SORT BY WEIGHT */}
                    <div>
                      <p className="text-sm font-semibold mb-2 text-gray-700">
                        Sort by Weight
                      </p>

                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSortField('weight');
                            setSortOrder('desc');
                            setSortByDate('');
                          }}
                          className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
                            ${
                              sortField === 'weight' && sortOrder === 'desc'
                                ? 'border-amber-500 text-amber-600 font-semibold'
                                : 'border-gray-300 text-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          High → Low
                        </button>

                        <button
                          onClick={() => {
                            setSortField('weight');
                            setSortOrder('asc');
                            setSortByDate('');
                          }}
                          className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
                            ${
                              sortField === 'weight' && sortOrder === 'asc'
                                ? 'border-amber-500 text-amber-600 font-semibold'
                                : 'border-gray-300 text-gray-600 hover:border-gray-400'
                            }
                          `}
                        >
                          Low → High
                        </button>
                      </div>
                    </div>

                    {/* RESET */}
                    <button
                      onClick={clearAllSorts}
                      className="
                        w-full text-sm py-2 rounded-lg
                        border border-gray-300
                        text-gray-600
                        hover:border-gray-400
                        smooth-transition
                      "
                    >
                      Reset Sort
                    </button>

                  </div>
                </div>
              )}
            </div>

            {/* Add Item Button (Admin Only) */}
{isAdmin && (
  <button
    onClick={() => {
      setShowForm(true);
      setNewItem({});
      setImageUrls([]);   // ✅ reset image URLs
      setVideoUrls([]);   // ✅ reset video URLs
      setIsEditing(false);
      setCustomCategory('');
    }}
    className="px-4 py-1.5 rounded-full border border-emerald-600 text-emerald-700 text-sm font-semibold hover:bg-emerald-50 transition-colors flex items-center gap-2"
  >
    <svg
      className="w-4 h-4 sm:w-5 sm:h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
      />
    </svg>
    <span className="text-sm sm:text-base">Add Item</span>
  </button>
)}

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/catalogue/bulk-edit')}
                className="px-4 py-1.5 rounded-full border border-violet-600 text-violet-700 text-sm font-semibold hover:bg-violet-50 transition-colors"
              >
                Bulk Edit
              </button>
            )}

            {isAdmin && (
              <label className={`cursor-pointer px-4 py-1.5 rounded-full border text-sm font-semibold transition-colors ${bulkImporting ? 'border-gray-300 text-gray-400' : 'border-sky-600 text-sky-700 hover:bg-sky-50'}`}>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleBulkExcelImport}
                  disabled={bulkImporting}
                />
                {bulkImporting ? 'Importing...' : 'Bulk Add Images'}
              </label>
            )}

            <button
              type="button"
              onClick={() => {
                setShowSearch(!showSearch);
                setShowFilterPanel(false);
                setShowSortPanel(false);
              }}
              aria-label="Search jewellery"
              aria-expanded={showSearch}
              className="px-3 py-1.5 rounded-full border text-sm border-gray-300 text-gray-700 hover:border-amber-500 hover:text-amber-700 transition-colors"
            >
              🔍
            </button>

            <button
              type="button"
              onClick={cycleGrid}
              title={`Grid: ${gridCols} columns (${isMobile ? 'Mobile' : 'Desktop'})`}
              aria-label={`Change catalogue grid, currently ${gridCols} columns`}
              className="flex items-center justify-center px-3 py-2 rounded-full bg-white border border-amber-500 text-amber-600 hover:border-amber-600 smooth-transition transition-transform duration-200 active:rotate-90 active:scale-95"
            >
              {getGridIcon()}
              <span className="ml-1 text-xs font-semibold">{gridCols}</span>
            </button>

          </div>

          {showSearch && (
            <div className="absolute left-0 right-0 top-full mt-3 z-[90] fade-in">
              <div className="w-full max-w-3xl mx-auto px-3">
              <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200">
                <input
                  type="text"
                  placeholder="Search jewellery by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-full pl-12 pr-12 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-200"
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true">🔍</span>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  >
                    ✕
                  </button>
                )}
              </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for closing dropdowns */}
      {(showFilterPanel || showSortPanel || showSearch) && (
        <div 
          className="fixed inset-0 z-[70] bg-black/20" 
          onClick={() => {
            setShowFilterPanel(false);
            setShowSortPanel(false);
            setShowSearch(false);
          }}
        />
      )}

      {/* Content with proper spacing */}
      <div className="pt-4">
        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center fade-in">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-transparent mx-auto mb-4" style={{ borderColor: '#efb20c', borderTopColor: 'transparent' }}></div>
              <p className="text-lg font-semibold" style={{ color: '#7f1a2b' }}>Loading jewellery...</p>
            </div>
          </div>
        )}

        {/* Results Info */}
        {isDataFetched && totalItems > 0 && (
          <div className="px-4 sm:px-6 mb-4 fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 text-xs sm:text-sm text-gray-600 max-w-7xl mx-auto">
              <span className="font-medium">{jewellery.length} of {totalItems} items</span>
              <span className="font-medium">{totalPages > 1 ? `Page ${currentPage} / ${totalPages} • ` : ''}{getActiveSortDescription()} • Grid: {gridCols} ({isMobile ? 'Mobile' : 'Desktop'})</span>
              </div>
            </div>
        )}

        {/* Enhanced Responsive Cards Grid */}
        <div className={`gap-4 sm:gap-5 lg:gap-6 px-4 sm:px-6 pb-8 max-w-7xl mx-auto ${getGridClasses()}`}>
          {!loading && jewellery.length === 0 ? (
            <div className="col-span-full text-center py-20">
              <div className="text-6xl sm:text-8xl mb-6">💎</div>
              <p className="text-xl sm:text-2xl font-bold text-gray-600 mb-2">No jewellery items found.</p>
              <button
                onClick={clearAllFilters}
                className="gradient-gold mt-6 px-8 py-3.5 text-white font-bold rounded-xl hover:shadow-lg smooth-transition"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            jewellery.map((item, index) => {
              const itemImages = getItemImages(item);
              const itemVideos = getItemVideos(item);
              const resolvedMainImage = getMainImage(item) ||
  (item.image && typeof item.image === 'string' ? item.image : null);

              
              return (
                <div
                  key={item._id}
                  onClick={() => handleItemClick(item, index)}
                  className="bg-white p-2.5 sm:p-3 smooth-transition cursor-pointer group"
                >
                  {/* Enhanced Media Section */}
{resolvedMainImage && (
    <div className="relative mb-3">
      <div className="w-full aspect-square overflow-hidden rounded-lg bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 flex items-center justify-center shadow-sm">
        <img
          src={resolvedMainImage}
          alt={item.name}
          loading="lazy"
          className="w-full h-full object-contain smooth-transition group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/no-image.png';
          }}
        />
      </div>

    {/* Media Indicators */}
    <div className="absolute top-1 sm:top-2 left-1 sm:left-2 flex gap-1">
      {itemImages.length > 0 && (
        <div className="bg-black/60 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
          <svg className="w-2 h-2 sm:w-3 sm:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {itemImages.length}
        </div>
      )}

      {itemVideos.length > 0 && (
        <div className="bg-black/60 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
          <svg className="w-2 h-2 sm:w-3 sm:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3M9 17v-3" />
          </svg>
          {itemVideos.length}
        </div>
      )}
    </div>
                      
                      {/* Popularity badge */}
                      {item.clickCount > 0 && (
                        <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full text-xs font-bold shadow-lg">
                          🔥 {item.clickCount}
                        </div>
                      )}
                      
                      {/* Design Ownership Badge */}
                      <div className="absolute bottom-2 left-2 text-xs font-semibold tracking-wide text-white rounded px-2 py-1" style={{ background: item.isOurDesign === false ? 'rgba(127, 26, 43, 0.85)' : 'rgba(0, 0, 0, 0.6)' }}>
                        {item.isOurDesign === false ? 'Others' : 'In House'}
                      </div>
                    </div>
                  )}
                  
                  {/* Responsive Text Section */}
                  <div className="space-y-1.5">
                    <h2 className={`font-bold truncate ${textSizes.title}`} style={{ color: '#2e2e2e' }}>
                      {item.name}
                    </h2>
                    
                    <div className={`flex items-center justify-between text-gray-600 ${textSizes.detail}`}>
                      <span className="font-bold" style={{ color: '#efb20c' }}>{item.weight}g</span>
                      <span className="font-semibold truncate ml-1">{item.category?.main}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Enhanced Pagination Controls */}
        {isDataFetched && totalPages > 1 && jewellery.length > 0 && (
            <div className="px-4 sm:px-6 pb-8 mt-6 max-w-7xl mx-auto">
              <div className="border-t border-amber-200 pt-5">
              <div className="flex flex-col items-center gap-6">
                {/* Pagination Info */}
                <div className="text-center text-sm font-medium text-gray-600">
                  Page {currentPage} / {totalPages} • {jewellery.length} items shown • {totalItems} total items
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  {/* Previous Button */}
                  <button
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold smooth-transition flex items-center gap-2 ${
                      currentPage === 1
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-[#7f1a2b] text-white hover:bg-[#a52438]'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </button>

                  {/* Page Numbers */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {!getPaginationRange().includes(1) && totalPages > 5 && (
                      <>
                        <button
                          onClick={() => goToPage(1)}
                          className="w-9 h-9 rounded-lg text-sm font-semibold smooth-transition bg-white text-gray-700 border border-gray-300 hover:border-[#efb20c]"
                        >
                          1
                        </button>
                        <span className="px-2 text-gray-500">...</span>
                      </>
                    )}

                    {getPaginationRange().map((page) => (
                      <button
                        key={page}
                        onClick={() => goToPage(page)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold smooth-transition ${
                          page === currentPage
                            ? 'text-white shadow-sm'
                            : 'bg-white text-gray-700 border border-gray-300 hover:border-[#efb20c]'
                        }`}
                        style={page === currentPage ? { backgroundColor: '#efb20c' } : {}}
                      >
                        {page}
                      </button>
                    ))}

                    {!getPaginationRange().includes(totalPages) && totalPages > 5 && (
                      <>
                        <span className="px-2 text-gray-500">...</span>
                        <button
                          onClick={() => goToPage(totalPages)}
                          className="w-9 h-9 rounded-lg text-sm font-semibold smooth-transition bg-white text-gray-700 border border-gray-300 hover:border-[#efb20c]"
                        >
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Next Button */}
                  <button
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold smooth-transition flex items-center gap-2 ${
                      currentPage === totalPages
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-[#7f1a2b] text-white hover:bg-[#a52438]'
                    }`}
                  >
                    Next
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                {/* Quick Jump to Page */}
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-700">Jump to page:</span>
                  <input
                    type="number"
                    min="1"
                    max={totalPages}
                    placeholder={currentPage.toString()}
                    onChange={(e) => {
                      const page = parseInt(e.target.value);
                      if (page >= 1 && page <= totalPages) {
                        goToPage(page);
                      }
                    }}
                    className="w-20 px-2 py-1 text-center border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                  />
                  <span className="text-sm text-gray-600">of {totalPages}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Item Details Popup with Navigation and Swipe Support */}
      {selectedItem && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[95] flex items-center justify-center p-4 fade-in"
          onClick={() => {
            setSelectedItem(null);
            setSelectedItemIndex(-1);
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          style={{ overscrollBehavior: 'none' }}
        >
          <div
            className="bg-white rounded-2xl max-w-6xl w-full max-h-[88vh] overflow-hidden shadow-[0_12px_35px_rgba(0,0,0,0.22)] flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Enhanced Header with Navigation */}
            <div className="bg-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigateToItem('prev')}
                  className="px-2 py-1 rounded hover:bg-gray-100 transition text-[#7f1a2b]"
                  title="Previous Item (← or swipe right)"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <h2 className="text-base font-semibold text-[#2e2e2e] truncate max-w-md">
                  {selectedItem.name}
                </h2>
                
                <button
                  onClick={() => navigateToItem('next')}
                  className="px-2 py-1 rounded hover:bg-gray-100 transition text-[#7f1a2b]"
                  title="Next Item (→ or swipe left)"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-gray-600 text-xs font-semibold bg-gray-100 px-3 py-1 rounded-full">
                  {selectedItemIndex + 1} / {jewellery.length}
                </div>
                <button
                  onClick={() => {
                    setSelectedItem(null);
                    setSelectedItemIndex(-1);
                  }}
                  className="px-2 py-1 rounded hover:bg-gray-100 transition text-gray-800 font-bold flex-shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
              {/* Image Section */}
              <div className="lg:w-3/5 bg-gray-50 px-4 py-6 flex flex-col items-center justify-center">
                {(() => {
                  const itemMedia = getItemMedia(selectedItem);
                  const mainImage =
  getMainImage(selectedItem) ||
  (selectedItem.image && typeof selectedItem.image === 'string'
    ? selectedItem.image
    : null);

                  
                  if (!mainImage) return null;
                  
                  return (
                    <>
                      {/* Main Image */}
                      <div className="flex-1 flex items-center justify-center mb-4">
                        <img
                          src={mainImage}
                          alt={selectedItem.name}
                          loading="lazy"
                          onClick={() => openMediaModal(itemMedia, 0)}
                          className="max-h-[350px] w-auto object-contain rounded-xl bg-white shadow-sm cursor-zoom-in hover:opacity-95 transition-all duration-300"
                        />
                      </div>
                      
                      {/* Thumbnail Gallery */}
                      {itemMedia.length > 1 && (
                        <div className="flex justify-center gap-2 flex-wrap">
                          {itemMedia.slice(1, 5).map((media, index) => (
                            <div
                              key={index + 1}
                              onClick={() => openMediaModal(itemMedia, index + 1)}
                              className="w-16 h-16 rounded-lg cursor-pointer border border-amber-200 hover:border-amber-400 transition-all duration-300 overflow-hidden flex-shrink-0"
                            >
                              {media.type === 'image' ? (
                                <img
                                  src={media.src}
                                  alt={`${selectedItem.name} ${index + 2}`}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
                                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.586a1 1 0 01.707.293l.414.414c.187.187.293.442.293.707V13M15 10h-1.586a1 1 0 00-.707.293l-.414.414A1 1 0 0012 11.414V13M9 7h6m0 10v-3M9 17v-3m3-2h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01" />
                                  </svg>
                                </div>
                              )}
                            </div>
                          ))}
                          {itemMedia.length > 5 && (
                            <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-xs">
                              +{itemMedia.length - 5}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Swipe Instructions */}
                      <div className="mt-4 text-center">
                        <p className="text-xs text-gray-500">
                          Swipe left/right to navigate • Use ←/→ keys • Tap image for gallery
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Details Section */}
              <div className="lg:w-2/5 px-6 py-6 overflow-y-auto bg-[#fff8e6]">
                <div className="bg-white rounded-xl px-4 py-4 shadow-sm">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="col-span-2">
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Product ID</span>
                    <div className="text-lg font-bold text-[#7f1a2b] mt-0.5">{selectedItem.id}</div>
                  </div>
                  
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Weight</span>
                    <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.weight}g</div>
                  </div>
                  
                  {selectedItem.stoneWeight && (
                    <div>
                      <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Stone Weight</span>
                      <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.stoneWeight}g</div>
                    </div>
                  )}
                  
                  {selectedItem.carat && (
                    <div>
                      <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Carat</span>
                      <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.carat}</div>
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Metal</span>
                    <div className="text-sm font-bold text-[#7f1a2b] capitalize mt-0.5">{selectedItem.metal}</div>
                  </div>
                  
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Type</span>
                    <div className="text-sm font-bold text-[#7f1a2b] capitalize mt-0.5">{selectedItem.type}</div>
                  </div>
                  
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Gender</span>
                    <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.gender}</div>
                  </div>
                  
                  <div className="col-span-2">
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Category</span>
                    <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.category?.main}{selectedItem.category?.sub && ` - ${selectedItem.category.sub}`}</div>
                  </div>
                  
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Views</span>
                    <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.clickCount || 0}</div>
                  </div>
                  
                  <div>
                    <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Design</span>
                    <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.isOurDesign === false ? 'Others' : 'In House'}</div>
                  </div>
                  
                  {selectedItem.orderNo !== undefined && selectedItem.orderNo !== null && (
                    <div>
                      <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Order No</span>
                      <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{selectedItem.orderNo}</div>
                    </div>
                  )}
                  
                  {selectedItem.date && (
                    <div>
                      <span className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">Date</span>
                      <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">{new Date(selectedItem.date).toLocaleDateString()}</div>
                    </div>
                  )}
                </div>
                </div>

                {/* Admin Actions and WhatsApp Buttons */}
                <div className="mt-6 flex flex-col gap-3">
                  <div className="flex gap-2">
                    <button
                      onClick={enquireOnWhatsApp}
                      className="flex-1 px-4 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2 text-sm active:scale-95"
                      style={{ backgroundColor: '#7f1a2b' }}
                    >
                      💬 Enquire
                    </button>
                    <button
                      onClick={shareOnWhatsApp}
                      className="flex-1 px-4 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2 text-sm active:scale-95"
                      style={{ backgroundColor: '#7f1a2b' }}
                    >
                      🔗 Share
                    </button>
                  </div>
                  
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(selectedItem)}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-bold flex items-center justify-center gap-2 text-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(selectedItem._id)}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-300 font-bold flex items-center justify-center gap-2 text-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Media Gallery Modal */}
      {modalMedia.length > 0 && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-md z-[999] flex items-center justify-center"
          onClick={closeMediaModal}
          style={{ overscrollBehavior: 'none' }}
        >
          <div
            className="relative w-full h-full flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={closeMediaModal}
              className="absolute top-6 right-6 z-50 text-white bg-white/10 hover:bg-white/20 rounded-full p-3 backdrop-blur-sm transition-all hover:scale-110"
            >
              <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Navigation Arrows */}
            {modalMedia.length > 1 && (
              <>
                <button
                  onClick={() => navigateMedia('prev')}
                  className="absolute left-6 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 rounded-full p-4 transition hover:scale-110"
                >
                  <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => navigateMedia('next')}
                  className="absolute right-6 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 rounded-full p-4 transition hover:scale-110"
                >
                  <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* Main Media */}
            <div className="w-full h-full flex items-center justify-center">
              {modalMedia[currentMediaIndex].type === 'image' ? (
                <img
                  src={modalMedia[currentMediaIndex].src}
                  alt={`Gallery ${currentMediaIndex + 1}`}
                  loading="lazy"
                  className="max-w-full max-h-[85vh] object-contain"
                  style={{ 
                    maxWidth: 'calc(100vw - 2rem)', 
                    maxHeight: 'calc(100vh - 2rem)' 
                  }}
                />
              ) : (
                <video
                  src={modalMedia[currentMediaIndex].src}
                  controls
                  autoPlay
                  className="max-w-full max-h-[85vh] object-contain"
                  style={{ 
                    maxWidth: 'calc(100vw - 2rem)', 
                    maxHeight: 'calc(100vh - 2rem)' 
                  }}
                />
              )}
            </div>

            {/* Media Counter */}
            {modalMedia.length > 1 && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/10 text-white px-6 py-2 rounded-full text-sm">
                {currentMediaIndex + 1} / {modalMedia.length}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enhanced Add/Edit Form with Fixed Automatic ID Generation */}
      {isAdmin && showForm && (
        <div className="fixed top-0 right-0 w-full sm:w-1/2 md:w-1/3 h-full bg-gradient-to-b from-white via-amber-50 to-orange-50 z-[120] shadow-2xl overflow-y-auto p-8 border-l-4 border-amber-400">
          <button
            className="text-red-600 font-bold float-right mb-6 bg-red-100 hover:bg-red-200 px-6 py-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-110 flex items-center gap-2"
            onClick={() => {
              setShowForm(false);
              setNewItem({});
              setImageUrls([]);     // ✅ FIXED
              setVideoUrls([]);     // ✅ FIXED
              setIsEditing(false);
              setCustomCategory('');
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Go Back
          </button>
          <form
            onSubmit={isEditing ? handleUpdateItem : handleAddItem}
            className="space-y-6 mt-16"
          >
            <h2 className="text-3xl font-black text-amber-800 mb-8 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              {isEditing ? 'Edit Item' : 'Add New Jewellery'}
            </h2>
            
            {/* Auto-Generated ID Field */}
            <div className="relative">
              <input
                name="id"
                className={`w-full border-2 p-4 rounded-2xl transition-all duration-300 font-medium text-lg shadow-lg ${
                  isGeneratingId 
                    ? 'border-blue-300 bg-blue-50 focus:border-blue-500 focus:ring-4 focus:ring-blue-200' 
                    : 'border-amber-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-200'
                }`}
                placeholder="🆔 ID* (Auto-generated when category is selected)"
                value={newItem.id || ''}
                onChange={handleFormChange}
                required
                disabled={isGeneratingId}
              />
              {isGeneratingId && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                  <span className="text-sm text-blue-600 font-semibold">Generating...</span>
                </div>
              )}
              {newItem.id && !isGeneratingId && !isEditing && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </div>
            
            <input
              name="name"
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              placeholder="✨ Name*"
              value={newItem.name || ''}
              onChange={handleFormChange}
              required
            />
            
            {/* Category Selection with Auto ID Generation */}
            <div className="relative">
              <select
                name="categories"
                value={newItem.category?.main || ''}
                onChange={handleFormChange}
                className={`w-full border-2 p-4 rounded-2xl transition-all duration-300 font-medium text-lg shadow-lg ${
                  isGeneratingId 
                    ? 'border-blue-300 bg-blue-50 focus:border-blue-500 focus:ring-4 focus:ring-blue-200' 
                    : 'border-amber-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-200'
                }`}
                required
                disabled={isGeneratingId}
              >
                <option value="">🏷️ Select Main Category* (Auto-generates ID)</option>
                {catagories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} {categoryCodeMap[cat] ? `(${categoryCodeMap[cat]})` : ''}
                  </option>
                ))}
                <option value="Custom">Custom (Manual ID Required)</option>
              </select>
              {isGeneratingId && (
                <div className="absolute right-12 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                </div>
              )}
            </div>
            
            {/* ID Generation Info */}
            {newItem.category?.main && categoryCodeMap[newItem.category.main] && !isEditing && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-2xl border-2 border-green-200">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-white">
                    🆔
                  </div>
                  <div>
                    <p className="font-bold text-green-700">
                      ID Pattern: {categoryCodeMap[newItem.category.main]}00001, {categoryCodeMap[newItem.category.main]}00002...
                    </p>
                    <p className="text-sm text-green-600">
                      {newItem.id ? `Generated: ${newItem.id}` : 'Auto-generated based on latest item in this category'}
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {newItem.category?.main === 'Custom' && (
              <input
                className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
                placeholder="📝 Enter Custom Category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                required
              />
            )}
            
            {/* Enhanced Sub-Category with Existing Options */}
            {newItem.category?.main && newItem.category.main !== 'Custom' && (
              <div className="space-y-2">
                <label className="block font-bold text-amber-700 text-sm">
                  🏷️ Sub-Category (select existing or type new)
                </label>
                <select
                  name="subCategory"
                  value={newItem.category?.sub || ''}
                  onChange={handleFormChange}
                  className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
                >
                  <option value="">Select existing sub-category</option>
                  {getSubCategoriesForMainCategory(newItem.category.main).map((subCat) => (
                    <option key={subCat} value={subCat}>
                      {subCat}
                    </option>
                  ))}
                </select>
                <input
                  name="subCategory"
                  className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
                  placeholder="Or type new sub-category"
                  value={newItem.category?.sub || ''}
                  onChange={handleFormChange}
                />
              </div>
            )}
            
            <select
              name="type"
              value={newItem.type || ''}
              onChange={handleFormChange}
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              required
            >
              <option value="">✨ Select Type*</option>
              <option value="festival">💒 Festival</option>
              <option value="lightweight">🪶 Lightweight</option>
              <option value="daily wear">👕 Daily Wear</option>
              <option value="fancy">✨ Fancy</option>
              <option value="normal">⚪ Normal</option>
            </select>
            <select
              name="metal"
              value={newItem.metal || ''}
              onChange={handleFormChange}
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              required
            >
              <option value="">🥇 Select Metal*</option>
              <option value="gold">🥇 Gold</option>
              <option value="silver">🥈 Silver</option>
              <option value="diamond">💎 Diamond</option>
              <option value="platinum">⚪ Platinum</option>
              <option value="rose gold">🌹 Rose Gold</option>
            </select>
            <select
              name="carat"
              value={newItem.carat || ''}
              onChange={handleFormChange}
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              required
            >
              <option value="">💎 Select Carat*</option>
              <option value="22">22K</option>
              <option value="18">18K</option>
            </select>
            <select
              name="gender"
              value={newItem.gender || ''}
              onChange={handleFormChange}
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              required
            >
              <option value="">👤 Select Gender*</option>
              <option value="Unisex">⚪ Unisex</option>
              <option value="Women">👩 Women</option>
              <option value="Men">👨 Men</option>
            </select>
            <input
              name="stoneWeight"
              type="number"
              step="0.01"
              placeholder="💎 Stone Weight (g)"
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              value={newItem.stoneWeight || ''}
              onChange={handleFormChange}
            />
            <input
              name="weight"
              type="number"
              step="0.01"
              placeholder="⚖️ Weight (g)*"
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              value={newItem.weight || ''}
              onChange={handleFormChange}
              required
            />
            <input
              name="orderNo"
              type="number"
              placeholder="📋 Order No (optional)"
              className="w-full border-2 border-amber-300 p-4 rounded-2xl focus:border-amber-500 focus:ring-4 focus:ring-amber-200 transition-all duration-300 font-medium text-lg shadow-lg"
              value={newItem.orderNo || ''}
              onChange={handleFormChange}
            />
            
            {/* Design Ownership Checkbox */}
            <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl border-2 border-green-200">
              <input
                type="checkbox"
                name="isOurDesign"
                checked={newItem.isOurDesign !== false}
                onChange={handleFormChange}
                className="w-6 h-6 text-green-600 bg-gray-100 border-gray-300 rounded-lg focus:ring-green-500 focus:ring-2"
              />
              <label className="font-bold text-green-700 flex items-center gap-2">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-white">
                  🏪
                </div>
                In House (uncheck for Others Design)
              </label>
            </div>
            
            {/* ================= IMAGE URL INPUT ================= */}
<div className="space-y-4">
  <label className="block font-bold text-amber-700 text-lg">
    🖼 Image URLs (S3 / CDN) — Max 10*
  </label>

  <div className="flex gap-2">
    <input
      type="text"
      placeholder="Paste image URL and press Add"
      className="flex-1 border-2 border-amber-300 p-3 rounded-xl focus:border-amber-500"
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addImageUrl(e.target.value);
          e.target.value = '';
        }
      }}
    />
    <button
      type="button"
      onClick={(e) => {
        const input = e.currentTarget.previousSibling;
        addImageUrl(input.value);
        input.value = '';
      }}
      className="px-4 py-2 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600"
    >
      Add
    </button>
  </div>

  {/* ================= IMAGE PREVIEW ================= */}
{imageUrls.length > 0 && (
  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border-2 border-blue-200">
    <h4 className="font-bold text-blue-800 mb-3">
      Selected Images ({imageUrls.length})
    </h4>

    <div className="grid grid-cols-2 gap-3">
      {imageUrls.map((url, index) => (
        <div key={index} className="relative group">
          <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden border-2">
            <img
              src={url}
              alt={`Image ${index + 1}`}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={(e) => {
                // ✅ ALWAYS fallback to placeholder
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/no-image.png';
              }}
            />
          </div>

          {/* Remove Button */}
          <button
            type="button"
            onClick={() => removeImageUrl(index)}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 shadow-lg"
          >
            ✕
          </button>

          {/* Main Image Badge */}
          <div className="absolute bottom-1 left-1 bg-black/70 text-white text-xs px-2 py-1 rounded">
            {index === 0 ? 'Main' : `#${index + 1}`}
          </div>
        </div>
      ))}
    </div>
  </div>
)}
</div>

{/* ================= VIDEO URL INPUT ================= */}
<div className="space-y-4">
  <label className="block font-bold text-purple-700 text-lg">
    🎥 Video URLs (Optional — Max 5)
  </label>

  <div className="flex gap-2">
    <input
      type="text"
      placeholder="Paste video URL and press Add"
      className="flex-1 border-2 border-purple-300 p-3 rounded-xl focus:border-purple-500"
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addVideoUrl(e.target.value);
          e.target.value = '';
        }
      }}
    />
    <button
      type="button"
      onClick={(e) => {
        const input = e.currentTarget.previousSibling;
        addVideoUrl(input.value);
        input.value = '';
      }}
      className="px-4 py-2 bg-purple-500 text-white rounded-xl font-bold hover:bg-purple-600"
    >
      Add
    </button>
  </div>

  {videoUrls.length > 0 && (
    <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-2xl border-2 border-purple-200">
      <h4 className="font-bold text-purple-800 mb-3">
        Selected Videos ({videoUrls.length})
      </h4>

      <div className="space-y-2">
        {videoUrls.map((url, index) => (
          <div
            key={index}
            className="flex items-center justify-between bg-white p-3 rounded-xl border"
          >
            <span className="truncate max-w-xs text-purple-700 font-semibold">
              {url}
            </span>
            <button
              type="button"
              onClick={() => removeVideoUrl(index)}
              className="bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )}
</div>

{/* ================= SUBMIT BUTTON ================= */}
<button
  type="submit"
  disabled={isGeneratingId}
  className={`w-full font-bold py-4 rounded-2xl shadow-xl transform transition-all duration-300 flex items-center justify-center gap-3 text-lg ${
    isGeneratingId
      ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
      : 'bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 text-white hover:from-emerald-700 hover:via-green-700 hover:to-teal-700 hover:scale-105'
  }`}
>
  {isGeneratingId ? (
    <>
      <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-600 border-t-transparent"></div>
      Generating ID...
    </>
  ) : (
    <>
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      {isEditing ? 'Update Item' : 'Add Item'}
      <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
    </>
  )}
</button>

          </form> 
        </div>
      )}
    </div>
  );
}

export default JewelleryCatalogue;