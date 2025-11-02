import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import Homepage from './components/Homepage';
import MenuPage from './components/MenuPage';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Auth from './components/Auth';
import CartIcon from './components/CartIcon';
// import OrderTracking from './components/OrderTracking';
// import Reviews from './components/Reviews';
import AdminPanel from './components/AdminPanel';
import './App.css';

function App() {
  return (
    <CartProvider>
      <Router>
        <div className="App">
          <Auth />
          <CartIcon />
          <Routes>
            <Route path="/" element={<Homepage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            {/* <Route path="/track-order" element={<OrderTracking />} /> */}
            <Route path="/admin" element={<AdminPanel />} />
            {/* <Route path="/reviews" element={<Reviews />} /> */}
          </Routes>
        </div>
      </Router>
    </CartProvider>
  );
}

export default App;
