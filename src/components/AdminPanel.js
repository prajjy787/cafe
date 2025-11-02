import React, { useEffect, useMemo, useState } from 'react';
import { 
  collection, 
  getDocs, 
  orderBy, 
  query, 
  updateDoc, 
  doc, 
  addDoc, 
  deleteDoc,
  serverTimestamp,
  where  // Added 'where' import
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { RiAdminFill } from "react-icons/ri";
import './AdminPanel.css';

const STATUS_OPTIONS = [
  { value: 'pending', label: '⏳ Pending', color: '#F59E0B' },
  { value: 'preparing', label: '👨‍🍳 Preparing', color: '#3B82F6' },
  { value: 'out_for_delivery', label: '🚚 Out for Delivery', color: '#8B5CF6' },
  { value: 'delivered', label: '✅ Delivered', color: '#10B981' },
  { value: 'cancelled', label: '❌ Cancelled', color: '#EF4444' }
];

const CATEGORIES = [
  { id: 'burger', name: 'Burgers', icon: '🍔', color: '#FF6B35' },
  { id: 'pizza', name: 'Pizza', icon: '🍕', color: '#F97316' },
  { id: 'drink', name: 'Drinks', icon: '🥤', color: '#4299E1' },
  { id: 'fries', name: 'Fries', icon: '🍟', color: '#F6AD55' },
  { id: 'dessert', name: 'Desserts', icon: '🍰', color: '#9F7AEA' },
  { id: 'special', name: 'Special', icon: '⭐', color: '#FBBF24' }
];

const AdminPanel = () => {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [specialDishes, setSpecialDishes] = useState([]);
  const [featuredItems, setFeaturedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(null);
  const [filter, setFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    menuItems: 0
  });

  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    image: '',
    category: 'burger',
    featured: false,
    available: true,
    imageFile: null,
    prepTime: '15-20'
  });

  // Filter data based on search and filters
  const filteredOrders = useMemo(() => {
    let filtered = orders;
    if (filter !== 'all') {
      filtered = filtered.filter((o) => o.status === filter);
    }
    if (searchTerm) {
      filtered = filtered.filter((o) => 
        o.customerInfo?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return filtered;
  }, [orders, filter, searchTerm]);

  const filteredMenuItems = useMemo(() => {
    if (!searchTerm) return menuItems;
    return menuItems.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [menuItems, searchTerm]);

  // Load all data
  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([loadOrders(), loadMenuItems(), loadSpecialDishes(), loadFeaturedItems()]);
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setOrders(list);
      
      // Calculate stats
      const totalRevenue = list
        .filter(order => order.status === 'delivered')
        .reduce((sum, order) => sum + (order.total || 0), 0);
      
      setStats({
        totalOrders: list.length,
        pendingOrders: list.filter(o => ['pending', 'preparing', 'out_for_delivery'].includes(o.status)).length,
        completedOrders: list.filter(o => o.status === 'delivered').length,
        totalRevenue,
        menuItems: menuItems.length
      });
    } catch (e) {
      console.error('Failed to load orders', e);
    }
  };

  const loadMenuItems = async () => {
    try {
      const q = query(collection(db, 'menuItems'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setMenuItems(items);
      setStats(prev => ({ ...prev, menuItems: items.length }));
    } catch (e) {
      console.error('Failed to load menu items', e);
    }
  };

  const loadSpecialDishes = async () => {
    try {
      const snap = await getDocs(collection(db, 'specialDishes'));
      const dishes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setSpecialDishes(dishes);
    } catch (e) {
      console.error('Failed to load special dishes', e);
    }
  };

  const loadFeaturedItems = async () => {
    try {
      const q = query(collection(db, 'menuItems'), where('featured', '==', true));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setFeaturedItems(items);
    } catch (e) {
      console.error('Failed to load featured items', e);
    }
  };

  useEffect(() => {
    if (authed) {
      loadAllData();
    }
  }, [authed]);

  // Image upload handler
  const handleImageUpload = async (file) => {
    if (!file) return null;
    
    try {
      setImageUploading(true);
      const fileName = `menu-items/${Date.now()}_${file.name}`;
      const storageRef = ref(storage, fileName);
      
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    } finally {
      setImageUploading(false);
    }
  };

  // Add/Edit menu item
  const handleSaveMenuItem = async (e) => {
    e.preventDefault();
    setSaving('adding');
    
    try {
      let imageUrl = itemForm.image;
      
      // Upload new image if provided
      if (itemForm.imageFile) {
        imageUrl = await handleImageUpload(itemForm.imageFile);
      }

      if (!imageUrl) {
        alert('Please select an image for the menu item');
        return;
      }
      
      const itemData = {
        name: itemForm.name.trim(),
        description: itemForm.description.trim(),
        price: parseFloat(itemForm.price),
        image: imageUrl,
        category: itemForm.category,
        featured: itemForm.featured,
        available: itemForm.available,
        prepTime: itemForm.prepTime,
        createdAt: editingItem ? itemForm.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      if (editingItem) {
        await updateDoc(doc(db, 'menuItems', editingItem.id), itemData);
      } else {
        await addDoc(collection(db, 'menuItems'), itemData);
      }

      await loadMenuItems();
      await loadFeaturedItems();
      closeItemForm();
      alert(`Menu item ${editingItem ? 'updated' : 'added'} successfully!`);
    } catch (e) {
      console.error('Failed to save menu item', e);
      alert('Failed to save menu item: ' + e.message);
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteMenuItem = async (itemId, imageUrl) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) return;
    
    setSaving(itemId);
    try {
      // Delete image from storage if it's from Firebase
      if (imageUrl && imageUrl.includes('firebasestorage.googleapis.com')) {
        try {
          const imageRef = ref(storage, imageUrl);
          await deleteObject(imageRef);
        } catch (storageError) {
          console.warn('Could not delete image from storage:', storageError);
        }
      }
      
      await deleteDoc(doc(db, 'menuItems', itemId));
      await loadMenuItems();
      await loadFeaturedItems();
      alert('Menu item deleted successfully!');
    } catch (e) {
      console.error('Failed to delete menu item', e);
      alert('Failed to delete menu item');
    } finally {
      setSaving(null);
    }
  };

  // Special dish management
  const handleSetSpecialDish = async (menuItem) => {
    if (!window.confirm(`Set "${menuItem.name}" as today's special?`)) return;
    
    setSaving(`special-${menuItem.id}`);
    try {
      // Remove existing special dishes
      const deletePromises = specialDishes.map(dish => 
        deleteDoc(doc(db, 'specialDishes', dish.id))
      );
      await Promise.all(deletePromises);

      // Add new special dish
      const specialDishData = {
        ...menuItem,
        specialDishId: menuItem.id,
        addedAt: serverTimestamp()
      };
      delete specialDishData.id; // Remove the id since we're creating new doc

      await addDoc(collection(db, 'specialDishes'), specialDishData);
      await loadSpecialDishes();
      alert('Special dish updated successfully!');
    } catch (e) {
      console.error('Failed to update special dish', e);
      alert('Failed to update special dish');
    } finally {
      setSaving(null);
    }
  };

  const handleRemoveSpecialDish = async (dishId) => {
    if (!window.confirm('Remove this special dish?')) return;
    
    setSaving(`remove-special-${dishId}`);
    try {
      await deleteDoc(doc(db, 'specialDishes', dishId));
      await loadSpecialDishes();
      alert('Special dish removed!');
    } catch (e) {
      console.error('Failed to remove special dish', e);
      alert('Failed to remove special dish');
    } finally {
      setSaving(null);
    }
  };

  // Order management
  const handleUpdateStatus = async (orderId, newStatus) => {
    setSaving(orderId);
    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
      await loadOrders();
    } catch (e) {
      console.error('Failed to update status', e);
      alert('Failed to update status');
    } finally {
      setSaving(null);
    }
  };

  // Form management
  const resetForm = () => {
    setItemForm({
      name: '',
      description: '',
      price: '',
      image: '',
      category: 'burger',
      featured: false,
      available: true,
      imageFile: null,
      prepTime: '15-20'
    });
  };

  const closeItemForm = () => {
    setEditingItem(null);
    setShowItemForm(false);
    resetForm();
  };

  const startEdit = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      image: item.image,
      category: item.category,
      featured: item.featured || false,
      available: item.available !== false,
      imageFile: null,
      prepTime: item.prepTime || '15-20',
      createdAt: item.createdAt
    });
    setShowItemForm(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      setItemForm(prev => ({ 
        ...prev, 
        imageFile: file,
        image: URL.createObjectURL(file)
      }));
    }
  };

  // Login Component
  if (!authed) {
    return (
      <div className="admin-login">
        <div className="login-container">
          <div className="login-card">
            <div className="login-header">
              <div className="login-icon">🍔</div>
              <h1>Restaurant Admin</h1>
              <p>Manage your restaurant operations</p>
            </div>
            <div className="login-form">
              <div className="input-group">
                <input
                  type="password"
                  className="login-input"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && setAuthed(password === 'admin123')}
                />
              </div>
              <button
                className="login-btn"
                onClick={() => setAuthed(password === 'admin123')}
                disabled={!password}
              >
                🔐 Unlock Dashboard
              </button>
            </div>
           
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Mobile Menu Button */}
      <button 
        className="mobile-menu-btn"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      >
        ☰
      </button>

      {/* Sidebar */}
      <div className={`admin-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-icon">🍔</span>
            <span className="brand-text">FoodAdmin</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('dashboard');
              setMobileMenuOpen(false);
            }}
          >
            📊 Dashboard
          </button>
          <button 
            className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('orders');
              setMobileMenuOpen(false);
            }}
          >
            📦 Orders ({stats.pendingOrders})
          </button>
          <button 
            className={`nav-item ${activeTab === 'menu' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('menu');
              setMobileMenuOpen(false);
            }}
          >
            🍽️ Menu ({menuItems.length})
          </button>
          <button 
            className={`nav-item ${activeTab === 'homepage' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('homepage');
              setMobileMenuOpen(false);
            }}
          >
            🏠 Homepage
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={() => setAuthed(false)}>
             <RiAdminFill size={20} /> Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div className="header-title">
            <h1>
              {activeTab === 'dashboard' && '📊Dashboard'}
              {activeTab === 'orders' && '📦Order Management'}
              {activeTab === 'menu' && '🍽️Menu Management'}
              {activeTab === 'homepage' && '🏠Homepage Content'}
            </h1>
            <p>Welcome back! Here's what's happening today.</p>
          </div>
          
          <div className="header-actions">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <span className="search-icon">🔍</span>
            </div>
            <button className="refresh-btn" onClick={loadAllData} disabled={loading}>
              🔄 {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </header>

        {/* Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="dashboard-content">
            {/* Stats Grid */}
            <div className="stats-grid">
              <div className="stat-card revenue">
                <div className="stat-icon">💰</div>
                <div className="stat-info">
                  <h3>${stats.totalRevenue.toFixed(2)}</h3>
                  <p>Total Revenue</p>
                </div>
              </div>
              <div className="stat-card orders">
                <div className="stat-icon">📦</div>
                <div className="stat-info">
                  <h3>{stats.totalOrders}</h3>
                  <p>Total Orders</p>
                </div>
              </div>
              <div className="stat-card pending">
                <div className="stat-icon">⏳</div>
                <div className="stat-info">
                  <h3>{stats.pendingOrders}</h3>
                  <p>Pending Orders</p>
                </div>
              </div>
              <div className="stat-card menu">
                <div className="stat-icon">🍽️</div>
                <div className="stat-info">
                  <h3>{stats.menuItems}</h3>
                  <p>Menu Items</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="quick-actions">
              <h2>Quick Actions</h2>
              <div className="action-grid">
                <button className="action-btn" onClick={() => setActiveTab('orders')}>
                  <span className="action-icon">📦</span>
                  <span>Manage Orders</span>
                </button>
                <button className="action-btn" onClick={() => setShowItemForm(true)}>
                  <span className="action-icon">➕</span>
                  <span>Add Menu Item</span>
                </button>
                <button className="action-btn" onClick={() => setActiveTab('homepage')}>
                  <span className="action-icon">🏠</span>
                  <span>Setup Homepage</span>
                </button>
                <button className="action-btn" onClick={loadAllData}>
                  <span className="action-icon">📊</span>
                  <span>View Analytics</span>
                </button>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="recent-activity">
              <div className="activity-section">
                <h3>Recent Orders</h3>
                <div className="activity-list">
                  {orders.slice(0, 5).map(order => (
                    <div key={order.id} className="activity-item">
                      <div className="activity-info">
                        <strong>Order #{order.id.slice(-6)}</strong>
                        <span>{order.customerInfo?.name || 'Guest'}</span>
                      </div>
                      <div className="activity-status">
                        <span className={`status-badge ${order.status}`}>
                          {STATUS_OPTIONS.find(s => s.value === order.status)?.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="activity-section">
                <h3>Today's Special</h3>
                {specialDishes.length > 0 ? (
                  <div className="special-preview">
                    <img src={specialDishes[0].image} alt={specialDishes[0].name} />
                    <div className="special-info">
                      <h4>{specialDishes[0].name}</h4>
                      <p>${specialDishes[0].price}</p>
                    </div>
                  </div>
                ) : (
                  <p className="no-data">No special dish set</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="orders-content">
            <div className="content-header">
              <h2>Order Management</h2>
              <select 
                className="filter-select" 
                value={filter} 
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Orders</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="orders-grid">
              {filteredOrders.map((order) => (
                <OrderCard 
                  key={order.id}
                  order={order}
                  onUpdateStatus={handleUpdateStatus}
                  saving={saving}
                  statusOptions={STATUS_OPTIONS}
                />
              ))}
              {filteredOrders.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">📦</div>
                  <h3>No orders found</h3>
                  <p>{searchTerm ? 'Try adjusting your search' : 'Orders will appear here'}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div className="menu-content">
            <div className="content-header">
              <h2>Menu Management</h2>
              <button 
                className="add-item-btn"
                onClick={() => setShowItemForm(true)}
              >
                <span>➕</span>
                Add New Item
              </button>
            </div>

            <div className="menu-grid">
              {filteredMenuItems.map((item) => (
                <MenuItemCard 
                  key={item.id}
                  item={item}
                  onEdit={startEdit}
                  onDelete={handleDeleteMenuItem}
                  onSetSpecial={handleSetSpecialDish}
                  saving={saving}
                  categories={CATEGORIES}
                />
              ))}
              {filteredMenuItems.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">🍽️</div>
                  <h3>No menu items found</h3>
                  <p>{searchTerm ? 'Try adjusting your search' : 'Add your first menu item to get started'}</p>
                 
                </div>
              )}
            </div>
          </div>
        )}

        {/* Homepage Tab */}
        {activeTab === 'homepage' && (
          <div className="homepage-content">
            <div className="content-header">
              <h2>Homepage Content Management</h2>
              <p>Control what appears on your restaurant's homepage</p>
            </div>

            <div className="homepage-sections">
              {/* Today's Special Section */}
              <div className="homepage-section">
                <div className="section-header">
                  <h3>⭐ Today's Special</h3>
                  <p>This dish will be featured prominently on the homepage</p>
                </div>
                
                <div className="special-management">
                  {specialDishes.length > 0 ? (
                    <div className="current-special">
                      <div className="special-card">
                        <img src={specialDishes[0].image} alt={specialDishes[0].name} />
                        <div className="special-details">
                          <h4>{specialDishes[0].name}</h4>
                          <p>{specialDishes[0].description}</p>
                          <div className="special-meta">
                            <span className="price">${specialDishes[0].price}</span>
                            <span className="category">{specialDishes[0].category}</span>
                          </div>
                        </div>
                        <button 
                          className="remove-btn"
                          onClick={() => handleRemoveSpecialDish(specialDishes[0].id)}
                          disabled={saving === `remove-special-${specialDishes[0].id}`}
                        >
                          {saving === `remove-special-${specialDishes[0].id}` ? 'Removing...' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="no-special">
                      <p>No special dish set for today</p>
                    </div>
                  )}

                  <div className="set-special">
                    <h4>Set New Special Dish</h4>
                    <div className="menu-items-list">
                      {menuItems.slice(0, 6).map(item => (
                        <div key={item.id} className="special-option">
                          <img src={item.image} alt={item.name} />
                          <div className="option-info">
                            <span>{item.name}</span>
                            <span>${item.price}</span>
                          </div>
                          <button 
                            className="set-btn"
                            onClick={() => handleSetSpecialDish(item)}
                            disabled={saving === `special-${item.id}`}
                          >
                            {saving === `special-${item.id}` ? 'Setting...' : 'Set'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Featured Items Section */}
              <div className="homepage-section">
                <div className="section-header">
                  <h3>🔥 Popular Menu Items</h3>
                  <p>These items will appear in the "Popular Menu" section</p>
                </div>
                
                <div className="featured-management">
                  <div className="featured-list">
                    {featuredItems.map(item => (
                      <div key={item.id} className="featured-item">
                        <img src={item.image} alt={item.name} />
                        <div className="featured-details">
                          <h5>{item.name}</h5>
                          <span>${item.price}</span>
                        </div>
                        <button 
                          className="remove-featured"
                          onClick={() => startEdit(item)}
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                  
                  {featuredItems.length === 0 && (
                    <div className="no-featured">
                      <p>No featured items. Mark items as "Featured" when editing to show them here.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Item Modal */}
      {showItemForm && (
        <MenuItemModal 
          itemForm={itemForm}
          editingItem={editingItem}
          imageUploading={imageUploading}
          saving={saving}
          categories={CATEGORIES}
          onImageChange={handleImageChange}
          onFormChange={setItemForm}
          onSave={handleSaveMenuItem}
          onClose={closeItemForm}
        />
      )}
    </div>
  );
};

// Component for Order Card
const OrderCard = ({ order, onUpdateStatus, saving, statusOptions }) => (
  <div className="order-card">
    <div className="order-header">
      <div className="order-meta">
        <span className="order-id">#{order.id.slice(-6)}</span>
        <span className="order-time">
          {new Date(order.createdAt?.toDate?.() || order.createdAt).toLocaleString()}
        </span>
      </div>
      <div 
        className="order-status-badge"
        style={{ 
          backgroundColor: statusOptions.find(s => s.value === order.status)?.color + '20',
          color: statusOptions.find(s => s.value === order.status)?.color
        }}
      >
        {statusOptions.find(s => s.value === order.status)?.label}
      </div>
    </div>

    <div className="order-customer">
      <span className="customer-name">👤 {order.customerInfo?.name || 'Guest'}</span>
      <span className="customer-contact">{order.customerInfo?.phone || 'No phone'}</span>
    </div>

    <div className="order-items">
      {order.items?.map((item, index) => (
        <div key={index} className="order-item">
          <span className="item-name">{item.name}</span>
          <span className="item-quantity">x{item.quantity}</span>
          <span className="item-price">${(item.price * item.quantity).toFixed(2)}</span>
        </div>
      ))}
    </div>

    <div className="order-footer">
      <div className="order-total">Total: ${order.total?.toFixed(2)}</div>
      <select
        className="status-select"
        value={order.status}
        onChange={(e) => onUpdateStatus(order.id, e.target.value)}
        disabled={saving === order.id}
        style={{ 
          borderColor: statusOptions.find(s => s.value === order.status)?.color 
        }}
      >
        {statusOptions.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
    </div>
  </div>
);

// Component for Menu Item Card
const MenuItemCard = ({ item, onEdit, onDelete, onSetSpecial, saving, categories }) => (
  <div className="menu-item-card">
    <div className="item-image">
      <img src={item.image} alt={item.name} />
      <div className="item-badges">
        {item.featured && <span className="badge featured">⭐ Featured</span>}
        {!item.available && <span className="badge unavailable">🔴 Unavailable</span>}
        <span 
          className="badge category"
          style={{ backgroundColor: categories.find(cat => cat.id === item.category)?.color + '20' }}
        >
          {categories.find(cat => cat.id === item.category)?.icon} {item.category}
        </span>
      </div>
    </div>
    
    <div className="item-content">
      <h3 className="item-name">{item.name}</h3>
      <p className="item-description">{item.description}</p>
      
      <div className="item-meta">
        <div className="meta-left">
          <span className="item-price">${item.price}</span>
          <span className="prep-time">⏱️ {item.prepTime}</span>
        </div>
      </div>

      <div className="item-actions">
        <button 
          className="action-btn edit"
          onClick={() => onEdit(item)}
          disabled={saving === item.id}
        >
          {saving === item.id ? '...' : '✏️ Edit'}
        </button>
        <button 
          className="action-btn special"
          onClick={() => onSetSpecial(item)}
          disabled={saving === `special-${item.id}`}
        >
          {saving === `special-${item.id}` ? '...' : '⭐ Special'}
        </button>
        <button 
          className="action-btn delete"
          onClick={() => onDelete(item.id, item.image)}
          disabled={saving === item.id}
        >
          {saving === item.id ? '...' : '🗑️ Delete'}
        </button>
      </div>
    </div>
  </div>
);

// Component for Menu Item Modal
const MenuItemModal = ({ 
  itemForm, 
  editingItem, 
  imageUploading, 
  saving, 
  categories, 
  onImageChange, 
  onFormChange, 
  onSave, 
  onClose 
}) => (
  <div className="modal-overlay">
    <div className="modal-content">
      <div className="modal-header">
        <h2>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</h2>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      <form onSubmit={onSave}>
        <div className="form-sections">
          <div className="form-section">
            <h3>Basic Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label>🍽️ Item Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={itemForm.name}
                  onChange={(e) => onFormChange({...itemForm, name: e.target.value})}
                  required
                  placeholder="e.g., Classic Burger"
                />
              </div>

              <div className="form-group">
                <label>💰 Price *</label>
                <input
                  type="number"
                  step="0"
                  min="0"
                  className="form-input"
                  value={itemForm.price}
                  onChange={(e) => onFormChange({...itemForm, price: e.target.value})}
                  required
                  placeholder="0"
                />
              </div>

              <div className="form-group">
                <label>📁 Category *</label>
                <select
                  className="form-select"
                  value={itemForm.category}
                  onChange={(e) => onFormChange({...itemForm, category: e.target.value})}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>⏱️ Prep Time</label>
                <select
                  className="form-select"
                  value={itemForm.prepTime}
                  onChange={(e) => onFormChange({...itemForm, prepTime: e.target.value})}
                >
                  <option value="5-10">5-10 minutes</option>
                  <option value="10-15">10-15 minutes</option>
                  <option value="15-20">15-20 minutes</option>
                  <option value="20-25">20-25 minutes</option>
                  <option value="25-30">25-30 minutes</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Description & Image</h3>
            <div className="form-group full-width">
              <label>📝 Description *</label>
              <textarea
                className="form-textarea"
                value={itemForm.description}
                onChange={(e) => onFormChange({...itemForm, description: e.target.value})}
                rows="3"
                required
                placeholder="Describe this delicious menu item..."
              />
            </div>

            <div className="form-group full-width">
              <label>🖼️ Item Image *</label>
              <div className="image-upload-section">
                {itemForm.image && (
                  <div className="image-preview">
                    <img src={itemForm.image} alt="Preview" />
                    <div className="preview-overlay">
                      <span>Preview</span>
                    </div>
                  </div>
                )}
                <label className="file-upload-area">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onImageChange}
                    className="file-input"
                  />
                  <div className="upload-content">
                    <span className="upload-icon">📸</span>
                    <span className="upload-text">Click to upload image</span>
                    <span className="upload-subtext">or drag and drop</span>
                    <span className="upload-note">PNG, JPG up to 5MB</span>
                  </div>
                </label>
                {imageUploading && (
                  <div className="upload-progress">
                    <div className="progress-bar">
                      <div className="progress-fill"></div>
                    </div>
                    <span>Uploading image...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Settings</h3>
            <div className="form-grid">
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={itemForm.featured}
                    onChange={(e) => onFormChange({...itemForm, featured: e.target.checked})}
                  />
                  <span className="checkmark"></span>
                  ⭐ Featured Item
                </label>
                <small>Show in popular section on homepage</small>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={itemForm.available}
                    onChange={(e) => onFormChange({...itemForm, available: e.target.checked})}
                  />
                  <span className="checkmark"></span>
                  ✅ Available
                </label>
                <small>Allow customers to order this item</small>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn-primary"
            disabled={saving || !itemForm.name || !itemForm.price || !itemForm.description || !itemForm.image}
          >
            {saving ? '💾 Saving...' : (editingItem ? '📝 Update Item' : '➕ Add Item')}
          </button>
        </div>
      </form>
    </div>
  </div>
);

export default AdminPanel;